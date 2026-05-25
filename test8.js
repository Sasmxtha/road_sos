const https = require('https');
const lat = 11.0;
const lng = 77.0;
const radius = 10000;
const query=`[out:json][timeout:25];
(
node["amenity"="hospital"](around:${radius},${lat},${lng});
);
out center;`;

const options = {
  hostname: 'overpass-api.de',
  port: 443,
  path: '/api/interpreter',
  method: 'POST',
  headers: {
    'Content-Type': 'application/x-www-form-urlencoded; charset=UTF-8',
    'Content-Length': Buffer.byteLength(query),
    'User-Agent': 'RoadSOS (test)'
  }
};

const req = https.request(options, (res) => {
  console.log(`STATUS: ${res.statusCode}`);
  res.setEncoding('utf8');
  res.on('data', (chunk) => {
    console.log(`BODY: ${chunk.substring(0, 200)}`);
  });
});

req.on('error', (e) => {
  console.error(`problem with request: ${e.message}`);
});

// Write data to request body
req.write(query);
req.end();
