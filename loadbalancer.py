"""InterviewGym load balancer — a small reverse proxy in front of several server.py instances.

  * Least-connections balancing (ties broken round-robin).
  * Active health checks: GET /api/health on every backend every few seconds.
  * Passive health checks: a backend that refuses a connection is taken out at once.
  * Safe failover: if a backend can't be reached, the request is retried on the next
    one (it never reached the first, so retrying can't double-apply a write).
  * Forwards the real client IP (X-Forwarded-For) so per-IP rate limits keep working.
  * GET /lb/status (localhost only) shows each backend's health and load.

Usually started for you by cluster.py. Manual use:
  PREPCLAY_BACKENDS=http://127.0.0.1:8001,http://127.0.0.1:8002 .venv/bin/python loadbalancer.py
"""
from __future__ import annotations

import asyncio
import http.cookiejar
import itertools
import logging
import os
import time
from contextlib import asynccontextmanager

import httpx
from starlette.applications import Starlette
from starlette.requests import Request
from starlette.responses import JSONResponse, Response, StreamingResponse
from starlette.routing import Route

log = logging.getLogger("prepclay.lb")
logging.basicConfig(level=logging.INFO, format="%(asctime)s %(levelname)s [lb] %(message)s")
logging.getLogger("httpx").setLevel(logging.WARNING)  # don't log every proxied/health request

HEALTH_INTERVAL = float(os.environ.get("LB_HEALTH_INTERVAL", "3"))
FAILS_TO_MARK_DOWN = 2

# Hop-by-hop headers must not be forwarded (RFC 9110 §7.6.1)
HOP = {"connection", "keep-alive", "proxy-authenticate", "proxy-authorization", "te", "trailer",
       "trailers", "transfer-encoding", "upgrade"}
REQ_DROP = HOP | {"host", "content-length", "x-forwarded-for", "x-forwarded-proto", "x-forwarded-host", "x-real-ip"}
RESP_DROP = HOP


class Backend:
    def __init__(self, url: str):
        self.url = url.rstrip("/")
        self.healthy = True
        self.active = 0      # requests in flight right now
        self.served = 0      # total requests handled
        self.fails = 0       # consecutive failed health checks
        self.last_error: str | None = None
        self.instance: str | None = None

    def snapshot(self) -> dict:
        return {"url": self.url, "instance": self.instance, "healthy": self.healthy,
                "active": self.active, "served": self.served, "last_error": self.last_error}


BACKENDS = [Backend(u.strip()) for u in
            os.environ.get("PREPCLAY_BACKENDS", "http://127.0.0.1:8001,http://127.0.0.1:8002").split(",") if u.strip()]
_rr = itertools.count()
client: httpx.AsyncClient | None = None
STARTED = time.time()


def pick(exclude: set) -> Backend | None:
    candidates = [b for b in BACKENDS if b.healthy and b not in exclude]
    if not candidates:  # everything looks down — try the rest anyway rather than fail outright
        candidates = [b for b in BACKENDS if b not in exclude]
    if not candidates:
        return None
    low = min(b.active for b in candidates)
    tied = [b for b in candidates if b.active == low]
    return tied[next(_rr) % len(tied)]


def mark_down(b: Backend, err: Exception) -> None:
    b.last_error = f"{type(err).__name__}: {err}"[:200]
    if b.healthy:
        log.warning("backend %s marked DOWN (%s)", b.url, b.last_error)
    b.healthy = False


async def check(b: Backend) -> None:
    try:
        r = await client.get(b.url + "/api/health", timeout=2.0)
        ok = r.status_code == 200
        if ok:
            b.instance = r.json().get("instance")
        else:
            b.last_error = f"health returned {r.status_code}"
    except (httpx.HTTPError, ValueError) as e:
        ok = False
        b.last_error = f"{type(e).__name__}: {e}"[:200]
    if ok:
        if not b.healthy:
            log.info("backend %s is back UP", b.url)
        b.healthy, b.fails = True, 0
    else:
        b.fails += 1
        if b.healthy and b.fails >= FAILS_TO_MARK_DOWN:
            log.warning("backend %s marked DOWN after %d failed checks (%s)", b.url, b.fails, b.last_error)
            b.healthy = False


async def health_loop() -> None:
    while True:
        await asyncio.gather(*(check(b) for b in BACKENDS))
        await asyncio.sleep(HEALTH_INTERVAL)


async def status(request: Request) -> Response:
    if request.client is None or request.client.host not in ("127.0.0.1", "::1"):
        return JSONResponse({"error": "not found"}, status_code=404)
    return JSONResponse({"uptime": round(time.time() - STARTED), "strategy": "least-connections",
                         "backends": [b.snapshot() for b in BACKENDS]})


async def proxy(request: Request) -> Response:
    body = await request.body()
    headers = [(k, v) for k, v in request.headers.items() if k.lower() not in REQ_DROP]
    client_ip = request.client.host if request.client else "unknown"
    headers += [("x-forwarded-for", client_ip), ("x-forwarded-proto", request.url.scheme),
                ("x-forwarded-host", request.headers.get("host", ""))]
    target = request.url.path + (f"?{request.url.query}" if request.url.query else "")

    tried: set = set()
    while True:
        b = pick(tried)
        if b is None:
            return JSONResponse({"error": "No InterviewGym instance is available right now. Please retry in a moment."},
                                status_code=503)
        tried.add(b)
        b.active += 1
        try:
            upstream = await client.send(
                client.build_request(request.method, b.url + target, headers=headers, content=body), stream=True)
        except (httpx.ConnectError, httpx.ConnectTimeout) as e:
            b.active -= 1
            mark_down(b, e)
            continue  # the request never reached this backend, so retrying elsewhere is safe
        except httpx.HTTPError as e:
            b.active -= 1
            mark_down(b, e)
            # It may have been processed — don't replay a possibly non-idempotent request.
            return JSONResponse({"error": "Upstream error, please retry."}, status_code=502)
        b.served += 1
        if len(client.cookies.jar):  # defence in depth: never let a stored cookie leak to another user
            client.cookies.clear()

        async def relay(up=upstream, backend=b):
            try:
                async for chunk in up.aiter_raw():
                    yield chunk
            finally:
                await up.aclose()
                backend.active -= 1

        resp = StreamingResponse(relay(), status_code=upstream.status_code)
        resp.raw_headers = [(k.encode("latin-1"), v.encode("latin-1"))
                            for k, v in upstream.headers.multi_items() if k.lower() not in RESP_DROP]
        return resp


@asynccontextmanager
async def lifespan(_app):
    global client
    # SECURITY: the proxy must never keep cookies. httpx clients have a cookie jar by default,
    # which would store one user's session cookie from Set-Cookie and attach it to every
    # other visitor's requests. This policy refuses to store any cookie; each browser's own
    # Cookie header is forwarded untouched instead.
    no_cookies = httpx.Cookies(http.cookiejar.CookieJar(policy=http.cookiejar.DefaultCookiePolicy(allowed_domains=[])))
    client = httpx.AsyncClient(timeout=httpx.Timeout(60.0, connect=2.0), follow_redirects=False, cookies=no_cookies,
                               limits=httpx.Limits(max_connections=500, max_keepalive_connections=100))
    task = asyncio.create_task(health_loop())
    log.info("balancing across %d backend(s): %s", len(BACKENDS), ", ".join(b.url for b in BACKENDS))
    try:
        yield
    finally:
        task.cancel()
        await client.aclose()


METHODS = ["GET", "POST", "PUT", "PATCH", "DELETE", "HEAD", "OPTIONS"]
app = Starlette(routes=[Route("/lb/status", status, methods=["GET"]),
                        Route("/{path:path}", proxy, methods=METHODS)], lifespan=lifespan)


if __name__ == "__main__":
    import uvicorn

    host = os.environ.get("LB_HOST", "127.0.0.1")
    port = int(os.environ.get("LB_PORT", "8000"))
    log.info("InterviewGym load balancer on http://%s:%d", host, port)
    uvicorn.run(app, host=host, port=port, log_level="warning", proxy_headers=False)
