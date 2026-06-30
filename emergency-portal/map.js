// ================================================================
//  RoadSOS — Leaflet Map Module
// ================================================================

let map = null;
let userMarker = null;
let routingControl = null;
const markers = {};

function makePinIcon(emoji, bg, size = 34) {
  return L.divIcon({
    className: '',
    html: `<div style="width:${size}px;height:${size}px;border-radius:50% 50% 50% 0;background:${bg};transform:rotate(-45deg);display:flex;align-items:center;justify-content:center;box-shadow:0 3px 12px rgba(0,0,0,0.5)"><span style="transform:rotate(45deg);font-size:${Math.round(size*0.42)}px;line-height:1">${emoji}</span></div>`,
    iconSize: [size, size], iconAnchor: [size/2, size], popupAnchor: [0, -size],
  });
}

export function initMap(lat, lng, onServiceSelect) {
  map = L.map('map', { zoomControl: false, attributionControl: true }).setView([lat, lng], 14);

  L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
    attribution: '© <a href="https://www.openstreetmap.org/copyright" target="_blank">OpenStreetMap</a> contributors | RoadSOS',
    maxZoom: 19,
  }).addTo(map);

  L.control.zoom({ position: 'bottomright' }).addTo(map);

  userMarker = L.marker([lat, lng], {
    icon: makePinIcon('📍', '#58A6FF', 42),
    zIndexOffset: 1000,
  }).addTo(map).bindPopup('<b>📍 You are here</b>');

  // Expose map invalidate for tab switching
  window._mapInvalidate = () => map?.invalidateSize();

  // Allow setting location manually
  map.on('contextmenu', (e) => {
    if (window._onMapLongPress) {
      window._onMapLongPress(e.latlng.lat, e.latlng.lng);
    }
  });
}

export function updateUserMarker(lat, lng) {
  if (userMarker) userMarker.setLatLng([lat, lng]);
}

export function renderServiceMarkers(services, categoryConfig, onSelect) {
  // Remove old markers
  Object.values(markers).forEach(m => map?.removeLayer(m));
  Object.keys(markers).forEach(k => delete markers[k]);

  if (!map) return markers;

  const bounds = [];

  services.forEach(s => {
    const cfg = categoryConfig[s.cat] || categoryConfig['hospital'];
    
    // Validate coordinates before creating markers
    const lat = s.lat ?? s.center?.lat;
    const lon = s.lng ?? s.center?.lon ?? s.lon; // Handle both lng and lon naming

    if (lat == null || lon == null || isNaN(lat) || isNaN(lon)) {
      return; // Skip items without valid coordinates
    }

    console.log(s.name, lat, lon);

    // Ensure Leaflet markers use: L.marker([lat, lon])
    const marker = L.marker([lat, lon], { icon: makePinIcon(cfg.icon, cfg.color, 32) }).addTo(map);
    const dist = s.distKm < 1 ? `${(s.distKm*1000).toFixed(0)}m` : `${s.distKm.toFixed(1)}km`;
    marker.bindPopup(`
      <div style="min-width:180px">
        <div class="popup-title">${cfg.icon} ${s.name}</div>
        <div class="popup-type">${cfg.label}</div>
        <div class="popup-meta">📍 ${dist}${s.phone?`<br>📞 ${s.phone}`:''}${s.opening?`<br>🕒 ${s.opening}`:''}</div>
        <button class="popup-btn" onclick="window._selectService('${s.id}')">Get Directions</button>
      </div>`);
    marker.on('click', () => onSelect(s.id));
    markers[s.id] = marker;
    bounds.push([lat, lon]);
  });

  if (bounds.length > 0) {
    map.fitBounds(bounds, { padding: [30, 30] });
  }

  return markers;
}

export function flyTo(lat, lng, zoom = 15) {
  map?.flyTo([lat, lng], zoom, { duration: 1 });
}

let offlineRouteLine = null;

export function getRoute(userLocation, svc, onRouteFound) {
  if (!map || !userLocation) return;
  clearRoute();
  routingControl = L.Routing.control({
    waypoints: [L.latLng(userLocation.lat, userLocation.lng), L.latLng(svc.lat, svc.lng)],
    router: L.Routing.osrmv1({ serviceUrl: 'https://router.project-osrm.org/route/v1', profile: 'driving' }),
    lineOptions: { styles: [{ color: '#E53935', weight: 4, opacity: 0.85 }] },
    show: false, addWaypoints: false, draggableWaypoints: false,
    fitSelectedRoutes: true, createMarker: () => null,
  }).addTo(map);

  routingControl.on('routesfound', e => {
    const route = e.routes[0];
    const r = route.summary;
    const coords = route.coordinates.map(c => [c.lat, c.lng]);
    onRouteFound((r.totalDistance/1000).toFixed(1), Math.round(r.totalTime/60), coords);
  });
  routingControl.on('routingerror', () => {
    window._toastFn?.('Routing failed. Check connection.', 'error');
  });
}

export function drawOfflineRoute(coords) {
  if (!map || !coords || !coords.length) return;
  clearRoute();
  offlineRouteLine = L.polyline(coords, { color: '#E53935', weight: 4, opacity: 0.85 }).addTo(map);
  map.fitBounds(offlineRouteLine.getBounds(), { padding: [30, 30] });
}

export function clearRoute() {
  if (routingControl && map) { map.removeControl(routingControl); routingControl = null; }
  if (offlineRouteLine && map) { map.removeLayer(offlineRouteLine); offlineRouteLine = null; }
}

// Expose for responder markers
window._addResponderMarker = function(lat, lng, icon, name) {
  if (!map) return null;
  const m = L.marker([lat, lng], {
    icon: makePinIcon(icon, '#3FB950', 38),
    zIndexOffset: 500,
  }).addTo(map);
  m.bindPopup(`<div class="popup-title">🟢 ${icon} ${name}</div><div class="popup-type">LIVE</div>`);
  return m;
};
