const lat = 11.0;
const lng = 77.0;
const radius = 10000;
const query=`[out:json][timeout:25];
(
node["amenity"="hospital"](around:${radius},${lat},${lng});
);
out center;`;
fetch('https://overpass-api.de/api/interpreter', {
  method: 'POST',
  headers: {
    'Content-Type': 'application/x-www-form-urlencoded',
    'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36'
  },
  body: 'data=' + encodeURIComponent(query)
})
  .then(res => res.text())
  .then(text => console.log('Response:', text.substring(0, 500)))
  .catch(err => console.error('Error:', err));
