// ================================================================
//  RoadSOS Web App — Main Entry Point
// ================================================================

// NOTE: firebase, L (Leaflet) are loaded via <script> tags in index.html
// All other modules are imported as ES modules below

import { initI18n, t, LANGUAGES } from './i18n.js';
import { initStorage, saveProfile, getContacts, saveContact, deleteContact } from './storage.js';
import { initMap, renderServiceMarkers, flyTo, getRoute, clearRoute, updateUserMarker, drawOfflineRoute } from './map.js';
import { fetchNearbyServices } from './api.js';
import { initAccidentDetection } from './accident.js';
import { chatWithCerebras } from './cerebras.js';
import { initAuthUI, switchAuthTab as authSwitchTab, initProviderDocUpload } from './auth-ui.js';
import { initMedicalDocs, openMedicalDocsModal } from './medical-docs.js';
import { getCurrentUser, logout } from './auth.js';

// ── Firebase Init ────────────────────────────────────────────────
// Import from the modular firebase-config.js which initializes Firebase
import { isFirebaseAvailable, db, ref, set, update, onValue, onDisconnect } from './firebase-config.js';

// ── App State ────────────────────────────────────────────────────
let userLocation = null;
let allServices = [];
let activeCategory = 'all';
let searchQuery = '';
let selectedServiceId = null;
let currentRouteCoords = null;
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
  // Delay initial sync by 10 seconds to allow the main map query to succeed first
  await new Promise(r => setTimeout(r, 10000));
  const types = ['hospital','police','ambulance','pharmacy','towing','trauma','puncture'];
  for (const type of types) {
    try {
      const results = await fetchNearbyServices(userLocation.lat, userLocation.lng, type, 20000);
      if (results.length) localStorage.setItem(`cache_${type}`, JSON.stringify(results));
    } catch(e) {}
    // Wait longer between requests to avoid Overpass rate limit
    await new Promise(r => setTimeout(r, 2500));
  }
}

// ── Location ─────────────────────────────────────────────────────
function startLocationTracking(maxRetries = 3, desiredAccuracy = 200) {
  return new Promise((resolve, reject) => {
    if (!navigator.geolocation) { reject(new Error('Geolocation not supported')); return; }
    let attempts = 0;
    let bestFix = null;

    function tryFix() {
      attempts++;
      navigator.geolocation.getCurrentPosition(pos => {
        const acc = pos.coords.accuracy;
        // Keep the best (most accurate) fix we've seen
        if (!bestFix || acc < bestFix.coords.accuracy) bestFix = pos;

        if (acc <= desiredAccuracy || attempts >= maxRetries) {
          console.log(`[Location] Using GPS fix after ${attempts} attempt(s), accuracy: ${bestFix.coords.accuracy.toFixed(0)}m`);
          resolve(bestFix);
        } else {
          console.warn(`[Location] Fix attempt ${attempts} accuracy ${acc.toFixed(0)}m > ${desiredAccuracy}m, retrying...`);
          setTimeout(tryFix, 1000);
        }
      }, err => {
        if (bestFix) {
          console.warn(`[Location] Attempt ${attempts} failed but have previous fix, using it`);
          resolve(bestFix);
        } else if (attempts < maxRetries) {
          console.warn(`[Location] Attempt ${attempts} failed, retrying...`);
          setTimeout(tryFix, 1000);
        } else {
          reject(err);
        }
      }, { enableHighAccuracy: true, timeout: 10000, maximumAge: 0 });
    }
    tryFix();
  });
}

function watchUserLocation(onUpdate) {
  navigator.geolocation.watchPosition(pos => {
    const { latitude: lat, longitude: lng, accuracy } = pos.coords;
    // Only accept fixes with reasonable accuracy (<100m) to prevent
    // wild jumps from cell-tower or Wi-Fi fallback positions
    if (accuracy > 100) {
      console.warn(`[Location] Ignoring low-accuracy GPS fix: ${accuracy.toFixed(0)}m`);
      return;
    }
    userLocation = { lat, lng };
    onUpdate(lat, lng, accuracy);
    if (isResponder && responderUid) pushResponderLocation(lat, lng);
  }, () => {}, { enableHighAccuracy: true, maximumAge: 5000, timeout: 10000 });
}

// Request a fresh GPS fix and update userLocation + marker
function refreshUserLocation() {
  return new Promise((resolve, reject) => {
    if (!navigator.geolocation) { reject(new Error('Geolocation not supported')); return; }
    navigator.geolocation.getCurrentPosition(pos => {
      const { latitude: lat, longitude: lng } = pos.coords;
      userLocation = { lat, lng };
      updateUserMarker(lat, lng);
      throttledReverseGeocode(lat, lng).then(addr => {
        if (addr) document.getElementById('nav-address').textContent = addr;
      });
      resolve({ lat, lng });
    }, err => {
      console.warn('[Location] Refresh failed:', err.message);
      reject(err);
    }, { enableHighAccuracy: true, timeout: 10000, maximumAge: 0 });
  });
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
  
  // Hide save button initially on selecting a new service
  document.getElementById('btn-save-route')?.classList.add('hidden');

  document.getElementById('btn-navigate').onclick = () => {
    const savedRouteData = localStorage.getItem(`saved_route_${svc.id}`);
    if (!navigator.onLine && savedRouteData) {
      try {
        const savedRoute = JSON.parse(savedRouteData);
        drawOfflineRoute(savedRoute.coords);
        document.getElementById('eta-distance').textContent = `${savedRoute.dist} km (saved)`;
        document.getElementById('eta-time').textContent = savedRoute.mins < 60 ? `${savedRoute.mins} min` : `${Math.floor(savedRoute.mins/60)}h ${savedRoute.mins%60}m`;
        toast(`Showing offline route: ${savedRoute.dist} km`, 'info');
        document.getElementById('btn-save-route')?.classList.add('hidden');
      } catch (err) {
        console.error('Failed to load offline route:', err);
        toast('Offline route load failed.', 'error');
      }
    } else {
      getRoute(userLocation, svc, (dist, mins, coords) => {
        document.getElementById('eta-distance').textContent = `${dist} km`;
        document.getElementById('eta-time').textContent = mins < 60 ? `${mins} min` : `${Math.floor(mins/60)}h ${mins%60}m`;
        toast(`Route: ${dist} km, ~${mins} min`, 'success');
        
        currentRouteCoords = coords;
        if (navigator.onLine) {
          const saveBtn = document.getElementById('btn-save-route');
          if (saveBtn) {
            saveBtn.classList.remove('hidden');
            saveBtn.onclick = () => {
              localStorage.setItem(`saved_route_${svc.id}`, JSON.stringify({
                dist,
                mins,
                coords,
                svc
              }));
              toast('Route saved for offline navigation!', 'success');
              saveBtn.classList.add('hidden');
              updateSavedRoutesCount();
            };
          }
        }
      });
    }
  };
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
    services = await fetchNearbyServices(userLocation.lat, userLocation.lng, type, 20000);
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
  if (!isFirebaseAvailable || !db) return;
  const respondersRef = ref(db, 'responders');
  onValue(respondersRef, snapshot => {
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
  if (!isFirebaseAvailable || !db || !responderUid) return;
  const respRef = ref(db, `responders/${responderUid}`);
  update(respRef, { lat, lng, ts: Date.now() });
}

function startResponderBroadcast() {
  if (!isFirebaseAvailable || !db) { toast('Firebase not configured for live tracking', 'warning'); return; }
  const name = document.getElementById('resp-name').value.trim() || 'Anonymous';
  const type = document.getElementById('resp-type').value;
  responderUid = `resp_${generateId()}`;
  isResponder = true;
  const respRef = ref(db, `responders/${responderUid}`);
  set(respRef, { name, type, active: true, ts: Date.now(), lat: userLocation?.lat||0, lng: userLocation?.lng||0 });
  const activeRef = ref(db, `responders/${responderUid}/active`);
  onDisconnect(activeRef).set(false);
  document.getElementById('btn-start-tracking').classList.add('hidden');
  document.getElementById('btn-stop-tracking').classList.remove('hidden');
  toast(`📡 Broadcasting as ${name}`, 'success');
}

function stopResponderBroadcast() {
  if (!responderUid || !db) return;
  const activeRef = ref(db, `responders/${responderUid}/active`);
  set(activeRef, false);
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
  
  input.value = ''; // clear input
  appendChatMessage('user', text);
  chatHistory.push({ role: 'user', content: text });
  document.getElementById('chatbot-typing').classList.remove('hidden');
  const reply = await chatWithCerebras(text, chatHistory.slice(0,-1), userLocation);
  document.getElementById('chatbot-typing').classList.add('hidden');
  appendChatMessage('assistant', reply);
  chatHistory.push({ role: 'assistant', content: reply });
}

window.openAIFirstAid = function(topic) {
  const panel = document.getElementById('chatbot-panel');
  if (panel) panel.classList.remove('hidden');
  
  const input = document.getElementById('chatbot-input');
  if (input) {
    // We send a localized prompt, but Cerebras handles it in the user's language anyway.
    input.value = `First aid instructions for: ${topic}`;
    sendChatMessage();
  }
};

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
window.closeModal = closeModal;

function applyTranslations() {
  document.querySelectorAll('[data-i18n]').forEach(el => {
    const key = el.getAttribute('data-i18n');
    const val = t(key);
    if (val) el.textContent = val;
  });
  document.querySelectorAll('[data-i18n-placeholder]').forEach(el => {
    const key = el.getAttribute('data-i18n-placeholder');
    const val = t(key);
    if (val) el.placeholder = val;
  });
}

// ── Tab Navigation ───────────────────────────────────────────────
function switchTab(tab) {
  document.querySelectorAll('.tab-content').forEach(el => el.classList.remove('active'));
  document.querySelectorAll('.bnav-item').forEach(el => el.classList.remove('active'));
  document.getElementById(`tab-${tab}`)?.classList.add('active');
  document.querySelector(`.bnav-item[data-tab="${tab}"]`)?.classList.add('active');
  if (tab === 'map') {
    // Trigger map resize after CSS transitions finish (~300ms)
    setTimeout(() => window._mapInvalidate?.(), 350);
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
  on('btn-medical-profile', 'click', () => openModal('medical-profile-modal'));
  on('btn-medical-docs', 'click', () => openMedicalDocsModal());
  on('btn-add-contact', 'click', () => openModal('add-contact-modal'));
  on('btn-save-contact', 'click', saveNewContact);
  on('btn-sync', 'click', async () => {
    toast('Syncing services within 50km…', 'info');
    await syncOfflineData();
    toast('Sync complete!', 'success');
  });
  on('btn-saved-routes', 'click', () => { renderSavedRoutesList(); openModal('saved-routes-modal'); });
  on('home-saved-routes-btn', 'click', () => { renderSavedRoutesList(); openModal('saved-routes-modal'); });
  on('btn-logout', 'click', () => {
    logout();
    window.location.reload();
  });

  // Map controls
  on('btn-my-location', 'click', async () => {
    // Request a fresh GPS fix before centering, so the user always sees their real current position
    try {
      const loc = await refreshUserLocation();
      flyTo(loc.lat, loc.lng, 15);
      toast('📍 Location updated', 'success');
    } catch {
      // Fall back to cached location if GPS refresh fails
      if (userLocation) flyTo(userLocation.lat, userLocation.lng, 15);
      toast('Using last known location', 'warning');
    }
  });
  on('eta-close', 'click', () => {
    document.getElementById('eta-card').classList.add('hidden');
    document.getElementById('btn-save-route')?.classList.add('hidden');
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

  on('ac-phone', 'input', e => {
    const err = validatePhone(e.target.value);
    const errEl = document.getElementById('ac-phone-err');
    if (errEl) errEl.textContent = e.target.value ? (err || '') : '';
  });
}

// ── Signup Screen ────────────────────────────────────────────────
function showSignup() {
  document.getElementById('signup-screen').classList.remove('hidden');
  document.getElementById('main-app').classList.add('hidden');
  document.getElementById('login-screen').classList.add('hidden');
}

window.switchAuthTab = function(tab) {
  authSwitchTab(tab);
};

window.continueAsGuest = function() {
  document.getElementById('login-screen').classList.add('hidden');
  document.getElementById('otp-email-screen').classList.add('hidden');
  document.getElementById('otp-phone-screen').classList.add('hidden');
  document.getElementById('pending-review-screen').classList.add('hidden');
  showSignup();
};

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

function updateUserSettingsTile() {
  const user = getCurrentUser();
  const nameEl = document.getElementById('user-display-name');
  const emailEl = document.getElementById('user-display-email');
  const logoutBtn = document.getElementById('btn-logout');

  if (user) {
    if (nameEl) nameEl.textContent = user.name || (user.orgName ? `${user.orgName}` : 'User');
    if (emailEl) emailEl.textContent = user.email || 'Registered User';
    if (logoutBtn) logoutBtn.classList.remove('hidden');
  } else {
    if (nameEl) nameEl.textContent = 'Guest';
    if (emailEl) emailEl.textContent = 'Not logged in';
    if (logoutBtn) logoutBtn.classList.add('hidden');
  }
}

// ── Bootstrap ────────────────────────────────────────────────────
let bootstrapped = false;
async function bootstrapApp() {
  if (bootstrapped) return;
  bootstrapped = true;
  updateUserSettingsTile();

  try {
    const cfgRes = await fetch('/api/config');
    const cfg = await cfgRes.json();
    window.SUPABASE_URL = cfg.supabaseUrl;
    window.SUPABASE_ANON = cfg.supabaseAnonKey;
    if (typeof initSupabase === 'function') {
      initSupabase();
    }
  } catch (err) {
    console.warn('Could not fetch backend config:', err);
  }

  const lang = localStorage.getItem('language') || 'en';
  initI18n(lang);
  applyTranslations();
  document.getElementById('current-language-label').textContent = LANGUAGES[lang]?.name || 'English';
  updateSavedRoutesCount();

  // Get location — robust multi-fallback chain
  let lat, lng;
  let locationMethod = 'unknown';
  
  // Attempt 1: Browser GPS (most accurate)
  try {
    const pos = await startLocationTracking();
    lat = pos.coords.latitude; lng = pos.coords.longitude;
    const initialAccuracy = pos.coords.accuracy;
    locationMethod = 'gps';
    userLocation = { lat, lng };
    document.getElementById('nav-address').textContent = `${lat.toFixed(4)}, ${lng.toFixed(4)}`;
    throttledReverseGeocode(lat, lng).then(addr => {
      if (addr) document.getElementById('nav-address').textContent = addr;
    });

    // If the initial fix is coarse, schedule a background improvement
    if (initialAccuracy > 150) {
      console.warn(`[Location] Initial fix accuracy ${initialAccuracy.toFixed(0)}m is coarse, will refine...`);
      toast('📍 Improving location accuracy…', 'info', 3000);
      // Try to get a better fix in the background
      setTimeout(async () => {
        try {
          const loc = await refreshUserLocation();
          console.log('[Location] Background refinement successful');
        } catch {
          console.warn('[Location] Background refinement failed');
        }
      }, 2000);
    }
  } catch {
    console.warn('[Location] GPS failed, trying IP geolocation...');

    // Attempt 2: Multiple IP geolocation services (try in order until one works)
    const ipApis = [
      {
        url: 'https://ipwho.is/',
        parse: d => d.success !== false ? { lat: d.latitude, lng: d.longitude, city: d.city, region: d.region } : null
      },
      {
        url: 'https://ip-api.com/json/?fields=lat,lon,city,regionName,status',
        parse: d => d.status === 'success' ? { lat: d.lat, lng: d.lon, city: d.city, region: d.regionName } : null
      },
      {
        url: 'https://ipapi.co/json/',
        parse: d => d.latitude ? { lat: d.latitude, lng: d.longitude, city: d.city, region: d.region } : null
      }
    ];

    let ipLocation = null;
    for (const api of ipApis) {
      try {
        const controller = new AbortController();
        const timeoutId = setTimeout(() => controller.abort(), 4000);
        const res = await fetch(api.url, { signal: controller.signal });
        clearTimeout(timeoutId);
        const data = await res.json();
        ipLocation = api.parse(data);
        if (ipLocation) break;
      } catch (e) {
        console.warn(`[Location] IP API ${api.url} failed:`, e.message);
      }
    }

    if (ipLocation) {
      lat = ipLocation.lat; lng = ipLocation.lng;
      locationMethod = 'ip';
      userLocation = { lat, lng };
      const locText = ipLocation.city ? `${ipLocation.city}, ${ipLocation.region}` : 'Approximate location';
      document.getElementById('nav-address').textContent = locText;
      toast('📍 IP-based location — long-press the map to set your exact position', 'info', 6000);
    } else {
      // Attempt 3: Hardcoded India center
      lat = 20.5937; lng = 78.9629;
      locationMethod = 'fallback';
      userLocation = { lat, lng };
      document.getElementById('nav-address').textContent = 'Location unavailable';
      toast('📍 Could not detect location — long-press the map to set it manually', 'warning', 8000);
    }
  }

  // Init map
  initMap(lat, lng, (id) => selectService(id));

  const SERVICE_TYPES = ['hospital','police','ambulance','pharmacy','towing','puncture','fire','trauma'];

  // Handle manual location setting (long press / right click on map)
  window._onMapLongPress = async (newLat, newLng) => {
    lat = newLat; lng = newLng;
    userLocation = { lat, lng };
    updateUserMarker(lat, lng);
    document.getElementById('nav-address').textContent = `${lat.toFixed(4)}, ${lng.toFixed(4)}`;
    toast('📍 Location updated manually', 'success');
    
    throttledReverseGeocode(lat, lng).then(addr => {
      if (addr) document.getElementById('nav-address').textContent = addr;
    });

    // Clear caches and re-fetch for new location
    const loaderStatus = document.getElementById('loader-status');
    if (loaderStatus) loaderStatus.textContent = 'Fetching nearby services…';
    document.getElementById('services-list').innerHTML = '<div class="empty-state"><span class="empty-icon loading-spin">⏳</span><p>Searching nearby services…</p></div>';
    
    let freshAll = [];
    for (const t of SERVICE_TYPES) {
      try {
        const results = await fetchNearbyServices(lat, lng, t, 10000);
        if (results.length) {
          localStorage.setItem(`cache_${t}`, JSON.stringify(results));
          freshAll.push(...results);
          renderServices(freshAll);
        } else {
          localStorage.removeItem(`cache_${t}`);
        }
      } catch (e) {}
    }
    if (freshAll.length) {
      toast(`Found ${freshAll.length} services near you`, 'success');
    } else {
      document.getElementById('services-list').innerHTML = '<div class="empty-state"><span class="empty-icon">🔍</span><p>No services found nearby</p></div>';
    }
  };

  // Fetch services — progressive per-category loading
  const loaderStatus = document.getElementById('loader-status');
  if (loaderStatus) loaderStatus.textContent = 'Fetching nearby services…';
  
  // Step 1: Immediately show any cached services
  let cachedAll = [];
  for (const t of SERVICE_TYPES) {
    try {
      const c = JSON.parse(localStorage.getItem(`cache_${t}`) || '[]');
      if (c.length) cachedAll.push(...c);
    } catch {}
  }
  if (cachedAll.length) {
    renderServices(cachedAll);
  } else {
    document.getElementById('services-list').innerHTML = '<div class="empty-state"><span class="empty-icon loading-spin">⏳</span><p>Searching nearby services…</p></div>';
  }

  // Step 2: Fetch each category individually in background
  (async () => {
    let freshAll = [];
    for (const t of SERVICE_TYPES) {
      try {
        const results = await fetchNearbyServices(lat, lng, t, 10000);
        if (results.length) {
          localStorage.setItem(`cache_${t}`, JSON.stringify(results));
          freshAll.push(...results);
          renderServices(freshAll);
        }
      } catch (e) {
        console.warn(`[Bootstrap] Failed to fetch ${t}:`, e);
      }
      // Small delay between requests to avoid Overpass rate limiting
      await new Promise(r => setTimeout(r, 600));
    }
    if (freshAll.length) {
      renderServices(freshAll);
      toast(`Found ${freshAll.length} services near you`, 'success');
    } else if (!cachedAll.length) {
      document.getElementById('services-list').innerHTML = '<div class="empty-state"><span class="empty-icon">🔍</span><p>No services found nearby</p><p style="font-size:0.75rem;color:var(--text-3);margin-top:4px">Try tapping a tile on the home screen</p></div>';
    }
  })();

  // Live responders (only if Firebase is configured)
  try { listenToLiveResponders(); } catch(e) { console.warn('Firebase not configured, skipping live responders'); }

  // Watch location — update marker AND address on each GPS fix
  watchUserLocation((lat, lng, acc) => {
    userLocation = { lat, lng };
    updateUserMarker(lat, lng);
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

  // Auto-refresh services every 3 min (per-category)
  setInterval(async () => {
    if (!userLocation) return;
    let freshAll = [];
    for (const t of SERVICE_TYPES) {
      try {
        const results = await fetchNearbyServices(userLocation.lat, userLocation.lng, t, 10000);
        if (results.length) {
          localStorage.setItem(`cache_${t}`, JSON.stringify(results));
          freshAll.push(...results);
        }
      } catch {}
      await new Promise(r => setTimeout(r, 600));
    }
    if (freshAll.length) renderServices(freshAll);
  }, 180000);
}

// Expose toast for use by map module
window._toastFn = toast;
async function init() {
  // Check for medical view parameter FIRST (QR scan landing)
  const urlParams = new URLSearchParams(window.location.search);
  if (urlParams.has('medical_view')) {
    // Medical docs module will handle rendering the medical card
    initMedicalDocs({ toast });
    // Hide loader immediately
    const ls = document.getElementById('loading-screen');
    if (ls) { ls.classList.add('fade-out'); setTimeout(() => ls.remove(), 300); }
    return; // Don't init the rest of the app
  }

  initStorage();
  bindSignupForm();
  bindEvents();
  initMedicalDocs({ toast });

  document.getElementById('loader-status').textContent = 'Loading…';

  const isSignedUp = localStorage.getItem('isSignedUp') === 'true';

  // Hide loader
  setTimeout(() => {
    const ls = document.getElementById('loading-screen');
    ls.classList.add('fade-out');
    setTimeout(() => ls.remove(), 600);
  }, 1200);

  if (!isSignedUp) {
    // Show login screen with dual-role selector
    document.getElementById('login-screen').classList.remove('hidden');
    document.getElementById('signup-screen').classList.add('hidden');
    document.getElementById('main-app').classList.add('hidden');

    // Initialize auth UI
    initAuthUI({
      toast,
      onAuthComplete: async () => {
        document.getElementById('login-screen').classList.add('hidden');
        document.getElementById('otp-email-screen').classList.add('hidden');
        document.getElementById('otp-phone-screen').classList.add('hidden');
        document.getElementById('pending-review-screen').classList.add('hidden');
        showSignup();
      }
    });
    initProviderDocUpload();

    const lang = localStorage.getItem('language') || 'en';
    initI18n(lang);
    applyTranslations();
  } else {
    showMainApp();
    await bootstrapApp();
  }
}

init();

// --- Medical Profile Logic ---
window.saveMedicalProfile = function() {
  const profile = {
    blood: document.getElementById('mp-blood').value,
    allergies: Array.from(document.querySelectorAll('input[name="mp-allergies"]:checked')).map(cb => {
      if (cb.value === 'Other') {
        return 'Other: ' + document.getElementById('mp-allergies-other-text').value;
      }
      return cb.value;
    }),
    conditions: Array.from(document.querySelectorAll('input[name="mp-conditions"]:checked')).map(cb => {
      if (cb.value === 'Other') {
        return 'Other: ' + document.getElementById('mp-conditions-other-text').value;
      }
      return cb.value;
    }),
    meds: Array.from(document.querySelectorAll('input[name="mp-meds"]:checked')).map(cb => {
      if (cb.value === 'Other') {
        return 'Other: ' + document.getElementById('mp-meds-other-text').value;
      }
      return cb.value;
    }),
    surgeries: Array.from(document.querySelectorAll('input[name="mp-surgeries"]:checked')).map(cb => {
      if (cb.value === 'Other') {
        return 'Other: ' + document.getElementById('mp-surgeries-other-text').value;
      }
      return cb.value;
    }),
    notes: document.getElementById('mp-notes').value
  };
  localStorage.setItem('medical_profile', JSON.stringify(profile));
  alert('Medical profile saved successfully!');
  window.closeModal('medical-profile-modal');
};

window.loadMedicalProfile = function() {
  const data = localStorage.getItem('medical_profile');
  if (!data) return;
  try {
    const profile = JSON.parse(data);
    if (profile.blood) document.getElementById('mp-blood').value = profile.blood;
    if (profile.notes) document.getElementById('mp-notes').value = profile.notes;

    const checkBoxes = (name, values) => {
      if (!values) return;
      values.forEach(val => {
        if (val.startsWith('Other: ')) {
          const cb = document.querySelector(`input[name="${name}"][value="Other"]`);
          if (cb) cb.checked = true;
          const textInput = document.getElementById(`${name}-other-text`);
          if (textInput) {
            textInput.style.display = 'block';
            textInput.value = val.replace('Other: ', '');
          }
        } else {
          const cb = document.querySelector(`input[name="${name}"][value="${val}"]`);
          if (cb) cb.checked = true;
        }
      });
    };

    checkBoxes('mp-allergies', profile.allergies);
    checkBoxes('mp-conditions', profile.conditions);
    checkBoxes('mp-meds', profile.meds);
    checkBoxes('mp-surgeries', profile.surgeries);
  } catch (e) {
    console.error('Failed to load medical profile:', e);
  }
};

document.getElementById('btn-save-medical')?.addEventListener('click', window.saveMedicalProfile);

['mp-allergies', 'mp-conditions', 'mp-meds', 'mp-surgeries'].forEach(name => {
  const cbs = document.querySelectorAll(`input[name="${name}"]`);
  cbs.forEach(cb => {
    cb.addEventListener('change', () => {
      if (cb.value === 'Other') {
        const textInput = document.getElementById(`${name}-other-text`);
        if (textInput) textInput.style.display = cb.checked ? 'block' : 'none';
      }
    });
  });
});

// ── Saved Offline Routes Logic ────────────────────────────────────
function getSavedRoutes() {
  const routes = [];
  for (let i = 0; i < localStorage.length; i++) {
    const key = localStorage.key(i);
    if (key && key.startsWith('saved_route_')) {
      try {
        routes.push({
          key,
          svcId: key.replace('saved_route_', ''),
          data: JSON.parse(localStorage.getItem(key))
        });
      } catch (e) {
        console.error('Failed to parse saved route:', key, e);
      }
    }
  }
  return routes;
}

function updateSavedRoutesCount() {
  const count = getSavedRoutes().length;
  const badge = document.getElementById('home-saved-routes-count');
  if (badge) {
    badge.textContent = count;
  }
  const banner = document.getElementById('home-saved-routes-btn');
  if (banner) {
    banner.classList.toggle('hidden', count === 0);
  }
}

function renderSavedRoutesList() {
  const routes = getSavedRoutes();
  const list = document.getElementById('saved-routes-list');
  if (!list) return;

  if (routes.length === 0) {
    list.innerHTML = `<div class="empty-state"><span>📂</span><p>No saved routes found</p></div>`;
    return;
  }

  list.innerHTML = routes.map(r => {
    const svc = r.data.svc;
    const cfg = CATEGORY_CONFIG[svc.cat] || { icon: '📍', label: svc.cat };
    return `
      <div class="saved-route-card">
        <div class="saved-route-icon">${cfg.icon}</div>
        <div class="saved-route-info">
          <div class="saved-route-name">${svc.name}</div>
          <div class="saved-route-meta">
            <span>📏 ${r.data.dist} km</span>
            <span>⏱ ${r.data.mins < 60 ? `${r.data.mins} min` : `${Math.floor(r.data.mins/60)}h ${r.data.mins%60}m`}</span>
          </div>
        </div>
        <div class="saved-route-actions">
          <button class="saved-route-btn-nav" onclick="window._viewSavedRouteOffline('${r.svcId}')">Navigate</button>
          <button class="saved-route-btn-del" onclick="window._deleteSavedRoute('${r.svcId}')">🗑</button>
        </div>
      </div>
    `;
  }).join('');
}

window._viewSavedRouteOffline = function(svcId) {
  const savedRouteData = localStorage.getItem(`saved_route_${svcId}`);
  if (!savedRouteData) {
    toast('Saved route data not found', 'error');
    return;
  }
  try {
    const savedRoute = JSON.parse(savedRouteData);
    const svc = savedRoute.svc;
    closeModal('saved-routes-modal');
    
    // Switch to map tab
    switchTab('map');
    
    // Draw the route offline
    drawOfflineRoute(savedRoute.coords);
    
    // Set ETA card metadata
    const cfg = CATEGORY_CONFIG[svc.cat] || { icon: '📍', label: svc.cat };
    document.getElementById('eta-icon').textContent = cfg.icon;
    document.getElementById('eta-name').textContent = svc.name;
    document.getElementById('eta-type').textContent = cfg.label;
    document.getElementById('eta-distance').textContent = `${savedRoute.dist} km (saved)`;
    document.getElementById('eta-time').textContent = savedRoute.mins < 60 ? `${savedRoute.mins} min` : `${Math.floor(savedRoute.mins/60)}h ${savedRoute.mins%60}m`;
    document.getElementById('eta-card').classList.remove('hidden');
    
    // Select the service card / marker
    selectedServiceId = svcId;
    flyTo(svc.lat, svc.lng, 15);
    
    toast(`Loaded offline route to ${svc.name}`, 'success');
  } catch (err) {
    console.error('Failed to load offline route from list:', err);
    toast('Failed to load offline route', 'error');
  }
};

window._deleteSavedRoute = function(svcId) {
  localStorage.removeItem(`saved_route_${svcId}`);
  renderSavedRoutesList();
  updateSavedRoutesCount();
  toast('Saved route deleted', 'info');
};

window.addEventListener('DOMContentLoaded', () => {
  window.loadMedicalProfile();
});
