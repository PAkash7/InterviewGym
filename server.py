"""InterviewGym server: accounts, password + OTP login, per-user progress, static files.

Run:  .venv/bin/python server.py      (then open http://localhost:8000)

OTP delivery is configured in .env (see .env.example):
  OTP_CHANNEL=email     (default) SMTP email: SMTP_HOST, SMTP_PORT, SMTP_USER, SMTP_PASS, SMTP_FROM.
                        Until SMTP_* is filled in, it falls back to dev mode.
  OTP_CHANNEL=console   dev mode, code is printed in the terminal and shown on the login page
  OTP_CHANNEL=sms       Twilio SMS (TWILIO_ACCOUNT_SID, TWILIO_AUTH_TOKEN, TWILIO_FROM)
"""
from __future__ import annotations

import base64
import hashlib
import hmac
import json
import logging
import os
import re
import secrets
import smtplib
import sqlite3
import threading
import time
import urllib.error
import urllib.parse
import urllib.request
from collections import defaultdict, deque
from contextlib import closing
from email.message import EmailMessage
from pathlib import Path
from typing import Optional

from fastapi import Depends, FastAPI, HTTPException, Request, Response
from fastapi.responses import FileResponse, JSONResponse, RedirectResponse
from fastapi.staticfiles import StaticFiles
from pydantic import BaseModel, Field

BASE = Path(__file__).resolve().parent
DATA = BASE / "data"
DATA.mkdir(exist_ok=True)


def _load_dotenv(path: Path) -> None:
    if not path.exists():
        return
    for line in path.read_text().splitlines():
        line = line.strip()
        if not line or line.startswith("#") or "=" not in line:
            continue
        k, v = line.split("=", 1)
        os.environ.setdefault(k.strip(), v.strip().strip('"').strip("'"))


_load_dotenv(BASE / ".env")

OTP_CHANNEL = os.environ.get("OTP_CHANNEL", "email").lower()
COOKIE_SECURE = os.environ.get("COOKIE_SECURE", "0") == "1"  # set to 1 behind HTTPS
SESSION_HOURS = float(os.environ.get("SESSION_HOURS", "12"))
OTP_TTL = 300            # seconds a code stays valid
OTP_MAX_ATTEMPTS = 5     # wrong guesses before the code is burned
OTP_RESEND_COOLDOWN = 30
OTP_MAX_SENDS = 5
PW_MAX_FAILS = 5         # wrong passwords before a temporary lock
PW_LOCK_SECONDS = 15 * 60
MAX_PROGRESS_BYTES = 1_000_000
COOKIE = "pc_session"

log = logging.getLogger("prepclay")
logging.basicConfig(level=logging.INFO, format="%(asctime)s %(levelname)s %(message)s")

# Server secret used to HMAC OTP codes at rest
_secret_file = DATA / "secret.key"
if os.environ.get("PREPCLAY_SECRET"):
    SECRET = os.environ["PREPCLAY_SECRET"].encode()
else:
    try:  # O_EXCL: when several instances start together, exactly one creates the key
        fd = os.open(_secret_file, os.O_WRONLY | os.O_CREAT | os.O_EXCL, 0o600)
        with os.fdopen(fd, "w") as f:
            f.write(secrets.token_hex(32))
    except FileExistsError:
        pass
    for _ in range(50):
        SECRET = _secret_file.read_text().strip().encode()
        if SECRET:
            break
        time.sleep(0.05)

# Identifies this process when several run behind the load balancer
INSTANCE = os.environ.get("PREPCLAY_INSTANCE", f"pid-{os.getpid()}")
STARTED = time.time()

# ------------------------------------------------------------------ database
DB_PATH = DATA / "prepclay.db"


def db() -> sqlite3.Connection:
    con = sqlite3.connect(DB_PATH, timeout=10)
    con.row_factory = sqlite3.Row
    con.execute("PRAGMA foreign_keys = ON")
    con.execute("PRAGMA synchronous = FULL")  # every commit is flushed to disk
    con.execute("PRAGMA busy_timeout = 10000")
    return con


with closing(db()) as _c:
    _c.execute("PRAGMA journal_mode = WAL")
    _c.executescript(
        """
        CREATE TABLE IF NOT EXISTS users (
            id INTEGER PRIMARY KEY,
            username TEXT NOT NULL UNIQUE,
            phone TEXT,
            email TEXT,
            pw_hash TEXT NOT NULL,
            verified INTEGER NOT NULL DEFAULT 0,
            failed INTEGER NOT NULL DEFAULT 0,
            locked_until REAL NOT NULL DEFAULT 0,
            created REAL NOT NULL
        );
        CREATE TABLE IF NOT EXISTS otps (
            id TEXT PRIMARY KEY,
            user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
            code_hash TEXT NOT NULL,
            expires REAL NOT NULL,
            attempts INTEGER NOT NULL DEFAULT 0,
            sends INTEGER NOT NULL DEFAULT 1,
            last_sent REAL NOT NULL
        );
        CREATE TABLE IF NOT EXISTS sessions (
            token_hash TEXT PRIMARY KEY,
            user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
            expires REAL NOT NULL
        );
        CREATE TABLE IF NOT EXISTS progress (
            user_id INTEGER PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
            data TEXT NOT NULL,
            updated REAL NOT NULL
        );
        -- v2 storage: append-only history + small per-user tables (no whole-blob overwrites)
        CREATE TABLE IF NOT EXISTS submissions (
            id INTEGER PRIMARY KEY,
            user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
            question_id TEXT NOT NULL,
            correct INTEGER NOT NULL,
            optimal INTEGER NOT NULL DEFAULT 0,
            ms INTEGER,
            day TEXT NOT NULL,
            created REAL NOT NULL
        );
        CREATE INDEX IF NOT EXISTS submissions_user ON submissions(user_id, question_id);
        CREATE TABLE IF NOT EXISTS certificates (
            user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
            group_key TEXT NOT NULL,
            level TEXT NOT NULL,
            day TEXT NOT NULL,
            created REAL NOT NULL,
            PRIMARY KEY (user_id, group_key, level)
        );
        CREATE TABLE IF NOT EXISTS drafts (
            user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
            question_id TEXT NOT NULL,
            code TEXT NOT NULL,
            updated REAL NOT NULL,
            PRIMARY KEY (user_id, question_id)
        );
        CREATE TABLE IF NOT EXISTS settings (
            user_id INTEGER PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
            data TEXT NOT NULL,
            updated REAL NOT NULL
        );
        CREATE TABLE IF NOT EXISTS snapshots (
            id INTEGER PRIMARY KEY,
            user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
            reason TEXT NOT NULL,
            data TEXT NOT NULL,
            created REAL NOT NULL
        );
        CREATE TABLE IF NOT EXISTS meta (key TEXT PRIMARY KEY, value TEXT NOT NULL);
        """
    )
    # Migration: earlier versions required a phone number. Email is now the code channel.
    if any(col["name"] == "phone" and col["notnull"] for col in _c.execute("PRAGMA table_info(users)")):
        _c.commit()
        _c.execute("PRAGMA foreign_keys = OFF")
        _c.executescript(
            """
            BEGIN;
            CREATE TABLE users_new (
                id INTEGER PRIMARY KEY,
                username TEXT NOT NULL UNIQUE,
                phone TEXT,
                email TEXT,
                pw_hash TEXT NOT NULL,
                verified INTEGER NOT NULL DEFAULT 0,
                failed INTEGER NOT NULL DEFAULT 0,
                locked_until REAL NOT NULL DEFAULT 0,
                created REAL NOT NULL
            );
            INSERT INTO users_new SELECT id, username, phone, email, pw_hash, verified, failed, locked_until, created FROM users;
            DROP TABLE users;
            ALTER TABLE users_new RENAME TO users;
            COMMIT;
            """
        )
        _c.execute("PRAGMA foreign_keys = ON")
    _c.execute("UPDATE users SET email = lower(trim(email)) WHERE email IS NOT NULL")
    _c.execute("CREATE UNIQUE INDEX IF NOT EXISTS users_email ON users(email) WHERE email IS NOT NULL")
    _c.commit()

# ------------------------------------------------------------------ crypto helpers


def hash_pw(pw: str) -> str:
    salt = secrets.token_bytes(16)
    h = hashlib.scrypt(pw.encode(), salt=salt, n=2**14, r=8, p=1, dklen=32)
    return f"scrypt${salt.hex()}${h.hex()}"


def check_pw(pw: str, stored: str) -> bool:
    try:
        _, salt_hex, h_hex = stored.split("$")
    except ValueError:
        return False
    h = hashlib.scrypt(pw.encode(), salt=bytes.fromhex(salt_hex), n=2**14, r=8, p=1, dklen=32)
    return hmac.compare_digest(h.hex(), h_hex)


_DUMMY_HASH = hash_pw(secrets.token_hex(8))  # equalises timing for unknown usernames


def otp_hash(challenge_id: str, code: str) -> str:
    return hmac.new(SECRET, f"{challenge_id}:{code}".encode(), hashlib.sha256).hexdigest()


def token_hash(token: str) -> str:
    return hashlib.sha256(token.encode()).hexdigest()


def mask_phone(p: Optional[str]) -> str:
    if not p:
        return ""
    return p[:3] + "•" * max(0, len(p) - 5) + p[-2:]


def mask_email(e: Optional[str]) -> str:
    if not e:
        return ""
    name, _, dom = e.partition("@")
    return (name[:2] + "•••" + "@" + dom) if dom else "•••"


# ------------------------------------------------------------------ rate limiting (per IP, shared)
# Stored in the database, so the limit holds across every instance behind the load
# balancer (an in-memory counter would give each instance its own allowance).
with closing(db()) as _c:
    _c.execute("CREATE TABLE IF NOT EXISTS rate_hits (key TEXT NOT NULL, ts REAL NOT NULL)")
    _c.execute("CREATE INDEX IF NOT EXISTS rate_hits_key ON rate_hits(key, ts)")
    _c.commit()


def rate_limit(request: Request, bucket: str, limit: int, window: int) -> None:
    ip = request.client.host if request.client else "?"
    key = f"{bucket}:{ip}"
    now = time.time()
    with closing(db()) as con:
        con.execute("BEGIN IMMEDIATE")  # serialise check-and-insert across processes
        con.execute("DELETE FROM rate_hits WHERE key = ? AND ts < ?", (key, now - window))
        n = con.execute("SELECT COUNT(*) FROM rate_hits WHERE key = ?", (key,)).fetchone()[0]
        if n >= limit:
            con.commit()
            raise HTTPException(429, "Too many attempts. Please wait a few minutes and try again.")
        con.execute("INSERT INTO rate_hits (key, ts) VALUES (?, ?)", (key, now))
        if secrets.randbelow(200) == 0:  # occasional global cleanup of old rows
            con.execute("DELETE FROM rate_hits WHERE ts < ?", (now - 86400,))
        con.commit()


# ------------------------------------------------------------------ OTP delivery


def _send_sms(to: str, body: str) -> None:
    sid = os.environ.get("TWILIO_ACCOUNT_SID", "")
    tok = os.environ.get("TWILIO_AUTH_TOKEN", "")
    frm = os.environ.get("TWILIO_FROM", "")
    if not (sid and tok and frm):
        raise RuntimeError("Twilio is not configured (TWILIO_ACCOUNT_SID / TWILIO_AUTH_TOKEN / TWILIO_FROM)")
    url = f"https://api.twilio.com/2010-04-01/Accounts/{urllib.parse.quote(sid)}/Messages.json"
    data = urllib.parse.urlencode({"To": to, "From": frm, "Body": body}).encode()
    req = urllib.request.Request(url, data=data, method="POST")
    req.add_header("Authorization", "Basic " + base64.b64encode(f"{sid}:{tok}".encode()).decode())
    try:
        with urllib.request.urlopen(req, timeout=15) as r:
            r.read()
    except urllib.error.HTTPError as e:
        raise RuntimeError(f"Twilio error {e.code}: {e.read()[:300]!r}") from e


def email_configured() -> bool:
    return bool(os.environ.get("SMTP_HOST") and os.environ.get("SMTP_USER") and os.environ.get("SMTP_PASS"))


def _send_email(to: str, code: str, username: str) -> None:
    if not email_configured():
        raise RuntimeError("SMTP is not configured (SMTP_HOST / SMTP_USER / SMTP_PASS)")
    host = os.environ["SMTP_HOST"]
    port = int(os.environ.get("SMTP_PORT", "587"))
    sender = os.environ.get("SMTP_FROM") or os.environ["SMTP_USER"]
    mins = OTP_TTL // 60
    msg = EmailMessage()
    msg["Subject"] = f"{code} is your InterviewGym sign-in code"
    msg["From"] = f"InterviewGym <{sender}>" if "<" not in sender else sender
    msg["To"] = to
    msg.set_content(
        f"Hi {username},\n\nYour InterviewGym sign-in code is: {code}\n\n"
        f"It expires in {mins} minutes and can be used once.\n"
        "If you didn't try to sign in, you can ignore this email — your password is still needed to get in.\n"
    )
    msg.add_alternative(
        f"""<div style="font-family:Arial,sans-serif;max-width:440px;margin:auto;padding:28px;background:#f6f7fe;border-radius:24px;color:#2a2c45">
  <div style="font-size:20px;font-weight:800;margin-bottom:12px">InterviewGym</div>
  <p style="margin:0 0 16px">Hi {username}, here is your sign-in code:</p>
  <div style="font-size:34px;font-weight:900;letter-spacing:8px;text-align:center;padding:16px;background:#ffffff;border-radius:16px">{code}</div>
  <p style="margin:16px 0 0;font-size:13px;color:#6b6f92">Expires in {mins} minutes and works once. If this wasn't you, ignore this email.</p>
</div>""",
        subtype="html",
    )
    if port == 465:
        with smtplib.SMTP_SSL(host, port, timeout=15) as s:
            s.login(os.environ["SMTP_USER"], os.environ["SMTP_PASS"])
            s.send_message(msg)
    else:
        with smtplib.SMTP(host, port, timeout=15) as s:
            s.starttls()
            s.login(os.environ["SMTP_USER"], os.environ["SMTP_PASS"])
            s.send_message(msg)


def deliver_otp(user: sqlite3.Row, code: str) -> dict:
    if OTP_CHANNEL == "sms":
        if not user["phone"]:
            raise HTTPException(400, "This account has no mobile number for SMS codes.")
        try:
            _send_sms(user["phone"], f"Your InterviewGym code is {code}. It expires in {OTP_TTL // 60} minutes.")
        except Exception as e:  # noqa: BLE001
            log.error("SMS send failed: %s", e)
            raise HTTPException(502, "Could not send the SMS code. Please try again later.")
        return {"channel": "sms", "destination": mask_phone(user["phone"])}
    if OTP_CHANNEL == "email" and email_configured():
        if not user["email"]:
            raise HTTPException(400, "This account has no email address for codes.")
        try:
            _send_email(user["email"], code, user["username"])
        except Exception as e:  # noqa: BLE001
            log.error("Email send failed: %s", e)
            raise HTTPException(502, "Could not send the email code. Please try again later.")
        return {"channel": "email", "destination": mask_email(user["email"])}
    # dev mode: OTP_CHANNEL=console, or email chosen but SMTP not filled in yet
    log.warning("[DEV OTP] user=%s code=%s  (fill SMTP_* in .env to email real codes)", user["username"], code)
    return {"channel": "console", "destination": mask_email(user["email"]) or mask_phone(user["phone"]), "dev_code": code}


def start_challenge(con: sqlite3.Connection, user: sqlite3.Row) -> dict:
    con.execute("DELETE FROM otps WHERE user_id = ? OR expires < ?", (user["id"], time.time()))
    cid = secrets.token_urlsafe(24)
    code = f"{secrets.randbelow(10**6):06d}"
    now = time.time()
    con.execute(
        "INSERT INTO otps (id, user_id, code_hash, expires, attempts, sends, last_sent) VALUES (?,?,?,?,0,1,?)",
        (cid, user["id"], otp_hash(cid, code), now + OTP_TTL, now),
    )
    con.commit()
    info = deliver_otp(user, code)
    return {"challenge_id": cid, "expires_in": OTP_TTL, "resend_in": OTP_RESEND_COOLDOWN, **info}


# ------------------------------------------------------------------ sessions


def create_session(con: sqlite3.Connection, response: Response, user_id: int) -> None:
    token = secrets.token_urlsafe(32)
    now = time.time()
    con.execute("DELETE FROM sessions WHERE expires < ?", (now,))
    con.execute("INSERT INTO sessions (token_hash, user_id, expires) VALUES (?,?,?)",
                (token_hash(token), user_id, now + SESSION_HOURS * 3600))
    con.commit()
    # No max_age: a browser-session cookie, so a fresh visit needs password + OTP again.
    response.set_cookie(COOKIE, token, httponly=True, samesite="strict", secure=COOKIE_SECURE, path="/")


def session_user(request: Request) -> Optional[sqlite3.Row]:
    token = request.cookies.get(COOKIE)
    if not token:
        return None
    with closing(db()) as con:
        return con.execute(
            "SELECT u.* FROM sessions s JOIN users u ON u.id = s.user_id WHERE s.token_hash = ? AND s.expires > ?",
            (token_hash(token), time.time()),
        ).fetchone()


def require_user(request: Request) -> sqlite3.Row:
    user = session_user(request)
    if user is None:
        raise HTTPException(401, "Please sign in.")
    return user


# ------------------------------------------------------------------ app
app = FastAPI(title="InterviewGym", docs_url=None, redoc_url=None, openapi_url=None)


@app.middleware("http")
async def security_headers(request: Request, call_next):
    resp = await call_next(request)
    resp.headers["X-Content-Type-Options"] = "nosniff"
    resp.headers["X-Frame-Options"] = "DENY"
    resp.headers["Referrer-Policy"] = "same-origin"
    resp.headers["X-PrepClay-Instance"] = INSTANCE
    if request.url.path.startswith("/api/") or request.url.path in ("/", "/login.html"):
        resp.headers["Cache-Control"] = "no-store"
    return resp


@app.get("/api/health")
def health():
    """Used by the load balancer's health checks."""
    try:
        with closing(db()) as con:
            con.execute("SELECT 1").fetchone()
    except Exception:  # noqa: BLE001
        return JSONResponse({"ok": False, "instance": INSTANCE}, status_code=503)
    return {"ok": True, "instance": INSTANCE, "uptime": round(time.time() - STARTED)}


def _require_json(request: Request) -> None:
    # Blocks cross-site HTML form posts (they cannot send application/json).
    if "application/json" not in request.headers.get("content-type", ""):
        raise HTTPException(415, "Expected application/json")


USERNAME_RE = r"^[A-Za-z0-9_.-]{3,32}$"
PHONE_RE = r"^\+[1-9][0-9]{7,14}$"
EMAIL_RE = re.compile(r"^[^@\s]+@[^@\s]+\.[^@\s]+$")


class RegisterIn(BaseModel):
    username: str = Field(pattern=USERNAME_RE)
    password: str = Field(min_length=8, max_length=128)
    email: str = Field(max_length=254)
    phone: Optional[str] = Field(default=None, pattern=PHONE_RE)


class LoginIn(BaseModel):
    username: str = Field(max_length=254)  # username or email
    password: str = Field(max_length=128)


class OtpIn(BaseModel):
    challenge_id: str = Field(max_length=64)
    code: str = Field(pattern=r"^[0-9]{6}$")


class ResendIn(BaseModel):
    challenge_id: str = Field(max_length=64)


@app.exception_handler(HTTPException)
async def http_error(_request: Request, exc: HTTPException):
    return JSONResponse({"error": exc.detail}, status_code=exc.status_code)


@app.post("/api/register")
def register(body: RegisterIn, request: Request):
    _require_json(request)
    rate_limit(request, "register", 10, 3600)
    email = body.email.strip().lower()
    if not EMAIL_RE.match(email):
        raise HTTPException(400, "That email address doesn't look valid.")
    if OTP_CHANNEL == "sms" and not body.phone:
        raise HTTPException(400, "A mobile number is required to receive SMS codes.")
    with closing(db()) as con:
        if con.execute("SELECT 1 FROM users WHERE username = ?", (body.username.lower(),)).fetchone():
            raise HTTPException(409, "That username is taken.")
        if con.execute("SELECT 1 FROM users WHERE email = ?", (email,)).fetchone():
            raise HTTPException(409, "An account with that email already exists. Sign in instead.")
        try:
            cur = con.execute(
                "INSERT INTO users (username, phone, email, pw_hash, created) VALUES (?,?,?,?,?)",
                (body.username.lower(), body.phone, email, hash_pw(body.password), time.time()),
            )
            con.commit()
        except sqlite3.IntegrityError:
            raise HTTPException(409, "That username or email is already registered.")
        user = con.execute("SELECT * FROM users WHERE id = ?", (cur.lastrowid,)).fetchone()
        return start_challenge(con, user)


@app.post("/api/login")
def login(body: LoginIn, request: Request):
    _require_json(request)
    rate_limit(request, "login", 20, 600)
    generic = HTTPException(401, "Wrong username/email or password.")
    ident = body.username.strip().lower()
    with closing(db()) as con:
        user = con.execute("SELECT * FROM users WHERE username = ? OR email = ?", (ident, ident)).fetchone()
        if user is None:
            check_pw(body.password, _DUMMY_HASH)
            raise generic
        now = time.time()
        if user["locked_until"] > now:
            mins = int((user["locked_until"] - now) // 60) + 1
            raise HTTPException(429, f"Too many wrong passwords. Try again in {mins} min.")
        if not check_pw(body.password, user["pw_hash"]):
            fails = user["failed"] + 1
            lock = now + PW_LOCK_SECONDS if fails >= PW_MAX_FAILS else 0
            con.execute("UPDATE users SET failed = ?, locked_until = ? WHERE id = ?",
                        (0 if lock else fails, lock, user["id"]))
            con.commit()
            raise generic
        con.execute("UPDATE users SET failed = 0, locked_until = 0 WHERE id = ?", (user["id"],))
        con.commit()
        return start_challenge(con, user)


@app.post("/api/verify-otp")
def verify_otp(body: OtpIn, request: Request, response: Response):
    _require_json(request)
    rate_limit(request, "otp", 30, 600)
    with closing(db()) as con:
        row = con.execute("SELECT * FROM otps WHERE id = ?", (body.challenge_id,)).fetchone()
        if row is None or row["expires"] < time.time():
            if row is not None:
                con.execute("DELETE FROM otps WHERE id = ?", (row["id"],))
                con.commit()
            raise HTTPException(410, "This code has expired. Please sign in again.")
        if row["attempts"] >= OTP_MAX_ATTEMPTS:
            con.execute("DELETE FROM otps WHERE id = ?", (row["id"],))
            con.commit()
            raise HTTPException(429, "Too many wrong codes. Please sign in again.")
        con.execute("UPDATE otps SET attempts = attempts + 1 WHERE id = ?", (row["id"],))
        con.commit()
        if not hmac.compare_digest(row["code_hash"], otp_hash(row["id"], body.code)):
            left = OTP_MAX_ATTEMPTS - row["attempts"] - 1
            if left <= 0:
                con.execute("DELETE FROM otps WHERE id = ?", (row["id"],))
                con.commit()
                raise HTTPException(429, "Too many wrong codes. Please sign in again.")
            raise HTTPException(400, f"Incorrect code. {left} attempt{'s' if left != 1 else ''} left.")
        con.execute("DELETE FROM otps WHERE id = ?", (row["id"],))
        con.execute("UPDATE users SET verified = 1 WHERE id = ?", (row["user_id"],))
        con.commit()
        create_session(con, response, row["user_id"])
        user = con.execute("SELECT username FROM users WHERE id = ?", (row["user_id"],)).fetchone()
        return {"ok": True, "username": user["username"]}


@app.post("/api/resend-otp")
def resend_otp(body: ResendIn, request: Request):
    _require_json(request)
    rate_limit(request, "resend", 10, 600)
    with closing(db()) as con:
        row = con.execute("SELECT * FROM otps WHERE id = ?", (body.challenge_id,)).fetchone()
        now = time.time()
        if row is None or row["expires"] < now:
            raise HTTPException(410, "This sign-in has expired. Please sign in again.")
        wait = row["last_sent"] + OTP_RESEND_COOLDOWN - now
        if wait > 0:
            raise HTTPException(429, f"Please wait {int(wait) + 1}s before requesting another code.")
        if row["sends"] >= OTP_MAX_SENDS:
            raise HTTPException(429, "Too many codes requested. Please sign in again.")
        code = f"{secrets.randbelow(10**6):06d}"
        con.execute(
            "UPDATE otps SET code_hash = ?, expires = ?, attempts = 0, sends = sends + 1, last_sent = ? WHERE id = ?",
            (otp_hash(row["id"], code), now + OTP_TTL, now, row["id"]),
        )
        con.commit()
        user = con.execute("SELECT * FROM users WHERE id = ?", (row["user_id"],)).fetchone()
        info = deliver_otp(user, code)
        return {"challenge_id": row["id"], "expires_in": OTP_TTL, "resend_in": OTP_RESEND_COOLDOWN, **info}


@app.post("/api/logout")
def logout(request: Request, response: Response):
    token = request.cookies.get(COOKIE)
    if token:
        with closing(db()) as con:
            con.execute("DELETE FROM sessions WHERE token_hash = ?", (token_hash(token),))
            con.commit()
    response.delete_cookie(COOKIE, path="/")
    return {"ok": True}


@app.get("/api/me")
def me(user=Depends(require_user)):
    return {"username": user["username"], "email": mask_email(user["email"])}


# ------------------------------------------------------------------ progress storage (v2)
# Every row is looked up by the session's user id — there is no user id in any URL or
# body, so one account can never read or write another account's data.
#
# Writes are small and additive (one submission, one certificate, one draft, a settings
# merge). Nothing re-uploads the whole state, so a stale tab or a second device can't
# overwrite newer progress. Destructive actions (reset, import) snapshot first.

QID_RE = re.compile(r"^[a-z0-9][a-z0-9-]{0,63}$")
GROUP_RE = re.compile(r"^[a-z0-9-]{1,32}/[a-z0-9-]{0,32}$")
DAY_RE = re.compile(r"^20[0-9]{2}-[01][0-9]-[0-3][0-9]$")
LEVELS = ("Easy", "Medium", "Hard")
SETTINGS_KEYS = {"goal", "theme", "filters"}
MAX_DRAFT_BYTES = 100_000


def _valid_day(day: str) -> str:
    """Client sends its local calendar day; accept only plausible values."""
    if not isinstance(day, str) or not DAY_RE.match(day):
        raise HTTPException(400, "Invalid day.")
    try:
        d = time.strptime(day, "%Y-%m-%d")
    except ValueError:
        raise HTTPException(400, "Invalid day.")
    ts = time.mktime(d)
    if not (time.time() - 3 * 86400 * 365 < ts < time.time() + 2 * 86400):
        raise HTTPException(400, "Day out of range.")
    return day


def build_state(con: sqlite3.Connection, uid: int) -> dict:
    row = con.execute("SELECT data FROM settings WHERE user_id = ?", (uid,)).fetchone()
    settings = json.loads(row["data"]) if row else {}
    solved: dict = {}
    days: dict = {}
    total = correct = 0
    for r in con.execute(
        "SELECT question_id, correct, optimal, ms, day FROM submissions WHERE user_id = ? ORDER BY id", (uid,)
    ):
        total += 1
        d = days.setdefault(r["day"], {"solved": [], "subs": 0})
        d["subs"] += 1
        if not r["correct"]:
            continue
        correct += 1
        qid = r["question_id"]
        if qid not in d["solved"]:
            d["solved"].append(qid)
        s = solved.get(qid)
        if s is None:
            s = solved[qid] = {"first": r["day"], "last": r["day"], "count": 0, "bestMs": None, "optimal": False}
        s["first"] = min(s["first"], r["day"])
        s["last"] = max(s["last"], r["day"])
        s["count"] += 1
        if r["ms"] is not None and (s["bestMs"] is None or r["ms"] < s["bestMs"]):
            s["bestMs"] = r["ms"]
        s["optimal"] = s["optimal"] or bool(r["optimal"])
    certs = {f'{r["group_key"]}|{r["level"]}': r["day"]
             for r in con.execute("SELECT group_key, level, day FROM certificates WHERE user_id = ?", (uid,))}
    drafts = {r["question_id"]: r["code"]
              for r in con.execute("SELECT question_id, code FROM drafts WHERE user_id = ?", (uid,))}
    out = {k: v for k, v in settings.items() if k in SETTINGS_KEYS}
    out.update(solved=solved, days=days, subs={"total": total, "correct": correct}, certs=certs, drafts=drafts)
    return out


def snapshot(con: sqlite3.Connection, uid: int, reason: str) -> None:
    con.execute("INSERT INTO snapshots (user_id, reason, data, created) VALUES (?,?,?,?)",
                (uid, reason, json.dumps(build_state(con, uid)), time.time()))


def merge_settings(con: sqlite3.Connection, uid: int, patch: dict, only_missing: bool = False) -> None:
    row = con.execute("SELECT data FROM settings WHERE user_id = ?", (uid,)).fetchone()
    cur = json.loads(row["data"]) if row else {}
    for k, v in patch.items():
        if k not in SETTINGS_KEYS or (only_missing and k in cur):
            continue
        if k == "goal":
            if not isinstance(v, int) or not 1 <= v <= 99:
                continue
        elif k == "theme":
            if v not in (None, "light", "dark"):
                continue
        elif k == "filters":
            if not isinstance(v, dict):
                continue
            v = {fk: fv for fk, fv in v.items() if isinstance(fk, str) and isinstance(fv, str) and len(fv) <= 100}
            v = {**cur.get("filters", {}), **v}
        cur[k] = v
    con.execute(
        "INSERT INTO settings (user_id, data, updated) VALUES (?,?,?) "
        "ON CONFLICT(user_id) DO UPDATE SET data = excluded.data, updated = excluded.updated",
        (uid, json.dumps(cur), time.time()),
    )


def import_blob(con: sqlite3.Connection, uid: int, data: dict, settings_only_missing: bool) -> int:
    """Merge an old-style progress object (export file / legacy blob) into v2 tables.
    Additive only: existing rows are never changed or removed. Returns rows added."""
    added = 0
    now = time.time()
    have = {(r["question_id"], r["day"]) for r in con.execute(
        "SELECT question_id, day FROM submissions WHERE user_id = ? AND correct = 1", (uid,))}
    days = data.get("days") if isinstance(data.get("days"), dict) else {}
    for day, info in days.items():
        if not isinstance(day, str) or not DAY_RE.match(day) or not isinstance(info, dict):
            continue
        ids = [q for q in (info.get("solved") or []) if isinstance(q, str) and QID_RE.match(q)]
        for qid in ids:
            if (qid, day) not in have:
                con.execute("INSERT INTO submissions (user_id, question_id, correct, optimal, ms, day, created) VALUES (?,?,1,0,NULL,?,?)",
                            (uid, qid, day, now))
                have.add((qid, day))
                added += 1
    solved = data.get("solved") if isinstance(data.get("solved"), dict) else {}
    seen_q = {q for q, _ in have}
    for qid, s in solved.items():
        if not isinstance(qid, str) or not QID_RE.match(qid) or not isinstance(s, dict):
            continue
        day = s.get("first") if isinstance(s.get("first"), str) and DAY_RE.match(s.get("first") or "") else time.strftime("%Y-%m-%d")
        if qid not in seen_q:
            con.execute("INSERT INTO submissions (user_id, question_id, correct, optimal, ms, day, created) VALUES (?,?,1,?,?,?,?)",
                        (uid, qid, 1 if s.get("optimal") else 0, s.get("bestMs") if isinstance(s.get("bestMs"), int) else None, day, now))
            seen_q.add(qid)
            added += 1
        elif s.get("optimal"):
            con.execute("UPDATE submissions SET optimal = 1 WHERE id = (SELECT id FROM submissions WHERE user_id = ? AND question_id = ? AND correct = 1 LIMIT 1)",
                        (uid, qid))
    certs = data.get("certs") if isinstance(data.get("certs"), dict) else {}
    for k, day in certs.items():
        if not isinstance(k, str) or "|" not in k:
            continue
        g, lvl = k.rsplit("|", 1)
        if GROUP_RE.match(g) and lvl in LEVELS:
            d = day if isinstance(day, str) and DAY_RE.match(day) else time.strftime("%Y-%m-%d")
            added += con.execute("INSERT OR IGNORE INTO certificates (user_id, group_key, level, day, created) VALUES (?,?,?,?,?)",
                                 (uid, g, lvl, d, now)).rowcount
    drafts = data.get("drafts") if isinstance(data.get("drafts"), dict) else {}
    for qid, code in drafts.items():
        if isinstance(qid, str) and QID_RE.match(qid) and isinstance(code, str) and len(code) <= MAX_DRAFT_BYTES:
            added += con.execute("INSERT OR IGNORE INTO drafts (user_id, question_id, code, updated) VALUES (?,?,?,?)",
                                 (uid, qid, code, now)).rowcount
    merge_settings(con, uid, data, only_missing=settings_only_missing)
    return added


def migrate_legacy_progress() -> None:
    """One-time move of v1 JSON blobs into the v2 tables. The v1 rows are kept untouched."""
    with closing(db()) as con:
        con.execute("BEGIN IMMEDIATE")  # only one instance migrates; others wait, then see it done
        if con.execute("SELECT 1 FROM meta WHERE key = 'progress_v2'").fetchone():
            con.commit()
            return
        n = 0
        for r in con.execute("SELECT user_id, data FROM progress").fetchall():
            try:
                blob = json.loads(r["data"])
            except ValueError:
                continue
            if isinstance(blob, dict):
                import_blob(con, r["user_id"], blob, settings_only_missing=True)
                n += 1
        con.execute("INSERT INTO meta (key, value) VALUES ('progress_v2', ?)", (str(time.time()),))
        con.commit()
        log.info("Migrated %d legacy progress record(s) to v2 tables", n)


class SubmissionIn(BaseModel):
    question_id: str = Field(pattern=QID_RE.pattern)
    correct: bool
    optimal: bool = False
    ms: Optional[int] = Field(default=None, ge=0, le=86_400_000)
    day: str


class CertIn(BaseModel):
    group: str = Field(pattern=GROUP_RE.pattern)
    level: str = Field(pattern=r"^(Easy|Medium|Hard)$")
    day: str


class DraftIn(BaseModel):
    question_id: str = Field(pattern=QID_RE.pattern)
    code: Optional[str] = Field(default=None, max_length=MAX_DRAFT_BYTES)


@app.get("/api/state")
def get_state(user=Depends(require_user)):
    with closing(db()) as con:
        return JSONResponse(build_state(con, user["id"]))


@app.post("/api/submissions")
def add_submission(body: SubmissionIn, request: Request, user=Depends(require_user)):
    _require_json(request)
    rate_limit(request, "submit", 240, 60)
    day = _valid_day(body.day)
    with closing(db()) as con:
        con.execute(
            "INSERT INTO submissions (user_id, question_id, correct, optimal, ms, day, created) VALUES (?,?,?,?,?,?,?)",
            (user["id"], body.question_id, int(body.correct), int(body.correct and body.optimal), body.ms, day, time.time()),
        )
        con.commit()
    return {"ok": True}


@app.post("/api/certificates")
def add_certificate(body: CertIn, request: Request, user=Depends(require_user)):
    _require_json(request)
    day = _valid_day(body.day)
    with closing(db()) as con:
        con.execute("INSERT OR IGNORE INTO certificates (user_id, group_key, level, day, created) VALUES (?,?,?,?,?)",
                    (user["id"], body.group, body.level, day, time.time()))
        con.commit()
    return {"ok": True}


@app.put("/api/drafts")
def put_draft(body: DraftIn, request: Request, user=Depends(require_user)):
    _require_json(request)
    with closing(db()) as con:
        if body.code is None:
            con.execute("DELETE FROM drafts WHERE user_id = ? AND question_id = ?", (user["id"], body.question_id))
        else:
            con.execute(
                "INSERT INTO drafts (user_id, question_id, code, updated) VALUES (?,?,?,?) "
                "ON CONFLICT(user_id, question_id) DO UPDATE SET code = excluded.code, updated = excluded.updated",
                (user["id"], body.question_id, body.code, time.time()),
            )
        con.commit()
    return {"ok": True}


@app.patch("/api/settings")
async def patch_settings(request: Request, user=Depends(require_user)):
    _require_json(request)
    raw = await request.body()
    if len(raw) > 20_000:
        raise HTTPException(413, "Settings too large.")
    try:
        data = json.loads(raw)
    except ValueError:
        raise HTTPException(400, "Invalid JSON.")
    if not isinstance(data, dict):
        raise HTTPException(400, "Settings must be a JSON object.")
    with closing(db()) as con:
        merge_settings(con, user["id"], data)
        con.commit()
    return {"ok": True}


@app.post("/api/progress/import")
async def import_progress(request: Request, user=Depends(require_user)):
    _require_json(request)
    raw = await request.body()
    if len(raw) > MAX_PROGRESS_BYTES * 5:
        raise HTTPException(413, "Import file is too large.")
    try:
        data = json.loads(raw)
    except ValueError:
        raise HTTPException(400, "Invalid JSON.")
    if not isinstance(data, dict) or not isinstance(data.get("days", {}), dict):
        raise HTTPException(400, "That doesn't look like a InterviewGym export.")
    with closing(db()) as con:
        snapshot(con, user["id"], "before-import")
        added = import_blob(con, user["id"], data, settings_only_missing=True)
        con.commit()
        return {"ok": True, "added": added, "state": build_state(con, user["id"])}


@app.post("/api/progress/reset")
def reset_progress(request: Request, user=Depends(require_user)):
    _require_json(request)
    with closing(db()) as con:
        snapshot(con, user["id"], "before-reset")
        for t in ("submissions", "certificates", "drafts"):
            con.execute(f"DELETE FROM {t} WHERE user_id = ?", (user["id"],))
        con.commit()
        return {"ok": True, "state": build_state(con, user["id"])}


@app.get("/api/snapshots")
def list_snapshots(user=Depends(require_user)):
    with closing(db()) as con:
        rows = con.execute("SELECT id, reason, created FROM snapshots WHERE user_id = ? ORDER BY id DESC LIMIT 20",
                           (user["id"],)).fetchall()
    return [{"id": r["id"], "reason": r["reason"], "created": r["created"]} for r in rows]


@app.post("/api/snapshots/{snap_id}/restore")
def restore_snapshot(snap_id: int, request: Request, user=Depends(require_user)):
    _require_json(request)
    with closing(db()) as con:
        row = con.execute("SELECT data FROM snapshots WHERE id = ? AND user_id = ?", (snap_id, user["id"])).fetchone()
        if row is None:
            raise HTTPException(404, "Snapshot not found.")
        snapshot(con, user["id"], "before-restore")
        added = import_blob(con, user["id"], json.loads(row["data"]), settings_only_missing=False)
        con.commit()
        return {"ok": True, "added": added, "state": build_state(con, user["id"])}


# ------------------------------------------------------------------ automatic database backups
BACKUP_DIR = DATA / "backups"
BACKUP_KEEP = int(os.environ.get("BACKUP_KEEP", "14"))
BACKUP_EVERY_HOURS = float(os.environ.get("BACKUP_EVERY_HOURS", "6"))


def claim_backup(min_gap_seconds: float) -> bool:
    """With several instances running, only the one that claims the slot takes the backup."""
    now = time.time()
    with closing(db()) as con:
        con.execute("BEGIN IMMEDIATE")
        row = con.execute("SELECT value FROM meta WHERE key = 'last_backup'").fetchone()
        if row and now - float(row["value"]) < min_gap_seconds:
            con.commit()
            return False
        con.execute("INSERT INTO meta (key, value) VALUES ('last_backup', ?) "
                    "ON CONFLICT(key) DO UPDATE SET value = excluded.value", (str(now),))
        con.commit()
        return True


def backup_database() -> Optional[Path]:
    BACKUP_DIR.mkdir(exist_ok=True)
    dst = BACKUP_DIR / time.strftime("prepclay-%Y%m%d-%H%M%S.db")
    try:
        with closing(sqlite3.connect(DB_PATH)) as src, closing(sqlite3.connect(dst)) as out:
            src.backup(out)  # consistent online copy, safe while the server is running
        os.chmod(dst, 0o600)
    except Exception as e:  # noqa: BLE001
        log.error("Database backup failed: %s", e)
        return None
    old = sorted(BACKUP_DIR.glob("prepclay-*.db"))
    for f in old[:-BACKUP_KEEP]:
        f.unlink(missing_ok=True)
    log.info("Database backed up to %s", dst.name)
    return dst


def _backup_loop() -> None:
    while True:
        time.sleep(600)
        if claim_backup(BACKUP_EVERY_HOURS * 3600):
            backup_database()


migrate_legacy_progress()


# ------------------------------------------------------------------ pages + static assets
# Only the front-end folders are exposed; server.py, data/ and .env are never served.
@app.get("/")
def index(request: Request):
    if session_user(request) is None:
        return RedirectResponse("/login.html", status_code=303)
    return FileResponse(BASE / "index.html")


@app.get("/login.html")
def login_page(request: Request):
    if session_user(request) is not None:
        return RedirectResponse("/", status_code=303)
    return FileResponse(BASE / "login.html")


app.mount("/css", StaticFiles(directory=BASE / "css"), name="css")
app.mount("/js", StaticFiles(directory=BASE / "js"), name="js")


if __name__ == "__main__":
    import uvicorn

    host = os.environ.get("HOST", "127.0.0.1")
    port = int(os.environ.get("PORT", "8000"))
    if claim_backup(600):  # on start-up, unless another instance backed up in the last 10 min
        backup_database()
    threading.Thread(target=_backup_loop, daemon=True).start()
    log.info("InterviewGym [%s] on http://%s:%d  (OTP channel: %s)", INSTANCE, host, port, OTP_CHANNEL)
    # Trust X-Forwarded-For only from the load balancer, so rate limits see the real client IP
    uvicorn.run(app, host=host, port=port, log_level="warning",
                proxy_headers=True, forwarded_allow_ips=os.environ.get("FORWARDED_ALLOW_IPS", "127.0.0.1"))
