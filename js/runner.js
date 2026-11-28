/* InterviewGym — in-browser Python runner (Pyodide in a Web Worker) + checker harness */
(function () {
  'use strict';

  const PYODIDE_URL = 'https://cdn.jsdelivr.net/pyodide/v0.26.4/full/';

  // Worker source is inlined (Blob URL) so the app also works when opened via file://
  const WORKER_SRC = `
let pyodide = null;
let bootP = null;
let sqlLoaded = false;
async function boot(harness) {
  importScripts('${PYODIDE_URL}pyodide.js');
  pyodide = await loadPyodide({ indexURL: '${PYODIDE_URL}' });
  pyodide.runPython(harness);
}
self.onmessage = async (e) => {
  const { id, kind, payload } = e.data;
  try {
    if (kind === 'init') {
      bootP = bootP || boot(payload);
      await bootP;
      self.postMessage({ id, ok: true });
      return;
    }
    await bootP;
    if (kind === 'sql' && !sqlLoaded) { await pyodide.loadPackage('sqlite3'); sqlLoaded = true; }
    const dispatch = pyodide.globals.get('dispatch');
    const out = dispatch(kind, JSON.stringify(payload));
    dispatch.destroy();
    self.postMessage({ id, ok: true, result: JSON.parse(out) });
  } catch (err) {
    self.postMessage({ id, ok: false, error: String((err && err.message) || err) });
  }
};`;

  // Python side: runs tests against a reference solution, measures growth rate, runs SQL.
  const HARNESS = String.raw`
import json, sys, io, time, copy, random, math, ast, traceback, contextlib

PRELUDE = (
    "from typing import *\n"
    "import collections, heapq, bisect, math, itertools, functools, re, string\n"
    "from collections import deque, Counter, defaultdict, OrderedDict\n"
    "from functools import lru_cache, cache\n"
)

from collections import deque as _deque

class ListNode:
    def __init__(self, val=0, next=None):
        self.val = val
        self.next = next
    def __repr__(self):
        return "ListNode(%r)" % (self.val,)

class TreeNode:
    def __init__(self, val=0, left=None, right=None):
        self.val = val
        self.left = left
        self.right = right
    def __repr__(self):
        return "TreeNode(%r)" % (self.val,)

def _ns():
    ns = {"__name__": "__main__", "ListNode": ListNode, "TreeNode": TreeNode}
    exec(PRELUDE, ns)
    return ns

def _to_ll(xs):
    head = None
    for v in reversed(xs):
        head = ListNode(v, head)
    return head

def _from_ll(node):
    out = []
    while node is not None:
        out.append(node.val)
        node = node.next
        if len(out) > 2000000:
            raise ValueError("returned linked list has a cycle")
    return out

def _to_tree(vals):
    if not vals or vals[0] is None:
        return None
    root = TreeNode(vals[0])
    q = _deque([root])
    i = 1
    while q and i < len(vals):
        node = q.popleft()
        if i < len(vals) and vals[i] is not None:
            node.left = TreeNode(vals[i])
            q.append(node.left)
        i += 1
        if i < len(vals) and vals[i] is not None:
            node.right = TreeNode(vals[i])
            q.append(node.right)
        i += 1
    return root

def _from_tree(root):
    out = []
    q = _deque([root])
    while q:
        n = q.popleft()
        if n is None:
            out.append(None)
            continue
        out.append(n.val)
        q.append(n.left)
        q.append(n.right)
    while out and out[-1] is None:
        out.pop()
    return out

def _conv(a, t):
    if t == "list":
        return _to_ll(a)
    if t == "lists":
        return [_to_ll(x) for x in a]
    if t == "tree":
        return _to_tree(a)
    return a

def _prep(args, types):
    types = types or []
    return [_conv(a, types[i] if i < len(types) else None) for i, a in enumerate(args)]

def _unwrap(r, rtype):
    if rtype == "list":
        return _from_ll(r)
    if rtype == "tree":
        return _from_tree(r)
    return r

def _call(fn, args, job):
    a = _prep(copy.deepcopy(args), job.get("argtypes"))
    r = fn(*a)
    if job.get("inplace") is not None:
        r = a[job["inplace"]]
    return _unwrap(r, job.get("rettype"))

def _err(e):
    line = None
    for fr in traceback.extract_tb(e.__traceback__):
        if fr.filename == "solution.py":
            line = fr.lineno
    if isinstance(e, SyntaxError) and getattr(e, "filename", None) == "solution.py":
        line = e.lineno
        msg = e.msg or str(e)
    else:
        msg = str(e)
    return {"type": type(e).__name__, "message": type(e).__name__ + ": " + msg, "line": line}

def _resolve(ns, fn):
    f = ns.get(fn)
    if callable(f) and not isinstance(f, type):
        return f
    sol = ns.get("Solution")
    if isinstance(sol, type) and hasattr(sol, fn):
        return getattr(sol(), fn)
    return None

def _load(code, fn, filename):
    ns = _ns()
    out = io.StringIO()
    with contextlib.redirect_stdout(out):
        exec(compile(code, filename, "exec"), ns)
    return _resolve(ns, fn), out.getvalue()

def _helpers(job):
    ns = _ns()
    if job.get("gen"):
        exec(job["gen"], ns)
    if job.get("check"):
        exec(job["check"], ns)
    return ns.get("gen"), ns.get("check")

def _plain(x):
    if isinstance(x, (list, tuple)):
        return [_plain(v) for v in x]
    if isinstance(x, dict):
        return {k: _plain(v) for k, v in x.items()}
    return x

def _feq(a, b, tol=1e-6):
    if isinstance(a, bool) or isinstance(b, bool):
        return a == b
    if isinstance(a, (int, float)) and isinstance(b, (int, float)):
        return abs(a - b) <= tol * max(1.0, abs(a), abs(b))
    if isinstance(a, list) and isinstance(b, list):
        return len(a) == len(b) and all(_feq(x, y, tol) for x, y in zip(a, b))
    return a == b

def _compare(mode, expected, got):
    e, g = _plain(expected), _plain(got)
    if mode == "float":
        return _feq(e, g)
    if mode == "unordered":
        return isinstance(g, list) and sorted(e, key=repr) == sorted(g, key=repr)
    if mode == "nested_unordered":
        if not isinstance(g, list) or not all(isinstance(r, list) for r in g):
            return False
        norm = lambda L: sorted((sorted(r, key=repr) for r in L), key=repr)
        return norm(e) == norm(g)
    return e == g

def _show(x, lim=300):
    try:
        r = repr(x)
    except Exception:
        r = "<unprintable>"
    return r if len(r) <= lim else r[:lim] + " ..."

def _show_args(args):
    return ", ".join(_show(a, 220) for a in args)

def run_tests(job):
    fn = job["fn"]
    res = {"phase": "tests", "cases": [], "passed": 0, "total": 0, "stdout": "", "error": None}
    try:
        user, out0 = _load(job["code"], fn, "solution.py")
    except BaseException as e:
        res["error"] = _err(e)
        res["verdict"] = "Compile Error"
        return res
    if user is None:
        res["error"] = {"type": "NameError", "line": None,
                        "message": "Define a function named '%s' (or a class Solution with a method '%s')." % (fn, fn)}
        res["verdict"] = "Compile Error"
        return res
    ref, _ = _load(job["solution"], fn, "reference.py")
    gen, check = _helpers(job)
    cases = [(a, True) for a in job.get("examples", [])]
    hidden = job.get("hidden", 0)
    if hidden and gen:
        rnd = random.Random(job.get("seed", 2024))
        sizes = job.get("small") or [0, 1, 2, 3, 4, 5, 6, 8, 10, 12, 15, 20]
        for i in range(hidden):
            cases.append((gen(sizes[i % len(sizes)], rnd), False))
    buf = io.StringIO()
    buf.write(out0)
    total_t = 0.0
    for args, visible in cases:
        expected = _call(ref, args, job)
        case = {"visible": visible, "input": _show_args(args), "expected": _show(expected)}
        try:
            with contextlib.redirect_stdout(buf):
                t0 = time.perf_counter()
                got = _call(user, args, job)
                dt = time.perf_counter() - t0
            total_t += dt
            if check:
                ok = bool(check(copy.deepcopy(args), expected, got))
            else:
                ok = _compare(job.get("compare", "exact"), expected, got)
            case.update(got=_show(got), ok=ok, ms=round(dt * 1000, 3))
        except BaseException as e:
            case.update(ok=False, error=_err(e))
        res["cases"].append(case)
    res["total"] = len(cases)
    res["passed"] = sum(1 for c in res["cases"] if c["ok"])
    res["avg_ms"] = round(total_t * 1000 / max(1, len(cases)), 3)
    res["stdout"] = buf.getvalue()[-4000:]
    if res["passed"] == res["total"]:
        res["verdict"] = "Accepted"
    elif any("error" in c for c in res["cases"]):
        res["verdict"] = "Runtime Error"
        res["error"] = next(c["error"] for c in res["cases"] if "error" in c)
    else:
        res["verdict"] = "Wrong Answer"
    return res

def _static(code):
    try:
        tree = ast.parse(code)
    except Exception:
        return None
    best = [0]
    def walk(node, d):
        if isinstance(node, (ast.For, ast.AsyncFor, ast.While)):
            d += 1
        elif isinstance(node, (ast.ListComp, ast.SetComp, ast.DictComp, ast.GeneratorExp)):
            d += len(node.generators)
        best[0] = max(best[0], d)
        for ch in ast.iter_child_nodes(node):
            walk(ch, d)
    walk(tree, 0)
    rec = False
    sorts = False
    for f in ast.walk(tree):
        if isinstance(f, ast.Call):
            fn = f.func
            name = fn.id if isinstance(fn, ast.Name) else (fn.attr if isinstance(fn, ast.Attribute) else None)
            if name in ("sorted", "sort"):
                sorts = True
        if isinstance(f, (ast.FunctionDef, ast.AsyncFunctionDef)):
            for n2 in ast.walk(f):
                if isinstance(n2, ast.Call):
                    fn = n2.func
                    name = fn.id if isinstance(fn, ast.Name) else (fn.attr if isinstance(fn, ast.Attribute) else None)
                    if name == f.name:
                        rec = True
    return {"loop_depth": best[0], "recursive": rec, "sorts": sorts}

def _time_call(user, args, mut, n, types=None):
    cap = 4096 if not mut else max(1, min(4096, 400000 // max(n, 1)))
    reps = 1
    fixed = None if mut else _prep(args, types)
    while True:
        if mut:
            batch = [_prep(copy.deepcopy(args), types) for _ in range(reps)]
            t0 = time.perf_counter()
            for a in batch:
                user(*a)
            el = time.perf_counter() - t0
        else:
            t0 = time.perf_counter()
            for _ in range(reps):
                user(*fixed)
            el = time.perf_counter() - t0
        if el >= 0.03 or reps >= cap:
            return el / reps
        if el <= 0:
            reps = min(cap, reps * 8)
        else:
            reps = min(cap, max(reps * 2, int(reps * 0.04 / el) + 1))

def _classify(s):
    if s is None:
        return "Too slow to measure (likely exponential)"
    if s < 0.3:
        return "O(1) or O(log n)"
    if s < 1.4:
        return "O(n) or O(n log n)"
    if s < 1.75:
        return "about O(n^1.5)"
    if s < 2.5:
        return "O(n²)"
    if s < 3.5:
        return "O(n³)"
    return "Worse than O(n³) — exponential?"

def run_complexity(job):
    c = job["complexity"]
    res = {"phase": "complexity", "expected": c["expected"], "points": [], "static": _static(job["code"])}
    try:
        user, _ = _load(job["code"], job["fn"], "solution.py")
    except BaseException as e:
        res["error"] = _err(e)
        return res
    gen, _ = _helpers(job)
    rnd = random.Random(99)
    n = c.get("start", 64)
    nmax = c.get("max", 1 << 15)
    mut = c.get("mutates", False)
    limit = c.get("limit", 0.5)
    budget = c.get("budget", 8.0)
    began = time.perf_counter()
    stop = "max"
    sink = io.StringIO()
    try:
        with contextlib.redirect_stdout(sink):
            while n <= nmax:
                args = gen(n, rnd)
                per = _time_call(user, args, mut, n, job.get("argtypes"))
                res["points"].append([n, per])
                if per > limit:
                    stop = "slow"
                    break
                if time.perf_counter() - began > budget:
                    stop = "budget"
                    break
                n *= 2
    except BaseException as e:
        res["error"] = _err(e)
        res["error"]["message"] += " (while timing at n=%d)" % n
        return res
    pts = res["points"]
    use = pts[-4:]
    slope = None
    if len(use) >= 2:
        xs = [math.log(p[0]) for p in use]
        ys = [math.log(max(p[1], 1e-7)) for p in use]
        mx = sum(xs) / len(xs)
        my = sum(ys) / len(ys)
        den = sum((x - mx) ** 2 for x in xs)
        slope = sum((x - mx) * (y - my) for x, y in zip(xs, ys)) / den if den else None
    res["slope"] = None if slope is None else round(slope, 3)
    res["label"] = _classify(slope)
    res["stop"] = stop
    allowed = max(c.get("slope", 1), 0) + 0.45
    res["allowed"] = allowed
    res["optimal"] = slope is not None and slope <= allowed
    return res

def _norm_cell(v):
    if isinstance(v, float):
        return round(v, 4)
    return v

def run_sql(job):
    import sqlite3
    q = job["code"].strip()
    res = {"phase": "sql", "cases": [], "passed": 0, "total": len(job["datasets"]), "plan": []}
    if not q or q.startswith("--") and len([l for l in q.splitlines() if l.strip() and not l.strip().startswith("--")]) == 0:
        res["verdict"] = "Compile Error"
        res["error"] = {"message": "Write a SELECT query first.", "line": None}
        return res
    for i, setup in enumerate(job["datasets"]):
        con = sqlite3.connect(":memory:")
        con.executescript(setup)
        cur = con.execute(job["solution"])
        exp_cols = [d[0] for d in cur.description]
        exp = [[_norm_cell(v) for v in r] for r in cur.fetchall()]
        case = {"dataset": i + 1, "expected_cols": exp_cols, "expected": exp[:30]}
        try:
            cur = con.execute(q)
            cols = [d[0] for d in cur.description] if cur.description else []
            got = [[_norm_cell(v) for v in r] for r in cur.fetchall()]
            if job.get("ordered"):
                ok = got == exp
            else:
                ok = sorted(got, key=repr) == sorted(exp, key=repr)
            case.update(cols=cols, got=got[:30], got_count=len(got), exp_count=len(exp), ok=ok)
            if i == 0:
                try:
                    res["plan"] = [r[-1] for r in con.execute("EXPLAIN QUERY PLAN " + q).fetchall()]
                except Exception:
                    pass
        except Exception as e:
            case.update(ok=False, error={"message": type(e).__name__ + ": " + str(e), "line": None})
        con.close()
        res["cases"].append(case)
    res["passed"] = sum(1 for c in res["cases"] if c["ok"])
    if res["passed"] == res["total"]:
        res["verdict"] = "Accepted"
    elif any("error" in c for c in res["cases"]):
        res["verdict"] = "Runtime Error"
        res["error"] = next(c["error"] for c in res["cases"] if "error" in c)
    else:
        res["verdict"] = "Wrong Answer"
    return res

def dispatch(kind, payload):
    job = json.loads(payload)
    try:
        if kind == "tests":
            r = run_tests(job)
        elif kind == "complexity":
            r = run_complexity(job)
        elif kind == "sql":
            r = run_sql(job)
        else:
            r = {"verdict": "Error", "error": {"message": "unknown job " + kind}}
    except BaseException as e:
        r = {"verdict": "Runtime Error", "error": _err(e), "internal": traceback.format_exc()[-1500:]}
    return json.dumps(r, default=repr)
`;

  class PyRunner {
    constructor() {
      this.worker = null;
      this.readyP = null;
      this.seq = 0;
      this.pending = new Map();
      this.state = 'idle';
      this.onstate = () => {};
    }
    setState(s) { this.state = s; this.onstate(s); }
    ensure() {
      if (this.worker && this.readyP) return this.readyP;
      const url = URL.createObjectURL(new Blob([WORKER_SRC], { type: 'text/javascript' }));
      this.worker = new Worker(url);
      this.worker.onmessage = (e) => {
        const p = this.pending.get(e.data.id);
        if (!p) return;
        this.pending.delete(e.data.id);
        clearTimeout(p.timer);
        e.data.ok ? p.resolve(e.data.result) : p.reject(new Error(e.data.error));
      };
      this.worker.onerror = (e) => {
        e.preventDefault && e.preventDefault();
        for (const p of this.pending.values()) { clearTimeout(p.timer); p.reject(new Error(e.message || 'Worker error')); }
        this.pending.clear();
      };
      this.setState('loading');
      this.readyP = this._send('init', HARNESS, 120000).then(
        () => this.setState('ready'),
        (err) => { this.kill('error'); throw err; }
      );
      return this.readyP;
    }
    _send(kind, payload, timeout) {
      return new Promise((resolve, reject) => {
        const id = ++this.seq;
        const timer = setTimeout(() => {
          this.pending.delete(id);
          const err = new Error('Time limit exceeded');
          err.timeout = true;
          reject(err);
          this.kill();
          setTimeout(() => this.ensure().catch(() => {}), 50); // warm a fresh runtime
        }, timeout);
        this.pending.set(id, { resolve, reject, timer });
        this.worker.postMessage({ id, kind, payload });
      });
    }
    kill(state = 'idle') {
      if (this.worker) this.worker.terminate();
      this.worker = null;
      this.readyP = null;
      for (const p of this.pending.values()) { clearTimeout(p.timer); p.reject(new Error('Runtime restarted')); }
      this.pending.clear();
      this.setState(state);
    }
    async run(kind, payload, timeout) {
      await this.ensure();
      this.setState('busy');
      try {
        return await this._send(kind, payload, timeout);
      } finally {
        if (this.worker) this.setState('ready');
      }
    }
  }

  window.PyRunner = PyRunner;
  window.PY_HARNESS = HARNESS;
})();
