// ================================================================
//  RoadSOS — Overpass API Service Fetcher
// ================================================================

const OVERPASS_URL = 'https://overpass-api.de/api/interpreter';

const TYPE_QUERIES = {
  hospital:  [['amenity','hospital'],['amenity','clinic']],
  ambulance: [['emergency','ambulance_station'],['amenity','hospital']],
  pharmacy:  [['amenity','pharmacy']],
  police:    [['amenity','police']],
  fire:      [['amenity','fire_station']],
  towing:    [['shop','car_repair'],['shop','car']],
  puncture:  [['shop','tyres'],['shop','car_repair']],
  trauma:    [['amenity','hospital'],['healthcare','trauma_center']],
};

const CAT_DETECT = tags => {
  const a = tags.amenity||'', s = tags.shop||'', e = tags.emergency||'', h = tags.healthcare||'';
  if (a==='hospital'||a==='clinic') return 'hospital';
  if (a==='ambulance_station'||e==='ambulance_station') return 'ambulance';
  if (a==='pharmacy') return 'pharmacy';
  if (a==='police') return 'police';
  if (a==='fire_station') return 'fire';
  if (s==='tyres'||s==='bicycle') return 'puncture';
  if (s==='car_repair'||s==='car') return 'towing';
  if (h==='trauma_center') return 'trauma';
  return null;
};

function buildQuery(lat, lng, radius, type) {
  const pairs = type === 'all'
    ? Object.values(TYPE_QUERIES).flat()
    : (TYPE_QUERIES[type] || [['amenity','hospital']]);

  const unique = [...new Map(pairs.map(p => [p.join('='), p])).values()];
  const parts = unique.flatMap(([k,v]) => [
    `node["${k}"="${v}"](around:${radius},${lat},${lng});`,
    `way["${k}"="${v}"](around:${radius},${lat},${lng});`,
  ]).join('\n');

  return `[out:json][timeout:30];(\n${parts}\n);out center;`;
}

export async function preCacheServices(lat, lng) {
  const types = ['hospital','police','ambulance','towing','trauma','pharmacy','fire','puncture'];
  for (const type of types) {
    try {
      const services = await fetchNearbyServices(lat, lng, type, 5000);
      localStorage.setItem(`cache_${type}`, JSON.stringify(services));
      localStorage.setItem(`cache_${type}_ts`, Date.now());
    } catch(err) {
      console.warn('Pre-cache failed for', type, err);
    }
  }
  localStorage.setItem('cache_coords', JSON.stringify({ lat, lng }));
}

function haversineKm(lat1, lon1, lat2, lon2) {
  const R = 6371, dLat = (lat2-lat1)*Math.PI/180, dLon = (lon2-lon1)*Math.PI/180;
  const a = Math.sin(dLat/2)**2 + Math.cos(lat1*Math.PI/180)*Math.cos(lat2*Math.PI/180)*Math.sin(dLon/2)**2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));
}

function scoreService(s, userLat, userLng) {
  let score = 0;
  const distKm = haversineKm(userLat, userLng, s.lat, s.lng);
  score += Math.max(0, 50 - distKm * 2);
  if (s.cat === 'trauma') score += 20;
  else if (s.cat === 'hospital') score += 10;
  if (s.phone) score += 15;
  if (s.name !== 'Unknown Service') score += 10;
  if (s.address) score += 5;
  return score;
}

export async function fetchNearbyServices(lat, lng, type = 'all', radius = 10000) {
  const query = buildQuery(lat, lng, radius, type);
  const url = `${OVERPASS_URL}?data=${encodeURIComponent(query)}`;

  try {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 6000);
    const res = await fetch(url, { signal: controller.signal });
    clearTimeout(timeoutId);
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const data = await res.json();
    let results = parseResults(data.elements || []);
    // Enforce radius: discard any result whose center falls outside the requested radius
    const radiusKm = radius / 1000;
    results = results.filter(s => haversineKm(lat, lng, s.lat, s.lng) <= radiusKm);
    results.forEach(s => s.score = scoreService(s, lat, lng));
    results.sort((a, b) => b.score - a.score);
    const seenCat = new Set();
    for (const s of results) {
        if (!seenCat.has(s.cat)) {
            s.isBestMatch = true;
            seenCat.add(s.cat);
        }
    }
    return results;
  } catch (err) {
    console.warn('[API] Overpass failed, using cache:', err.message);
    const fallback = getCachedFallback(type);
    if (fallback && fallback.length > 0) return fallback;
    return generateMockServices(lat, lng, type);
  }
}

function parseResults(elements) {
  const seen = new Set();
  const results = [];
  for (const el of elements) {
    const elLat = el.lat ?? el.center?.lat;
    const elLng = el.lon ?? el.center?.lon;
    if (elLat == null || elLng == null || isNaN(elLat) || isNaN(elLng)) continue;
    const tags = el.tags || {};
    const name = tags.name || tags['name:en'] || 'Unknown Service';
    const key = `${name}_${Math.round(elLat*1000)}_${Math.round(elLng*1000)}`;
    if (seen.has(key)) continue;
    seen.add(key);
    const cat = CAT_DETECT(tags);
    if (!cat) continue;
    results.push({
      id: el.id.toString(),
      name,
      cat,
      lat: elLat,
      lng: elLng,
      phone: tags.phone || tags['contact:phone'] || null,
      address: buildAddress(tags),
      opening: tags.opening_hours || null,
    });
  }
  return results;
}

function buildAddress(tags) {
  const parts = [tags['addr:street'], tags['addr:city'], tags['addr:postcode']].filter(Boolean);
  return parts.length ? parts.join(', ') : (tags['addr:full'] || '');
}

function getCachedFallback(type) {
  if (type === 'all') {
    const types = Object.keys(TYPE_QUERIES);
    return types.flatMap(t => {
      try { return JSON.parse(localStorage.getItem(`cache_${t}`) || '[]'); } catch { return []; }
    });
  }
  try { return JSON.parse(localStorage.getItem(`cache_${type}`) || '[]'); } catch { return []; }
}

function generateMockServices(lat, lng, type) {
  console.warn('[API] Generating mock services as fallback for', type);
  const results = [];
  const typesToGenerate = type === 'all' ? ['hospital', 'police', 'ambulance', 'pharmacy', 'towing', 'puncture', 'fire'] : [type];
  let idCounter = 999000;
  
  for (const t of typesToGenerate) {
    // Generate 1-2 services per type nearby
    for (let i = 0; i < 2; i++) {
      const dLat = (Math.random() - 0.5) * 0.05;
      const dLng = (Math.random() - 0.5) * 0.05;
      results.push({
        id: (idCounter++).toString(),
        name: `Mock ${t.charAt(0).toUpperCase() + t.slice(1)} Service ${i + 1}`,
        cat: t,
        lat: lat + dLat,
        lng: lng + dLng,
        phone: '+91-9876543210',
        address: '123 Fake Street, Nearby Area',
        opening: '24/7',
        isBestMatch: i === 0
      });
    }
  }
  results.forEach(s => s.score = scoreService(s, lat, lng));
  results.sort((a, b) => b.score - a.score);
  return results;
}
