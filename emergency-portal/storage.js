// ================================================================
//  RoadSOS — Local Storage (replaces SQLite)
// ================================================================

export function initStorage() {
  if (!localStorage.getItem('contacts')) localStorage.setItem('contacts', '[]');
}

export function getProfile() {
  try { return JSON.parse(localStorage.getItem('profile') || 'null'); } catch { return null; }
}

export function saveProfile(profile) {
  localStorage.setItem('profile', JSON.stringify(profile));
}

export function getContacts() {
  try { return JSON.parse(localStorage.getItem('contacts') || '[]'); } catch { return []; }
}

export function saveContact(contact) {
  const contacts = getContacts();
  contacts.push(contact);
  localStorage.setItem('contacts', JSON.stringify(contacts));
}

export function deleteContact(index) {
  const contacts = getContacts();
  contacts.splice(index, 1);
  localStorage.setItem('contacts', JSON.stringify(contacts));
}

// ── Medical Profile Encryption ──────────────────────────────────────

async function getEncryptionKey() {
  // Use supabase access token if available, else fallback for local guest
  const token = localStorage.getItem('sb-access-token') || 'fallback_local_secret_token';
  const encoder = new TextEncoder();
  const keyMaterial = await crypto.subtle.importKey(
    'raw',
    encoder.encode(token),
    { name: 'PBKDF2' },
    false,
    ['deriveBits', 'deriveKey']
  );
  return crypto.subtle.deriveKey(
    {
      name: 'PBKDF2',
      salt: encoder.encode('RoadSOS_Medical_Salt_v1'),
      iterations: 100000,
      hash: 'SHA-256'
    },
    keyMaterial,
    { name: 'AES-GCM', length: 256 },
    false,
    ['encrypt', 'decrypt']
  );
}

export async function encryptData(data) {
  const key = await getEncryptionKey();
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const encoder = new TextEncoder();
  const encrypted = await crypto.subtle.encrypt(
    { name: 'AES-GCM', iv },
    key,
    encoder.encode(JSON.stringify(data))
  );
  const combined = new Uint8Array(iv.length + encrypted.byteLength);
  combined.set(iv, 0);
  combined.set(new Uint8Array(encrypted), iv.length);
  return btoa(String.fromCharCode(...combined));
}

export async function decryptData(base64Data) {
  try {
    const key = await getEncryptionKey();
    const binaryStr = atob(base64Data);
    const combined = new Uint8Array(binaryStr.length);
    for (let i = 0; i < binaryStr.length; i++) combined[i] = binaryStr.charCodeAt(i);
    const iv = combined.slice(0, 12);
    const encrypted = combined.slice(12);
    const decrypted = await crypto.subtle.decrypt({ name: 'AES-GCM', iv }, key, encrypted);
    return JSON.parse(new TextDecoder().decode(decrypted));
  } catch (e) {
    console.error("Decryption failed:", e);
    return null;
  }
}

// ── Medical Profile Helpers ─────────────────────────────────────────

export async function saveMedicalProfile(profile, isGuest = false) {
  if (isGuest) {
    sessionStorage.setItem('guest_medical_profile', JSON.stringify(profile));
    return;
  }
  
  const encryptedAllergies = await encryptData(profile.allergies || []);
  const encryptedConditions = await encryptData(profile.chronic_conditions || []);
  const encryptedMeds = await encryptData(profile.medications || []);
  const encryptedSurgeries = await encryptData(profile.surgeries_implants || []);
  const encryptedNotes = await encryptData(profile.notes || '');

  const storageObj = {
    bloodGroup: profile.bloodGroup || 'Unknown',
    allergies: encryptedAllergies,
    chronic_conditions: encryptedConditions,
    medications: encryptedMeds,
    surgeries_implants: encryptedSurgeries,
    notes: encryptedNotes
  };
  
  localStorage.setItem('medical_profile', JSON.stringify(storageObj));

  // Sync to Supabase if client is loaded and logged in
  if (window.supabase && window.SUPABASE_URL) {
    try {
      const sb = window.supabase.createClient(window.SUPABASE_URL, window.SUPABASE_ANON);
      const { data: authData } = await sb.auth.getUser();
      if (authData?.user) {
        await sb.from('medical_profiles').upsert({
          user_id: authData.user.id,
          blood_group: profile.bloodGroup,
          allergies: [encryptedAllergies],
          chronic_conditions: [encryptedConditions],
          medications: [encryptedMeds],
          surgeries_implants: [encryptedSurgeries],
          notes: encryptedNotes,
          updated_at: new Date().toISOString()
        });
      }
    } catch(err) {
      console.warn("Failed to sync medical profile to Supabase:", err);
    }
  }
}

export async function getMedicalProfile() {
  const guest = sessionStorage.getItem('guest_medical_profile');
  if (guest) return JSON.parse(guest);

  const local = localStorage.getItem('medical_profile');
  if (!local) return null;

  try {
    const obj = JSON.parse(local);
    return {
      bloodGroup: obj.bloodGroup,
      allergies: await decryptData(obj.allergies) || [],
      chronic_conditions: await decryptData(obj.chronic_conditions) || [],
      medications: await decryptData(obj.medications) || [],
      surgeries_implants: await decryptData(obj.surgeries_implants) || [],
      notes: await decryptData(obj.notes) || ''
    };
  } catch(e) {
    console.error("Error loading medical profile", e);
    return null;
  }
}

export async function deleteMedicalProfile() {
  sessionStorage.removeItem('guest_medical_profile');
  localStorage.removeItem('medical_profile');
  if (window.supabase && window.SUPABASE_URL) {
    try {
      const sb = window.supabase.createClient(window.SUPABASE_URL, window.SUPABASE_ANON);
      const { data: authData } = await sb.auth.getUser();
      if (authData?.user) {
        await sb.from('medical_profiles').delete().eq('user_id', authData.user.id);
      }
    } catch(err) {
      console.warn("Failed to delete medical profile from Supabase:", err);
    }
  }
}
