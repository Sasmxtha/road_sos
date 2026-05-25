const lat = 10.9987;
const lng = 77.2328;
const radius = 15000;

const query=`[out:json][timeout:25];
(
nwr["amenity"~"hospital|clinic|pharmacy|police|fire_station"](around:${radius},${lat},${lng});
nwr["healthcare"~"hospital|clinic|pharmacy"](around:${radius},${lat},${lng});
nwr["emergency"="ambulance_station"](around:${radius},${lat},${lng});
nwr["shop"~"car_repair|tyres"](around:${radius},${lat},${lng});
);
out center;`;
const url = `https://overpass-api.de/api/interpreter?data=${encodeURIComponent(query)}`;
console.log('URL length:', url.length);

fetch(url, { headers: {'User-Agent': 'RoadSOS (test)'} })
  .then(res => res.text())
  .then(text => console.log('Response:', text.substring(0, 500)))
  .catch(err => console.error('Error:', err));
