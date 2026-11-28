/* InterviewGym — app shell: state, routing, dashboard, practice, question workspaces */
(function () {
  'use strict';

  const CATS = window.PREP_CATEGORIES;
  const QS = window.PREP_QUESTIONS;
  const QMAP = Object.fromEntries(QS.map((q) => [q.id, q]));
  const CATMAP = Object.fromEntries(CATS.map((c) => [c.id, c]));
  const DIFF_RANK = { Easy: 0, Medium: 1, Hard: 2 };
  const LEVEL = { Easy: 'Easy', Medium: 'Mid-level', Hard: 'Advanced' };
  const LEVEL_SHORT = { Easy: 'E', Medium: 'M', Hard: 'A' };
  const chapterOf = (q) => {
    const c = CATMAP[q.cat];
    return c && c.chapters && q.topic ? c.chapters.find((x) => x.id === q.topic) : null;
  };
  const chapterRank = (q) => {
    const c = CATMAP[q.cat];
    return c && c.chapters ? c.chapters.findIndex((x) => x.id === q.topic) : 0;
  };
  const TYPE_LABEL = { mcq: 'MCQ', code: 'Coding', sql: 'SQL' };

  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const md = (s) => esc(s).replace(/`([^`]+)`/g, '<code>$1</code>');
  const main = $('#main');

  /* ------------------------------ state (stored per account on the server) ------------------------------ */
  const fresh = () => ({
    solved: {}, days: {}, drafts: {}, subs: { total: 0, correct: 0 }, goal: 5, theme: null,
    filters: { diff: 'all', type: 'all', status: 'all', tag: 'all', q: '', chapter: 'all' },
  });
  const merge = (p) => {
    const d = fresh();
    p = p && typeof p === 'object' ? p : {};
    return { ...d, ...p, subs: { ...d.subs, ...(p.subs || {}) }, filters: { ...d.filters, ...(p.filters || {}) } };
  };
  let S = fresh();
  let USER = null;
  let booted = false;
  /* ------------------------------ persistence ------------------------------
   * The server is the source of truth. The browser never uploads its whole state:
   *  - answers and certificates are appended through a retrying outbox (kept in
   *    localStorage, so nothing is lost if the network drops or the tab closes);
   *  - drafts and settings are small per-item upserts / merges.
   * A stale tab therefore can't overwrite newer progress from another tab or device. */
  const toLogin = () => location.replace('/login.html');
  const JSON_HEADERS = { 'Content-Type': 'application/json' };
  let settingsDirty = false;
  let settingsTimer = null;
  const pendingDrafts = new Map();
  let draftTimer = null;

  async function api(method, path, body, keepalive) {
    const r = await fetch(path, {
      method, credentials: 'same-origin', headers: JSON_HEADERS,
      body: body === undefined ? undefined : JSON.stringify(body), keepalive: !!keepalive,
    });
    if (r.status === 401) { toast('Session ended — please sign in again'); setTimeout(toLogin, 1200); throw new Error('signed out'); }
    if (!r.ok) {
      let msg = `HTTP ${r.status}`;
      try { msg = (await r.json()).error || msg; } catch (e) { /* ignore */ }
      throw new Error(msg);
    }
    return r.json().catch(() => ({}));
  }

  const outboxKey = () => `prepclay.outbox.${USER ? USER.username : '_'}`;
  const loadOutbox = () => { try { return JSON.parse(localStorage.getItem(outboxKey()) || '[]'); } catch (e) { return []; } };
  const storeOutbox = (q) => { try { localStorage.setItem(outboxKey(), JSON.stringify(q)); } catch (e) { /* storage blocked */ } };
  let memOutbox = null; // fallback when localStorage is unavailable
  const getOutbox = () => { const q = loadOutbox(); return memOutbox && !q.length ? memOutbox : q; };
  const setOutbox = (q) => { memOutbox = q; storeOutbox(q); };
  let draining = null;

  function enqueue(path, body) {
    const q = getOutbox();
    q.push({ path, body });
    setOutbox(q);
    drainOutbox();
  }
  function drainOutbox() {
    if (!booted) return Promise.resolve();
    if (draining) return draining;
    const run = (async () => {
      try {
        let q = getOutbox();
        while (q.length) {
          const item = q[0];
          const r = await fetch(item.path, { method: 'POST', credentials: 'same-origin', headers: JSON_HEADERS, body: JSON.stringify(item.body) });
          if (r.status === 401) { toLogin(); return; }
          if (r.status >= 500 || r.status === 429) break; // server busy/down: retry later
          if (!r.ok) console.warn('InterviewGym: dropped invalid write', item, r.status);
          q = q.slice(1);
          setOutbox(q);
        }
      } catch (e) { /* offline — retry later */ }
    })();
    // Clear the in-flight marker only after it was assigned. (With an empty queue the async
    // body finishes synchronously, so clearing it inside the body would leave it stuck.)
    draining = run.finally(() => { draining = null; });
    return draining;
  }
  setInterval(drainOutbox, 15000);
  window.addEventListener('online', drainOutbox);

  // settings (goal, theme, filters) — merged field-by-field on the server
  function save() {
    if (!booted) return;
    settingsDirty = true;
    clearTimeout(settingsTimer);
    settingsTimer = setTimeout(() => flush(false), 600);
  }
  function saveDraft(qid, code) {
    if (code === null) delete S.drafts[qid]; else S.drafts[qid] = code;
    if (!booted) return;
    pendingDrafts.set(qid, code);
    clearTimeout(draftTimer);
    draftTimer = setTimeout(() => flush(false), 800);
  }
  function flush(keepalive) {
    const jobs = [];
    if (settingsDirty) {
      settingsDirty = false;
      clearTimeout(settingsTimer);
      jobs.push(api('PATCH', '/api/settings', { goal: S.goal, theme: S.theme, filters: S.filters }, keepalive)
        .catch(() => { settingsDirty = true; }));
    }
    if (pendingDrafts.size) {
      clearTimeout(draftTimer);
      for (const [qid, code] of pendingDrafts) {
        jobs.push(api('PUT', '/api/drafts', { question_id: qid, code }, keepalive && (code || '').length < 50000)
          .catch(() => { if (!pendingDrafts.has(qid)) pendingDrafts.set(qid, code); }));
      }
      pendingDrafts.clear();
    }
    return Promise.all(jobs);
  }

  // pull the server's view (e.g. progress made in another tab or device)
  async function refreshState() {
    if (!booted || settingsDirty || pendingDrafts.size || getOutbox().length) return;
    try {
      const fresh = await api('GET', '/api/state');
      const keepFilters = S.filters;
      S = merge(fresh);
      S.filters = keepFilters;
      renderTopStats();
      if (!/^#\/q\//.test(location.hash)) onRoute();
    } catch (e) { /* offline */ }
  }
  window.addEventListener('pagehide', () => flush(true));
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'hidden') flush(true);
    else drainOutbox().then(refreshState);
  });

  const pad = (n) => String(n).padStart(2, '0');
  const ymd = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  const todayKey = () => ymd(new Date());
  const addDays = (d, n) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n);
  const parseKey = (k) => { const [y, m, d] = k.split('-').map(Number); return new Date(y, m - 1, d); };
  const dayCount = (k) => (S.days[k] && S.days[k].solved ? S.days[k].solved.length : 0);
  const fmtDate = (d) => d.toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric', year: 'numeric' });
  const fmtClock = (ms) => { const s = Math.floor(ms / 1000); return `${pad(Math.floor(s / 60))}:${pad(s % 60)}`; };
  const fmtDur = (ms) => { const s = Math.round(ms / 1000); return s < 60 ? `${s}s` : `${Math.floor(s / 60)}m ${s % 60}s`; };
  const fmtTime = (sec) => sec < 1e-3 ? `${(sec * 1e6).toFixed(1)} µs` : sec < 1 ? `${(sec * 1e3).toFixed(2)} ms` : `${sec.toFixed(2)} s`;

  function record(q, correct, info = {}) {
    const k = todayKey();
    const D = S.days[k] || (S.days[k] = { solved: [], subs: 0 });
    D.subs += 1;
    S.subs.total += 1;
    const gk = groupKey(q);
    const wasDone = levelDone(gk, q.diff);
    if (correct) {
      S.subs.correct += 1;
      if (!D.solved.includes(q.id)) D.solved.push(q.id);
      const prev = S.solved[q.id] || {};
      const best = Math.min(prev.bestMs || Infinity, info.ms || Infinity);
      S.solved[q.id] = {
        first: prev.first || k, last: k, count: (prev.count || 0) + 1,
        bestMs: Number.isFinite(best) ? best : null, optimal: !!(prev.optimal || info.optimal),
      };
    }
    enqueue('/api/submissions', {
      question_id: q.id, correct: !!correct, optimal: !!(correct && info.optimal),
      ms: Number.isFinite(info.ms) ? Math.round(info.ms) : null, day: k,
    });
    let cert = null;
    if (correct && !wasDone && levelDone(gk, q.diff)) {
      S.certs = S.certs || {};
      const ck = certKey(gk, q.diff);
      if (!S.certs[ck]) {
        S.certs[ck] = k;
        cert = [gk, q.diff];
        enqueue('/api/certificates', { group: gk, level: q.diff, day: k });
      }
    }
    renderTopStats();
    if (cert) setTimeout(() => showCertificate(cert[0], cert[1]), 900);
  }

  function streaks() {
    const keys = Object.keys(S.days).filter((k) => dayCount(k) > 0).sort();
    let longest = 0, run = 0, prev = null;
    for (const k of keys) {
      const d = parseKey(k);
      run = prev && Math.round((d - prev) / 864e5) === 1 ? run + 1 : 1;
      longest = Math.max(longest, run);
      prev = d;
    }
    let cur = 0;
    let d = new Date();
    if (!dayCount(ymd(d))) d = addDays(d, -1);
    while (dayCount(ymd(d)) > 0) { cur += 1; d = addDays(d, -1); }
    return { cur, longest, active: keys.length };
  }

  const isSolved = (id) => !!S.solved[id];
  const solvedIn = (list) => list.filter((q) => isSolved(q.id)).length;

  /* ------------------------------ level locks ------------------------------
   * A "group" is a DSA chapter, or a whole category for the other categories.
   * Mid-level unlocks when every Easy question in the group is solved; Advanced
   * unlocks when every Mid-level question is solved. Already-solved questions
   * always stay open. */
  const LEVELS = ['Easy', 'Medium', 'Hard'];
  const groupKey = (q) => `${q.cat}/${q.topic || ''}`;
  const GROUPS = new Map();
  for (const q of QS) {
    const k = groupKey(q);
    if (!GROUPS.has(k)) GROUPS.set(k, []);
    GROUPS.get(k).push(q);
  }
  const groupName = (key) => {
    const q = GROUPS.get(key)[0];
    const ch = chapterOf(q);
    return ch ? ch.name : CATMAP[q.cat].name;
  };
  const groupSub = (key) => {
    const q = GROUPS.get(key)[0];
    return chapterOf(q) ? CATMAP[q.cat].name : 'All topics in this category';
  };
  const levelQs = (key, lvl) => GROUPS.get(key).filter((q) => q.diff === lvl);
  const levelDone = (key, lvl) => levelQs(key, lvl).every((q) => isSolved(q.id));
  // A level counts as passed once it's fully solved OR its certificate was earned
  // (so questions added later never re-lock a level you already opened).
  const levelPassed = (key, lvl) => levelDone(key, lvl) || !!(S.certs && S.certs[`${key}|${lvl}`]);
  const levelUnlocked = (key, lvl) => LEVELS.slice(0, LEVELS.indexOf(lvl)).every((l) => levelPassed(key, l));
  const isLocked = (q) => !isSolved(q.id) && !levelUnlocked(groupKey(q), q.diff);
  const blockingLevel = (q) => LEVELS.slice(0, LEVELS.indexOf(q.diff)).find((l) => !levelPassed(groupKey(q), l));
  const lockReason = (q) => {
    const l = blockingLevel(q);
    return l ? `Locked — finish all ${LEVEL[l]} questions in ${groupName(groupKey(q))} first` : '';
  };
  const certKey = (key, lvl) => `${key}|${lvl}`;

  // Give certificates (silently) for levels completed before this feature existed.
  function backfillCerts() {
    S.certs = S.certs || {};
    let changed = false;
    for (const key of GROUPS.keys()) {
      for (const l of LEVELS) {
        if (levelQs(key, l).length && levelDone(key, l) && !S.certs[certKey(key, l)]) {
          S.certs[certKey(key, l)] = todayKey();
          enqueue('/api/certificates', { group: key, level: l, day: todayKey() });
          changed = true;
        }
      }
    }
    return changed;
  }

  const TRIBUTE = {
    Easy: (g) => `Every expert was once a beginner who refused to quit. You've laid a solid foundation in ${g} — the fundamentals are yours now. Mid-level is unlocked: time to stretch.`,
    Medium: (g) => `You've moved beyond the basics into real problem-solving. Interviewers look for exactly this kind of patience and consistency, and your work in ${g} shows it. Advanced is unlocked — go climb.`,
    Hard: (g) => `You've conquered the hardest problems in ${g}. That takes curiosity, grit and many quiet hours of practice. Consider this chapter mastered — wear it with pride.`,
  };
  const LEVEL_EMBLEM = { Easy: '🌱', Medium: '🚀', Hard: '🏆' };

  function confetti() {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const box = document.createElement('div');
    box.className = 'confetti';
    const colors = ['#7c6cf2', '#ffc4b0', '#2fb47c', '#f0a020', '#ef5d78', '#ade0ff', '#d4af37'];
    for (let i = 0; i < 90; i++) {
      const p = document.createElement('i');
      p.style.left = `${Math.random() * 100}%`;
      p.style.background = colors[i % colors.length];
      p.style.animationDelay = `${Math.random() * 0.6}s`;
      p.style.animationDuration = `${2.2 + Math.random() * 1.6}s`;
      p.style.setProperty('--drift', `${(Math.random() - 0.5) * 220}px`);
      p.style.setProperty('--spin', `${Math.random() * 720 - 360}deg`);
      box.appendChild(p);
    }
    document.body.appendChild(box);
    setTimeout(() => box.remove(), 4400);
  }

  function showCertificate(key, lvl, { replay = false } = {}) {
    const old = document.querySelector('.cert-overlay');
    if (old) old.remove();
    const g = groupName(key);
    const n = levelQs(key, lvl).length;
    const nextLvl = LEVELS[LEVELS.indexOf(lvl) + 1];
    const issued = S.certs && S.certs[certKey(key, lvl)] ? parseKey(S.certs[certKey(key, lvl)]) : new Date();
    const dateTxt = issued.toLocaleDateString(undefined, { day: 'numeric', month: 'long', year: 'numeric' });
    const okLabel = replay ? 'Close' : nextLvl ? `OK — start ${LEVEL[nextLvl]} →` : 'OK — back to chapters';
    const prevFocus = document.activeElement;
    const ov = document.createElement('div');
    ov.className = 'cert-overlay';
    ov.innerHTML = `
      <div class="cert-wrap" role="dialog" aria-modal="true" aria-labelledby="certTitle">
        <div class="cert level-${lvl}">
          <div class="cert-inner">
            <span class="cert-corner tl"></span><span class="cert-corner tr"></span><span class="cert-corner bl"></span><span class="cert-corner br"></span>
            <div class="cert-kicker">InterviewGym · Certificate of Achievement</div>
            <h2 class="cert-title" id="certTitle">Congratulations!</h2>
            <p class="cert-small">This certificate is proudly presented to</p>
            <div class="cert-name">${esc(USER ? USER.username : 'You')}</div>
            <div class="cert-rule"></div>
            <p class="cert-body">for completing <b>all ${n} ${LEVEL[lvl]}</b> question${n === 1 ? '' : 's'} in<br><span class="cert-chapter">${esc(g)}</span><span class="cert-sub">${esc(groupSub(key))}</span></p>
            <p class="cert-tribute">“${esc(TRIBUTE[lvl](g))}”</p>
            <div class="cert-foot">
              <div class="cert-sig"><span class="cert-sig-text">InterviewGym</span><i></i><small>Practice Mentor</small></div>
              <div class="cert-seal" aria-hidden="true">
                <svg viewBox="0 0 120 120"><defs><radialGradient id="sealg" cx="40%" cy="35%" r="70%"><stop offset="0" stop-color="#f7e08a"/><stop offset="1" stop-color="#b8891a"/></radialGradient></defs>
                  ${Array.from({ length: 24 }, (_, i) => `<polygon points="60,4 66,20 54,20" fill="#c99a2e" transform="rotate(${i * 15} 60 60)"/>`).join('')}
                  <circle cx="60" cy="60" r="42" fill="url(#sealg)" stroke="#8a6512" stroke-width="2"/>
                  <circle cx="60" cy="60" r="34" fill="none" stroke="#fff6d6" stroke-width="1.5" stroke-dasharray="3 3"/>
                </svg>
                <span class="cert-seal-icon">${LEVEL_EMBLEM[lvl]}</span>
                <span class="cert-seal-lvl">${LEVEL[lvl]}</span>
              </div>
              <div class="cert-sig"><span class="cert-sig-text cert-date">${esc(dateTxt)}</span><i></i><small>Date</small></div>
            </div>
            <p class="cert-disclaimer">A celebration of your practice — not an official, legal or verifiable certificate.</p>
          </div>
        </div>
        ${!replay && nextLvl ? `<div class="cert-unlock">🔓 <b>${LEVEL[nextLvl]}</b> is now unlocked in ${esc(g)}</div>` : ''}
        <button class="btn btn-primary cert-ok" id="certOk">${okLabel}</button>
      </div>`;
    document.body.appendChild(ov);
    if (!replay) confetti();
    const ok = $('#certOk', ov);
    ok.focus();
    const close = (go) => {
      ov.remove();
      document.removeEventListener('keydown', onKey, true);
      if (!go) { if (prevFocus && prevFocus.focus) prevFocus.focus(); return; }
      const q0 = GROUPS.get(key)[0];
      if (nextLvl) {
        const target = levelQs(key, nextLvl).find((q) => !isSolved(q.id)) || levelQs(key, nextLvl)[0];
        if (target) { location.hash = `#/q/${target.id}`; return; }
      }
      if (q0.topic) S.filters.chapter = q0.topic;
      save();
      location.hash = `#/practice/${q0.cat}`;
    };
    const onKey = (e) => {
      if (e.key === 'Escape') { e.preventDefault(); close(false); }
      if (e.key === 'Tab') { e.preventDefault(); ok.focus(); }
      e.stopPropagation();
    };
    document.addEventListener('keydown', onKey, true);
    ok.addEventListener('click', () => close(!replay));
  }

  /* ------------------------------ runtime ------------------------------ */
  const runner = new window.PyRunner();
  const PY_TEXT = { idle: 'Python: on demand', loading: 'Loading Python…', ready: 'Python ready', busy: 'Running…', error: 'Python failed to load' };
  runner.onstate = (s) => { const el = $('#pyPill'); el.className = `py-pill ${s}`; el.textContent = PY_TEXT[s] || s; };
  runner.onstate('idle');

  /* ------------------------------ chrome ------------------------------ */
  function applyTheme() {
    if (S.theme) document.documentElement.setAttribute('data-theme', S.theme);
    else document.documentElement.removeAttribute('data-theme');
    const dark = S.theme ? S.theme === 'dark' : matchMedia('(prefers-color-scheme: dark)').matches;
    $('#themeBtn').textContent = dark ? '☀️' : '🌙';
    try { if (S.theme) localStorage.setItem('prepclay.theme', S.theme); } catch (e) { /* cosmetic only */ }
  }
  $('#themeBtn').addEventListener('click', () => {
    const dark = S.theme ? S.theme === 'dark' : matchMedia('(prefers-color-scheme: dark)').matches;
    S.theme = dark ? 'light' : 'dark';
    save();
    applyTheme();
  });
  applyTheme();

  function renderTopStats() {
    const st = streaks();
    const t = dayCount(todayKey());
    $('#topStats').innerHTML = `
      <span class="chip" title="Questions solved today">✅ ${t}<small>/${S.goal} today</small></span>
      <span class="chip" title="Current streak">🔥 ${st.cur}<small> day${st.cur === 1 ? '' : 's'}</small></span>
      <span class="chip" title="Total solved">🏆 ${Object.keys(S.solved).filter((id) => QMAP[id]).length}<small>/${QS.length}</small></span>`;
  }

  let toastTimer = null;
  function toast(msg) {
    const t = $('#toast');
    t.textContent = msg;
    t.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => { t.hidden = true; }, 2600);
  }

  const tip = $('#tooltip');
  document.addEventListener('mouseover', (e) => {
    const el = e.target.closest('[data-tip]');
    if (!el) { tip.hidden = true; return; }
    const r = el.getBoundingClientRect();
    tip.textContent = el.dataset.tip;
    tip.style.left = `${r.left + r.width / 2}px`;
    tip.style.top = `${r.top}px`;
    tip.hidden = false;
  });

  /* ------------------------------ routing ------------------------------ */
  let cleanups = [];
  function onRoute() {
    if (!booted) return;
    cleanups.forEach((f) => f());
    cleanups = [];
    tip.hidden = true;
    const [view, arg] = location.hash.replace(/^#\/?/, '').split('/');
    if (view === 'practice') renderPractice(arg && CATMAP[arg] ? arg : 'all');
    else if (view === 'q' && QMAP[decodeURIComponent(arg || '')]) renderQuestion(QMAP[decodeURIComponent(arg)]);
    else renderDashboard();
    window.scrollTo(0, 0);
  }
  window.addEventListener('hashchange', onRoute);

  /* ------------------------------ dashboard ------------------------------ */
  function dailyPick() {
    const pool = QS.filter((q) => !isSolved(q.id) && !isLocked(q));
    const list = pool.length ? pool : QS;
    let h = 0;
    for (const ch of todayKey()) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
    return list[h % list.length];
  }

  function ringHTML(done, goal) {
    const r = 62, c = 2 * Math.PI * r, frac = Math.min(1, done / Math.max(1, goal));
    return `<div class="ring-col"><div class="ring">
      <svg viewBox="0 0 150 150" width="150" height="150" aria-hidden="true">
        <defs><linearGradient id="rg" x1="0" x2="1" y1="0" y2="1"><stop offset="0" stop-color="#b3a6ff"/><stop offset="1" stop-color="#7c6cf2"/></linearGradient></defs>
        <circle cx="75" cy="75" r="${r}" fill="none" stroke="url(#rg)" stroke-width="13" stroke-linecap="round"
          stroke-dasharray="${c}" stroke-dashoffset="${c * (1 - frac)}" style="transition:stroke-dashoffset .6s ease; ${frac === 0 ? 'opacity:0' : ''}"/>
      </svg>
      <div class="ring-center"><b>${done}</b><span>of ${S.goal} today</span></div>
    </div>
    <label class="ring-goal">Daily goal <input id="goalInput" type="number" min="1" max="99" value="${S.goal}"></label></div>`;
  }

  function heatmapHTML() {
    const end = new Date(); end.setHours(0, 0, 0, 0);
    const start = addDays(end, -(52 * 7 + end.getDay()));
    let cells = '', months = '', total = 0, lastMonth = -1, lastLabelW = -10;
    const tk = todayKey();
    for (let w = 0; w < 53; w++) {
      const colStart = addDays(start, w * 7);
      if (colStart.getMonth() !== lastMonth) {
        if (w - lastLabelW >= 3 && w < 51) {
          months += `<span style="grid-column:${w + 1} / span 3">${colStart.toLocaleString(undefined, { month: 'short' })}</span>`;
          lastLabelW = w;
        }
        lastMonth = colStart.getMonth();
      }
      for (let d = 0; d < 7; d++) {
        const day = addDays(start, w * 7 + d);
        if (day > end) { cells += '<i class="hm-cell hm-empty"></i>'; continue; }
        const k = ymd(day);
        const c = dayCount(k);
        total += c;
        const lvl = c === 0 ? 0 : c <= 2 ? 1 : c <= 4 ? 2 : c <= 7 ? 3 : 4;
        cells += `<i class="hm-cell l${lvl}${k === tk ? ' today' : ''}" data-tip="${c ? `${c} solved` : 'No questions solved'} · ${esc(fmtDate(day))}"></i>`;
      }
    }
    return `<div class="heat-head"><h2>${total} question${total === 1 ? '' : 's'} solved in the last year</h2>
        <span class="muted" style="font-weight:700;font-size:13px">Each square is one day</span></div>
      <div class="heat-scroll"><div class="heat">
        <div></div><div class="hm-months">${months}</div>
        <div class="hm-days"><span></span><span>Mon</span><span></span><span>Wed</span><span></span><span>Fri</span><span></span></div>
        <div class="hm-grid">${cells}</div>
      </div></div>
      <div class="heat-foot"><span>Counts unique questions solved correctly per day.</span>
        <span class="legend">Less <i class="hm-cell"></i><i class="hm-cell l1"></i><i class="hm-cell l2"></i><i class="hm-cell l3"></i><i class="hm-cell l4"></i> More</span></div>`;
  }

  function catCard(c) {
    const list = QS.filter((q) => q.cat === c.id);
    const done = solvedIn(list);
    const pct = list.length ? Math.round((done / list.length) * 100) : 0;
    const byDiff = ['Easy', 'Medium', 'Hard'].map((d) => {
      const l = list.filter((q) => q.diff === d);
      return l.length ? `<span class="diff-${d}" data-tip="${LEVEL[d]}">${LEVEL_SHORT[d]} ${solvedIn(l)}/${l.length}</span>` : '';
    }).join(' · ');
    const types = ['code', 'sql', 'mcq'].map((t) => { const n = list.filter((q) => q.type === t).length; return n ? `${n} ${TYPE_LABEL[t]}` : ''; }).filter(Boolean).join(' · ');
    return `<a class="clay cat-card" href="#/practice/${c.id}">
      <div class="cat-top"><span class="bubble" style="background:${c.color}">${c.icon}</span>
        <div><div class="cat-name">${esc(c.name)}</div><div class="cat-blurb">${esc(c.blurb)}</div></div></div>
      <div class="bar"><i style="width:${pct}%"></i></div>
      <div class="cat-meta"><span>${done}/${list.length} solved</span><span>${types}</span></div>
      <div class="cat-meta"><span>${byDiff}</span></div>
    </a>`;
  }

  function certsHTML() {
    const earned = Object.entries(S.certs || {})
      .map(([k, date]) => { const [key, lvl] = k.split('|'); return { key, lvl, date }; })
      .filter((c) => GROUPS.has(c.key) && LEVELS.includes(c.lvl))
      .sort((a, b) => (b.date || '').localeCompare(a.date || '') || LEVELS.indexOf(b.lvl) - LEVELS.indexOf(a.lvl));
    const totalPossible = [...GROUPS.keys()].reduce((n, key) => n + LEVELS.filter((l) => levelQs(key, l).length).length, 0);
    if (!earned.length) {
      return `<div class="certs-empty"><span class="bubble" style="background:#fff3b0">🎓</span>
        <div><b>No certificates yet.</b><div class="muted" style="font-size:14px">Finish every Easy question in any chapter to earn your first one and unlock Mid-level. (${totalPossible} to collect)</div></div></div>`;
    }
    return `<div class="certs-head muted">${earned.length} of ${totalPossible} earned — click one to view it</div>
      <div class="certs-grid">${earned.map((c) => `<button class="cert-chip level-${c.lvl}" data-cert="${esc(certKey(c.key, c.lvl))}">
        <span class="cert-chip-emblem">${LEVEL_EMBLEM[c.lvl]}</span>
        <span class="cert-chip-text"><b>${esc(groupName(c.key))}</b><small>${LEVEL[c.lvl]} · ${esc(c.date ? parseKey(c.date).toLocaleDateString(undefined, { day: 'numeric', month: 'short' }) : '')}</small></span>
      </button>`).join('')}</div>`;
  }

  function greeting() {
    const h = new Date().getHours();
    return h < 12 ? 'Good morning' : h < 18 ? 'Good afternoon' : 'Good evening';
  }

  function renderDashboard() {
    document.title = 'InterviewGym';
    const st = streaks();
    const solved = Object.keys(S.solved).filter((id) => QMAP[id]).length;
    const optimal = Object.entries(S.solved).filter(([id, v]) => QMAP[id] && v.optimal).length;
    const acc = S.subs.total ? Math.round((100 * S.subs.correct) / S.subs.total) : 0;
    const pick = dailyPick();
    const today = dayCount(todayKey());
    const tile = (label, val, ico, tipText) => `<div class="clay stat"${tipText ? ` data-tip="${esc(tipText)}"` : ''}><span class="stat-ico">${ico}</span><div class="stat-val">${val}</div><div class="stat-label">${label}</div></div>`;
    main.innerHTML = `
      <section class="dash-top">
        <div class="clay hero">
          <div>
            <div class="eyebrow">${greeting()}</div>
            <h1>${today >= S.goal ? 'Goal hit — keep the streak alive.' : 'Solve a little every day.'}</h1>
            <p class="muted" style="margin:0">DSA in Python, ML, AI, Git, Docker, backend, CI/CD, system design, databases and DevOps — checked automatically for correctness and time complexity.</p>
            <div class="hero-actions">
              <a class="btn btn-primary" href="#/q/${pick.id}">⚡ Today's pick: ${esc(pick.title)}</a>
              <a class="btn" href="#/practice">Browse all ${QS.length}</a>
            </div>
          </div>
          ${ringHTML(today, S.goal)}
        </div>
        <div class="stat-grid">
          ${tile('Solved', `${solved}<small> / ${QS.length}</small>`, '🏆')}
          ${tile('Current streak', `${st.cur}<small> days</small>`, '🔥')}
          ${tile('Longest streak', `${st.longest}<small> days</small>`, '⚡')}
          ${tile('Accuracy', `${acc}<small>%</small>`, '🎯', `${S.subs.correct} correct of ${S.subs.total} submissions · ${optimal} coding solutions optimal`)}
        </div>
      </section>
      <section class="clay pad heat-card">${heatmapHTML()}</section>
      <h2 class="sec-title">Certificates</h2>
      <section class="clay pad certs-card">${certsHTML()}</section>
      <h2 class="sec-title">Categories</h2>
      <section class="cat-grid">${CATS.map(catCard).join('')}</section>
      <section class="clay pad data-card">
        <div><b>Your progress is saved to your account${USER ? ` (${esc(USER.username)})` : ''}.</b><div class="muted" style="font-size:14px">Stored in the server database: every answer is kept in your history, and a snapshot is taken before any reset or import. Sign in from any device to continue.</div></div>
        <div class="actions">
          <button class="btn btn-sm" id="exportBtn">⬇ Export</button>
          <label class="btn btn-sm" for="importFile" style="cursor:pointer">⬆ Import</label>
          <input id="importFile" type="file" accept="application/json" hidden>
          <button class="btn btn-sm" id="restoreBtn" data-tip="Bring back the last snapshot (taken before every reset or import)">↺ Restore</button>
          <button class="btn btn-sm" id="resetBtn">Reset</button>
        </div>
      </section>`;

    $('.certs-card').addEventListener('click', (e) => {
      const b = e.target.closest('[data-cert]');
      if (!b) return;
      const [key, lvl] = b.dataset.cert.split('|');
      showCertificate(key, lvl, { replay: true });
    });
    $('#goalInput').addEventListener('change', (e) => {
      const v = Math.max(1, Math.min(99, parseInt(e.target.value, 10) || 5));
      S.goal = v; save(); renderTopStats(); renderDashboard();
    });
    $('#exportBtn').addEventListener('click', () => {
      const blob = new Blob([JSON.stringify(S, null, 2)], { type: 'application/json' });
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = `interviewgym-progress-${todayKey()}.json`;
      a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 1000);
    });
    $('#importFile').addEventListener('change', async (e) => {
      const f = e.target.files[0];
      if (!f) return;
      try {
        const p = JSON.parse(await f.text());
        if (!p || typeof p !== 'object' || !p.days) throw new Error('not a InterviewGym export');
        await flush(false);
        await drainOutbox();
        const res = await api('POST', '/api/progress/import', p);
        S = merge(res.state);
        renderTopStats(); renderDashboard();
        toast(`Imported ✓ — ${res.added} new item${res.added === 1 ? '' : 's'} merged (nothing was overwritten)`);
      } catch (err) { toast(`Import failed: ${err.message}`); }
      e.target.value = '';
    });
    $('#resetBtn').addEventListener('click', async () => {
      if (!confirm('Reset all progress, streaks, certificates and drafts for this account?\n\nA snapshot is saved on the server first, so it can be restored.')) return;
      try {
        await flush(false);
        setOutbox([]);
        const res = await api('POST', '/api/progress/reset', {});
        S = merge(res.state);
        renderTopStats(); renderDashboard(); toast('Progress reset — a snapshot was saved first');
      } catch (err) { toast(`Reset failed: ${err.message}`); }
    });
    $('#restoreBtn').addEventListener('click', async () => {
      try {
        const snaps = await api('GET', '/api/snapshots');
        if (!snaps.length) { toast('No snapshots yet — they are created before every reset or import'); return; }
        const s = snaps[0];
        const when = new Date(s.created * 1000).toLocaleString();
        if (!confirm(`Restore the most recent snapshot (${s.reason.replace('before-', 'taken before ')}, ${when})?\n\nIt is merged back in — nothing you have now is removed.`)) return;
        await flush(false);
        await drainOutbox();
        const res = await api('POST', `/api/snapshots/${s.id}/restore`, {});
        S = merge(res.state);
        renderTopStats(); renderDashboard(); toast(`Restored ✓ — ${res.added} item${res.added === 1 ? '' : 's'} brought back`);
      } catch (err) { toast(`Restore failed: ${err.message}`); }
    });
  }

  /* ------------------------------ practice ------------------------------ */
  function filtered(cat) {
    const f = S.filters;
    const q = f.q.trim().toLowerCase();
    return QS.filter((x) => (cat === 'all' || x.cat === cat)
      && (f.diff === 'all' || x.diff === f.diff)
      && (cat === 'all' || !CATMAP[cat].chapters || f.chapter === 'all' || x.topic === f.chapter)
      && (f.type === 'all' || x.type === f.type)
      && (f.tag === 'all' || (x.tags || []).includes(f.tag))
      && (f.status === 'all' || (f.status === 'solved') === isSolved(x.id))
      && (!q || x.title.toLowerCase().includes(q) || (x.tags || []).join(' ').toLowerCase().includes(q)))
      .sort((a, b) => (cat === 'all' ? CATS.findIndex((c) => c.id === a.cat) - CATS.findIndex((c) => c.id === b.cat) : 0)
        || chapterRank(a) - chapterRank(b)
        || DIFF_RANK[a.diff] - DIFF_RANK[b.diff]
        || (a.type === 'mcq') - (b.type === 'mcq'));
  }

  function rowHTML(q) {
    const c = CATMAP[q.cat];
    const s = S.solved[q.id];
    const status = s ? (s.optimal ? 'done star' : 'done') : '';
    const tipText = s ? (s.optimal ? 'Solved · optimal complexity' : 'Solved') : 'Not solved yet';
    const ch = chapterOf(q);
    const cx = q.complexity ? ` · ⏱ ${esc(q.complexity.expected)}${q.complexity.space ? ` · 💾 ${esc(q.complexity.space)}` : ''}` : '';
    if (isLocked(q)) {
      return `<div class="clay-sm qrow locked" data-tip="${esc(lockReason(q))}" aria-disabled="true">
      <span class="qstatus lock">🔒</span>
      <span class="bubble" style="background:${c.color}">${ch ? ch.icon : c.icon}</span>
      <div class="qmain"><div class="qtitle">${esc(q.title)}</div>
        <div class="qmeta">${esc(lockReason(q))}</div></div>
      <span class="badge diff-${q.diff}">🔒 ${LEVEL[q.diff]}</span>
    </div>`;
    }
    return `<a class="clay-sm qrow" href="#/q/${q.id}">
      <span class="qstatus ${status}" data-tip="${tipText}">${s ? (s.optimal ? '★' : '✓') : ''}</span>
      <span class="bubble" style="background:${c.color}">${ch ? ch.icon : c.icon}</span>
      <div class="qmain"><div class="qtitle">${esc(q.title)}</div>
        <div class="qmeta">${esc(ch ? ch.name : c.name)} · ${TYPE_LABEL[q.type]}${cx}${q.tags && q.tags.length ? ' · ' + q.tags.map(esc).join(', ') : ''}</div></div>
      <span class="badge diff-${q.diff}">${LEVEL[q.diff]}</span>
    </a>`;
  }

  function renderPractice(cat) {
    const c = CATMAP[cat];
    document.title = `${c ? c.name : 'Practice'} · InterviewGym`;
    const allTags = ['LeetCode', 'Interview', 'Coding Round', 'Code Output', 'Basics', 'DP', 'Graphs'];
    const seg = (key, opts) => `<div class="seg" data-key="${key}">${opts.map(([v, l]) => `<button data-v="${v}" class="${S.filters[key] === v ? 'on' : ''}">${l}</button>`).join('')}</div>`;
    const sideItem = (id, name, icon, color, list) => `<a class="side-item ${cat === id ? 'active' : ''}" href="#/practice${id === 'all' ? '' : '/' + id}">
        <span class="bubble" style="background:${color}">${icon}</span><span>${esc(name)}</span><span class="count">${solvedIn(list)}/${list.length}</span></a>`;
    main.innerHTML = `
      <div class="practice">
        <aside class="clay side" aria-label="Categories">
          ${sideItem('all', 'All topics', '🌈', '#e6defe', QS)}
          ${CATS.map((x) => sideItem(x.id, x.name, x.icon, x.color, QS.filter((q) => q.cat === x.id))).join('')}
        </aside>
        <section>
          <div class="list-head"><a class="btn btn-sm" href="#/" style="margin-right:auto">← Dashboard</a></div>
          <div class="list-head"><h1>${c ? `${c.icon} ${esc(c.name)}` : 'All topics'}</h1><span class="muted" id="listCount" style="font-weight:800"></span></div>
          <div class="clay toolbar">
            <input class="search" id="search" placeholder="Search questions or tags…" value="${esc(S.filters.q)}">
            ${seg('diff', [['all', 'Any level'], ['Easy', 'Easy'], ['Medium', 'Mid-level'], ['Hard', 'Advanced']])}
            ${seg('type', [['all', 'All types'], ['code', 'Coding'], ['mcq', 'MCQ'], ['sql', 'SQL']])}
            ${seg('status', [['all', 'All'], ['todo', 'To do'], ['solved', 'Solved']])}
            ${seg('tag', [['all', 'Any tag'], ...allTags.map((t) => [t, t])])}
          </div>
          ${c && c.chapters ? `<div class="chapter-strip" id="chapterStrip"></div>` : ''}
          <div class="qlist" id="qlist"></div>
        </section>
      </div>`;
    const chapters = c && c.chapters ? c.chapters : null;
    if (chapters && S.filters.chapter !== 'all' && !chapters.some((x) => x.id === S.filters.chapter)) S.filters.chapter = 'all';

    const levelLine = (list) => ['Easy', 'Medium', 'Hard'].map((d) => {
      const l = list.filter((q) => q.diff === d);
      const key = list.length ? groupKey(list[0]) : null;
      const lockedLvl = key && !levelUnlocked(key, d);
      const doneLvl = key && l.length && levelDone(key, d);
      return `<span class="lvl diff-${d}${lockedLvl ? ' is-locked' : ''}" data-tip="${lockedLvl ? 'Locked' : doneLvl ? 'Completed — click the 🎓 to view the certificate' : 'Unlocked'}">${lockedLvl ? '🔒 ' : doneLvl ? '✓ ' : ''}${LEVEL[d]} <b>${solvedIn(l)}/${l.length}</b>${doneLvl && S.certs && S.certs[certKey(key, d)] ? ` <button class="cert-mini" data-cert="${esc(certKey(key, d))}" aria-label="View ${LEVEL[d]} certificate">🎓</button>` : ''}</span>`;
    }).join('');
    const chapterHead = (chObj, list) => {
      const all = QS.filter((q) => q.cat === cat && q.topic === chObj.id);
      const pct = all.length ? Math.round((solvedIn(all) / all.length) * 100) : 0;
      const coding = all.filter((q) => q.type !== 'mcq').length;
      return `<div class="chapter-head">
        <span class="bubble" style="background:${c.color}">${chObj.icon}</span>
        <div class="chapter-title"><h3>${esc(chObj.name)}</h3>
          <div class="lvl-line">${levelLine(all)}<span class="muted">· ${coding} coding · ${all.length - coding} MCQ</span></div></div>
        <div class="chapter-prog"><div class="bar"><i style="width:${pct}%"></i></div><span>${pct}%</span></div>
      </div>${list.length ? list.map(rowHTML).join('') : '<div class="empty" style="padding:14px">No questions in this chapter match the filters.</div>'}`;
    };
    const drawStrip = () => {
      if (!chapters) return;
      const chip = (id, label, icon, list) => `<button class="ch-chip ${S.filters.chapter === id ? 'on' : ''}" data-ch="${id}">
        <span>${icon}</span><span>${esc(label)}</span><small>${solvedIn(list)}/${list.length}</small></button>`;
      $('#chapterStrip').innerHTML = chip('all', 'All chapters', '📚', QS.filter((q) => q.cat === cat))
        + chapters.map((x) => chip(x.id, x.name, x.icon, QS.filter((q) => q.cat === cat && q.topic === x.id))).join('');
    };
    const draw = () => {
      const list = filtered(cat);
      $('#listCount').textContent = `${list.length} question${list.length === 1 ? '' : 's'}`;
      if (chapters) {
        const shown = S.filters.chapter === 'all' ? chapters : chapters.filter((x) => x.id === S.filters.chapter);
        const blocks = shown.map((x) => ({ x, l: list.filter((q) => q.topic === x.id) }))
          .filter((b) => b.l.length || S.filters.chapter !== 'all');
        $('#qlist').innerHTML = blocks.length
          ? blocks.map((b) => `<section class="clay chapter-block">${chapterHead(b.x, b.l)}</section>`).join('')
          : '<div class="clay empty">No questions match these filters.</div>';
        return;
      }
      const head = c ? (() => {
        const all = QS.filter((q) => q.cat === cat);
        return `<div class="clay chapter-block" style="padding:14px 16px"><div class="chapter-head" style="padding:0">
          <span class="bubble" style="background:${c.color}">${c.icon}</span>
          <div class="chapter-title"><h3>Level path</h3><div class="lvl-line">${levelLine(all)}</div></div></div></div>`;
      })() : '';
      $('#qlist').innerHTML = head + (list.length ? list.map(rowHTML).join('') : '<div class="clay empty">No questions match these filters.</div>');
    };
    $('#qlist').addEventListener('click', (e) => {
      const b = e.target.closest('[data-cert]');
      if (!b) return;
      e.preventDefault();
      const [key, lvl] = b.dataset.cert.split('|');
      showCertificate(key, lvl, { replay: true });
    });
    if (chapters) {
      drawStrip();
      $('#chapterStrip').addEventListener('click', (e) => {
        const b = e.target.closest('[data-ch]');
        if (!b) return;
        S.filters.chapter = b.dataset.ch;
        save(); drawStrip(); draw();
      });
    }
    $$('.seg').forEach((sg) => sg.addEventListener('click', (e) => {
      const b = e.target.closest('button');
      if (!b) return;
      S.filters[sg.dataset.key] = b.dataset.v;
      $$('button', sg).forEach((x) => x.classList.toggle('on', x === b));
      save(); draw();
    }));
    $('#search').addEventListener('input', (e) => { S.filters.q = e.target.value; save(); draw(); });
    draw();
  }

  /* ------------------------------ question shell ------------------------------ */
  function renderQuestion(q) {
    const c = CATMAP[q.cat];
    document.title = `${q.title} · InterviewGym`;
    const siblings = QS.filter((x) => x.cat === q.cat)
      .sort((a, b) => chapterRank(a) - chapterRank(b) || DIFF_RANK[a.diff] - DIFF_RANK[b.diff] || (a.type === 'mcq') - (b.type === 'mcq'));
    const ch = chapterOf(q);
    const i = siblings.indexOf(q);
    const prev = siblings[i - 1], next = siblings[i + 1];
    const s = S.solved[q.id];
    const opened = Date.now();

    if (isLocked(q)) {
      const key = groupKey(q);
      const need = blockingLevel(q);
      const todo = levelQs(key, need).filter((x) => !isSolved(x.id));
      const total = levelQs(key, need).length;
      main.innerHTML = `
        <div class="qhead"><a class="btn btn-sm" href="#/practice/${q.cat}">← ${esc(c.name)}</a></div>
        <section class="clay lock-card">
          <div class="lock-icon">🔒</div>
          <h1>${LEVEL[q.diff]} is locked</h1>
          <p class="muted">“${esc(q.title)}” opens after you finish every <b>${LEVEL[need]}</b> question in <b>${esc(groupName(key))}</b>.</p>
          <div class="lock-prog"><div class="bar"><i style="width:${Math.round(((total - todo.length) / total) * 100)}%"></i></div><span>${total - todo.length}/${total} ${LEVEL[need]} done</span></div>
          <div class="sub-label" style="margin:18px 0 10px">Still to solve</div>
          <div class="qlist">${todo.map(rowHTML).join('')}</div>
        </section>`;
      return;
    }

    main.innerHTML = `
      <div class="qhead">
        <a class="btn btn-sm" href="#/practice/${q.cat}">← ${esc(c.name)}</a>
        <div class="qhead-title">
          <h1>${esc(q.title)}</h1>
          <div class="badges">
            <span class="badge diff-${q.diff}">${LEVEL[q.diff]}</span>
            ${ch ? `<a class="badge" href="#/practice/${q.cat}" data-chapter="${ch.id}">${ch.icon} ${esc(ch.name)}</a>` : ''}
            <span class="badge">${TYPE_LABEL[q.type]}</span>
            ${(q.tags || []).map((t) => `<span class="badge">${esc(t)}</span>`).join('')}
            ${s ? `<span class="badge" style="color:var(--ok)">✓ Solved${s.optimal ? ' · ★ optimal' : ''}${s.bestMs ? ` · best ${fmtDur(s.bestMs)}` : ''}</span>` : ''}
          </div>
        </div>
        <div class="qhead-right">
          <span class="clay-sm timer" id="qtimer" data-tip="Time on this question">⏱ 00:00</span>
          ${prev ? `<a class="btn btn-sm" href="#/q/${prev.id}" data-tip="${esc(prev.title)}">‹</a>` : ''}
          ${next ? `<a class="btn btn-sm" href="#/q/${next.id}" data-tip="${esc(next.title)}">›</a>` : ''}
        </div>
      </div>
      <div id="qbody"></div>`;

    $$('[data-chapter]').forEach((a) => a.addEventListener('click', () => { S.filters.chapter = a.dataset.chapter; save(); }));
    const timerEl = $('#qtimer');
    const iv = setInterval(() => { timerEl.textContent = `⏱ ${fmtClock(Date.now() - opened)}`; }, 1000);
    cleanups.push(() => clearInterval(iv));
    const elapsed = () => Date.now() - opened;

    if (q.type === 'mcq') renderMCQ(q, elapsed, next);
    else renderCoding(q, elapsed, next);
  }

  /* ------------------------------ MCQ ------------------------------ */
  function renderMCQ(q, elapsed, next) {
    $('#qbody').innerHTML = `
      <div class="q-layout single">
        <section class="clay mcq">
          <div class="q-text">${q.q}</div>
          ${q.code ? `<pre class="code-block">${esc(q.code)}</pre>` : ''}
          <div class="options" role="radiogroup">
            ${q.options.map((o, i) => `<button class="opt" role="radio" aria-checked="false" data-i="${i}"><span class="opt-key">${'ABCD'[i]}</span><span>${md(o)}</span></button>`).join('')}
          </div>
          <div class="mcq-actions">
            <button class="btn btn-primary" id="checkBtn" disabled>Check answer</button>
            <span class="muted" style="font-size:13px;font-weight:700">Keys: 1–4 to pick, Enter to check</span>
          </div>
          <div id="explain"></div>
        </section>
      </div>`;
    let picked = null, locked = false;
    const opts = $$('.opt');
    const pick = (i) => {
      if (locked) return;
      picked = i;
      opts.forEach((o, j) => { o.classList.toggle('sel', j === i); o.setAttribute('aria-checked', String(j === i)); });
      $('#checkBtn').disabled = false;
    };
    const check = () => {
      if (picked === null) return;
      if (locked) { // second press = retry / next
        if (picked === q.answer && next) location.hash = `#/q/${next.id}`;
        else reset();
        return;
      }
      locked = true;
      const ok = picked === q.answer;
      opts.forEach((o, j) => {
        o.disabled = true;
        o.classList.remove('sel');
        if (j === q.answer) o.classList.add('right');
        else if (j === picked) o.classList.add('wrong');
      });
      record(q, ok, { ms: elapsed() });
      $('#explain').innerHTML = `<div class="explain ${ok ? 'ok' : 'bad'}"><h3>${ok ? '✓ Correct!' : `✗ Not quite — the answer is ${'ABCD'[q.answer]}`}</h3><div>${md(q.explain)}</div></div>`;
      $('#checkBtn').textContent = ok ? (next ? 'Next question →' : 'Done ✓') : 'Try again';
      if (ok) toast(`+1 today · ${dayCount(todayKey())}/${S.goal}`);
    };
    const reset = () => {
      locked = false; picked = null;
      opts.forEach((o) => { o.disabled = false; o.className = 'opt'; o.setAttribute('aria-checked', 'false'); });
      $('#explain').innerHTML = '';
      $('#checkBtn').textContent = 'Check answer';
      $('#checkBtn').disabled = true;
    };
    opts.forEach((o) => o.addEventListener('click', () => pick(Number(o.dataset.i))));
    $('#checkBtn').addEventListener('click', check);
    const onKey = (e) => {
      if (e.target.matches('input, textarea')) return;
      const n = '1234'.indexOf(e.key) >= 0 ? '1234'.indexOf(e.key) : 'abcd'.indexOf(e.key.toLowerCase());
      if (n >= 0 && n < q.options.length && e.key.length === 1) pick(n);
      else if (e.key === 'Enter' && picked !== null) { e.preventDefault(); check(); }
    };
    document.addEventListener('keydown', onKey);
    cleanups.push(() => document.removeEventListener('keydown', onKey));
  }

  /* ------------------------------ coding + SQL ------------------------------ */
  function makeEditor(host, value, mode, onRun, onSubmit) {
    if (window.CodeMirror) {
      const ta = document.createElement('textarea');
      host.appendChild(ta);
      const keys = { 'Ctrl-Enter': onRun, 'Cmd-Enter': onRun, 'Shift-Ctrl-Enter': onSubmit, 'Shift-Cmd-Enter': onSubmit };
      const cm = window.CodeMirror.fromTextArea(ta, {
        value, mode, lineNumbers: true, indentUnit: 4, tabSize: 4, indentWithTabs: false, lineWrapping: false,
        extraKeys: {
          ...keys,
          Tab: (c) => (c.somethingSelected() ? c.indentSelection('add') : c.replaceSelection('    ', 'end')),
          'Shift-Tab': (c) => c.indentSelection('subtract'),
        },
      });
      cm.setValue(value);
      let marked = null;
      return {
        get: () => cm.getValue(),
        set: (v) => cm.setValue(v),
        onChange: (f) => cm.on('change', f),
        markLine: (n) => {
          if (marked !== null) cm.removeLineClass(marked, 'background', 'cm-error-line');
          marked = null;
          if (n && n - 1 < cm.lineCount()) { marked = n - 1; cm.addLineClass(marked, 'background', 'cm-error-line'); }
        },
        refresh: () => cm.refresh(),
      };
    }
    const ta = document.createElement('textarea');
    ta.className = 'fallback-editor';
    ta.spellcheck = false;
    ta.value = value;
    ta.addEventListener('keydown', (e) => {
      if (e.key === 'Tab') { e.preventDefault(); ta.setRangeText('    ', ta.selectionStart, ta.selectionEnd, 'end'); }
      if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) { e.preventDefault(); (e.shiftKey ? onSubmit : onRun)(); }
    });
    host.appendChild(ta);
    return { get: () => ta.value, set: (v) => { ta.value = v; }, onChange: (f) => ta.addEventListener('input', f), markLine: () => {}, refresh: () => {} };
  }

  function renderCoding(q, elapsed, next) {
    const isSQL = q.type === 'sql';
    const solLang = isSQL ? 'SQL' : 'Python';
    $('#qbody').innerHTML = `
      <div class="q-layout">
        <section class="clay prompt">
          ${q.prompt}
          ${q.complexity ? `<div class="cx-target">
              <div class="cx-cell"><div class="k">⏱ Time</div><div class="v">${esc(q.complexity.expected)}</div></div>
              <div class="cx-cell"><div class="k">💾 Space</div><div class="v">${esc(q.complexity.space || '—')}</div></div>
            </div>
            <p class="muted" style="font-size:13px;margin:8px 0 0">${q.complexity.timed === false
              ? 'Not timed: the output itself grows exponentially, so it is graded on correctness only.'
              : 'Time is checked by measuring your code on growing inputs. Space is the target to discuss in an interview.'}</p>` : ''}
          ${q.hints && q.hints.length ? `<details class="fold"><summary>Hints (${q.hints.length})</summary><div class="fold-body"><ul class="hint-list">${q.hints.map((h) => `<li>${h}</li>`).join('')}</ul></div></details>` : ''}
          <details class="fold" id="solFold"><summary>Reference solution (try first!)</summary><div class="fold-body"><pre>${esc(q.solution)}</pre></div></details>
        </section>
        <section class="workspace">
          <div class="clay editor-card">
            <div class="editor-bar"><span>${isSQL ? '🗄️ SQLite' : '🐍 Python 3.12'}</span><span>·</span><span>${isSQL ? 'one SELECT statement' : `implement <code>${esc(q.fn)}</code>`}</span><span class="grow"></span>
              <button class="btn btn-sm" id="resetCode" data-tip="Restore the starter code">↺ Reset</button></div>
            <div class="editor-wrap" id="editorHost"></div>
            <div class="editor-actions">
              <span class="kbd-hint">⌘/Ctrl+Enter run · +Shift submit</span>
              <button class="btn" id="runBtn">▶ Run ${isSQL ? 'on sample' : 'examples'}</button>
              <button class="btn btn-ok" id="submitBtn">✓ Submit</button>
            </div>
          </div>
          <div class="results" id="results">
            <div class="clay result-card"><div class="cx-note">${isSQL
              ? 'Run executes your query on the sample data. Submit grades it against every hidden dataset and shows the query plan.'
              : `Run checks the visible examples. Submit runs them plus ${q.hidden} random hidden tests against a reference solution${q.complexity && q.complexity.timed !== false ? ', then measures how your runtime grows to estimate time complexity' : ''}.`}
              ${runner.state === 'idle' || runner.state === 'loading' ? '<br><br>⏳ The Python runtime (~10 MB) downloads once and is then cached by the browser.' : ''}</div></div>
          </div>
        </section>
      </div>`;

    const draftKey = q.id;
    const ed = makeEditor($('#editorHost'), S.drafts[draftKey] ?? q.starter, isSQL ? 'text/x-sqlite' : 'python', () => go(false), () => go(true));
    let saveT = null;
    ed.onChange(() => {
      ed.markLine(null);
      clearTimeout(saveT);
      saveT = setTimeout(() => saveDraft(draftKey, ed.get()), 400);
    });
    cleanups.push(() => {
      clearTimeout(saveT);
      const cur = ed.get();
      if (cur !== (S.drafts[draftKey] ?? q.starter)) saveDraft(draftKey, cur);
    });
    $('#resetCode').addEventListener('click', () => {
      if (!confirm('Replace your code with the starter template?')) return;
      clearTimeout(saveT);
      ed.set(q.starter);
      clearTimeout(saveT);
      saveDraft(draftKey, null);
    });
    $('#runBtn').addEventListener('click', () => go(false));
    $('#submitBtn').addEventListener('click', () => go(true));
    runner.ensure().catch(() => {});

    let busy = false;
    async function go(submit) {
      if (busy) return;
      busy = true;
      $('#runBtn').disabled = $('#submitBtn').disabled = true;
      const code = ed.get();
      if (code !== S.drafts[draftKey]) saveDraft(draftKey, code);
      const out = $('#results');
      const waitCard = (title, sub) => `<div class="clay result-card"><div class="verdict v-wait"><span class="v-icon"><span>◠</span></span><div><div class="v-title">${title}</div><div class="v-sub">${sub}</div></div></div></div>`;
      out.innerHTML = waitCard(runner.state === 'ready' ? (submit ? 'Judging…' : 'Running…') : 'Starting Python…',
        runner.state === 'ready' ? (submit ? 'Running visible + hidden tests' : 'Running the examples') : 'First load downloads the runtime — this happens once');
      try {
        if (isSQL) await goSQL(code, submit, out);
        else await goPython(code, submit, out, waitCard);
      } finally {
        busy = false;
        const rb = $('#runBtn'), sb = $('#submitBtn');
        if (rb) rb.disabled = false;
        if (sb) sb.disabled = false;
      }
    }

    async function goPython(code, submit, out, waitCard) {
      const job = {
        code, fn: q.fn, solution: q.solution, gen: q.gen, check: q.check || null, compare: q.compare,
        examples: q.examples, hidden: submit ? q.hidden : 0, small: q.small || null,
        argtypes: q.argtypes || null, rettype: q.rettype || null, inplace: q.inplace ?? null,
      };
      const timed = !!q.complexity && q.complexity.timed !== false;
      let res;
      try {
        res = await runner.run('tests', job, submit ? 20000 : 12000);
      } catch (e) {
        res = e.timeout
          ? { verdict: 'Time Limit Exceeded', error: { message: 'Your code ran too long (infinite loop or far too slow). The runtime was restarted.' }, cases: [], passed: 0, total: 0 }
          : { verdict: 'Error', error: { message: `Could not run Python: ${e.message}. Check your internet connection (Pyodide loads from a CDN the first time).` }, cases: [], passed: 0, total: 0 };
      }
      if (!document.body.contains(out)) return;
      ed.markLine(res.error && res.error.line);
      let html = testsCard(res, submit);
      out.innerHTML = html;
      wireCases(out, res);
      if (!submit) return;

      const correct = res.verdict === 'Accepted';
      let cx = null;
      if (correct && timed) {
        out.insertAdjacentHTML('beforeend', `<div id="cxSlot">${waitCard('Measuring time complexity…', 'Timing your code on inputs of doubling size')}</div>`);
        try {
          cx = await runner.run('complexity', { code, fn: q.fn, gen: q.gen, complexity: q.complexity, argtypes: q.argtypes || null }, 40000);
        } catch (e) {
          cx = e.timeout ? { timeout: true, expected: q.complexity.expected, points: [], optimal: false } : { error: { message: e.message }, expected: q.complexity.expected, points: [] };
        }
        if (!document.body.contains(out)) return;
        $('#cxSlot').outerHTML = complexityCard(cx);
      }
      const optimal = correct && (!timed || !!(cx && cx.optimal));
      record(q, correct, { ms: elapsed(), optimal });
      if (correct) {
        toast(optimal ? `Accepted ★ optimal · ${dayCount(todayKey())}/${S.goal} today` : `Accepted · ${dayCount(todayKey())}/${S.goal} today — complexity can improve`);
        if (next) out.insertAdjacentHTML('beforeend', `<a class="btn btn-primary" style="align-self:flex-end" href="#/q/${next.id}">Next: ${esc(next.title)} →</a>`);
      }
    }

    async function goSQL(code, submit, out) {
      let res;
      try {
        res = await runner.run('sql', { code, solution: q.solution, datasets: submit ? q.datasets : q.datasets.slice(0, 1), ordered: !!q.ordered }, 20000);
      } catch (e) {
        res = { verdict: e.timeout ? 'Time Limit Exceeded' : 'Error', error: { message: e.timeout ? 'Query ran too long.' : `Could not run SQLite: ${e.message}` }, cases: [], passed: 0, total: 0 };
      }
      if (!document.body.contains(out)) return;
      out.innerHTML = sqlCard(res, submit);
      wireSqlCases(out, res);
      if (!submit) return;
      const correct = res.verdict === 'Accepted';
      record(q, correct, { ms: elapsed(), optimal: correct });
      if (correct) {
        toast(`Accepted · ${dayCount(todayKey())}/${S.goal} today`);
        if (next) out.insertAdjacentHTML('beforeend', `<a class="btn btn-primary" style="align-self:flex-end" href="#/q/${next.id}">Next: ${esc(next.title)} →</a>`);
      }
    }
  }

  function verdictClass(v) {
    return v === 'Accepted' ? 'v-ok' : v === 'Time Limit Exceeded' ? 'v-warn' : 'v-bad';
  }
  function verdictIcon(v) { return v === 'Accepted' ? '✓' : v === 'Time Limit Exceeded' ? '⏱' : '✗'; }

  function testsCard(res, submit) {
    const v = res.verdict || 'Error';
    const total = res.total || 0, passed = res.passed || 0;
    const pct = total ? Math.round((passed / total) * 1000) / 10 : 0;
    const label = submit ? v : (v === 'Accepted' ? 'Examples passed' : v);
    const sub = total ? `${passed}/${total} test cases passed${res.avg_ms != null ? ` · avg ${res.avg_ms < 0.1 ? '<0.1' : res.avg_ms} ms per case` : ''}${submit ? '' : ' · Submit to run hidden tests'}` : '';
    const firstBad = (res.cases || []).findIndex((c) => !c.ok);
    const sel = firstBad >= 0 ? firstBad : 0;
    return `<div class="clay result-card">
      <div class="verdict ${verdictClass(v)}"><span class="v-icon">${verdictIcon(v)}</span><div><div class="v-title">${esc(label)}</div><div class="v-sub">${sub}</div></div></div>
      ${total ? `<div class="acc-row"><span>Accuracy</span><div class="bar ${passed === total ? 'ok' : 'bad'}"><i style="width:${pct}%"></i></div><span>${pct}%</span></div>` : ''}
      ${res.error ? `<pre class="err">${res.error.line ? `Line ${res.error.line}: ` : ''}${esc(res.error.message)}</pre>` : ''}
      ${(res.cases || []).length ? `<div><div class="sub-label" style="margin-bottom:8px">Test cases</div><div class="case-dots">${res.cases.map((c, i) => `<button class="case-dot ${c.ok ? 'ok' : 'bad'}${i === sel ? ' sel' : ''}" data-ci="${i}" data-tip="${c.visible ? 'Example' : 'Hidden'} #${i + 1}${c.ok ? ' · passed' : ' · failed'}">${c.visible ? 'E' : ''}</button>`).join('')}</div></div>
        <div class="case-detail" id="caseDetail">${caseDetail(res.cases[sel], sel)}</div>` : ''}
      ${res.stdout ? `<div><div class="sub-label" style="margin-bottom:6px">stdout</div><pre class="stdout">${esc(res.stdout)}</pre></div>` : ''}
    </div>`;
  }

  function caseDetail(c, i) {
    if (!c) return '';
    return `<b>Case</b><code>${c.visible ? 'Example' : 'Hidden'} #${i + 1} · ${c.ok ? '<span class="is-ok">passed</span>' : '<span class="is-bad">failed</span>'}${c.ms != null ? ` · ${c.ms} ms` : ''}</code>
      <b>Input</b><code>${esc(c.input)}</code>
      <b>Expected</b><code>${esc(c.expected)}</code>
      ${c.error ? `<b>Error</b><code class="is-bad">${c.error.line ? `Line ${c.error.line}: ` : ''}${esc(c.error.message)}</code>` : `<b>Output</b><code class="${c.ok ? 'is-ok' : 'is-bad'}">${esc(c.got)}</code>`}`;
  }

  function wireCases(root, res) {
    $$('.case-dot', root).forEach((b) => b.addEventListener('click', () => {
      $$('.case-dot', root).forEach((x) => x.classList.toggle('sel', x === b));
      $('#caseDetail', root).innerHTML = caseDetail(res.cases[Number(b.dataset.ci)], Number(b.dataset.ci));
    }));
  }

  function complexityCard(cx) {
    const pts = cx.points || [];
    let verdictHTML, note;
    if (cx.timeout) {
      verdictHTML = `<div class="verdict v-warn"><span class="v-icon">⏱</span><div><div class="v-title">Too slow on large inputs</div><div class="v-sub">Correct, but timing timed out — likely exponential or high-degree polynomial</div></div></div>`;
      note = 'The runtime was restarted. Look for repeated work you could memoise or a data structure that avoids nested scans.';
    } else if (cx.error) {
      verdictHTML = `<div class="verdict v-bad"><span class="v-icon">✗</span><div><div class="v-title">Crashed on a large input</div><div class="v-sub">${esc(cx.error.message)}</div></div></div>`;
      note = 'Common causes: RecursionError from deep recursion (use an explicit stack) or mutating inputs.';
    } else if (cx.optimal) {
      verdictHTML = `<div class="verdict v-ok"><span class="v-icon">★</span><div><div class="v-title">Optimal complexity</div><div class="v-sub">Your runtime grows no faster than ${esc(cx.expected)}</div></div></div>`;
      note = '';
    } else {
      verdictHTML = `<div class="verdict v-warn"><span class="v-icon">!</span><div><div class="v-title">Correct, but not optimal</div><div class="v-sub">Measured ${esc(cx.label || '?')} — target is ${esc(cx.expected)}</div></div></div>`;
      note = 'It still counts as solved. Resubmit a faster version to earn the ★.';
    }
    const st = cx.static;
    const staticTxt = st ? `loop nesting ${st.loop_depth}${st.recursive ? ' · recursive' : ''}${st.sorts ? ' · sorts' : ''}` : '—';
    return `<div class="clay result-card">
      ${verdictHTML}
      <div class="cx-grid">
        <div class="cx-cell"><div class="k">Target</div><div class="v">${esc(cx.expected)}</div></div>
        <div class="cx-cell"><div class="k">Measured</div><div class="v">${esc(cx.label || (cx.timeout ? 'timed out' : '—'))}</div>${cx.slope != null ? `<div class="cx-note">growth exponent ≈ ${cx.slope}</div>` : ''}</div>
        <div class="cx-cell"><div class="k">Static scan</div><div class="v" style="font-size:14px">${esc(staticTxt)}</div></div>
      </div>
      ${pts.length >= 2 ? cxChart(pts, cx.slope) : ''}
      <div class="cx-note">How it works: your function is timed at n, 2n, 4n… and the slope of log(time) vs log(n) estimates the polynomial degree (≈0 → O(1)/O(log n), ≈1 → O(n)/O(n log n), ≈2 → O(n²)). ${note}</div>
    </div>`;
  }

  function cxChart(pts, slope) {
    const W = 520, H = 190, L = 58, R = 14, T = 14, B = 34;
    const xs = pts.map((p) => Math.log2(p[0]));
    const ys = pts.map((p) => Math.log10(Math.max(p[1], 1e-7)));
    const x0 = Math.min(...xs), x1 = Math.max(...xs);
    let y0 = Math.min(...ys), y1 = Math.max(...ys);
    if (y1 - y0 < 0.5) { const m = (y0 + y1) / 2; y0 = m - 0.25; y1 = m + 0.25; }
    const X = (v) => L + ((v - x0) / Math.max(1e-9, x1 - x0)) * (W - L - R);
    const Y = (v) => T + (1 - (v - y0) / Math.max(1e-9, y1 - y0)) * (H - T - B);
    const path = pts.map((p, i) => `${i ? 'L' : 'M'}${X(xs[i]).toFixed(1)},${Y(ys[i]).toFixed(1)}`).join(' ');
    const dots = pts.map((p, i) => `<circle cx="${X(xs[i]).toFixed(1)}" cy="${Y(ys[i]).toFixed(1)}" r="4.5" fill="var(--primary)" stroke="var(--surface)" stroke-width="2"><title>n = ${p[0].toLocaleString()} → ${fmtTime(p[1])}</title></circle>`).join('');
    const xt = [0, Math.floor((pts.length - 1) / 2), pts.length - 1].filter((v, i, a) => a.indexOf(v) === i)
      .map((i) => `<text x="${X(xs[i])}" y="${H - 12}" text-anchor="middle">n=${pts[i][0] >= 1024 ? Math.round(pts[i][0] / 1024) + 'k' : pts[i][0]}</text>`).join('');
    const yt = [y0, y1].map((v) => `<text x="${L - 8}" y="${Y(v) + 3}" text-anchor="end">${fmtTime(10 ** v)}</text>`).join('');
    return `<div class="well" style="padding:8px 6px"><svg class="cx-chart" viewBox="0 0 ${W} ${H}" role="img" aria-label="Runtime vs input size, log-log${slope != null ? `, slope ${slope}` : ''}">
      <line class="axis" x1="${L}" y1="${H - B}" x2="${W - R}" y2="${H - B}"/><line class="axis" x1="${L}" y1="${T}" x2="${L}" y2="${H - B}"/>
      <path d="${path}" fill="none" stroke="var(--primary-2)" stroke-width="3" stroke-linejoin="round" stroke-linecap="round"/>
      ${dots}${xt}${yt}
      <text x="${W - R}" y="${T + 8}" text-anchor="end">log–log · time per call</text>
    </svg></div>`;
  }

  function tableHTML(cols, rows) {
    if (!rows || !rows.length) return '<div class="cx-note" style="padding:10px 12px">(no rows)</div>';
    return `<div class="tbl-wrap"><table class="tbl"><thead><tr>${(cols || []).map((c) => `<th>${esc(c)}</th>`).join('')}</tr></thead>
      <tbody>${rows.map((r) => `<tr>${r.map((v) => `<td>${v === null ? '<span class="muted">NULL</span>' : esc(v)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
  }

  function sqlCard(res, submit) {
    const v = res.verdict || 'Error';
    const total = res.total || 0, passed = res.passed || 0;
    const pct = total ? Math.round((passed / total) * 100) : 0;
    const label = submit ? v : (v === 'Accepted' ? 'Matches on sample data' : v);
    const firstBad = (res.cases || []).findIndex((c) => !c.ok);
    const sel = firstBad >= 0 ? firstBad : 0;
    return `<div class="clay result-card">
      <div class="verdict ${verdictClass(v)}"><span class="v-icon">${verdictIcon(v)}</span><div><div class="v-title">${esc(label)}</div>
        <div class="v-sub">${total ? `${passed}/${total} dataset${total === 1 ? '' : 's'} matched` : ''}${submit ? '' : ' · Submit to check hidden datasets'}</div></div></div>
      ${total ? `<div class="acc-row"><span>Accuracy</span><div class="bar ${passed === total ? 'ok' : 'bad'}"><i style="width:${pct}%"></i></div><span>${pct}%</span></div>` : ''}
      ${res.error ? `<pre class="err">${esc(res.error.message)}</pre>` : ''}
      ${(res.cases || []).length > 1 ? `<div class="case-dots">${res.cases.map((c, i) => `<button class="case-dot ${c.ok ? 'ok' : 'bad'}${i === sel ? ' sel' : ''}" data-ci="${i}" data-tip="Dataset ${i + 1}">${i + 1}</button>`).join('')}</div>` : ''}
      <div id="sqlDetail">${sqlDetail(res.cases && res.cases[sel])}</div>
      ${res.plan && res.plan.length ? `<div><div class="sub-label" style="margin-bottom:6px">Query plan (EXPLAIN QUERY PLAN)</div><pre class="stdout">${esc(res.plan.join('\n'))}</pre>
        <div class="cx-note" style="margin-top:6px">SCAN = full table pass · SEARCH … USING INDEX = index seek · TEMP B-TREE = extra sort/group step.</div></div>` : ''}
    </div>`;
  }
  function sqlDetail(c) {
    if (!c) return '';
    return `<div class="two-col">
      <div><div class="sub-label" style="margin-bottom:6px">Your output ${c.got_count != null ? `(${c.got_count} rows)` : ''}</div>${c.error ? `<pre class="err">${esc(c.error.message)}</pre>` : tableHTML(c.cols, c.got)}</div>
      <div><div class="sub-label" style="margin-bottom:6px">Expected ${c.exp_count != null ? `(${c.exp_count} rows)` : ''}</div>${tableHTML(c.expected_cols, c.expected)}</div>
    </div>`;
  }
  function wireSqlCases(root, res) {
    $$('.case-dot', root).forEach((b) => b.addEventListener('click', () => {
      $$('.case-dot', root).forEach((x) => x.classList.toggle('sel', x === b));
      $('#sqlDetail', root).innerHTML = sqlDetail(res.cases[Number(b.dataset.ci)]);
    }));
  }

  /* ------------------------------ boot ------------------------------ */
  $('#logoutBtn').addEventListener('click', async () => {
    $('#logoutBtn').disabled = true;
    await flush(false);
    await drainOutbox();
    try { await fetch('/api/logout', { method: 'POST', credentials: 'same-origin', headers: { 'Content-Type': 'application/json' }, body: '{}' }); } catch (e) { /* ignore */ }
    toLogin();
  });

  (async () => {
    try {
      const r = await fetch('/api/me', { credentials: 'same-origin' });
      if (r.status === 401) return toLogin();
      if (!r.ok) throw new Error(`server returned ${r.status}`);
      USER = await r.json();
      booted = true;
      await drainOutbox(); // deliver anything queued while offline before reading state
      S = merge(await api('GET', '/api/state'));
    } catch (e) {
      booted = false;
      main.innerHTML = `<div class="clay empty">Could not reach the InterviewGym server (${esc(e.message)}). Start it with <code>.venv/bin/python server.py</code> and reload.</div>`;
      return;
    }
    backfillCerts();
    $('#userChip').textContent = `👤 ${USER.username}`;
    $('#userChip').dataset.tip = `Signed in · codes go to ${USER.email}`;
    applyTheme();
    renderTopStats();
    onRoute();
    // keep "today" correct across midnight
    setInterval(renderTopStats, 60000);
  })();
})();
