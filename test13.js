const lat = 10.9987, lng = 77.2328, radius = 50000;
const parts = `nwr["amenity"~"hospital|clinic"](around:${radius},${lat},${lng});\nnwr["healthcare"~"hospital|clinic"](around:${radius},${lat},${lng});`;
const query = `[out:json][timeout:25];\n(\n${parts}\n);\nout center;`;
console.log('Query:\n', query);
fetch('https://overpass-api.de/api/interpreter?data='+encodeURIComponent(query), {headers:{'User-Agent':'RoadSOS'}})
.then(r => r.text())
.then(console.log)
.catch(console.error);
