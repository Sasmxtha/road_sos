// ================================================================
//  RoadSOS — Auth UI Module (auth-ui.js)
//  Role selector, dynamic forms, OTP verification UI
// ================================================================

import {
  ROLES, setUserRole, getUserRole,
  registerUser, registerProvider, loginUser,
  sendEmailOtp, sendPhoneOtp, verifyOtp,
  getCurrentUser, getAuthState, setAuthState, completeAuth, checkProviderStatus
} from './auth.js';

let _toastFn = (msg, type) => console.log(`[${type}] ${msg}`);
let _onAuthComplete = () => {};

/**
 * Initialize the auth UI system.
 * @param {{ toast: Function, onAuthComplete: Function }} opts
 */
export function initAuthUI({ toast, onAuthComplete }) {
  _toastFn = toast || _toastFn;
  _onAuthComplete = onAuthComplete || _onAuthComplete;

  const selectedRole = getUserRole();
  highlightRoleCard(selectedRole);
  showFormForRole(selectedRole);
  bindRoleSelector();
  bindAuthForms();
  bindOtpInputs();
}

// ── Role Selector ────────────────────────────────────────────────

function bindRoleSelector() {
  const userCard = document.getElementById('role-user-card');
  const providerCard = document.getElementById('role-provider-card');

  if (userCard) {
    userCard.addEventListener('click', () => {
      setUserRole(ROLES.USER);
      highlightRoleCard(ROLES.USER);
      showFormForRole(ROLES.USER);
    });
  }
  if (providerCard) {
    providerCard.addEventListener('click', () => {
      setUserRole(ROLES.PROVIDER);
      highlightRoleCard(ROLES.PROVIDER);
      showFormForRole(ROLES.PROVIDER);
    });
  }
}

function highlightRoleCard(role) {
  const userCard = document.getElementById('role-user-card');
  const providerCard = document.getElementById('role-provider-card');
  if (userCard) userCard.classList.toggle('active', role === ROLES.USER);
  if (providerCard) providerCard.classList.toggle('active', role === ROLES.PROVIDER);
}

function showFormForRole(role) {
  const userForm = document.getElementById('register-form-user');
  const providerForm = document.getElementById('register-form-provider');
  if (userForm) userForm.classList.toggle('hidden', role !== ROLES.USER);
  if (providerForm) providerForm.classList.toggle('hidden', role !== ROLES.PROVIDER);
}

// ── Auth Forms ───────────────────────────────────────────────────

function bindAuthForms() {
  // Login form
  const loginForm = document.getElementById('login-form');
  if (loginForm) {
    loginForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      const email = document.getElementById('login-email').value.trim();
      const password = document.getElementById('login-password').value;
      const errEl = document.getElementById('login-err');

      if (!email || !password) {
        if (errEl) errEl.textContent = 'Please fill in all fields';
        return;
      }

      setSubmitLoading('login-submit-btn', true);
      const result = await loginUser(email, password);
      setSubmitLoading('login-submit-btn', false);

      if (!result.success) {
        if (errEl) errEl.textContent = result.error;
        return;
      }
      if (errEl) errEl.textContent = '';

      if (result.pendingApproval) {
        showScreen('pending-review-screen');
        return;
      }

      completeAuth();
      _toastFn('Welcome back!', 'success');
      _onAuthComplete();
    });
  }

  // User registration form
  const userRegForm = document.getElementById('register-form-user');
  if (userRegForm) {
    userRegForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      const name = document.getElementById('reg-user-name').value.trim();
      const email = document.getElementById('reg-user-email').value.trim();
      const phone = document.getElementById('reg-user-phone').value.trim();
      const password = document.getElementById('reg-user-password').value;
      const errEl = document.getElementById('register-user-err');

      if (!name || !email || !password) {
        if (errEl) errEl.textContent = 'Please fill in all required fields';
        return;
      }
      if (password.length < 6) {
        if (errEl) errEl.textContent = 'Password must be at least 6 characters';
        return;
      }

      setSubmitLoading('register-user-submit-btn', true);
      const result = await registerUser({ name, email, password, phone: phone ? `+91${phone}` : '' });
      setSubmitLoading('register-user-submit-btn', false);

      if (!result.success) {
        if (errEl) errEl.textContent = result.error;
        return;
      }
      if (errEl) errEl.textContent = '';

      // Send email OTP
      _toastFn('Account created! Verifying email…', 'success');
      await sendEmailOtp(email);
      if (window._devOtpCode) {
        _toastFn(`[DEV] Email OTP: ${window._devOtpCode}`, 'info', 8000);
      }

      // Store email for OTP verification
      sessionStorage.setItem('roadsos_otp_email', email);
      sessionStorage.setItem('roadsos_otp_phone', phone ? `+91${phone}` : '');
      showScreen('otp-email-screen');
      startResendTimer('email');
    });
  }

  // Provider registration form
  const providerRegForm = document.getElementById('register-form-provider');
  if (providerRegForm) {
    providerRegForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      const name = document.getElementById('reg-prov-name').value.trim();
      const email = document.getElementById('reg-prov-email').value.trim();
      const password = document.getElementById('reg-prov-password').value;
      const orgName = document.getElementById('reg-prov-org').value.trim();
      const serviceType = document.getElementById('reg-prov-service-type').value;
      const licenceNumber = document.getElementById('reg-prov-licence').value.trim();
      const fileInput = document.getElementById('reg-prov-doc');
      const verificationDoc = fileInput?.files[0] || null;
      const errEl = document.getElementById('register-prov-err');

      if (!name || !email || !password || !orgName || !serviceType || !licenceNumber) {
        if (errEl) errEl.textContent = 'Please fill in all required fields';
        return;
      }
      if (password.length < 6) {
        if (errEl) errEl.textContent = 'Password must be at least 6 characters';
        return;
      }

      setSubmitLoading('register-prov-submit-btn', true);
      const result = await registerProvider({ name, email, password, orgName, serviceType, licenceNumber, verificationDoc });
      setSubmitLoading('register-prov-submit-btn', false);

      if (!result.success) {
        if (errEl) errEl.textContent = result.error;
        return;
      }
      if (errEl) errEl.textContent = '';

      // Send email OTP
      _toastFn('Account created! Verifying email…', 'success');
      await sendEmailOtp(email);
      if (window._devOtpCode) {
        _toastFn(`[DEV] Email OTP: ${window._devOtpCode}`, 'info', 8000);
      }

      sessionStorage.setItem('roadsos_otp_email', email);
      showScreen('otp-email-screen');
      startResendTimer('email');
    });
  }
}

// ── OTP Input System ─────────────────────────────────────────────

function bindOtpInputs() {
  // Email OTP inputs
  setupOtpBoxes('otp-email-box', 6, async (code) => {
    const email = sessionStorage.getItem('roadsos_otp_email');
    const result = verifyOtp('email', email, code);
    if (!result.valid) {
      _toastFn(result.error, 'error');
      clearOtpBoxes('otp-email-box');
      return;
    }

    _toastFn('Email verified!', 'success');
    const role = getUserRole();

    if (role === ROLES.PROVIDER) {
      // Providers go to pending review
      setAuthState('pending_review');
      showScreen('pending-review-screen');
    } else {
      // Users proceed to phone OTP
      const phone = sessionStorage.getItem('roadsos_otp_phone');
      if (phone) {
        await sendPhoneOtp(phone);
        if (window._devOtpCode) {
          _toastFn(`[DEV] Phone OTP: ${window._devOtpCode}`, 'info', 8000);
        }
        setAuthState('otp_phone');
        showScreen('otp-phone-screen');
        startResendTimer('phone');
      } else {
        // No phone → complete
        completeAuth();
        _toastFn('Verification complete!', 'success');
        _onAuthComplete();
      }
    }
  });

  // Phone OTP inputs
  setupOtpBoxes('otp-phone-box', 6, (code) => {
    const phone = sessionStorage.getItem('roadsos_otp_phone');
    const result = verifyOtp('phone', phone, code);
    if (!result.valid) {
      _toastFn(result.error, 'error');
      clearOtpBoxes('otp-phone-box');
      return;
    }

    _toastFn('Phone verified! Welcome to RoadSOS!', 'success');
    completeAuth();
    _onAuthComplete();
  });

  // Resend buttons
  const resendEmail = document.getElementById('otp-email-resend');
  if (resendEmail) {
    resendEmail.addEventListener('click', async () => {
      const email = sessionStorage.getItem('roadsos_otp_email');
      if (!email) return;
      resendEmail.disabled = true;
      await sendEmailOtp(email);
      if (window._devOtpCode) {
        _toastFn(`[DEV] Email OTP: ${window._devOtpCode}`, 'info', 8000);
      }
      _toastFn('OTP resent!', 'success');
      startResendTimer('email');
    });
  }

  const resendPhone = document.getElementById('otp-phone-resend');
  if (resendPhone) {
    resendPhone.addEventListener('click', async () => {
      const phone = sessionStorage.getItem('roadsos_otp_phone');
      if (!phone) return;
      resendPhone.disabled = true;
      await sendPhoneOtp(phone);
      if (window._devOtpCode) {
        _toastFn(`[DEV] Phone OTP: ${window._devOtpCode}`, 'info', 8000);
      }
      _toastFn('OTP resent!', 'success');
      startResendTimer('phone');
    });
  }

  // Check status button (pending review)
  const checkBtn = document.getElementById('pending-check-status');
  if (checkBtn) {
    checkBtn.addEventListener('click', async () => {
      const user = getCurrentUser();
      if (!user?.id) {
        _toastFn('Please log in again to check status', 'warning');
        return;
      }
      checkBtn.disabled = true;
      checkBtn.textContent = 'Checking…';
      const status = await checkProviderStatus(user.id);
      checkBtn.disabled = false;
      checkBtn.textContent = 'Check Status';

      if (status === 'approved') {
        _toastFn('Your application has been approved!', 'success');
        user.providerStatus = 'approved';
        localStorage.setItem('roadsos_user', JSON.stringify(user));
        completeAuth();
        _onAuthComplete();
      } else if (status === 'rejected') {
        _toastFn('Your application was rejected. Please contact support.', 'error');
      } else {
        _toastFn('Your application is still under review.', 'info');
      }
    });
  }

  // Back to login from pending review
  const backToLogin = document.getElementById('pending-back-login');
  if (backToLogin) {
    backToLogin.addEventListener('click', () => {
      showScreen('login-screen');
    });
  }
}

/**
 * Setup OTP input boxes with auto-advance and paste support.
 * @param {string} idPrefix - e.g. 'otp-email-box' → inputs are 'otp-email-box-0' through 'otp-email-box-5'
 * @param {number} count - number of boxes (6)
 * @param {Function} onComplete - called with the full code string when all boxes filled
 */
function setupOtpBoxes(idPrefix, count, onComplete) {
  for (let i = 0; i < count; i++) {
    const input = document.getElementById(`${idPrefix}-${i}`);
    if (!input) continue;

    // Auto-advance on input
    input.addEventListener('input', (e) => {
      const val = e.target.value;
      if (val.length === 1 && i < count - 1) {
        document.getElementById(`${idPrefix}-${i + 1}`)?.focus();
      }
      // Check if all filled
      checkOtpComplete(idPrefix, count, onComplete);
    });

    // Backspace → focus previous
    input.addEventListener('keydown', (e) => {
      if (e.key === 'Backspace' && !e.target.value && i > 0) {
        document.getElementById(`${idPrefix}-${i - 1}`)?.focus();
      }
    });

    // Paste support — split across all boxes
    input.addEventListener('paste', (e) => {
      e.preventDefault();
      const pasted = (e.clipboardData || window.clipboardData).getData('text').replace(/\D/g, '');
      if (!pasted) return;
      for (let j = 0; j < count; j++) {
        const box = document.getElementById(`${idPrefix}-${j}`);
        if (box) box.value = pasted[j] || '';
      }
      // Focus last filled box or the one after
      const focusIdx = Math.min(pasted.length, count - 1);
      document.getElementById(`${idPrefix}-${focusIdx}`)?.focus();
      checkOtpComplete(idPrefix, count, onComplete);
    });
  }
}

function checkOtpComplete(idPrefix, count, onComplete) {
  let code = '';
  for (let i = 0; i < count; i++) {
    const box = document.getElementById(`${idPrefix}-${i}`);
    if (!box || !box.value) return;
    code += box.value;
  }
  if (code.length === count) {
    onComplete(code);
  }
}

function clearOtpBoxes(idPrefix) {
  for (let i = 0; i < 6; i++) {
    const box = document.getElementById(`${idPrefix}-${i}`);
    if (box) box.value = '';
  }
  document.getElementById(`${idPrefix}-0`)?.focus();
}

// ── Resend Timer ─────────────────────────────────────────────────

const resendTimers = {};

function startResendTimer(type) {
  const btnId = `otp-${type}-resend`;
  const timerId = `otp-${type}-timer`;
  const btn = document.getElementById(btnId);
  const timerEl = document.getElementById(timerId);
  if (!btn) return;

  btn.disabled = true;
  let seconds = 60;

  if (resendTimers[type]) clearInterval(resendTimers[type]);

  if (timerEl) timerEl.textContent = `Resend in ${seconds}s`;

  resendTimers[type] = setInterval(() => {
    seconds--;
    if (timerEl) timerEl.textContent = seconds > 0 ? `Resend in ${seconds}s` : '';
    if (seconds <= 0) {
      clearInterval(resendTimers[type]);
      btn.disabled = false;
      if (timerEl) timerEl.textContent = '';
    }
  }, 1000);
}

// ── Screen Navigation ────────────────────────────────────────────

function showScreen(screenId) {
  const screens = ['login-screen', 'otp-email-screen', 'otp-phone-screen', 'pending-review-screen'];
  screens.forEach(id => {
    const el = document.getElementById(id);
    if (el) el.classList.toggle('hidden', id !== screenId);
  });
}

// ── Helpers ──────────────────────────────────────────────────────

function setSubmitLoading(btnId, loading) {
  const btn = document.getElementById(btnId);
  if (!btn) return;
  if (loading) {
    btn.dataset.originalText = btn.textContent;
    btn.textContent = 'Please wait…';
    btn.disabled = true;
  } else {
    btn.textContent = btn.dataset.originalText || btn.textContent;
    btn.disabled = false;
  }
}

// ── Auth Tab Switcher (enhanced) ─────────────────────────────────

export function switchAuthTab(tab) {
  const loginForm = document.getElementById('login-form');
  const registerWrap = document.getElementById('register-forms-wrap');
  const loginTab = document.getElementById('tab-login-btn');
  const regTab = document.getElementById('tab-register-btn');

  if (tab === 'login') {
    loginForm?.classList.remove('hidden');
    registerWrap?.classList.add('hidden');
    loginTab?.classList.add('active');
    regTab?.classList.remove('active');
  } else {
    loginForm?.classList.add('hidden');
    registerWrap?.classList.remove('hidden');
    loginTab?.classList.remove('active');
    regTab?.classList.add('active');
  }
}

// Expose to window for inline onclick handlers
window.switchAuthTab = switchAuthTab;

// ── File Upload UI ───────────────────────────────────────────────

export function initProviderDocUpload() {
  const dropZone = document.getElementById('prov-doc-drop-zone');
  const fileInput = document.getElementById('reg-prov-doc');
  const fileName = document.getElementById('prov-doc-filename');

  if (!dropZone || !fileInput) return;

  dropZone.addEventListener('click', () => fileInput.click());

  dropZone.addEventListener('dragover', (e) => {
    e.preventDefault();
    dropZone.classList.add('drag-over');
  });

  dropZone.addEventListener('dragleave', () => {
    dropZone.classList.remove('drag-over');
  });

  dropZone.addEventListener('drop', (e) => {
    e.preventDefault();
    dropZone.classList.remove('drag-over');
    const files = e.dataTransfer.files;
    if (files.length) {
      fileInput.files = files;
      if (fileName) fileName.textContent = files[0].name;
      dropZone.classList.add('has-file');
    }
  });

  fileInput.addEventListener('change', () => {
    if (fileInput.files.length && fileName) {
      fileName.textContent = fileInput.files[0].name;
      dropZone.classList.add('has-file');
    }
  });
}
