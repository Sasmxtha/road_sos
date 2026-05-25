// Edge runtime — 30s timeout (vs 10s for serverless), available on all Vercel plans.
// Overpass queries can take 10–20s for large radii, so we need the extra headroom.
export const config = { runtime: 'edge' };

const MIRRORS = [
  'https://overpass-api.de/api/interpreter',
  'https://overpass.kumi.systems/api/interpreter',
  'https://overpass.openstreetmap.ru/api/interpreter',
];

const BROWSER_HEADERS = {
  'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64; rv:124.0) Gecko/20100101 Firefox/124.0',
  'Referer': 'https://overpass-turbo.eu/',
  'Accept': '*/*',
};

const CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
  'Content-Type': 'application/json',
};

async function queryMirror(mirror, query) {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 25000);
  try {
    const resp = await fetch(mirror, {
      method: 'POST',
      headers: { ...BROWSER_HEADERS, 'Content-Type': 'application/x-www-form-urlencoded' },
      body: `data=${encodeURIComponent(query)}`,
      signal: controller.signal,
    });
    if (!resp.ok) throw new Error(`HTTP ${resp.status}`);
    const data = await resp.json();
    if (!data || !Array.isArray(data.elements)) throw new Error('Invalid response');
    return data;
  } finally {
    clearTimeout(timeout);
  }
}

export default async function handler(req) {
  if (req.method === 'OPTIONS') {
    return new Response(null, { status: 200, headers: CORS });
  }
  if (req.method !== 'POST') {
    return new Response(JSON.stringify({ error: 'Method not allowed' }), { status: 405, headers: CORS });
  }

  let query;
  try {
    const body = await req.json();
    query = body?.query;
  } catch {
    return new Response(JSON.stringify({ error: 'Invalid JSON body' }), { status: 400, headers: CORS });
  }

  if (!query || typeof query !== 'string') {
    return new Response(JSON.stringify({ error: 'Missing query' }), { status: 400, headers: CORS });
  }

  try {
    const data = await Promise.any(MIRRORS.map(m => queryMirror(m, query)));
    return new Response(JSON.stringify(data), { status: 200, headers: CORS });
  } catch {
    return new Response(JSON.stringify({ error: 'All Overpass mirrors failed' }), { status: 502, headers: CORS });
  }
}
