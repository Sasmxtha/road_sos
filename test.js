const lat = 11.0;
const lng = 77.0;
const radius = 10000;
const type = 'all';

const pairMap={
  hospital:[['amenity','hospital'],['amenity','clinic'],['healthcare','hospital'],['healthcare','clinic']],
  ambulance:[['emergency','ambulance_station'],['amenity','hospital']],
  pharmacy:[['amenity','pharmacy'],['healthcare','pharmacy']],
  police:[['amenity','police']],
  fire:[['amenity','fire_station']],
  towing:[['shop','car_repair']],
  puncture:[['shop','tyres'],['shop','car_repair']]
};
const pairs=Object.values(pairMap).flat();
const unique=[...new Map(pairs.map(p=>[p.join('='),p])).values()];
const parts=unique.flatMap(([k,v])=>[
  `node["${k}"="${v}"](around:${radius},${lat},${lng});`,
  `way["${k}"="${v}"](around:${radius},${lat},${lng});`
]).join('\n');

const query=`[out:json][timeout:25];\n(\n${parts}\n);\nout center;`;
console.log('Query:\n', query);

fetch('https://overpass-api.de/api/interpreter?data=' + encodeURIComponent(query))
  .then(res => res.text())
  .then(text => console.log('Response:', text.substring(0, 500)))
  .catch(err => console.error('Error:', err));
