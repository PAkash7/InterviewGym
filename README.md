<div align="center">

<img src="docs/assets/logo.svg" width="104" alt="InterviewGym logo" />

# InterviewGym

**A daily interview-prep gym for software engineers.** 303 questions across DSA, ML, AI, Git, Docker, backend, CI/CD, system design, databases and DevOps, with an in-browser Python judge that grades correctness **and** time complexity, a GitHub-style streak heatmap, and level-unlock certificates. Built with a soft clay-style UI.

[![GitHub stars](https://img.shields.io/github/stars/PAkash7/InterviewGym?style=for-the-badge&logo=github&color=7c6cf2&labelColor=2a2c45)](https://github.com/PAkash7/InterviewGym/stargazers)
[![GitHub forks](https://img.shields.io/github/forks/PAkash7/InterviewGym?style=for-the-badge&logo=github&color=7c6cf2&labelColor=2a2c45)](https://github.com/PAkash7/InterviewGym/network/members)
[![Follow @PAkash7](https://img.shields.io/github/followers/PAkash7?label=Follow%20%40PAkash7&style=for-the-badge&logo=github&color=2fb47c&labelColor=2a2c45)](https://github.com/PAkash7)

![Python](https://img.shields.io/badge/Python-3.12+-3776AB?style=flat-square&logo=python&logoColor=white)
![FastAPI](https://img.shields.io/badge/FastAPI-0.115-009688?style=flat-square&logo=fastapi&logoColor=white)
![SQLite](https://img.shields.io/badge/SQLite-WAL-003B57?style=flat-square&logo=sqlite&logoColor=white)
![Pyodide](https://img.shields.io/badge/Pyodide-0.26-654FF0?style=flat-square&logo=webassembly&logoColor=white)
![JavaScript](https://img.shields.io/badge/Vanilla_JS-no_build_step-F7DF1E?style=flat-square&logo=javascript&logoColor=black)
[![Last commit](https://img.shields.io/github/last-commit/PAkash7/InterviewGym?style=flat-square&color=7c6cf2)](https://github.com/PAkash7/InterviewGym/commits)
[![Issues](https://img.shields.io/github/issues/PAkash7/InterviewGym?style=flat-square&color=7c6cf2)](https://github.com/PAkash7/InterviewGym/issues)
[![PRs welcome](https://img.shields.io/badge/PRs-welcome-2fb47c?style=flat-square)](#-contributing)
[![License: MIT](https://img.shields.io/badge/License-MIT-7c6cf2?style=flat-square)](LICENSE)

[Features](#-features) · [Screenshots](#-screenshots) · [Quick start](#-quick-start) · [How the judge works](#-how-the-judge-works) · [Architecture](#%EF%B8%8F-architecture--load-balancer) · [Data model](#%EF%B8%8F-data-model) · [Contributing](#-contributing)

<img src="docs/screenshots/dashboard.png" alt="InterviewGym dashboard with streak heatmap, stats and certificates" width="92%" />

<sub>⭐ <b>If InterviewGym helps you prepare, please star the repo.</b> It helps other learners find it.</sub>

</div>

---

## ✨ Features

| Feature | What you get |
|---|---|
| 🧩 **303 questions, 10 categories** | DSA in Python (15 chapters), Machine Learning, AI & LLMs, Git, Docker, Backend, CI/CD, System Design, Databases & SQL, DevOps |
| 🧑‍💻 **3 question types** | 73 coding problems (Python), 8 SQL problems (SQLite), 222 MCQs: interview concepts and "what does this print?" |
| ⏱️ **Complexity-aware judge** | Visible and hidden random tests give an **accuracy** score, then your code is timed on growing inputs to estimate its **time complexity** against a target (for example, O(n²) is flagged when the target is O(n)) |
| 🔐 **Level path with locks** | In every chapter: Easy, then Mid-level, then Advanced. Finishing a level unlocks the next one |
| 🎓 **Certificates** | A celebratory certificate pops up for each completed level (72 to collect). Just for fun, not an official credential |
| 🔥 **Streak heatmap** | A GitHub-style contribution grid, daily goal ring, current and longest streak, accuracy |
| 👤 **Accounts and OTP** | Each user has their own account, with password plus a one-time email code on every sign-in; progress is fully isolated between users |
| 🛡️ **Data you don't lose** | Append-only answer history, snapshots before every reset or import, automatic database backups, a retrying save queue |
| ⚖️ **Load balancer** | Several app instances behind a least-connections proxy with health checks, failover and automatic restarts |
| 🌗 **Clay UI** | Light and dark themes, responsive down to phone width, keyboard shortcuts |

## 📸 Screenshots

<table>
  <tr>
    <td width="50%"><img src="docs/screenshots/coding-checker.png" alt="Coding judge with accuracy and complexity verdict" /><br/><sub><b>Coding judge:</b> 28/28 tests, measured O(n), optimal ★</sub></td>
    <td width="50%"><img src="docs/screenshots/certificate.png" alt="Level certificate popup" /><br/><sub><b>Level certificate:</b> unlocks the next level</sub></td>
  </tr>
  <tr>
    <td><img src="docs/screenshots/chapters.png" alt="DSA chapters with Easy, Mid-level and Advanced locks" /><br/><sub><b>DSA chapters:</b> per-level progress and locks</sub></td>
    <td><img src="docs/screenshots/dashboard-dark.png" alt="Dark mode dashboard" /><br/><sub><b>Dark mode</b></sub></td>
  </tr>
  <tr>
    <td><img src="docs/screenshots/login-otp.png" alt="Sign-in with one-time code" /><br/><sub><b>Sign-in:</b> password + 6-digit email code</sub></td>
    <td align="center"><img src="docs/screenshots/mobile.png" alt="Mobile layout" width="46%" /><br/><sub><b>Works on phones</b></sub></td>
  </tr>
</table>

## 🚀 Quick start

**Requirements:** Python 3.10+ and a modern browser. The Python judge runs *in the browser* (Pyodide, about 10 MB, downloaded once and cached).

```bash
git clone https://github.com/PAkash7/InterviewGym.git
cd InterviewGym
python3 -m venv .venv && .venv/bin/pip install -r requirements.txt

.venv/bin/python cluster.py      # 3 app instances behind the load balancer (recommended)
# or
.venv/bin/python server.py       # a single instance

# open http://localhost:8000 and create an account
```

Out of the box, sign-in codes run in **dev mode**: the code is shown on the login page. To email real codes, see [Configuration](#%EF%B8%8F-configuration).

## 🧠 How the judge works

```mermaid
flowchart LR
    E[Your code] --> W["Web Worker<br/>Pyodide (Python 3.12)"]
    W --> T["Visible + 25 random hidden tests<br/>vs. reference solution"]
    T -->|all pass| C["Time on n, 2n, 4n, 8n …<br/>fit slope of log(time) vs log(n)"]
    T -->|some fail| V1["Wrong Answer / Runtime Error<br/>accuracy %, failing input, error line"]
    C --> V2["Measured O(…) vs target<br/>★ optimal or ‘correct but not optimal’"]
```

- **Accuracy:** passed / total over the visible examples and random hidden tests, generated per problem and compared with a reference solution (custom checkers handle "any valid answer" problems).
- **Time complexity:** a growth exponent around 0 means O(1) or O(log n), around 1 means O(n) or O(n log n), around 2 means O(n²). A static scan adds loop-nesting depth, recursion and sorting hints.
- **Safety:** your code runs in a Web Worker. Infinite loops hit a time limit and the worker restarts.
- **LeetCode style:** write either a function or `class Solution`. `ListNode` and `TreeNode` are provided for linked-list and tree problems.
- **SQL:** your query runs against several hidden datasets, and you see `EXPLAIN QUERY PLAN`.

## 🏗️ Architecture & load balancer

`cluster.py` starts several copies of the app server and puts `loadbalancer.py` in front of them on port 8000:

```bash
.venv/bin/python cluster.py        # 3 instances on :8001-:8003, load balancer on :8000
.venv/bin/python cluster.py 5      # 5 instances
curl http://127.0.0.1:8000/lb/status   # health + load of each instance (localhost only)
```

```mermaid
flowchart LR
    B1[Browser] --> LB
    B2[Browser] --> LB
    subgraph host[" "]
      LB["loadbalancer.py :8000<br/>least-connections<br/>health checks + failover"]
      LB --> A1["server.py app-1 :8001"]
      LB --> A2["server.py app-2 :8002"]
      LB --> A3["server.py app-3 :8003"]
      A1 & A2 & A3 --> DB[("data/prepclay.db<br/>SQLite WAL")]
      SUP["cluster.py<br/>supervisor"] -.->|starts and restarts| A1 & A2 & A3 & LB
    end
    A1 & A2 & A3 -.->|OTP email| SMTP[(SMTP)]
```

| Feature | How it works |
|---|---|
| **Balancing** | Each request goes to the instance with the fewest requests in flight (ties go round-robin). |
| **Health checks** | `GET /api/health` on every instance every 3 s (`LB_HEALTH_INTERVAL`). An instance is taken out after 2 failed checks, or immediately if it refuses a connection, and put back once it answers again. |
| **Failover** | If an instance can't be reached, the request is retried on the next one. It never reached the first instance, so even a POST can't be applied twice. A request that fails *after* reaching an instance is not replayed (502). |
| **Self-healing** | `cluster.py` restarts any instance or load balancer that exits. In testing, a killed instance was back in rotation in about 3 s and no request failed meanwhile. |
| **Stateless instances** | Sessions, OTP codes, progress and rate limits all live in the shared database, so any instance can serve any request and no sticky sessions are needed. |
| **Real client IP** | The load balancer replaces `X-Forwarded-For` with the real client address, and the app trusts that header only from `127.0.0.1` (`FORWARDED_ALLOW_IPS`). Per-IP rate limits still work, and clients can't spoof their IP. |
| **No shared cookies** | The proxy never stores cookies; each browser's own cookie is passed through untouched. |
| **One backup at a time** | Instances claim the backup slot in the database, so only one of them takes each scheduled backup. |

Every response carries an `X-PrepClay-Instance` header (`app-1`, `app-2`, …) showing which instance served it.

**Limits.** All instances share one SQLite file on one machine. That is fine for this app's small writes, but SQLite allows one writer at a time and can't be shared across servers. To scale across machines, move to PostgreSQL and run a production proxy such as nginx or HAProxy (with TLS) in place of `loadbalancer.py`.

## 🗄️ Data model

Everything lives in the SQLite database `data/prepclay.db`, which is written with WAL mode and `synchronous=FULL`.

| Table | What it holds | How it is written |
|---|---|---|
| `submissions` | every answer you submit (question, right/wrong, optimal, time, day) | **append-only**: rows are only ever added |
| `certificates` | earned level certificates | insert-once (duplicates ignored) |
| `drafts` | your saved code per question | one row per question, updated in place |
| `settings` | daily goal, theme, filters | merged field by field |
| `snapshots` | full copy of your progress | taken automatically **before every reset, import and restore** |

Solved questions, streaks, the heatmap and accuracy are all *computed* from `submissions`, so they can't drift out of sync. The browser never uploads its whole state, which means an old tab or a second device can't overwrite newer progress. Answers go through a retrying outbox kept in the browser, so they are delivered even if the network drops or the tab closes mid-save.

- **Reset** keeps a snapshot first. **↺ Restore** on the dashboard merges the latest snapshot back.
- **Import** merges an export file into your account and never deletes anything.
- **Automatic backups:** a consistent copy of the whole database goes to `data/backups/` when the server starts and every 6 hours. The last 14 are kept (`BACKUP_EVERY_HOURS`, `BACKUP_KEEP` in `.env`). To roll back, stop the server and copy a backup over `data/prepclay.db`.

**1. Server database: `data/prepclay.db`.** Accounts, sign-in and all progress.

```mermaid
erDiagram
    users ||--o{ sessions : "signs in with"
    users ||--o{ otps : "is sent"
    users ||--o{ submissions : "answers"
    users ||--o{ certificates : "earns"
    users ||--o{ drafts : "saves code in"
    users ||--o| settings : "has"
    users ||--o{ snapshots : "is backed up in"
    users ||--o| progress : "had (legacy v1)"

    users {
        int id PK
        text username UK "lower-case, 3-32 chars"
        text email UK "where OTP codes are sent"
        text phone "optional, only for OTP_CHANNEL=sms"
        text pw_hash "scrypt with per-user salt"
        int verified "1 after the first OTP"
        int failed "wrong passwords in a row"
        real locked_until "lockout after 5 failures"
        real created
    }
    sessions {
        text token_hash PK "sha256 of the cookie token"
        int user_id FK
        real expires "at most 12 h"
    }
    otps {
        text id PK "challenge id"
        int user_id FK
        text code_hash "HMAC of the 6-digit code"
        real expires "5 minutes"
        int attempts "max 5"
        int sends "max 5"
        real last_sent "30 s resend cooldown"
    }
    submissions {
        int id PK
        int user_id FK
        text question_id "logical FK to the question bank"
        int correct "1 or 0"
        int optimal "met the target complexity"
        int ms "time spent"
        text day "YYYY-MM-DD in the user's timezone"
        real created
    }
    certificates {
        int user_id PK,FK
        text group_key PK "category/chapter, e.g. dsa/trees"
        text level PK "Easy, Medium or Hard"
        text day
        real created
    }
    drafts {
        int user_id PK,FK
        text question_id PK
        text code "max 100 KB"
        real updated
    }
    settings {
        int user_id PK,FK
        text data "JSON: goal, theme, filters"
        real updated
    }
    snapshots {
        int id PK
        int user_id FK
        text reason "before-reset, before-import, before-restore"
        text data "JSON copy of the whole progress"
        real created
    }
    progress {
        int user_id PK,FK
        text data "v1 JSON blob, kept read-only after migration"
        real updated
    }
    rate_hits {
        text key "bucket:client-ip, e.g. login:1.2.3.4"
        real ts
    }
    meta {
        text key PK "progress_v2, last_backup"
        text value
    }
```

`rate_hits` and `meta` are not tied to a user. Deleting a user removes all their rows (`ON DELETE CASCADE`). Solved questions, streaks, the heatmap and accuracy are not stored: they are computed from `submissions` by `GET /api/state`.

<details>
<summary><b>🧩 Question bank (in-browser static data)</b></summary>
<br/>

**2. Question bank: `js/questions.js`, `js/dsa-chapters.js`, `js/more-questions.js`.** This is static data loaded in the browser. The dashed links show how the server tables refer to it.

```mermaid
erDiagram
    CATEGORY ||--o{ CHAPTER : "has (DSA only)"
    CATEGORY ||--|{ QUESTION : contains
    CHAPTER |o--o{ QUESTION : groups
    QUESTION ||--o| MCQ_DETAIL : "type = mcq"
    QUESTION ||--o| CODING_DETAIL : "type = code"
    QUESTION ||--o| SQL_DETAIL : "type = sql"
    CODING_DETAIL ||--o| COMPLEXITY_TARGET : "graded against"
    CODING_DETAIL ||--|{ EXAMPLE : "visible tests"
    SQL_DETAIL ||--|{ PRACTICE_DATASET : "graded on"
    QUESTION ||..o{ SUBMISSION_ROW : "question_id (server)"
    QUESTION ||..o{ DRAFT_ROW : "question_id (server)"
    CHAPTER ||..o{ CERTIFICATE_ROW : "group_key (server)"

    CATEGORY {
        string id PK "dsa, ml, ai, git, docker, backend, cicd, design, db, devops"
        string name
        string icon
        string color
    }
    CHAPTER {
        string id PK "arrays, trees, dp, ... (15)"
        string category_id FK
        string name
    }
    QUESTION {
        string id PK "e.g. dsa-two-sum, git-mcq-3"
        string cat FK
        string topic FK "DSA chapter"
        string type "mcq, code or sql"
        string diff "Easy, Medium (Mid-level) or Hard (Advanced)"
        string title
        string_list tags
    }
    MCQ_DETAIL {
        html q
        string_list options
        int answer "index of the correct option"
        string explain
        string code "optional snippet"
    }
    CODING_DETAIL {
        string fn "function or Solution method"
        python starter
        python solution "reference answer"
        python gen "random input generator"
        python check "optional custom checker"
        string compare "exact, unordered, nested_unordered or float"
        string_list argtypes "list, lists or tree to ListNode or TreeNode"
        int hidden "number of random hidden tests"
    }
    COMPLEXITY_TARGET {
        string expected "e.g. O(n log n)"
        string space "e.g. O(1)"
        float slope "allowed growth exponent"
        int start
        int max
        bool timed
    }
    EXAMPLE {
        json args
    }
    SQL_DETAIL {
        sql solution "reference query"
        bool ordered "row order matters"
    }
    PRACTICE_DATASET {
        sql setup "CREATE TABLE plus INSERTs"
    }
```

</details>

<details>
<summary><b>🧪 SQL practice datasets</b></summary>
<br/>

**3. SQL practice datasets.** These are the in-memory SQLite databases your queries run against in the SQL questions. Each question runs on several hidden copies with different rows.

```mermaid
erDiagram
    departments ||--o{ employees : employs
    customers ||--o{ orders : places

    departments {
        int id PK
        text name
    }
    employees {
        int id PK
        text name
        int salary
        int dept_id FK
    }
    customers {
        int id PK
        text name
        text city
    }
    orders {
        int id PK
        int customer_id FK
        real amount
        text order_date "YYYY-MM-DD"
    }
    practice_users {
        int id PK
        text email "may repeat, used by Duplicate Emails"
    }
```

| Dataset | Used by |
|---|---|
| `departments` + `employees` | Second Highest Salary, Average Salary by Department, Top Earner(s) per Department |
| `customers` + `orders` | Customers Who Never Ordered, Daily Revenue Running Total, Total Spend per Customer, Each Customer's First Order |
| `users (id, email)` (shown above as `practice_users`, separate from the real accounts table) | Duplicate Emails |

</details>

<details>
<summary><b>💾 Browser storage</b></summary>
<br/>

**4. Browser storage (per device).**

| Key | Contents |
|---|---|
| `prepclay.outbox.<username>` | Answers and certificates waiting to be sent to the server (the retry queue) |
| `prepclay.theme` | Last theme, so the login page matches before you sign in |

</details>

## 🔐 Accounts & security

- **Every user has their own account:** username, password, and email. Passwords are stored as salted scrypt hashes, and each email can belong to only one account.
- **Every sign-in needs an emailed one-time code (OTP)** after the password. You can sign in with either your username or your email. Codes are 6 digits, valid for 5 minutes, and single-use. After 5 wrong codes you have to sign in again. Resending has a 30 s cooldown and a cap of 5 sends.
- **Sessions:** an HttpOnly, SameSite=Strict cookie that ends when the browser closes (and after 12 h at most), so each new visit asks for password + code again.
- **Isolation:** progress is saved on the server in `data/prepclay.db`. Every progress endpoint (`/api/state`, `/api/submissions`, …) only ever uses the user id from the session; there is no user id in any URL or request body, so one account cannot read or change another's data.
- **Brute-force protection:** 5 wrong passwords lock the account for 15 minutes, and login, register and code requests are rate-limited per IP.

## ⚙️ Configuration

Edit `.env` (copy it from `.env.example` if it doesn't exist) and fill in the SMTP settings. With Gmail:

1. Turn on 2-Step Verification for the Google account.
2. Create an App Password at https://myaccount.google.com/apppasswords.
3. Set `SMTP_USER=you@gmail.com` and `SMTP_PASS=<the 16-character app password>`. Your normal Gmail password will not work.

```
OTP_CHANNEL=email
SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_USER=you@gmail.com
SMTP_PASS=abcdabcdabcdabcd
```

Until `SMTP_USER` and `SMTP_PASS` are set, the app runs in **dev mode**: the code is shown on the login page and printed in the terminal. Other providers work too (Outlook `smtp.office365.com:587`, Brevo, SendGrid, Mailgun SMTP, or port 465 for SSL). Setting `OTP_CHANNEL=sms` with Twilio credentials still works if you ever want SMS.

Restart the server after editing `.env`. Before exposing the app beyond your own machine, serve it over HTTPS and set `COOKIE_SECURE=1`.

<details>
<summary><b>All <code>.env</code> options</b></summary>
<br/>

| Variable | Default | Purpose |
|---|---|---|
| `OTP_CHANNEL` | `email` | `email`, `console` (dev) or `sms` (Twilio) |
| `SMTP_HOST` / `SMTP_PORT` / `SMTP_USER` / `SMTP_PASS` / `SMTP_FROM` | Gmail defaults | Email delivery for codes |
| `COOKIE_SECURE` | `0` | Set to `1` behind HTTPS |
| `SESSION_HOURS` | `12` | Maximum session length |
| `BACKUP_EVERY_HOURS` / `BACKUP_KEEP` | `6` / `14` | Automatic database backups |
| `INSTANCES` | `3` | Default instance count for `cluster.py` |
| `LB_PORT` / `BACKEND_BASE_PORT` | `8000` / `8001` | Load balancer and instance ports |
| `LB_HEALTH_INTERVAL` | `3` | Seconds between health checks |
| `FORWARDED_ALLOW_IPS` | `127.0.0.1` | Which proxy the app trusts for `X-Forwarded-For` |

</details>

## 📁 Project structure

```text
InterviewGym/
├── server.py            # FastAPI backend: accounts, OTP, sessions, progress API, backups
├── loadbalancer.py      # least-connections reverse proxy, health checks, failover
├── cluster.py           # starts and supervises N app instances plus the load balancer
├── index.html           # app shell (dashboard, practice, question pages)
├── login.html           # sign-in, sign-up, one-time code
├── css/style.css        # clay design system, light and dark
├── js/
│   ├── app.js           # UI, routing, heatmap, locks, certificates, save queue
│   ├── runner.js        # Pyodide worker + Python grading harness
│   ├── auth.js          # login and OTP flow
│   ├── questions.js     # question bank: categories, MCQs, coding, SQL
│   ├── dsa-chapters.js  # 15 DSA chapters and chapter questions
│   └── more-questions.js
├── docs/                # logo and screenshots
├── data/                # SQLite database and backups (git-ignored)
└── requirements.txt
```

## 🧩 Adding questions

<details>
<summary><b>Question format</b></summary>
<br/>

Questions live in `js/questions.js`; DSA chapters and the chapter questions live in `js/dsa-chapters.js`.

```js
// MCQ: M(category, difficulty, title, questionHTML, options, answerIndex, explanation, optionalCode)
M('git', 'Easy', 'Title', 'Question?', ['A', 'B', 'C', 'D'], 1, 'Why B is right.');

// Coding question
C({
  id: 'dsa-my-problem', cat: 'dsa', diff: 'Medium', title: '…', tags: ['LeetCode'],
  fn: 'func_name',                 // a function, or a method on class Solution
  prompt: '<p>…</p>', starter: '…', solution: '…reference…',
  gen: 'def gen(n, rnd):\n    return [args...]',  // random inputs of size n
  examples: [[arg1, arg2]],
  compare: 'exact' | 'unordered' | 'nested_unordered' | 'float',  // or check: 'def check(args, expected, got): ...'
  complexity: { expected: 'O(n)', space: 'O(1)', slope: 1, start: 256, max: 1 << 16 },
  // optional: topic: 'trees' (DSA chapter id from js/dsa-chapters.js)
  //           argtypes: ['list' | 'lists' | 'tree' | null, ...], rettype: 'list' | 'tree'  → ListNode/TreeNode conversion
  //           inplace: 0  → grade the mutated argument instead of the return value
  //           complexity.timed: false  → show the target but skip timing (exponential-output problems)
});
```

Avoid backslashes inside the Python strings (they sit in JS template literals).

</details>

## 🛣️ Roadmap

- [x] Complexity-aware Python judge (in the browser)
- [x] Accounts, OTP sign-in, per-user isolation
- [x] Level locks and certificates
- [x] Append-only storage, snapshots, automatic backups
- [x] Load balancer with health checks and failover
- [ ] Real email delivery for OTP codes in production (SMTP setup)
- [ ] PostgreSQL option for multi-server deployments
- [ ] More SQL and system-design practice problems
- [ ] Docker image and one-click deploy

## 🤝 Contributing

Contributions are very welcome, whether new questions, bug fixes or UI polish.

1. Fork the repo and create a branch: `git checkout -b feat/my-change`
2. Run the app locally (see [Quick start](#-quick-start)) and test your change
3. For new coding questions, make sure the reference solution passes its own hidden tests and the complexity check
4. Open a pull request describing what you changed and why

Found a bug or have an idea? [Open an issue](https://github.com/PAkash7/InterviewGym/issues).

## ⭐ Support the project

If InterviewGym helps your interview prep:

- **Star** this repository: it's the easiest way to support it and helps others discover it.
- **Follow [@PAkash7](https://github.com/PAkash7)** for more projects.
- **Share** it with friends preparing for interviews.

<a href="https://star-history.com/#PAkash7/InterviewGym&Date">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="https://api.star-history.com/svg?repos=PAkash7/InterviewGym&type=Date&theme=dark" />
    <img alt="Star history chart" src="https://api.star-history.com/svg?repos=PAkash7/InterviewGym&type=Date" width="70%" />
  </picture>
</a>

## 📄 License

This project is licensed under the [MIT License](LICENSE). You're free to use, modify and share it; just keep the copyright notice.

---

<div align="center">

Built by **[@PAkash7](https://github.com/PAkash7)**

<a href="https://github.com/PAkash7/InterviewGym"><img src="https://img.shields.io/badge/⭐_Star_InterviewGym-7c6cf2?style=for-the-badge&logo=github&logoColor=white" alt="Star InterviewGym on GitHub" /></a>
<a href="https://github.com/PAkash7"><img src="https://img.shields.io/badge/Follow_@PAkash7-2a2c45?style=for-the-badge&logo=github&logoColor=white" alt="Follow PAkash7 on GitHub" /></a>

</div>
