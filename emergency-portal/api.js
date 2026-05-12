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

export async function fetchNearbyServices(lat, lng, type = 'all', radius = 10000) {
  const query = buildQuery(lat, lng, radius, type);
  const url = `${OVERPASS_URL}?data=${encodeURIComponent(query)}`;

  try {
    const res = await fetch(url, { headers: { 'User-Agent': 'RoadSOS/1.0' } });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const data = await res.json();
    return parseResults(data.elements || []);
  } catch (err) {
    console.warn('[API] Overpass failed, using cache:', err.message);
    return getCachedFallback(type);
  }
}

function parseResults(elements) {
  const seen = new Set();
  const results = [];
  for (const el of elements) {
    const elLat = el.lat ?? el.center?.lat;
    const elLng = el.lon ?? el.center?.lon;
    if (!elLat || !elLng) continue;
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
