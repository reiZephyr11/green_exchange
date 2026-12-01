/* GreenExchange Accessible Auth & Validation Module
   Implements:
   - :user-invalid ARIA synchronization + WeakMap fallback (validate-input-after-interaction)
   - Polite live region error announcements without premature typing noise
   - Password visibility toggle with aria-pressed
   - Email / Phone login mode switch
   - Neon-backed account registration and sign-in -> redirects to app.html
*/

const STORAGE_SESSION = 'gx_session_v2';

const DEMO_ACCOUNTS = {
  household: {
    id: 'usr-rt-01',
    name: 'Rina Nuryanti',
    email: 'rina@resident.id',
    phone: '081234567801',
    role: 'household',
    roleLabel: 'Household',
    district: 'Coblong, Bandung',
    points: 4280
  },
  collector: {
    id: 'usr-kl-01',
    name: 'Citarum Waste Bank',
    email: 'collector@citarum.id',
    phone: '081298765402',
    role: 'collector',
    roleLabel: 'Waste Bank / Collector',
    district: 'Coblong & Dago, Bandung',
    points: 0
  },
  gov: {
    id: 'usr-gv-01',
    name: 'Bandung Environmental Agency',
    email: 'data@dlh-bandung.go.id',
    phone: '0224200101',
    role: 'gov',
    roleLabel: 'Municipality / Partner',
    district: 'Bandung City (6 Pilot Districts)',
    points: 0
  }
};

function saveSession(user) {
  localStorage.setItem(STORAGE_SESSION, JSON.stringify({
    ...user,
    signedInAt: new Date().toISOString()
  }));
}

/* 1. Link error IDs in aria-describedby ONLY while invalid */
function linkError(el, shown) {
  const errorId = el.dataset?.error;
  if (!errorId) return;
  const ids = (el.getAttribute('aria-describedby') || '')
    .split(/\s+/)
    .filter((id) => id && id !== errorId);
  if (shown) ids.push(errorId);
  if (ids.length) el.setAttribute('aria-describedby', ids.join(' '));
  else el.removeAttribute('aria-describedby');
}

/* 2. Polite live region announcer & :user-invalid sync + WeakMap fallback */
function initValidation() {
  const supportsUserInvalid = typeof CSS !== 'undefined' && CSS.supports && CSS.supports('selector(:user-invalid)');
  const dirtyState = new WeakMap();
  const flagged = new WeakSet();
  const announced = new WeakSet();

  const announcer = document.createElement('div');
  announcer.setAttribute('aria-live', 'polite');
  announcer.className = 'visually-hidden';
  document.body.append(announcer);
  let announceTimer;
  let announcedField;

  const spokenText = (node) => {
    const copy = node.cloneNode(true);
    copy.querySelectorAll('[aria-hidden="true"]').forEach((n) => n.remove());
    copy.querySelectorAll('[role="img"][aria-label]').forEach((n) => {
      n.replaceWith(`${n.getAttribute('aria-label')}: `);
    });
    return copy.textContent.replace(/\s+/g, ' ').trim();
  };

  const announceError = (el) => {
    const error = document.getElementById(el.dataset.error);
    if (!error) return;
    const label = el.labels?.[0] ? `${spokenText(el.labels[0])}: ` : '';
    clearTimeout(announceTimer);
    announcer.textContent = '';
    announcedField = el;
    announceTimer = setTimeout(() => {
      announcer.textContent = label + spokenText(error);
    }, 500);
  };

  const syncAria = (el, announce = false) => {
    if (!el.matches?.('input, select, textarea') || el.disabled) return;
    let invalid = false;
    if (supportsUserInvalid) {
      invalid = el.matches(':user-invalid');
    } else {
      const st = dirtyState.get(el);
      invalid = Boolean(st?.hasInteracted && st?.hasBlurred && !el.validity.valid);
      el.classList.toggle('user-invalid-fallback', invalid);
      el.classList.toggle('user-valid-fallback', Boolean(st?.hasInteracted && el.validity.valid));
    }

    if (invalid) {
      if (announce && !announced.has(el)) {
        announceError(el);
        announced.add(el);
      }
      el.setAttribute('aria-invalid', 'true');
      linkError(el, true);
      flagged.add(el);
    } else if (flagged.has(el) || el.getAttribute('aria-invalid') !== 'true') {
      el.setAttribute('aria-invalid', 'false');
      linkError(el, false);
      flagged.delete(el);
      announced.delete(el);
      if (announcedField === el) {
        clearTimeout(announceTimer);
        announcer.textContent = '';
      }
    }
  };

  document.querySelectorAll('input, select, textarea').forEach((el) => {
    el.setAttribute('aria-invalid', 'false');
  });

  document.addEventListener('blur', (e) => {
    const el = e.target;
    if (!el.matches?.('input, select, textarea')) return;
    const st = dirtyState.get(el) || { hasInteracted: false, hasBlurred: false };
    st.hasBlurred = true;
    dirtyState.set(el, st);
    syncAria(el, true);
  }, true);

  document.addEventListener('input', (e) => {
    const el = e.target;
    if (!el.matches?.('input, select, textarea')) return;
    const st = dirtyState.get(el) || { hasInteracted: false, hasBlurred: false };
    st.hasInteracted = true;
    dirtyState.set(el, st);
    if (el.hasAttribute('aria-invalid')) syncAria(el);
  });

  document.addEventListener('change', (e) => {
    if (e.target.matches?.('input, select, textarea')) syncAria(e.target, true);
  }, true);

  document.addEventListener('invalid', (e) => {
    const el = e.target;
    dirtyState.set(el, { hasInteracted: true, hasBlurred: true });
    announced.add(el);
    syncAria(el);
  }, true);
}

/* 3. Password show/hide button with aria-pressed */
function initPasswordToggles() {
  document.querySelectorAll('[data-pw-toggle]').forEach((btn) => {
    const targetId = btn.getAttribute('data-pw-toggle');
    const input = document.getElementById(targetId);
    if (!input) return;
    btn.addEventListener('click', () => {
      const shown = input.type === 'text';
      input.type = shown ? 'password' : 'text';
      btn.setAttribute('aria-pressed', String(!shown));
      btn.textContent = shown ? 'Show' : 'Hide';
      btn.setAttribute('aria-label', shown ? 'Show password' : 'Hide password');
    });
  });
}

/* 4. Sign-in Email vs Phone toggle */
function initIdentifierSwitch() {
  const radios = document.querySelectorAll('input[name="id_mode"]');
  if (!radios.length) return;
  const emailGroup = document.getElementById('group-email');
  const phoneGroup = document.getElementById('group-phone');
  const emailInput = document.getElementById('signin-email');
  const phoneInput = document.getElementById('signin-phone');

  const update = () => {
    const mode = document.querySelector('input[name="id_mode"]:checked')?.value || 'email';
    const isPhone = mode === 'phone';
    emailGroup.hidden = isPhone;
    emailInput.disabled = isPhone;
    emailInput.required = !isPhone;

    phoneGroup.hidden = !isPhone;
    phoneInput.disabled = !isPhone;
    phoneInput.required = isPhone;
  };
  radios.forEach((r) => r.addEventListener('change', update));
  update();
}

/* 5. Preselect role from URL query (?role=household|collector|gov) */
function initRolePreselect() {
  const params = new URLSearchParams(window.location.search);
  const role = params.get('role');
  if (!role) return;
  const radio = document.querySelector(`input[name="role"][value="${CSS.escape(role)}"]`);
  if (radio) radio.checked = true;

  const demoNotice = document.getElementById('signin-role-hint');
  if (demoNotice && DEMO_ACCOUNTS[role]) {
    demoNotice.textContent = `Recommended mode: ${DEMO_ACCOUNTS[role].roleLabel} (${DEMO_ACCOUNTS[role].email})`;
    demoNotice.hidden = false;
  }
}

/* 6. Forgot password inline helper */
function initForgotHelper() {
  const btn = document.getElementById('forgot-pw-btn');
  const box = document.getElementById('forgot-pw-box');
  if (!btn || !box) return;
  btn.addEventListener('click', () => {
    const open = box.hidden;
    box.hidden = !open;
    btn.setAttribute('aria-expanded', String(open));
  });
}

async function submitAuthRequest(path, payload) {
  const response = await fetch(path, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    credentials: 'same-origin',
    body: JSON.stringify(payload)
  });
  const result = await response.json();
  if (!response.ok) throw new Error(result.error || 'Permintaan autentikasi gagal.');
  return result.user;
}

/* 7. Form submissions & Demo logins */
function initAuthActions() {
  // Quick Demo Account buttons
  document.querySelectorAll('[data-demo-role]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const role = btn.getAttribute('data-demo-role');
      const acct = DEMO_ACCOUNTS[role] || DEMO_ACCOUNTS.household;
      saveSession(acct);
      window.location.href = 'app.html';
    });
  });

  // Google auth needs provider credentials and is not configured for this project.
  document.querySelectorAll('[data-google-auth]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const status = document.getElementById('signin-status') || document.getElementById('signup-status');
      status.classList.add('is-err');
      status.textContent = 'Login Google belum dikonfigurasi. Gunakan email atau nomor telepon dan password.';
    });
  });

  // Sign In form
  const signinForm = document.getElementById('signin-form');
  if (signinForm) {
    signinForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      if (!signinForm.checkValidity()) {
        const firstInvalid = signinForm.querySelector(':invalid');
        firstInvalid?.focus();
        return;
      }
      const submitBtn = signinForm.querySelector('button[type="submit"]');
      const status = document.getElementById('signin-status');
      submitBtn.disabled = true;
      status.classList.remove('is-err');
      status.textContent = 'Verifying account credentials...';

      const mode = signinForm.querySelector('input[name="id_mode"]:checked')?.value || 'email';
      const identifier = (mode === 'phone'
        ? document.getElementById('signin-phone').value
        : document.getElementById('signin-email').value
      ).trim();

      try {
        const user = await submitAuthRequest('/api/auth/signin', {
          mode,
          identifier,
          password: document.getElementById('current-password').value
        });
        saveSession(user);
        window.location.href = 'app.html';
      } catch (error) {
        status.classList.add('is-err');
        status.textContent = error.message || 'Tidak dapat masuk. Periksa koneksi server.';
        submitBtn.disabled = false;
      }
    });
  }

  // Sign Up form
  const signupForm = document.getElementById('signup-form');
  if (signupForm) {
    signupForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      if (!signupForm.checkValidity()) {
        const firstInvalid = signupForm.querySelector(':invalid');
        firstInvalid?.focus();
        return;
      }
      const submitBtn = signupForm.querySelector('button[type="submit"]');
      const status = document.getElementById('signup-status');
      submitBtn.disabled = true;
      status.classList.remove('is-err');
      status.textContent = 'Creating your GreenExchange account...';

      const role = signupForm.querySelector('input[name="role"]:checked')?.value || 'household';
      const roleLabels = {
        household: 'Household',
        collector: 'Waste Bank / Collector',
        gov: 'Municipality / Partner'
      };
      const newUser = {
        name: document.getElementById('full-name').value.trim(),
        email: document.getElementById('email').value.trim(),
        phone: document.getElementById('phone').value.trim(),
        district: document.getElementById('district').value.trim(),
        role,
        roleLabel: roleLabels[role] || 'Household',
        password: document.getElementById('new-password').value
      };

      try {
        const user = await submitAuthRequest('/api/auth/signup', newUser);
        saveSession(user);
        window.location.href = 'app.html';
      } catch (error) {
        status.classList.add('is-err');
        status.textContent = error.message || 'Tidak dapat membuat akun. Periksa koneksi server.';
        submitBtn.disabled = false;
      }
    });
  }
}

initValidation();
initPasswordToggles();
initIdentifierSwitch();
initRolePreselect();
initForgotHelper();
initAuthActions();
