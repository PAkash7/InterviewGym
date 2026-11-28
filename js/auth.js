/* InterviewGym — login / register / OTP flow */
(function () {
  'use strict';
  const $ = (s) => document.querySelector(s);
  let mode = 'login';
  let challenge = null;
  let timers = [];

  // theme follows what the app last used on this device (cosmetic only)
  try { const t = localStorage.getItem('prepclay.theme'); if (t) document.documentElement.setAttribute('data-theme', t); } catch (e) { /* ignore */ }

  async function api(path, body) {
    const r = await fetch(path, {
      method: 'POST', credentials: 'same-origin',
      headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body),
    });
    let data = {};
    try { data = await r.json(); } catch (e) { /* empty */ }
    if (!r.ok) {
      let msg = data.error || `Request failed (${r.status})`;
      if (Array.isArray(data.detail)) msg = validationMsg(data.detail);
      const err = new Error(msg); err.status = r.status; throw err;
    }
    return data;
  }
  function validationMsg(detail) {
    const f = detail[0] && detail[0].loc ? detail[0].loc[detail[0].loc.length - 1] : '';
    return ({
      username: 'Username must be 3–32 characters: letters, numbers, _ . -',
      password: 'Password must be at least 8 characters.',
      email: 'Enter a valid email address.',
      code: 'Enter all 6 digits.',
    })[f] || 'Please check the form.';
  }
  const showErr = (id, msg) => { const el = $(id); el.textContent = msg || ''; el.hidden = !msg; };

  /* ---- tabs ---- */
  document.querySelectorAll('.auth-tabs a').forEach((a) => a.addEventListener('click', (e) => {
    e.preventDefault();
    mode = a.dataset.mode;
    document.querySelectorAll('.auth-tabs a').forEach((x) => x.classList.toggle('active', x === a));
    document.querySelector('.reg-only').hidden = mode !== 'register';
    document.querySelector('[name=password]').autocomplete = mode === 'register' ? 'new-password' : 'current-password';
    $('#userLabel').textContent = mode === 'register' ? 'Username' : 'Username or email';
    document.querySelector('[name=username]').placeholder = mode === 'register' ? 'e.g. akash_dev' : 'e.g. akash_dev or you@example.com';
    $('#credBtn').textContent = mode === 'register' ? 'Create account →' : 'Continue →';
    showErr('#credError', '');
  }));

  /* ---- step 1 ---- */
  $('#credForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    const f = e.target;
    const username = f.username.value.trim();
    const password = f.password.value;
    showErr('#credError', '');
    if (!username) return showErr('#credError', 'Enter your username or email.');
    if (password.length < 8) return showErr('#credError', 'Password must be at least 8 characters.');
    let body = { username, password };
    if (mode === 'register') {
      const email = f.email.value.trim();
      if (!/^[A-Za-z0-9_.-]{3,32}$/.test(username)) return showErr('#credError', 'Username must be 3–32 characters: letters, numbers, _ . -');
      if (password !== f.password2.value) return showErr('#credError', 'Passwords do not match.');
      if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) return showErr('#credError', 'Enter a valid email address — your sign-in codes go there.');
      body = { ...body, email };
    }
    $('#credBtn').disabled = true;
    try {
      const res = await api(mode === 'register' ? '/api/register' : '/api/login', body);
      f.password.value = ''; if (f.password2) f.password2.value = '';
      openOtp(res);
    } catch (err) {
      showErr('#credError', err.message);
    } finally {
      $('#credBtn').disabled = false;
    }
  });

  /* ---- step 2 ---- */
  const boxes = Array.from(document.querySelectorAll('#otpBoxes input'));
  const code = () => boxes.map((b) => b.value).join('');

  function openOtp(res) {
    challenge = res.challenge_id;
    $('#stepCreds').hidden = true;
    $('#stepOtp').hidden = false;
    $('#otpWhere').textContent = res.channel === 'console'
      ? `A 6-digit code was created for ${res.destination}.`
      : `We emailed a 6-digit code to ${res.destination}. Check spam if it doesn't arrive within a minute.`;
    const dev = $('#devOtp');
    if (res.dev_code) {
      dev.innerHTML = `<b>Dev mode</b> — email sending isn't set up yet, so here is your code: <code>${String(res.dev_code).replace(/\D/g, '')}</code><br><small>Fill in the <code>SMTP_*</code> settings in <code>.env</code> to email real codes.</small>`;
      dev.hidden = false;
    } else dev.hidden = true;
    boxes.forEach((b) => { b.value = ''; });
    showErr('#otpError', '');
    boxes[0].focus();
    startTimers(res.expires_in, res.resend_in);
  }

  function startTimers(expiresIn, resendIn) {
    timers.forEach(clearInterval);
    const exp = Date.now() + expiresIn * 1000;
    const resendAt = Date.now() + resendIn * 1000;
    const tick = () => {
      const left = Math.max(0, Math.round((exp - Date.now()) / 1000));
      $('#otpExpiry').textContent = left ? `Code expires in ${Math.floor(left / 60)}:${String(left % 60).padStart(2, '0')}` : 'Code expired — request a new one.';
      const r = Math.max(0, Math.round((resendAt - Date.now()) / 1000));
      $('#resendBtn').disabled = r > 0;
      $('#resendBtn').textContent = r > 0 ? `Resend in ${r}s` : 'Resend code';
    };
    tick();
    timers = [setInterval(tick, 1000)];
  }

  boxes.forEach((b, i) => {
    b.addEventListener('input', () => {
      b.value = b.value.replace(/\D/g, '').slice(-1);
      if (b.value && i < boxes.length - 1) boxes[i + 1].focus();
      if (code().length === 6) $('#otpForm').requestSubmit();
    });
    b.addEventListener('keydown', (e) => {
      if (e.key === 'Backspace' && !b.value && i > 0) boxes[i - 1].focus();
      if (e.key === 'ArrowLeft' && i > 0) boxes[i - 1].focus();
      if (e.key === 'ArrowRight' && i < boxes.length - 1) boxes[i + 1].focus();
    });
    b.addEventListener('paste', (e) => {
      const digits = (e.clipboardData.getData('text') || '').replace(/\D/g, '').slice(0, 6);
      if (!digits) return;
      e.preventDefault();
      digits.split('').forEach((d, j) => { if (boxes[j]) boxes[j].value = d; });
      boxes[Math.min(digits.length, 5)].focus();
      if (digits.length === 6) $('#otpForm').requestSubmit();
    });
  });

  let verifying = false;
  $('#otpForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    if (verifying) return;
    if (code().length !== 6) return showErr('#otpError', 'Enter all 6 digits.');
    verifying = true;
    $('#otpBtn').disabled = true;
    showErr('#otpError', '');
    try {
      await api('/api/verify-otp', { challenge_id: challenge, code: code() });
      location.replace('/');
    } catch (err) {
      showErr('#otpError', err.message);
      boxes.forEach((b) => { b.value = ''; });
      boxes[0].focus();
      if (err.status === 410 || err.status === 429) setTimeout(back, 1800);
    } finally {
      verifying = false;
      $('#otpBtn').disabled = false;
    }
  });

  $('#resendBtn').addEventListener('click', async () => {
    $('#resendBtn').disabled = true;
    try {
      openOtp(await api('/api/resend-otp', { challenge_id: challenge }));
    } catch (err) {
      showErr('#otpError', err.message);
      if (err.status === 410) setTimeout(back, 1800);
    }
  });

  function back() {
    timers.forEach(clearInterval);
    challenge = null;
    $('#stepOtp').hidden = true;
    $('#stepCreds').hidden = false;
    document.querySelector('[name=password]').focus();
  }
  $('#backBtn').addEventListener('click', back);
})();
