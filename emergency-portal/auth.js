// ================================================================
//  RoadSOS — Auth Module (auth.js)
//  Dual-role authentication: User vs Service Provider
//  OTP verification (dev-mode mock — swap functions for production)
// ================================================================

// ── Role Management ──────────────────────────────────────────────
const ROLES = { USER: 'user', PROVIDER: 'provider' };

export function setUserRole(role) {
  if (role !== ROLES.USER && role !== ROLES.PROVIDER) return;
  localStorage.setItem('roadsos_user_role', role);
}

export function getUserRole() {
  return localStorage.getItem('roadsos_user_role') || ROLES.USER;
}

export { ROLES };

// ── OTP System (Dev-Mode Mock) ───────────────────────────────────
// In production, replace sendEmailOtp/sendPhoneOtp with real API calls
// (SendGrid, Twilio, MSG91, etc.)

const otpStore = new Map(); // { key: { code, expiresAt } }
const OTP_EXPIRY_MS = 5 * 60 * 1000; // 5 minutes
const DEV_MODE = true; // Set to false in production

function generateOtp() {
  return String(Math.floor(100000 + Math.random() * 900000));
}

/**
 * Send email OTP. In dev mode: shows in toast + console.
 * In production: swap this to call your backend (SendGrid/Postmark).
 * @param {string} email
 * @returns {Promise<boolean>}
 */
export async function sendEmailOtp(email) {
  const code = generateOtp();
  otpStore.set(`email_${email}`, { code, expiresAt: Date.now() + OTP_EXPIRY_MS });

  if (DEV_MODE) {
    console.log(`%c[DEV OTP] Email OTP for ${email}: ${code}`, 'color: #58A6FF; font-size: 14px; font-weight: bold;');
    // Toast will be shown by auth-ui.js via callback
    window._devOtpCode = code;
    window._devOtpType = 'email';
    return true;
  }

  // ── PRODUCTION: Replace this block ──
  // try {
  //   const res = await fetch('/api/send-otp', {
  //     method: 'POST',
  //     headers: { 'Content-Type': 'application/json' },
  //     body: JSON.stringify({ type: 'email', destination: email, code })
  //   });
  //   return res.ok;
  // } catch(e) { console.error('Email OTP failed:', e); return false; }
  return true;
}

/**
 * Send phone OTP. In dev mode: shows in toast + console.
 * In production: swap this to call your backend (Twilio/MSG91).
 * @param {string} phone
 * @returns {Promise<boolean>}
 */
export async function sendPhoneOtp(phone) {
  const code = generateOtp();
  otpStore.set(`phone_${phone}`, { code, expiresAt: Date.now() + OTP_EXPIRY_MS });

  if (DEV_MODE) {
    console.log(`%c[DEV OTP] Phone OTP for ${phone}: ${code}`, 'color: #3FB950; font-size: 14px; font-weight: bold;');
    window._devOtpCode = code;
    window._devOtpType = 'phone';
    return true;
  }

  // ── PRODUCTION: Replace this block ──
  // try {
  //   const res = await fetch('/api/send-otp', {
  //     method: 'POST',
  //     headers: { 'Content-Type': 'application/json' },
  //     body: JSON.stringify({ type: 'phone', destination: phone, code })
  //   });
  //   return res.ok;
  // } catch(e) { console.error('Phone OTP failed:', e); return false; }
  return true;
}

/**
 * Verify an OTP code.
 * @param {'email'|'phone'} type
 * @param {string} destination - email or phone
 * @param {string} code - 6-digit OTP entered by user
 * @returns {{ valid: boolean, error?: string }}
 */
export function verifyOtp(type, destination, code) {
  const key = `${type}_${destination}`;
  const entry = otpStore.get(key);

  if (!entry) {
    return { valid: false, error: 'No OTP sent. Please request a new one.' };
  }
  if (Date.now() > entry.expiresAt) {
    otpStore.delete(key);
    return { valid: false, error: 'OTP expired. Please request a new one.' };
  }
  if (entry.code !== code) {
    return { valid: false, error: 'Invalid OTP. Please try again.' };
  }

  otpStore.delete(key);
  return { valid: true };
}

// ── Supabase Auth Wrappers ───────────────────────────────────────

function getSupabaseClient() {
  if (window.supabase && window.SUPABASE_URL && window.SUPABASE_ANON) {
    return window.supabase.createClient(window.SUPABASE_URL, window.SUPABASE_ANON);
  }
  return null;
}

/**
 * Register a new user account.
 */
export async function registerUser({ name, email, password, phone }) {
  const sb = getSupabaseClient();
  if (!sb) {
    // Offline/no-supabase mode: store locally
    const userData = { name, email, phone, role: ROLES.USER, createdAt: new Date().toISOString() };
    localStorage.setItem('roadsos_user', JSON.stringify(userData));
    localStorage.setItem('roadsos_auth_state', 'otp_email');
    return { success: true, user: userData, needsOtp: true };
  }

  try {
    const { data, error } = await sb.auth.signUp({
      email,
      password,
      options: { data: { name, phone, role: ROLES.USER } }
    });

    if (error) return { success: false, error: error.message };

    // Save profile to profiles table
    if (data.user) {
      await sb.from('profiles').upsert({
        id: data.user.id,
        name,
        contact: phone,
        role: ROLES.USER
      });
    }

    const userData = { id: data.user?.id, name, email, phone, role: ROLES.USER };
    localStorage.setItem('roadsos_user', JSON.stringify(userData));
    localStorage.setItem('roadsos_auth_state', 'otp_email');
    return { success: true, user: userData, needsOtp: true };
  } catch (e) {
    return { success: false, error: e.message };
  }
}

/**
 * Register a new service provider account.
 */
export async function registerProvider({ name, email, password, orgName, serviceType, licenceNumber, verificationDoc }) {
  const sb = getSupabaseClient();

  const providerData = {
    name, email, orgName, serviceType, licenceNumber,
    role: ROLES.PROVIDER,
    status: 'pending',
    createdAt: new Date().toISOString(),
    hasVerificationDoc: !!verificationDoc
  };

  if (!sb) {
    // Offline mode
    localStorage.setItem('roadsos_user', JSON.stringify(providerData));
    localStorage.setItem('roadsos_auth_state', 'otp_email');
    // Store verification doc locally
    if (verificationDoc) {
      const reader = new FileReader();
      reader.onload = () => localStorage.setItem('roadsos_provider_doc', reader.result);
      reader.readAsDataURL(verificationDoc);
    }
    return { success: true, user: providerData, needsOtp: true };
  }

  try {
    const { data, error } = await sb.auth.signUp({
      email,
      password,
      options: { data: { name, role: ROLES.PROVIDER, orgName, serviceType } }
    });

    if (error) return { success: false, error: error.message };

    // Save to profiles
    if (data.user) {
      await sb.from('profiles').upsert({
        id: data.user.id,
        name,
        role: ROLES.PROVIDER
      });

      // Create provider request
      await sb.from('service_provider_requests').insert({
        user_id: data.user.id,
        org_name: orgName,
        service_type: serviceType,
        licence_number: licenceNumber,
        status: 'pending'
      });
    }

    providerData.id = data.user?.id;
    localStorage.setItem('roadsos_user', JSON.stringify(providerData));
    localStorage.setItem('roadsos_auth_state', 'otp_email');
    return { success: true, user: providerData, needsOtp: true };
  } catch (e) {
    return { success: false, error: e.message };
  }
}

/**
 * Login with email and password.
 */
export async function loginUser(email, password) {
  const sb = getSupabaseClient();
  if (!sb) {
    // Offline mode — check localStorage
    const stored = localStorage.getItem('roadsos_user');
    if (stored) {
      const user = JSON.parse(stored);
      if (user.email === email) {
        return { success: true, user };
      }
    }
    return { success: false, error: 'No internet connection. Please try again later.' };
  }

  try {
    const { data, error } = await sb.auth.signInWithPassword({ email, password });
    if (error) return { success: false, error: error.message };

    // Fetch user metadata
    const role = data.user?.user_metadata?.role || ROLES.USER;
    const userData = {
      id: data.user.id,
      name: data.user.user_metadata?.name || '',
      email: data.user.email,
      role
    };

    // Check provider approval status
    if (role === ROLES.PROVIDER) {
      const status = await checkProviderStatus(data.user.id);
      if (status === 'pending') {
        userData.providerStatus = 'pending';
        localStorage.setItem('roadsos_user', JSON.stringify(userData));
        return { success: true, user: userData, pendingApproval: true };
      }
      if (status === 'rejected') {
        return { success: false, error: 'Your service provider application was rejected. Please contact support.' };
      }
      userData.providerStatus = 'approved';
    }

    localStorage.setItem('roadsos_user', JSON.stringify(userData));
    localStorage.setItem('sb-access-token', data.session?.access_token || '');
    return { success: true, user: userData };
  } catch (e) {
    return { success: false, error: e.message };
  }
}

/**
 * Check provider approval status.
 */
export async function checkProviderStatus(userId) {
  const sb = getSupabaseClient();
  if (!sb) {
    const user = JSON.parse(localStorage.getItem('roadsos_user') || '{}');
    return user.status || 'pending';
  }

  try {
    const { data } = await sb
      .from('service_provider_requests')
      .select('status')
      .eq('user_id', userId)
      .single();
    return data?.status || 'pending';
  } catch {
    return 'pending';
  }
}

/**
 * Get current user from localStorage.
 */
export function getCurrentUser() {
  try {
    return JSON.parse(localStorage.getItem('roadsos_user') || 'null');
  } catch {
    return null;
  }
}

/**
 * Get current auth state.
 * States: null, 'otp_email', 'otp_phone', 'pending_review', 'authenticated'
 */
export function getAuthState() {
  return localStorage.getItem('roadsos_auth_state');
}

export function setAuthState(state) {
  if (state) {
    localStorage.setItem('roadsos_auth_state', state);
  } else {
    localStorage.removeItem('roadsos_auth_state');
  }
}

/**
 * Complete the authentication flow (after OTP verification).
 */
export function completeAuth() {
  localStorage.setItem('roadsos_auth_state', 'authenticated');
  localStorage.setItem('isSignedUp', 'true');
}

/**
 * Logout — clear all auth data.
 */
export function logout() {
  const sb = getSupabaseClient();
  if (sb) sb.auth.signOut().catch(() => {});

  localStorage.removeItem('roadsos_user');
  localStorage.removeItem('roadsos_user_role');
  localStorage.removeItem('roadsos_auth_state');
  localStorage.removeItem('roadsos_provider_doc');
  localStorage.removeItem('sb-access-token');
  localStorage.removeItem('isSignedUp');
}
