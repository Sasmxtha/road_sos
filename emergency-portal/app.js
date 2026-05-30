// ================================================================
//  RoadSOS Web App — Main Entry Point
// ================================================================

// NOTE: firebase, L (Leaflet) are loaded via <script> tags in index.html
// All other modules are imported as ES modules below

import { initI18n, t } from './i18n.js';
import { initStorage, saveProfile, getContacts, saveContact, deleteContact } from './storage.js';
import { initMap, renderServiceMarkers, flyTo, getRoute, clearRoute } from './map.js';
import { fetchNearbyServices } from './api.js';
import { initAccidentDetection } from './accident.js';
import { chatWithCerebras } from './cerebras.js';

// ── Firebase Init ────────────────────────────────────────────────
// firebaseConfig is set as a global by firebase-config.js (loaded as a script tag)
let db = null;
try {
  if (typeof firebase !== 'undefined' && window._firebaseConfig) {
    firebase.initializeApp(window._firebaseConfig);
    db = firebase.database();
  }
} catch(e) {
  console.warn('Firebase init failed:', e.message);
}

// ── App State ────────────────────────────────────────────────────
let userLocation = null;
let allServices = [];
let activeCategory = 'all';
let searchQuery = '';
let selectedServiceId = null;
let routingActive = false;
let isResponder = false;
let responderUid = null;
let responderMarkers = {};
let serviceMarkers = {};
let connectivityInterval = null;
let chatHistory = [];

// ── Utilities ────────────────────────────────────────────────────
export function toast(msg, type = 'info', duration = 3500) {
  const c = document.getElementById('toast-container');
  const el = document.createElement('div');
  el.className = `toast ${type}`;
  el.textContent = msg;
  c.appendChild(el);
  setTimeout(() => { el.classList.add('fade-out'); setTimeout(() => el.remove(), 320); }, duration);
}

function haversineKm(lat1, lon1, lat2, lon2) {
  const R = 6371, dLat = (lat2-lat1)*Math.PI/180, dLon = (lon2-lon1)*Math.PI/180;
  const a = Math.sin(dLat/2)**2 + Math.cos(lat1*Math.PI/180)*Math.cos(lat2*Math.PI/180)*Math.sin(dLon/2)**2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));
}

function etaMinutes(distKm, speed = 40) {
  const m = Math.round((distKm/speed)*60);
  if (m < 1) return '< 1 min';
  if (m < 60) return `${m} min`;
  return `${Math.floor(m/60)}h ${m%60}m`;
}

function generateId() { return Math.random().toString(36).substr(2,9); }

function validatePhone(phone) {
  let p = phone.replace(/[\s\-\(\)]/g,'');
  if (p.startsWith('+91')) p = p.slice(3);
  if (p.startsWith('91') && p.length === 12) p = p.slice(2);
  if (p.length !== 10) return 'Enter a valid 10-digit number';
  if (!/^[6-9]/.test(p)) return 'Must start with 6, 7, 8 or 9';
  return null;
}

function cleanPhone(phone) {
  let p = phone.replace(/[\s\-\(\)]/g,'');
  if (p.startsWith('+91')) p = p.slice(3);
  if (p.startsWith('91') && p.length === 12) p = p.slice(2);
  return p;
}

// Throttled reverse geocode — only call once every 30 seconds
let lastGeocodeTime = 0;
let lastGeocodeCoords = null;
async function throttledReverseGeocode(lat, lng) {
  const now = Date.now();
  const moved = !lastGeocodeCoords ||
    Math.abs(lat - lastGeocodeCoords.lat) > 0.001 ||
    Math.abs(lng - lastGeocodeCoords.lng) > 0.001;
  if (now - lastGeocodeTime < 30000 && !moved) return null;
  lastGeocodeTime = now;
  lastGeocodeCoords = { lat, lng };
  return reverseGeocode(lat, lng);
}
async function checkConnectivity() {
  const online = navigator.onLine;
  const badge = document.getElementById('connectivity-badge');
  const banner = document.getElementById('offline-banner');
  if (badge) {
    badge.className = `conn-badge ${online ? 'online' : 'offline'}`;
    badge.querySelector('.conn-label').textContent = online ? 'Online' : 'Offline';
  }
  if (banner) banner.classList.toggle('hidden', online);
  if (online && userLocation) syncOfflineData();
}

async function syncOfflineData() {
  if (!userLocation) return;
  const types = ['hospital','police','ambulance','towing','trauma','puncture'];
  for (const type of types) {
    const results = await fetchNearbyServices(userLocation.lat, userLocation.lng, type, 50000);
    if (results.length) localStorage.setItem(`cache_${type}`, JSON.stringify(results));
    await new Promise(r => setTimeout(r, 1500));
  }
}

// ── Location ─────────────────────────────────────────────────────
function startLocationTracking() {
  return new Promise((resolve, reject) => {
    if (!navigator.geolocation) { reject(new Error('Geolocation not supported')); return; }
    navigator.geolocation.getCurrentPosition(resolve, reject, { enableHighAccuracy: true, timeout: 12000, maximumAge: 0 });
  });
}

function watchUserLocation(onUpdate) {
  navigator.geolocation.watchPosition(pos => {
    const { latitude: lat, longitude: lng } = pos.coords;
    userLocation = { lat, lng };
    onUpdate(lat, lng, pos.coords.accuracy);
    if (isResponder && responderUid) pushResponderLocation(lat, lng);
  }, () => {}, { enableHighAccuracy: true, maximumAge: 5000, timeout: 10000 });
}

async function reverseGeocode(lat, lng) {
  try {
    // Use a CORS-friendly proxy for Nominatim
    const url = `https://nominatim.openstreetmap.org/reverse?lat=${lat}&lon=${lng}&format=json`;
    const res = await fetch(url, {
      headers: {
        'User-Agent': 'RoadSOS/1.0 (emergency app)',
        'Accept-Language': 'en'
      },
      mode: 'cors'
    });
    if (!res.ok) throw new Error('Nominatim error');
    const data = await res.json();
    const a = data.address || {};
    return [a.road, a.suburb, a.city || a.town || a.village].filter(Boolean).join(', ')
      || data.display_name?.split(',').slice(0, 2).join(',')
      || `${lat.toFixed(4)}, ${lng.toFixed(4)}`;
  } catch {
    return `${lat.toFixed(4)}, ${lng.toFixed(4)}`;
  }
}

// ── SOS ──────────────────────────────────────────────────────────
function buildSOSMessage(lat, lng, address) {
  return `🚨 EMERGENCY! I need help!\nLocation: ${address}\nGPS: https://maps.google.com/?q=${lat},${lng}`;
}

function triggerSOS() {
  const contacts = getContacts();
  if (!contacts.length) { toast(t('noContactsWarning'), 'error'); openSOSModal(); return; }
  const lat = userLocation?.lat, lng = userLocation?.lng;
  const address = document.getElementById('nav-address')?.textContent || 'Unknown';
  const msg = buildSOSMessage(lat, lng, address);
  // Send SMS to all contacts via sms: URI (opens SMS app on mobile)
  const phones = contacts.map(c => c.phone).join(',');
  const smsUri = `sms:${phones}?body=${encodeURIComponent(msg)}`;
  window.open(smsUri, '_blank');
  toast(`${t('sosSent').replace('{count}', contacts.length)}`, 'success');
  // Auto-call nearest hospital
  callNearestHospital();
}

function triggerWhatsAppSOS() {
  const contacts = getContacts();
  if (!contacts.length) { toast(t('noContactsWarning'), 'error'); return; }
  const lat = userLocation?.lat, lng = userLocation?.lng;
  const address = document.getElementById('nav-address')?.textContent || 'Unknown';
  const msg = buildSOSMessage(lat, lng, address);
  const phone = contacts[0].phone.replace(/\D/g,'');
  window.open(`https://wa.me/${phone}?text=${encodeURIComponent(msg)}`, '_blank');
  toast('WhatsApp SOS opened!', 'success');
}

function callNearestHospital() {
  const cached = localStorage.getItem('cache_hospital');
  if (!cached || !userLocation) return;
  const hospitals = JSON.parse(cached);
  if (!hospitals.length) return;
  const nearest = hospitals.reduce((best, h) => {
    const d = haversineKm(userLocation.lat, userLocation.lng, h.lat, h.lng);
    return (!best || d < best.d) ? { ...h, d } : best;
  }, null);
  if (nearest?.phone) window.open(`tel:${nearest.phone}`, '_blank');
}

function openSOSModal() {
  const modal = document.getElementById('sos-modal');
  modal.classList.remove('hidden');
  const locText = userLocation
    ? `GPS: ${userLocation.lat.toFixed(5)}, ${userLocation.lng.toFixed(5)}`
    : 'Location not detected yet';
  document.getElementById('sos-location-text').textContent = locText;
}

// ── Services Rendering ───────────────────────────────────────────
const CATEGORY_CONFIG = {
  hospital:  { icon: '🏥', color: '#E53935', label: 'Hospital',    queries: ['amenity=hospital','amenity=clinic'] },
  ambulance: { icon: '🚑', color: '#F0883E', label: 'Ambulance',   queries: ['emergency=ambulance_station'] },
  pharmacy:  { icon: '💊', color: '#BC8CFF', label: 'Pharmacy',    queries: ['amenity=pharmacy'] },
  towing:    { icon: '🚛', color: '#39D2C0', label: 'Towing',      queries: ['shop=car_repair'] },
  puncture:  { icon: '🔧', color: '#3FB950', label: 'Puncture',    queries: ['shop=tyres'] },
  trauma:    { icon: '🩺', color: '#BC8CFF', label: 'Trauma Care', queries: ['amenity=hospital'] },
  police:    { icon: '🚔', color: '#58A6FF', label: 'Police',      queries: ['amenity=police'] },
  fire:      { icon: '🚒', color: '#FF6F60', label: 'Fire Station', queries: ['amenity=fire_station'] },
};

function renderServices(services) {
  allServices = services.map(s => ({
    ...s,
    distKm: userLocation ? haversineKm(userLocation.lat, userLocation.lng, s.lat, s.lng) : 0
  })).sort((a,b) => a.distKm - b.distKm);
  applyFilters();
}

function applyFilters() {
  let filtered = allServices;
  if (activeCategory !== 'all') filtered = filtered.filter(s => s.cat === activeCategory);
  if (searchQuery) filtered = filtered.filter(s =>
    s.name.toLowerCase().includes(searchQuery) ||
    (CATEGORY_CONFIG[s.cat]?.label||'').toLowerCase().includes(searchQuery)
  );
  renderServiceList(filtered);
  serviceMarkers = renderServiceMarkers(filtered, CATEGORY_CONFIG, (id) => selectService(id));
  document.getElementById('services-count').textContent = filtered.length;
}

function renderServiceList(services) {
  const list = document.getElementById('services-list');
  if (!services.length) {
    list.innerHTML = '<div class="empty-state"><span class="empty-icon">🔍</span><p>No services found</p></div>';
    return;
  }
  list.innerHTML = services.slice(0,40).map(s => {
    const cfg = CATEGORY_CONFIG[s.cat] || { icon: '📍', label: s.cat };
    const dist = s.distKm < 1 ? `${(s.distKm*1000).toFixed(0)}m` : `${s.distKm.toFixed(1)}km`;
    return `<div class="service-card${selectedServiceId===s.id?' active':''}" id="svc-card-${s.id}" onclick="window._selectService('${s.id}')">
      <span class="svc-icon">${cfg.icon}</span>
      <div class="svc-info"><div class="svc-name">${s.name}</div><div class="svc-type">${cfg.label}</div></div>
      <div class="svc-meta"><div class="svc-dist">${dist}</div><div class="svc-eta">${etaMinutes(s.distKm)}</div></div>
    </div>`;
  }).join('');
}

window._selectService = function(id) { selectService(id); };

function selectService(id) {
  const svc = allServices.find(s => s.id === id);
  if (!svc) return;
  selectedServiceId = id;
  const cfg = CATEGORY_CONFIG[svc.cat] || { icon: '📍', label: svc.cat };
  document.getElementById('eta-icon').textContent = cfg.icon;
  document.getElementById('eta-name').textContent = svc.name;
  document.getElementById('eta-type').textContent = cfg.label;
  document.getElementById('eta-distance').textContent = svc.distKm < 1 ? `${(svc.distKm*1000).toFixed(0)}m` : `${svc.distKm.toFixed(1)}km`;
  document.getElementById('eta-time').textContent = etaMinutes(svc.distKm);
  document.getElementById('eta-card').classList.remove('hidden');
  document.querySelectorAll('.service-card').forEach(el => el.classList.remove('active'));
  document.getElementById(`svc-card-${id}`)?.classList.add('active');
  flyTo(svc.lat, svc.lng, 15);
  document.getElementById('btn-navigate').onclick = () => getRoute(userLocation, svc, (dist, mins) => {
    document.getElementById('eta-distance').textContent = `${dist} km`;
    document.getElementById('eta-time').textContent = mins < 60 ? `${mins} min` : `${Math.floor(mins/60)}h ${mins%60}m`;
    toast(`Route: ${dist} km, ~${mins} min`, 'success');
  });
}

// ── Services List Modal (Home tab tiles) ─────────────────────────
async function openServicesListModal(type) {
  const modal = document.getElementById('services-list-modal');
  const cfg = CATEGORY_CONFIG[type] || { icon: '📍', label: type };
  document.getElementById('svc-modal-title').textContent = `Nearby ${cfg.label}s`;
  document.getElementById('svc-modal-count').textContent = '';
  document.getElementById('svc-modal-list').innerHTML = '<div class="empty-state"><span class="empty-icon">⏳</span><p>Loading…</p></div>';
  modal.classList.remove('hidden');

  if (!userLocation) { document.getElementById('svc-modal-list').innerHTML = '<div class="empty-state"><span>📍</span><p>Location not available</p></div>'; return; }

  const cached = localStorage.getItem(`cache_${type}`);
  let services = cached ? JSON.parse(cached) : [];

  if (!services.length) {
    services = await fetchNearbyServices(userLocation.lat, userLocation.lng, type, 50000);
    if (services.length) localStorage.setItem(`cache_${type}`, JSON.stringify(services));
  }

  services = services.map(s => ({ ...s, distKm: haversineKm(userLocation.lat, userLocation.lng, s.lat, s.lng) }))
    .sort((a,b) => a.distKm - b.distKm);

  document.getElementById('svc-modal-count').textContent = `${services.length} found`;

  if (!services.length) {
    document.getElementById('svc-modal-list').innerHTML = '<div class="empty-state"><span class="empty-icon">🔍</span><p>No services found nearby</p></div>';
    return;
  }

  document.getElementById('svc-modal-list').innerHTML = services.slice(0,30).map(s => {
    const dist = s.distKm < 1 ? `${(s.distKm*1000).toFixed(0)}m` : `${s.distKm.toFixed(1)}km`;
    const hasPhone = s.phone && s.phone.trim();
    return `<div class="svc-list-item">
      <div class="svc-list-icon" style="background:${cfg.color}22">${cfg.icon}</div>
      <div class="svc-list-info">
        <div class="svc-list-name">${s.name}</div>
        ${s.address ? `<div class="svc-list-addr">${s.address}</div>` : ''}
        ${hasPhone ? `<div class="svc-list-phone">📞 ${s.phone}</div>` : ''}
      </div>
      <div class="svc-list-actions">
        <span class="svc-list-dist">${dist}</span>
        ${hasPhone ? `<a href="tel:${s.phone}" class="svc-action-btn call-btn">Call</a>` : ''}
        <a href="https://www.google.com/maps/dir/?api=1&destination=${s.lat},${s.lng}" target="_blank" class="svc-action-btn nav-btn-sm">Navigate</a>
      </div>
    </div>`;
  }).join('');
}

// ── Firebase Live Responders ─────────────────────────────────────
function listenToLiveResponders() {
  if (!db) return;
  db.ref('responders').on('value', snapshot => {
    const data = snapshot.val() || {};
    const entries = Object.entries(data).filter(([,v]) => v.active);
    document.getElementById('responders-count').textContent = entries.length;
    const list = document.getElementById('responders-list');
    if (!entries.length) {
      list.innerHTML = '<div class="empty-state"><span class="empty-icon">📡</span><p>No live responders</p></div>';
      Object.keys(responderMarkers).forEach(uid => { responderMarkers[uid]?.remove?.(); delete responderMarkers[uid]; });
      return;
    }
    list.innerHTML = entries.map(([uid, v]) => {
      const cfg = CATEGORY_CONFIG[v.type] || { icon: '🚑', label: v.type };
      const dist = userLocation ? haversineKm(userLocation.lat, userLocation.lng, v.lat, v.lng) : null;
      return `<div class="responder-card" onclick="window._flyToResponder(${v.lat},${v.lng})">
        <div class="resp-live-dot"></div>
        <div class="svc-info"><div class="svc-name">${cfg.icon} ${v.name||'Unnamed'}</div><div class="svc-type">${cfg.label} · Live</div></div>
        ${dist!==null?`<div class="svc-meta"><div class="svc-dist">${dist<1?(dist*1000).toFixed(0)+'m':dist.toFixed(1)+'km'}</div></div>`:''}
      </div>`;
    }).join('');
    entries.forEach(([uid, v]) => {
      const cfg = CATEGORY_CONFIG[v.type] || { icon: '🚑', color: '#3FB950' };
      if (responderMarkers[uid]) { responderMarkers[uid].setLatLng([v.lat, v.lng]); }
      else {
        const m = window._addResponderMarker?.(v.lat, v.lng, cfg.icon, v.name || 'Responder');
        if (m) responderMarkers[uid] = m;
      }
    });
  });
}

window._flyToResponder = function(lat, lng) { flyTo(lat, lng, 15); };

function pushResponderLocation(lat, lng) {
  if (!db || !responderUid) return;
  db.ref(`responders/${responderUid}`).update({ lat, lng, ts: Date.now() });
}

function startResponderBroadcast() {
  if (!db) { toast('Firebase not configured for live tracking', 'warning'); return; }
  const name = document.getElementById('resp-name').value.trim() || 'Anonymous';
  const type = document.getElementById('resp-type').value;
  responderUid = `resp_${generateId()}`;
  isResponder = true;
  db.ref(`responders/${responderUid}`).set({ name, type, active: true, ts: Date.now(), lat: userLocation?.lat||0, lng: userLocation?.lng||0 });
  db.ref(`responders/${responderUid}/active`).onDisconnect().set(false);
  document.getElementById('btn-start-tracking').classList.add('hidden');
  document.getElementById('btn-stop-tracking').classList.remove('hidden');
  toast(`📡 Broadcasting as ${name}`, 'success');
}

function stopResponderBroadcast() {
  if (!responderUid) return;
  db.ref(`responders/${responderUid}/active`).set(false);
  isResponder = false;
  document.getElementById('btn-start-tracking').classList.remove('hidden');
  document.getElementById('btn-stop-tracking').classList.add('hidden');
  toast('Stopped broadcasting.', 'info');
}

// ── Contacts UI ──────────────────────────────────────────────────
function renderContactsList() {
  const contacts = getContacts();
  const list = document.getElementById('contacts-list');
  if (!contacts.length) {
    list.innerHTML = '<div class="empty-state" style="padding:20px"><span class="empty-icon">👥</span><p>No contacts yet. Tap + to add.</p></div>';
    return;
  }
  list.innerHTML = contacts.map((c,i) => `
    <div class="contact-item">
      <div class="contact-avatar">${c.name[0]?.toUpperCase()||'?'}</div>
      <div class="contact-info"><div class="contact-name">${c.name}</div><div class="contact-phone">${c.phone}</div></div>
      <button class="contact-delete-btn" onclick="window._deleteContact(${i})">🗑</button>
    </div>`).join('');
}

window._deleteContact = function(index) {
  deleteContact(index);
  renderContactsList();
  toast('Contact removed', 'info');
};

function saveNewContact() {
  const name = document.getElementById('ac-name').value.trim();
  const phone = document.getElementById('ac-phone').value.trim();
  const errEl = document.getElementById('ac-phone-err');
  if (!name) { toast('Please enter a name', 'error'); return; }
  const err = validatePhone(phone);
  if (err) { errEl.textContent = err; return; }
  errEl.textContent = '';
  const contacts = getContacts();
  if (contacts.length >= 3) { toast(t('maxContactsWarning'), 'error'); return; }
  saveContact({ name, phone: `+91${cleanPhone(phone)}` });
  document.getElementById('ac-name').value = '';
  document.getElementById('ac-phone').value = '';
  closeModal('add-contact-modal');
  renderContactsList();
  toast('Contact saved!', 'success');
}

// ── Language UI ──────────────────────────────────────────────────
const LANGUAGES = {
  en: { name: 'English',    native: 'English',   flag: '🇬🇧' },
  hi: { name: 'Hindi',      native: 'हिंदी',      flag: '🇮🇳' },
  ta: { name: 'Tamil',      native: 'தமிழ்',      flag: '🇮🇳' },
  te: { name: 'Telugu',     native: 'తెలుగు',     flag: '🇮🇳' },
  kn: { name: 'Kannada',    native: 'ಕನ್ನಡ',      flag: '🇮🇳' },
  ml: { name: 'Malayalam',  native: 'മലയാളം',     flag: '🇮🇳' },
  bn: { name: 'Bengali',    native: 'বাংলা',      flag: '🇮🇳' },
  mr: { name: 'Marathi',    native: 'मराठी',      flag: '🇮🇳' },
  gu: { name: 'Gujarati',   native: 'ગુજરાતી',    flag: '🇮🇳' },
  pa: { name: 'Punjabi',    native: 'ਪੰਜਾਬੀ',     flag: '🇮🇳' },
};

function renderLanguageList() {
  const current = localStorage.getItem('language') || 'en';
  const list = document.getElementById('language-list');
  list.innerHTML = Object.entries(LANGUAGES).map(([code, lang]) => `
    <div class="language-item${current===code?' active':''}" onclick="window._setLanguage('${code}')">
      <span class="lang-flag">${lang.flag}</span>
      <div class="lang-info"><div class="lang-native">${lang.native}</div><div class="lang-name">${lang.name}</div></div>
      ${current===code?'<span class="lang-check">✓</span>':''}
    </div>`).join('');
}

window._setLanguage = function(code) {
  localStorage.setItem('language', code);
  initI18n(code);
  applyTranslations();
  document.getElementById('current-language-label').textContent = LANGUAGES[code]?.name || 'English';
  closeModal('language-modal');
  toast(`Language changed to ${LANGUAGES[code]?.name}`, 'success');
};

// ── Chatbot ──────────────────────────────────────────────────────
function appendChatMessage(role, content) {
  const empty = document.querySelector('.chatbot-empty');
  if (empty) empty.remove();
  const msgs = document.getElementById('chatbot-messages');
  const div = document.createElement('div');
  div.className = `chat-msg ${role}`;
  // Safe DOM construction — avoids XSS from untrusted AI response content
  const bubble = document.createElement('div');
  bubble.className = 'chat-bubble';
  content.split('\n').forEach((line, i, arr) => {
    bubble.appendChild(document.createTextNode(line));
    if (i < arr.length - 1) bubble.appendChild(document.createElement('br'));
  });
  div.appendChild(bubble);
  msgs.appendChild(div);
  msgs.scrollTop = msgs.scrollHeight;
}

async function sendChatMessage() {
  const input = document.getElementById('chatbot-input');
  const text = input.value.trim();
  if (!text) return;
  input.value = '';
  appendChatMessage('user', text);
  chatHistory.push({ role: 'user', content: text });
  document.getElementById('chatbot-typing').classList.remove('hidden');
  const reply = await chatWithCerebras(text, chatHistory.slice(0,-1));
  document.getElementById('chatbot-typing').classList.add('hidden');
  appendChatMessage('assistant', reply);
  chatHistory.push({ role: 'assistant', content: reply });
}

// ── Accident Detection Popup ─────────────────────────────────────
let accidentCountdownTimer = null;

export function showAccidentPopup() {
  const modal = document.getElementById('accident-modal');
  modal.classList.remove('hidden');
  let seconds = 30;
  document.getElementById('accident-countdown').textContent = seconds;
  accidentCountdownTimer = setInterval(() => {
    seconds--;
    document.getElementById('accident-countdown').textContent = seconds;
    if (seconds <= 0) {
      clearInterval(accidentCountdownTimer);
      modal.classList.add('hidden');
      triggerSOS();
    }
  }, 1000);
}

function dismissAccidentModal() {
  clearInterval(accidentCountdownTimer);
  document.getElementById('accident-modal').classList.add('hidden');
}

// ── Modal helpers ────────────────────────────────────────────────
function openModal(id) { document.getElementById(id)?.classList.remove('hidden'); }
function closeModal(id) { document.getElementById(id)?.classList.add('hidden'); }

function applyTranslations() {
  document.querySelectorAll('[data-i18n]').forEach(el => {
    const key = el.getAttribute('data-i18n');
    const val = t(key);
    if (val) el.textContent = val;
  });
}

// ── Tab Navigation ───────────────────────────────────────────────
function switchTab(tab) {
  document.querySelectorAll('.tab-content').forEach(el => el.classList.remove('active'));
  document.querySelectorAll('.bnav-item').forEach(el => el.classList.remove('active'));
  document.getElementById(`tab-${tab}`)?.classList.add('active');
  document.querySelector(`.bnav-item[data-tab="${tab}"]`)?.classList.add('active');
  if (tab === 'map') {
    // Trigger map resize after becoming visible
    setTimeout(() => window._mapInvalidate?.(), 100);
  }
}

// ── Event Listeners ──────────────────────────────────────────────
function on(id, event, fn) {
  const el = document.getElementById(id);
  if (el) el.addEventListener(event, fn);
}

function bindEvents() {
  // Bottom nav
  document.querySelectorAll('.bnav-item').forEach(btn => {
    btn.addEventListener('click', () => switchTab(btn.dataset.tab));
  });

  // SOS buttons
  on('btn-sos-main', 'click', () => {
    const contacts = getContacts();
    if (!contacts.length) { toast(t('noContactsWarning'), 'error'); openModal('contacts-modal'); renderContactsList(); return; }
    triggerSOS();
  });
  on('btn-whatsapp-sos', 'click', triggerWhatsAppSOS);

  // SOS modal
  on('sos-close', 'click', () => closeModal('sos-modal'));
  on('sos-modal', 'click', e => { if (e.target.id === 'sos-modal') closeModal('sos-modal'); });
  on('sos-share-location', 'click', () => {
    if (!userLocation) { toast('Location not ready', 'warning'); return; }
    const text = `🚨 EMERGENCY! My location: https://maps.google.com/?q=${userLocation.lat},${userLocation.lng}`;
    if (navigator.share) navigator.share({ title: 'RoadSOS Emergency', text });
    else { navigator.clipboard.writeText(text); toast('Location link copied!', 'success'); }
  });
  on('sos-send-sms', 'click', triggerSOS);
  on('sos-send-whatsapp', 'click', triggerWhatsAppSOS);

  // Service tiles (home)
  document.querySelectorAll('.service-tile').forEach(tile => {
    tile.addEventListener('click', () => openServicesListModal(tile.dataset.type));
  });

  // Modal close buttons (data-close attribute)
  document.querySelectorAll('[data-close]').forEach(btn => {
    btn.addEventListener('click', () => closeModal(btn.dataset.close));
  });
  document.querySelectorAll('.modal-overlay').forEach(overlay => {
    overlay.addEventListener('click', e => { if (e.target === overlay) overlay.classList.add('hidden'); });
  });

  // Settings
  on('btn-language', 'click', () => { renderLanguageList(); openModal('language-modal'); });
  on('btn-contacts', 'click', () => { renderContactsList(); openModal('contacts-modal'); });
  on('btn-add-contact', 'click', () => openModal('add-contact-modal'));
  on('btn-save-contact', 'click', saveNewContact);
  on('btn-sync', 'click', async () => {
    toast('Syncing services within 50km…', 'info');
    await syncOfflineData();
    toast('Sync complete!', 'success');
  });

  // Map controls
  on('btn-my-location', 'click', () => { if (userLocation) flyTo(userLocation.lat, userLocation.lng, 15); });
  on('eta-close', 'click', () => {
    document.getElementById('eta-card').classList.add('hidden');
    selectedServiceId = null;
    clearRoute();
    document.querySelectorAll('.service-card').forEach(c => c.classList.remove('active'));
  });

  // Search
  on('search-input', 'input', e => {
    searchQuery = e.target.value.toLowerCase().trim();
    document.getElementById('search-clear')?.classList.toggle('visible', searchQuery.length > 0);
    applyFilters();
  });
  on('search-clear', 'click', () => {
    const si = document.getElementById('search-input');
    if (si) si.value = '';
    searchQuery = '';
    document.getElementById('search-clear')?.classList.remove('visible');
    applyFilters();
  });

  // Category chips
  on('category-chips', 'click', e => {
    const chip = e.target.closest('.chip');
    if (!chip) return;
    document.querySelectorAll('.chip').forEach(c => c.classList.remove('active'));
    chip.classList.add('active');
    activeCategory = chip.dataset.cat;
    applyFilters();
  });

  // Responder
  on('responder-toggle', 'change', e => {
    document.getElementById('responder-form')?.classList.toggle('hidden', !e.target.checked);
  });
  on('btn-start-tracking', 'click', startResponderBroadcast);
  on('btn-stop-tracking', 'click', stopResponderBroadcast);

  // Chatbot
  on('btn-chatbot-open', 'click', () => document.getElementById('chatbot-panel')?.classList.remove('hidden'));
  on('btn-chatbot-close', 'click', () => document.getElementById('chatbot-panel')?.classList.add('hidden'));
  on('btn-chatbot-send', 'click', sendChatMessage);
  on('chatbot-input', 'keydown', e => { if (e.key === 'Enter') sendChatMessage(); });

  // Accident modal
  on('btn-im-ok', 'click', dismissAccidentModal);
  on('btn-send-sos-now', 'click', () => { dismissAccidentModal(); triggerSOS(); });

  // Skip signup button (testing)
  on('btn-skip-signup', 'click', async () => {
    localStorage.setItem('isSignedUp', 'true');
    showMainApp();
    try { await bootstrapApp(); } catch(err) { console.error('Bootstrap error:', err); }
  });
    const err = validatePhone(e.target.value);
    const errEl = document.getElementById('ac-phone-err');
    if (errEl) errEl.textContent = e.target.value ? (err || '') : '';
  });
}

// ── Signup Screen ────────────────────────────────────────────────
function showSignup() {
  document.getElementById('signup-screen').classList.remove('hidden');
  document.getElementById('main-app').classList.add('hidden');
}

function showMainApp() {
  document.getElementById('signup-screen').classList.add('hidden');
  document.getElementById('main-app').classList.remove('hidden');
}

function bindSignupForm() {
  const form = document.getElementById('signup-form');
  if (!form) { console.error('signup-form not found in DOM'); return; }

  form.addEventListener('submit', async e => {
    e.preventDefault();
    console.log('[Signup] form submitted');

    const name     = document.getElementById('su-name').value.trim();
    const contact  = document.getElementById('su-contact').value.trim();
    const aadhaar  = document.getElementById('su-aadhaar').value.trim();
    const emName   = document.getElementById('su-em-name').value.trim();
    const emContact= document.getElementById('su-em-contact').value.trim();

    console.log('[Signup] values:', { name, contact, aadhaar, emName, emContact });

    // Clear previous errors
    ['su-contact-err','su-em-contact-err','su-aadhaar-err'].forEach(id => {
      const el = document.getElementById(id);
      if (el) el.textContent = '';
    });

    let valid = true;

    if (!name) {
      toast('Please enter your full name', 'error');
      valid = false;
    }

    const contactErr = validatePhone(contact);
    if (contactErr) {
      const el = document.getElementById('su-contact-err');
      if (el) el.textContent = contactErr;
      valid = false;
    }

    const emContactErr = validatePhone(emContact);
    if (emContactErr) {
      const el = document.getElementById('su-em-contact-err');
      if (el) el.textContent = emContactErr;
      valid = false;
    }

    if (!emName) {
      toast('Please enter emergency contact name', 'error');
      valid = false;
    }

    const aadhaarClean = aadhaar.replace(/\s/g, '');
    if (aadhaarClean.length !== 12 || !/^\d{12}$/.test(aadhaarClean)) {
      const el = document.getElementById('su-aadhaar-err');
      if (el) el.textContent = 'Must be 12 digits';
      valid = false;
    }

    console.log('[Signup] valid:', valid);
    if (!valid) return;

    try {
      saveProfile({ name, contact: `+91${cleanPhone(contact)}`, aadhaar: aadhaarClean });
      saveContact({ name: emName, phone: `+91${cleanPhone(emContact)}` });
      localStorage.setItem('isSignedUp', 'true');
      console.log('[Signup] saved, switching to main app');
      showMainApp();
      await bootstrapApp();
    } catch(err) {
      console.error('[Signup] error:', err);
      toast('Something went wrong: ' + err.message, 'error');
    }
  });
}

// ── Bootstrap ────────────────────────────────────────────────────
let bootstrapped = false;
async function bootstrapApp() {
  if (bootstrapped) return;
  bootstrapped = true;
  const lang = localStorage.getItem('language') || 'en';
  initI18n(lang);
  applyTranslations();
  document.getElementById('current-language-label').textContent = LANGUAGES[lang]?.name || 'English';

  // Get location
  let lat, lng;
  try {
    const pos = await startLocationTracking();
    lat = pos.coords.latitude; lng = pos.coords.longitude;
    userLocation = { lat, lng };
    document.getElementById('nav-address').textContent = `${lat.toFixed(4)}, ${lng.toFixed(4)}`;
    throttledReverseGeocode(lat, lng).then(addr => {
      if (addr) document.getElementById('nav-address').textContent = addr;
    });
  } catch {
    lat = 20.5937; lng = 78.9629;
    userLocation = { lat, lng };
    document.getElementById('nav-address').textContent = 'Approximate location';
    toast('GPS denied — using demo location', 'warning', 5000);
  }

  // Init map
  initMap(lat, lng, (id) => selectService(id));

  // Fetch services
  document.getElementById('loader-status').textContent = 'Fetching nearby services…';
  const services = await fetchNearbyServices(lat, lng, 'all', 10000);
  renderServices(services);
  if (services.length) toast(`Found ${services.length} services near you`, 'success');

  // Live responders (only if Firebase is configured)
  try { listenToLiveResponders(); } catch(e) { console.warn('Firebase not configured, skipping live responders'); }

  // Watch location
  watchUserLocation((lat, lng, acc) => {
    userLocation = { lat, lng };
    throttledReverseGeocode(lat, lng).then(addr => {
      if (addr) document.getElementById('nav-address').textContent = addr;
    });
  });

  // Connectivity
  checkConnectivity();
  connectivityInterval = setInterval(checkConnectivity, 30000);
  window.addEventListener('online', checkConnectivity);
  window.addEventListener('offline', checkConnectivity);

  // Accident detection
  initAccidentDetection(() => showAccidentPopup());

  // Auto-refresh services every 3 min
  setInterval(async () => {
    if (!userLocation) return;
    const fresh = await fetchNearbyServices(userLocation.lat, userLocation.lng, 'all', 10000);
    renderServices(fresh);
  }, 180000);
}

// Expose toast for use by map module
window._toastFn = toast;
async function init() {
  initStorage();
  bindSignupForm();
  bindEvents();

  document.getElementById('loader-status').textContent = 'Loading…';

  const isSignedUp = localStorage.getItem('isSignedUp') === 'true';

  // Hide loader
  setTimeout(() => {
    const ls = document.getElementById('loading-screen');
    ls.classList.add('fade-out');
    setTimeout(() => ls.remove(), 600);
  }, 1200);

  if (!isSignedUp) {
    showSignup();
    const lang = localStorage.getItem('language') || 'en';
    initI18n(lang);
    applyTranslations();
  } else {
    showMainApp();
    await bootstrapApp();
  }
}

init();
