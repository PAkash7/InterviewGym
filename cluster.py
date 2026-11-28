"""Run InterviewGym as a small cluster: N app instances behind the load balancer.

  .venv/bin/python cluster.py          # 3 instances (default)
  .venv/bin/python cluster.py 4        # 4 instances

Instances listen on 127.0.0.1:8001..800N, the load balancer on http://127.0.0.1:8000.
All instances share data/prepclay.db (SQLite in WAL mode), so sessions, OTPs, progress
and rate limits are the same whichever instance serves a request. If an instance dies,
the balancer routes around it and this supervisor restarts it. Ctrl+C stops everything.
"""
from __future__ import annotations

import os
import signal
import subprocess
import sys
import time
import urllib.request
from pathlib import Path

BASE = Path(__file__).resolve().parent
PY = sys.executable
N = int(sys.argv[1]) if len(sys.argv) > 1 else int(os.environ.get("INSTANCES", "3"))
BASE_PORT = int(os.environ.get("BACKEND_BASE_PORT", "8001"))
LB_PORT = int(os.environ.get("LB_PORT", "8000"))
HOST = "127.0.0.1"


def log(msg: str) -> None:
    print(time.strftime("%H:%M:%S"), "[cluster]", msg, flush=True)


def start_instance(i: int) -> subprocess.Popen:
    env = {**os.environ, "PORT": str(BASE_PORT + i), "HOST": HOST, "PREPCLAY_INSTANCE": f"app-{i + 1}"}
    return subprocess.Popen([PY, str(BASE / "server.py")], cwd=BASE, env=env)


def healthy(port: int) -> bool:
    try:
        with urllib.request.urlopen(f"http://{HOST}:{port}/api/health", timeout=1) as r:
            return r.status == 200
    except OSError:
        return False


def main() -> None:
    if N < 1:
        sys.exit("Need at least 1 instance")
    procs: dict[int, subprocess.Popen] = {}
    lb: subprocess.Popen | None = None
    stopping = False

    def stop(*_):
        nonlocal stopping
        stopping = True

    signal.signal(signal.SIGINT, stop)
    signal.signal(signal.SIGTERM, stop)

    # Start the first instance alone so it creates the schema / runs migrations, then the rest.
    procs[0] = start_instance(0)
    for _ in range(100):
        if healthy(BASE_PORT) or procs[0].poll() is not None:
            break
        time.sleep(0.1)
    for i in range(1, N):
        procs[i] = start_instance(i)
    for i in range(N):
        for _ in range(100):
            if healthy(BASE_PORT + i):
                break
            time.sleep(0.1)
        log(f"app-{i + 1} on http://{HOST}:{BASE_PORT + i} — {'healthy' if healthy(BASE_PORT + i) else 'NOT healthy yet'}")

    backends = ",".join(f"http://{HOST}:{BASE_PORT + i}" for i in range(N))
    lb = subprocess.Popen([PY, str(BASE / "loadbalancer.py")], cwd=BASE,
                          env={**os.environ, "PREPCLAY_BACKENDS": backends, "LB_PORT": str(LB_PORT)})
    log(f"load balancer on http://{HOST}:{LB_PORT}  →  {N} instance(s).  Ctrl+C to stop.")

    try:
        while not stopping:
            time.sleep(1)
            for i, p in list(procs.items()):
                if p.poll() is not None and not stopping:
                    log(f"app-{i + 1} exited (code {p.returncode}) — restarting")
                    procs[i] = start_instance(i)
            if lb.poll() is not None and not stopping:
                log(f"load balancer exited (code {lb.returncode}) — restarting")
                lb = subprocess.Popen([PY, str(BASE / "loadbalancer.py")], cwd=BASE,
                                      env={**os.environ, "PREPCLAY_BACKENDS": backends, "LB_PORT": str(LB_PORT)})
    finally:
        log("stopping…")
        for p in [lb, *procs.values()]:
            if p and p.poll() is None:
                p.terminate()
        deadline = time.time() + 8
        for p in [lb, *procs.values()]:
            if p:
                try:
                    p.wait(timeout=max(0.1, deadline - time.time()))
                except subprocess.TimeoutExpired:
                    p.kill()
        log("stopped")


if __name__ == "__main__":
    main()
