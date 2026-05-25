// RoadSOS — Auth+DB: Supabase (free PostgreSQL), fallback: localStorage
// Live responders: Firebase RTDB (optional)

const LANGUAGES={en:{name:'English',native:'English',flag:'🇬🇧'},hi:{name:'Hindi',native:'हिंदी',flag:'🇮🇳'},ta:{name:'Tamil',native:'தமிழ்',flag:'🇮🇳'},te:{name:'Telugu',native:'తెలుగు',flag:'🇮🇳'},kn:{name:'Kannada',native:'ಕನ್ನಡ',flag:'🇮🇳'},ml:{name:'Malayalam',native:'മലയാളം',flag:'🇮🇳'},bn:{name:'Bengali',native:'বাংলা',flag:'🇮🇳'},mr:{name:'Marathi',native:'मराठी',flag:'🇮🇳'},gu:{name:'Gujarati',native:'ગુજરાતી',flag:'🇮🇳'},pa:{name:'Punjabi',native:'ਪੰਜਾਬੀ',flag:'🇮🇳'}};
let currentLang=localStorage.getItem('language')||'en';
function t(k){const m={en:{noContactsWarning:'No emergency contacts! Add some in Settings.',sosSent:'SOS sent to {count} contacts!',maxContactsWarning:'Maximum 3 emergency contacts allowed.'}};return(m[currentLang]||m.en)[k]||m.en[k]||k;}

// ── Supabase ──────────────────────────────────────────────────────
let _sb=null, sbReady=false, currentUser=null, isGuest=false;
let db=null; // Firebase RTDB for live responders only

function initSupabase(){
  const url=window.SUPABASE_URL, key=window.SUPABASE_ANON;
  if(!url||url.includes('YOUR_PROJECT')||!key||key.includes('your_anon')){console.warn('Supabase not configured');return false;}
  try{_sb=supabase.createClient(url,key);sbReady=true;return true;}
  catch(e){console.warn('Supabase:',e.message);return false;}
}

// ── DB helpers (Supabase → localStorage fallback) ─────────────────
async function dbGetContacts(){
  if(sbReady&&currentUser){
    const{data,error}=await _sb.from('emergency_contacts').select('*').eq('user_id',currentUser.id).order('created_at',{ascending:true});
    if(!error)return data||[];
    console.warn('get contacts:',error.message);
  }
  try{return JSON.parse(localStorage.getItem('contacts')||'[]');}catch{return[];}
}
async function dbSaveContact(c){
  if(sbReady&&currentUser){
    const{error}=await _sb.from('emergency_contacts').insert({user_id:currentUser.id,name:c.name,phone:c.phone});
    if(!error)return;console.warn('save contact:',error.message);
  }
  const arr=await dbGetContacts();arr.push(c);localStorage.setItem('contacts',JSON.stringify(arr));
}
async function dbDeleteContact(id){
  if(sbReady&&currentUser){
    const{error}=await _sb.from('emergency_contacts').delete().eq('id',id);
    if(!error)return;console.warn('delete contact:',error.message);
  }
  const arr=await dbGetContacts();arr.splice(Number(id),1);localStorage.setItem('contacts',JSON.stringify(arr));
}
async function dbSaveProfile(p){
  if(sbReady&&currentUser){
    const{error}=await _sb.from('profiles').upsert({id:currentUser.id,...p});
    if(!error)return;console.warn('save profile:',error.message);
  }
  localStorage.setItem('profile',JSON.stringify(p));
}

// ── Firebase RTDB (live responders only) ──────────────────────────
function initFirebaseRTDB(){
  try{const cfg=window._firebaseConfig;if(!cfg||cfg.apiKey==='YOUR_API_KEY')return;firebase.initializeApp(cfg);db=firebase.database();}
  catch(e){console.warn('Firebase RTDB:',e.message);}
}

// ── Utilities ─────────────────────────────────────────────────────
function toast(msg,type='info',dur=3500){const c=document.getElementById('toast-container');const el=document.createElement('div');el.className=`toast ${type}`;el.textContent=msg;c.appendChild(el);setTimeout(()=>{el.classList.add('fade-out');setTimeout(()=>el.remove(),320);},dur);}
window.closeModal=id=>document.getElementById(id)?.classList.add('hidden');
function openModal(id){document.getElementById(id)?.classList.remove('hidden');}
function $(id){return document.getElementById(id);}
function validatePhone(p){p=p.replace(/[\s\-\(\)]/g,'');if(p.startsWith('+91'))p=p.slice(3);if(p.startsWith('91')&&p.length===12)p=p.slice(2);if(p.length!==10)return'Enter a valid 10-digit number';if(!/^[6-9]/.test(p))return'Must start with 6,7,8 or 9';return null;}
function cleanPhone(p){p=p.replace(/[\s\-\(\)]/g,'');if(p.startsWith('+91'))p=p.slice(3);if(p.startsWith('91')&&p.length===12)p=p.slice(2);return p;}
function haversineKm(a,b,c,d){const R=6371,dL=(c-a)*Math.PI/180,dO=(d-b)*Math.PI/180;const x=Math.sin(dL/2)**2+Math.cos(a*Math.PI/180)*Math.cos(c*Math.PI/180)*Math.sin(dO/2)**2;return R*2*Math.atan2(Math.sqrt(x),Math.sqrt(1-x));}
function eta(km,spd=40){const m=Math.round((km/spd)*60);if(m<1)return'< 1 min';if(m<60)return`${m} min`;return`${Math.floor(m/60)}h ${m%60}m`;}
function genId(){return Math.random().toString(36).substr(2,9);}

function showScreen(id){['login-screen','signup-screen','main-app'].forEach(s=>{const el=$(s);if(!el)return;el.classList.toggle('hidden',s!==id);});}
function updateUserUI(){
  if(currentUser&&!isGuest){const name=currentUser.user_metadata?.name||currentUser.email?.split('@')[0]||'User';$('user-display-name')&&($('user-display-name').textContent=name);$('user-display-email')&&($('user-display-email').textContent=currentUser.email||'');}
  else{$('user-display-name')&&($('user-display-name').textContent='Guest');$('user-display-email')&&($('user-display-email').textContent='Not logged in');}
}

// ── Auth UI ───────────────────────────────────────────────────────
window.switchAuthTab=function(tab){$('login-form')?.classList.toggle('hidden',tab!=='login');$('register-form')?.classList.toggle('hidden',tab!=='register');$('tab-login-btn')?.classList.toggle('active',tab==='login');$('tab-register-btn')?.classList.toggle('active',tab==='register');};

window.continueAsGuest=function(){isGuest=true;localStorage.setItem('isSignedUp','true');if(localStorage.getItem('profileDone')==='true'){showScreen('main-app');updateUserUI();bindMainEvents();bootstrapApp();}else showScreen('signup-screen');};

function bindAuthForms(){
  $('login-form')?.addEventListener('submit',async e=>{
    e.preventDefault();
    const email=$('login-email')?.value.trim(),pass=$('login-password')?.value,errEl=$('login-err');
    if(!email||!pass){if(errEl)errEl.textContent='Please fill all fields';return;}
    if(!sbReady){
      const localUserStr = localStorage.getItem('localUser_' + email);
      if(localUserStr){
        const user = JSON.parse(localUserStr);
        if(user.pass === pass){
          currentUser = user; localStorage.setItem('isSignedUp','true'); isGuest = false;
          if(localStorage.getItem('profileDone')==='true'){showScreen('main-app');updateUserUI();bindMainEvents();bootstrapApp();}
          else showScreen('signup-screen');
          return;
        }
      }
      if(errEl)errEl.textContent='Incorrect email or password.';
      return;
    }
    const{data,error}=await _sb.auth.signInWithPassword({email,password:pass});
    if(error){if(errEl)errEl.textContent=friendlyError(error.message);return;}
    currentUser=data.user;localStorage.setItem('isSignedUp','true');
    if(localStorage.getItem('profileDone')==='true'){showScreen('main-app');updateUserUI();bindMainEvents();bootstrapApp();}
    else showScreen('signup-screen');
  });
  $('register-form')?.addEventListener('submit',async e=>{
    e.preventDefault();
    const name=$('reg-name')?.value.trim(),email=$('reg-email')?.value.trim(),pass=$('reg-password')?.value,errEl=$('register-err');
    if(!name||!email||!pass){if(errEl)errEl.textContent='Please fill all fields';return;}
    if(pass.length<6){if(errEl)errEl.textContent='Password must be at least 6 characters';return;}
    if(!sbReady){
      if(localStorage.getItem('localUser_' + email)){ if(errEl)errEl.textContent='Email already registered. Please login.'; return; }
      const user = { id: genId(), name, email, pass, user_metadata: { name } };
      localStorage.setItem('localUser_' + email, JSON.stringify(user));
      currentUser = user; localStorage.setItem('isSignedUp','true'); isGuest = false;
      toast('Account created successfully!','success');
      showScreen('signup-screen');
      return;
    }
    const{data,error}=await _sb.auth.signUp({email,password:pass,options:{data:{name}}});
    if(error){if(errEl)errEl.textContent=friendlyError(error.message);return;}
    currentUser=data.user;localStorage.setItem('isSignedUp','true');
    toast('Account created! Check your email to confirm.','success',6000);
    showScreen('signup-screen');
  });
}

function friendlyError(msg){
  if(msg.includes('Invalid login'))return'Incorrect email or password.';
  if(msg.includes('already registered'))return'Email already registered. Please login.';
  if(msg.includes('Password'))return'Password too weak (min 6 chars).';
  if(msg.includes('valid email'))return'Invalid email address.';
  return msg||'Something went wrong.';
}

// ── Map + Services ────────────────────────────────────────────────
let map=null,userMarker=null,routingControl=null,allServices=[],activeCategory='all',searchQuery='',selectedServiceId=null,serviceMarkersMap={},responderMarkers={},userLocation=null,isResponder=false,responderUid=null,bootstrapped=false,chatHistory=[];

const CAT={hospital:{icon:'🏥',color:'#E53935',label:'Hospital'},ambulance:{icon:'🚑',color:'#F0883E',label:'Ambulance'},pharmacy:{icon:'💊',color:'#BC8CFF',label:'Pharmacy'},towing:{icon:'🚛',color:'#39D2C0',label:'Towing'},puncture:{icon:'🔧',color:'#3FB950',label:'Puncture'},trauma:{icon:'🩺',color:'#BC8CFF',label:'Trauma Care'},police:{icon:'🚔',color:'#58A6FF',label:'Police'},fire:{icon:'🚒',color:'#FF6F60',label:'Fire Station'}};

function initMap(lat,lng){if(map)return;map=L.map('map',{zoomControl:false}).setView([lat,lng],14);L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png',{attribution:'© OpenStreetMap | RoadSOS',maxZoom:19}).addTo(map);L.control.zoom({position:'bottomright'}).addTo(map);userMarker=L.marker([lat,lng],{icon:makePinIcon('📍','#58A6FF',42),zIndexOffset:1000}).addTo(map).bindPopup('<b>📍 You are here</b>');window._map=map;}
function makePinIcon(e,bg,s=34){return L.divIcon({className:'',html:`<div style="width:${s}px;height:${s}px;border-radius:50% 50% 50% 0;background:${bg};transform:rotate(-45deg);display:flex;align-items:center;justify-content:center;box-shadow:0 3px 12px rgba(0,0,0,0.5)"><span style="transform:rotate(45deg);font-size:${Math.round(s*.42)}px;line-height:1">${e}</span></div>`,iconSize:[s,s],iconAnchor:[s/2,s],popupAnchor:[0,-s]});}

// Trauma filter — exclude specialty hospitals
const EXCLUDE_KW=['eye','ophthal','nethra','vision','dental','dent','teeth','skin','derma','cosmetic','maternity','fertility','ivf','women','obstetric','gynae','ayurved','homeo','siddha','unani','naturo','veterinary','vet ','animal','psychiatric','mental','rehab','physiotherapy','physio','diagnostic','scan','x-ray','xray','lab ','pharmacy','pharma','cancer','oncolog','cardio','kidney','nephro','gastro','paediatric','pediatric','nursing home','geriatric'];
function isTraumaCentre(name){const n=(name||'').toLowerCase();if(n==='unknown service')return false;return!EXCLUDE_KW.some(k=>n.includes(k));}

function detectCat(tags){const a=tags.amenity||'',s=tags.shop||'',e=tags.emergency||'',h=tags.healthcare||'';if(a==='hospital'||a==='clinic')return'hospital';if(a==='ambulance_station'||e==='ambulance_station')return'ambulance';if(a==='pharmacy')return'pharmacy';if(a==='police')return'police';if(a==='fire_station')return'fire';if(s==='tyres')return'puncture';if(s==='car_repair')return'towing';if(h==='trauma_center')return'trauma';return null;}

// Direct Overpass mirrors (fallback only — used when server proxy is unavailable)
const OVERPASS_MIRRORS = [
  'https://overpass-api.de/api/interpreter',
  'https://overpass.kumi.systems/api/interpreter',
  'https://overpass.openstreetmap.ru/api/interpreter'
];

async function overpassFetch(query) {
  // 1. Try server-side proxy first (avoids browser CORS + IP-block issues)
  try {
    const ctrl = typeof AbortController !== 'undefined' ? new AbortController() : null;
    const tid = ctrl ? setTimeout(() => ctrl.abort(), 15000) : null;
    const res = await fetch('/api/overpass', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ query }),
      ...(ctrl ? { signal: ctrl.signal } : {})
    });
    if (tid) clearTimeout(tid);
    if (res.ok) {
      const data = await res.json();
      if (data && Array.isArray(data.elements)) return data;
    }
  } catch(e) {
    console.warn('Server proxy failed, trying direct mirrors:', e.message);
  }

  // 2. Fall back to direct Overpass mirrors
  for (const mirror of OVERPASS_MIRRORS) {
    let abortCtrl;
    let timeoutId;
    let signal;

    if (typeof AbortController !== 'undefined') {
      abortCtrl = new AbortController();
      signal = abortCtrl.signal;
      timeoutId = setTimeout(() => abortCtrl.abort(), 10000);
    }

    try {
      const fetchOpts = {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: `data=${encodeURIComponent(query)}`
      };
      if (signal) fetchOpts.signal = signal;
      const res = await fetch(mirror, fetchOpts);
      if (timeoutId) clearTimeout(timeoutId);

      if (!res.ok) {
        console.warn('Overpass mirror rejected:', mirror, res.status);
        continue;
      }
      const data = await res.json();
      if (data && Array.isArray(data.elements)) return data;
    } catch(e) {
      if (timeoutId) clearTimeout(timeoutId);
      console.warn('Overpass mirror timeout/error:', mirror, e.message);
    }
  }
  return null;
}

async function fetchServices(lat,lng,type='all',radius=10000){
  let parts;
  if(type==='trauma'){
    parts=`nwr["amenity"="hospital"]["emergency"="yes"](around:${radius},${lat},${lng});\nnwr["amenity"="hospital"]["healthcare:speciality"~"emergency|trauma",i](around:${radius},${lat},${lng});`;
  } else {
    // Compressed queries to keep URL length under 600 chars (prevents 414/406 errors on mirrors)
    if (type === 'all') {
      parts=`nwr["amenity"~"hospital|clinic|pharmacy|police|fire_station"](around:${radius},${lat},${lng});\nnwr["healthcare"~"hospital|clinic|pharmacy"](around:${radius},${lat},${lng});\nnwr["emergency"="ambulance_station"](around:${radius},${lat},${lng});\nnwr["shop"~"car_repair|tyres"](around:${radius},${lat},${lng});`;
    } else {
      const pairMap={
        hospital: `nwr["amenity"~"hospital|clinic"](around:${radius},${lat},${lng});\nnwr["healthcare"~"hospital|clinic"](around:${radius},${lat},${lng});`,
        ambulance: `nwr["emergency"="ambulance_station"](around:${radius},${lat},${lng});\nnwr["amenity"="hospital"](around:${radius},${lat},${lng});`,
        pharmacy: `nwr["amenity"="pharmacy"](around:${radius},${lat},${lng});\nnwr["healthcare"="pharmacy"](around:${radius},${lat},${lng});`,
        police: `nwr["amenity"="police"](around:${radius},${lat},${lng});`,
        fire: `nwr["amenity"="fire_station"](around:${radius},${lat},${lng});`,
        towing: `nwr["shop"="car_repair"](around:${radius},${lat},${lng});`,
        puncture: `nwr["shop"~"car_repair|tyres"](around:${radius},${lat},${lng});`
      };
      parts = pairMap[type] || pairMap['hospital'];
    }
  }
  const query=`[out:json][timeout:25];\n(\n${parts}\n);\nout center;`;
  try{
    const data = await overpassFetch(query);
    if (!data) throw new Error('All Overpass mirrors failed');
    const seen=new Set(),results=[];
    for(const el of data.elements||[]){
      const elLat=el.lat??el.center?.lat,elLng=el.lon??el.center?.lon;
      if(!elLat||!elLng)continue;
      const tags=el.tags||{};
      const name=tags.name||tags['name:en']||tags['name:ta']||tags['name:ml']||'Unknown Service';
      const key=`${Math.round(elLat*1000)}_${Math.round(elLng*1000)}`;
      if(seen.has(key))continue;seen.add(key);
      let cat;
      if(type==='trauma'){if(!isTraumaCentre(name))continue;cat='trauma';}
      else{cat=detectCat(tags);if(!cat)continue;}
      results.push({id:el.id.toString(),name,cat,lat:elLat,lng:elLng,phone:tags.phone||tags['contact:phone']||tags['contact:mobile']||null,address:[tags['addr:street'],tags['addr:city'],tags['addr:state']].filter(Boolean).join(', ')});
    }
    if(results.length)localStorage.setItem(`cache_${type}`,JSON.stringify(results));
    return results;
  }catch(e){
    console.warn('Overpass all failed:',e.message);
    toast('⚠️ Map data unavailable: '+e.message,'warning',5000);
    try{return JSON.parse(localStorage.getItem(`cache_${type}`)||'[]');}catch{return[];}
  }
}


function renderServices(s){allServices=s.map(x=>({...x,distKm:userLocation?haversineKm(userLocation.lat,userLocation.lng,x.lat,x.lng):0})).sort((a,b)=>a.distKm-b.distKm);applyFilters();}
function applyFilters(){let f=allServices;if(activeCategory!=='all')f=f.filter(s=>s.cat===activeCategory);if(searchQuery)f=f.filter(s=>s.name.toLowerCase().includes(searchQuery)||(CAT[s.cat]?.label||'').toLowerCase().includes(searchQuery));renderServiceList(f);renderMarkers(f);const el=$('services-count');if(el)el.textContent=f.length;}
function renderServiceList(services){const list=$('services-list');if(!list)return;if(!services.length){list.innerHTML='<div class="empty-state"><span>🔍</span><p>No services found</p></div>';return;}list.innerHTML=services.slice(0,40).map(s=>{const cfg=CAT[s.cat]||{icon:'📍',label:s.cat};const dist=s.distKm<1?`${(s.distKm*1000).toFixed(0)}m`:`${s.distKm.toFixed(1)}km`;return`<div class="service-card${selectedServiceId===s.id?' active':''}" id="svc-card-${s.id}" onclick="selectService('${s.id}')"><span class="svc-icon">${cfg.icon}</span><div class="svc-info"><div class="svc-name">${s.name}</div><div class="svc-type">${cfg.label}</div></div><div class="svc-meta"><div class="svc-dist">${dist}</div><div class="svc-eta">${eta(s.distKm)}</div></div></div>`;}).join('');}
function renderMarkers(services){Object.values(serviceMarkersMap).forEach(m=>map?.removeLayer(m));serviceMarkersMap={};if(!map)return;services.forEach(s=>{const cfg=CAT[s.cat]||{icon:'📍',color:'#8B949E'};const m=L.marker([s.lat,s.lng],{icon:makePinIcon(cfg.icon,cfg.color,32)}).addTo(map);const dist=s.distKm<1?`${(s.distKm*1000).toFixed(0)}m`:`${s.distKm.toFixed(1)}km`;m.bindPopup(`<div style="min-width:170px"><div class="popup-title">${cfg.icon} ${s.name}</div><div class="popup-type">${cfg.label}</div><div class="popup-meta">📏 ${dist}${s.phone?`<br>📞 ${s.phone}`:''}</div><button class="popup-btn" onclick="selectService('${s.id}')">Get Directions</button></div>`);m.on('click',()=>selectService(s.id));serviceMarkersMap[s.id]=m;});}

window.selectService=function(id){const svc=allServices.find(s=>s.id===id);if(!svc)return;selectedServiceId=id;const cfg=CAT[svc.cat]||{icon:'📍',label:svc.cat};$('eta-icon').textContent=cfg.icon;$('eta-name').textContent=svc.name;$('eta-type').textContent=cfg.label;$('eta-distance').textContent=svc.distKm<1?`${(svc.distKm*1000).toFixed(0)}m`:`${svc.distKm.toFixed(1)}km`;$('eta-time').textContent=eta(svc.distKm);$('eta-card').classList.remove('hidden');document.querySelectorAll('.service-card').forEach(el=>el.classList.remove('active'));$(`svc-card-${id}`)?.classList.add('active');map?.flyTo([svc.lat,svc.lng],15,{duration:1});serviceMarkersMap[id]?.openPopup();$('btn-navigate').onclick=()=>getRoute(svc);};

function getRoute(svc){if(!map||!userLocation)return;if(routingControl){map.removeControl(routingControl);routingControl=null;}routingControl=L.Routing.control({waypoints:[L.latLng(userLocation.lat,userLocation.lng),L.latLng(svc.lat,svc.lng)],router:L.Routing.osrmv1({serviceUrl:'https://router.project-osrm.org/route/v1',profile:'driving'}),lineOptions:{styles:[{color:'#E53935',weight:4,opacity:0.85}]},show:false,addWaypoints:false,draggableWaypoints:false,fitSelectedRoutes:true,createMarker:()=>null}).addTo(map);routingControl.on('routesfound',e=>{const r=e.routes[0].summary;$('eta-distance').textContent=`${(r.totalDistance/1000).toFixed(1)} km`;const m=Math.round(r.totalTime/60);$('eta-time').textContent=m<60?`${m} min`:`${Math.floor(m/60)}h ${m%60}m`;toast(`Route: ${(r.totalDistance/1000).toFixed(1)}km, ~${m}min`,'success');});routingControl.on('routingerror',()=>toast('Routing failed','error'));}

// ── SOS ───────────────────────────────────────────────────────────
function buildMsg(lat,lng,addr){return`🚨 EMERGENCY! I need help!\nLocation: ${addr}\nGPS: https://maps.google.com/?q=${lat},${lng}`;}
async function triggerSOS(){
  const contacts=await dbGetContacts();
  if(!contacts.length){toast(t('noContactsWarning'),'error');openModal('contacts-modal');renderContactsList();return;}
  const lat=userLocation?.lat||0,lng=userLocation?.lng||0,addr=$('nav-address')?.textContent||'Unknown';
  const msg=buildMsg(lat,lng,addr);
  let smsSent = false;
  try{
    const res=await fetch('/api/sendsms',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({numbers:contacts.map(c=>c.phone),message:msg})});
    const d=await res.json();
    if(d.success){ toast('✅ SMS SOS sent to '+contacts.length+' contact(s)!','success'); smsSent=true; }
    else{ const errMsg=d.error||JSON.stringify(d); toast('⚠️ SMS failed: '+errMsg,'error',7000); console.error('Fast2SMS:',d); }
  }catch(e){ toast('⚠️ SMS failed: '+e.message,'error',5000); }
  // Always also open WhatsApp for the first contact as backup
  if(!smsSent && contacts.length){
    const waNum=contacts[0].phone.replace(/\D/g,'');
    toast('📲 Opening WhatsApp as backup...','info',3000);
    setTimeout(()=>window.open(`https://wa.me/${waNum}?text=${encodeURIComponent(msg)}`,'_blank'),1500);
  }
  callNearestHospital();
}
async function triggerWhatsAppSOS(){const contacts=await dbGetContacts();if(!contacts.length){toast(t('noContactsWarning'),'error');return;}const lat=userLocation?.lat||0,lng=userLocation?.lng||0,addr=$('nav-address')?.textContent||'Unknown';window.open(`https://wa.me/${contacts[0].phone.replace(/\D/g,'')}?text=${encodeURIComponent(buildMsg(lat,lng,addr))}`,'_blank');toast('WhatsApp SOS opened!','success');}
function callNearestHospital(){try{const c=JSON.parse(localStorage.getItem('cache_hospital')||'[]');if(!c.length||!userLocation)return;const n=c.reduce((b,h)=>{const d=haversineKm(userLocation.lat,userLocation.lng,h.lat,h.lng);return(!b||d<b.d)?{...h,d}:b;},null);if(n?.phone)window.open(`tel:${n.phone}`,'_blank');}catch{}}
window.sosSendSMS=triggerSOS;window.sosWhatsApp=triggerWhatsAppSOS;
window.sosShareLocation=function(){if(!userLocation){toast('Location not ready','warning');return;}const text=`🚨 EMERGENCY! My location: https://maps.google.com/?q=${userLocation.lat},${userLocation.lng}`;if(navigator.share)navigator.share({title:'RoadSOS Emergency',text});else{navigator.clipboard?.writeText(text);toast('Location link copied!','success');}};
function openSOSModal(){openModal('sos-modal');$('sos-location-text').textContent=userLocation?`GPS: ${userLocation.lat.toFixed(5)}, ${userLocation.lng.toFixed(5)}`:'Location not detected yet';}

// ── Services List Modal ───────────────────────────────────────────
async function openServicesListModal(type){
  const cfg=CAT[type]||{icon:'📍',label:type,color:'#8B949E'};
  $('svc-modal-title').textContent=`Nearby ${cfg.label}s`;$('svc-modal-count').textContent='';$('svc-modal-list').innerHTML='<div class="empty-state"><span>⏳</span><p>Loading…</p></div>';openModal('services-list-modal');
  if(!userLocation){$('svc-modal-list').innerHTML='<div class="empty-state"><span>📍</span><p>Location not available</p></div>';return;}
  let services=[];try{services=JSON.parse(localStorage.getItem(`cache_${type}`)||'[]');}catch{}
  if(!services.length)services=await fetchServices(userLocation.lat,userLocation.lng,type,50000);
  services=services.map(s=>({...s,distKm:haversineKm(userLocation.lat,userLocation.lng,s.lat,s.lng)})).sort((a,b)=>a.distKm-b.distKm);
  if(type==='trauma')services=services.filter(s=>isTraumaCentre(s.name));
  $('svc-modal-count').textContent=`${services.length} found`;
  if(!services.length){$('svc-modal-list').innerHTML='<div class="empty-state"><span>🔍</span><p>No services found nearby</p></div>';return;}
  $('svc-modal-list').innerHTML=services.slice(0,30).map(s=>{const dist=s.distKm<1?`${(s.distKm*1000).toFixed(0)}m`:`${s.distKm.toFixed(1)}km`;const hp=s.phone&&s.phone.trim();return`<div class="svc-list-item"><div class="svc-list-icon" style="background:${cfg.color}22">${cfg.icon}</div><div class="svc-list-info"><div class="svc-list-name">${s.name}</div>${s.address?`<div class="svc-list-addr">${s.address}</div>`:''}${hp?`<div class="svc-list-phone">📞 ${s.phone}</div>`:''}</div><div class="svc-list-actions"><span class="svc-list-dist">${dist}</span>${hp?`<a href="tel:${s.phone}" class="svc-action-btn call-btn">Call</a>`:''}<a href="https://www.google.com/maps/dir/?api=1&destination=${s.lat},${s.lng}" target="_blank" class="svc-action-btn nav-btn-sm">Navigate</a></div></div>`;}).join('');
}

// ── Contacts UI ───────────────────────────────────────────────────
async function renderContactsList(){
  const contacts=await dbGetContacts(),list=$('contacts-list');if(!list)return;
  if(!contacts.length){list.innerHTML='<div class="empty-state" style="padding:20px"><span>👥</span><p>No contacts yet. Tap + to add.</p></div>';return;}
  list.innerHTML=contacts.map((c,i)=>`<div class="contact-item"><div class="contact-avatar">${(c.name||'?')[0].toUpperCase()}</div><div class="contact-info"><div class="contact-name">${c.name}</div><div class="contact-phone">${c.phone}</div></div><button class="contact-delete-btn" onclick="deleteContactUI('${c.id||i}')">🗑</button></div>`).join('');
}
window.deleteContactUI=async function(id){await dbDeleteContact(id);renderContactsList();toast('Contact removed','info');};
async function saveNewContact(){
  const name=$('ac-name')?.value.trim(),phone=$('ac-phone')?.value.trim(),errEl=$('ac-phone-err');
  if(!name){toast('Please enter a name','error');return;}
  const err=validatePhone(phone||'');if(err){if(errEl)errEl.textContent=err;return;}if(errEl)errEl.textContent='';
  const contacts=await dbGetContacts();if(contacts.length>=3){toast(t('maxContactsWarning'),'error');return;}
  await dbSaveContact({name,phone:`+91${cleanPhone(phone)}`});
  if($('ac-name'))$('ac-name').value='';if($('ac-phone'))$('ac-phone').value='';
  closeModal('add-contact-modal');renderContactsList();toast('Contact saved!','success');
}

// ── Language ──────────────────────────────────────────────────────
function renderLanguageList(){const list=$('language-list');if(!list)return;list.innerHTML=Object.entries(LANGUAGES).map(([code,lang])=>`<div class="language-item${currentLang===code?' active':''}" onclick="setLanguage('${code}')"><span class="lang-flag">${lang.flag}</span><div class="lang-info"><div class="lang-native">${lang.native}</div><div class="lang-name">${lang.name}</div></div>${currentLang===code?'<span class="lang-check">✓</span>':''}</div>`).join('');}
window.setLanguage=function(code){currentLang=code;localStorage.setItem('language',code);const el=$('current-language-label');if(el)el.textContent=LANGUAGES[code]?.name||'English';closeModal('language-modal');toast(`Language: ${LANGUAGES[code]?.name}`,'success');};

// ── Chatbot ───────────────────────────────────────────────────────
function appendChatMsg(role,content){const empty=document.querySelector('.chatbot-empty');if(empty)empty.remove();const msgs=$('chatbot-messages');if(!msgs)return;const div=document.createElement('div');div.className=`chat-msg ${role}`;div.innerHTML=`<div class="chat-bubble">${content.replace(/</g,'&lt;').replace(/\n/g,'<br>')}</div>`;msgs.appendChild(div);msgs.scrollTop=msgs.scrollHeight;}
async function sendChatMessage(){const input=$('chatbot-input');if(!input)return;const text=input.value.trim();if(!text)return;input.value='';appendChatMsg('user',text);chatHistory.push({role:'user',content:text});$('chatbot-typing')?.classList.remove('hidden');const reply=await callCerebras(text,chatHistory.slice(0,-1));$('chatbot-typing')?.classList.add('hidden');appendChatMsg('assistant',reply);chatHistory.push({role:'assistant',content:reply});}
async function callCerebras(prompt,history=[]){const apiKey=window.CEREBRAS_API_KEY||'';if(!apiKey||apiKey==='your_cerebras_api_key_here')return"Hello! I'm your RoadSOS assistant. Add your Cerebras API key to supabase-config.js to enable AI.";const messages=[{role:'system',content:'You are the emergency assistant for RoadSOS. Help with first aid, locating nearby services, and emergency guidance. Be concise and empathetic.'},...history,{role:'user',content:prompt}];try{const res=await fetch('https://api.cerebras.ai/v1/chat/completions',{method:'POST',headers:{'Authorization':`Bearer ${apiKey}`,'Content-Type':'application/json'},body:JSON.stringify({model:'llama3.1-8b',messages,max_tokens:300})});if(!res.ok)return`AI error: ${res.status}`;const data=await res.json();return data.choices?.[0]?.message?.content||'No response.';}catch{return"Couldn't connect to AI service.";}}

// ── Accident Detection ────────────────────────────────────────────
let lastGTime=null,lastSpdTime=null,lastSpd=0,accidentFired=false,accidentTimer=null;
function initAccidentDetection(){if(typeof DeviceMotionEvent!=='undefined'){if(typeof DeviceMotionEvent.requestPermission==='function'){document.addEventListener('click',()=>DeviceMotionEvent.requestPermission().then(s=>{if(s==='granted')window.addEventListener('devicemotion',handleMotion);}),{once:true});}else window.addEventListener('devicemotion',handleMotion);}navigator.geolocation?.watchPosition(pos=>{const spd=(pos.coords.speed||0)*3.6;if(lastSpd>30&&spd<5){lastSpdTime=Date.now();checkAccident();}lastSpd=spd;},()=>{},{enableHighAccuracy:true,maximumAge:3000,timeout:10000});}
function handleMotion(e){const a=e.accelerationIncludingGravity;if(!a)return;const g=Math.sqrt(a.x**2+a.y**2+a.z**2);if(g>3*9.81){lastGTime=Date.now();checkAccident();}}
function checkAccident(){if(accidentFired)return;if(lastGTime&&lastSpdTime&&Math.abs(lastSpdTime-lastGTime)<=3000){accidentFired=true;showAccidentPopup();}}
function showAccidentPopup(){openModal('accident-modal');let secs=30;$('accident-countdown').textContent=secs;accidentTimer=setInterval(()=>{secs--;$('accident-countdown').textContent=secs;if(secs<=0){clearInterval(accidentTimer);closeModal('accident-modal');triggerSOS();accidentFired=false;}},1000);}
function dismissAccident(){clearInterval(accidentTimer);closeModal('accident-modal');accidentFired=false;lastGTime=null;lastSpdTime=null;}

// ── Live Responders (Firebase RTDB) ───────────────────────────────
function listenToLiveResponders(){if(!db)return;db.ref('responders').on('value',snapshot=>{const data=snapshot.val()||{};const entries=Object.entries(data).filter(([,v])=>v.active);const el=$('responders-count');if(el)el.textContent=entries.length;const list=$('responders-list');if(!list)return;if(!entries.length){list.innerHTML='<div class="empty-state"><span>📡</span><p>No live responders</p></div>';return;}list.innerHTML=entries.map(([uid,v])=>{const cfg=CAT[v.type]||{icon:'🚑',label:v.type};const dist=userLocation?haversineKm(userLocation.lat,userLocation.lng,v.lat,v.lng):null;return`<div class="responder-card" onclick="window._map?.flyTo([${v.lat},${v.lng}],15)"><div class="resp-live-dot"></div><div class="svc-info"><div class="svc-name">${cfg.icon} ${v.name||'Unnamed'}</div><div class="svc-type">${cfg.label} · Live</div></div>${dist!==null?`<div class="svc-meta"><div class="svc-dist">${dist<1?(dist*1000).toFixed(0)+'m':dist.toFixed(1)+'km'}</div></div>`:''}</div>`;}).join('');entries.forEach(([uid,v])=>{const cfg=CAT[v.type]||{icon:'🚑'};if(responderMarkers[uid])responderMarkers[uid].setLatLng([v.lat,v.lng]);else if(map){const m=L.marker([v.lat,v.lng],{icon:makePinIcon(cfg.icon,'#3FB950',38),zIndexOffset:500}).addTo(map);m.bindPopup(`<div class="popup-title">🟢 ${cfg.icon} ${v.name||'Responder'}</div><div class="popup-type">LIVE</div>`);responderMarkers[uid]=m;}});});}
function startResponderBroadcast(){if(!db){toast('Firebase RTDB not configured for live tracking','warning');return;}const name=$('resp-name')?.value.trim()||'Anonymous',type=$('resp-type')?.value||'ambulance';responderUid=`resp_${genId()}`;isResponder=true;db.ref(`responders/${responderUid}`).set({name,type,active:true,ts:Date.now(),lat:userLocation?.lat||0,lng:userLocation?.lng||0});db.ref(`responders/${responderUid}/active`).onDisconnect().set(false);$('btn-start-tracking')?.classList.add('hidden');$('btn-stop-tracking')?.classList.remove('hidden');toast(`📡 Broadcasting as ${name}`,'success');}
function stopResponderBroadcast(){if(!db||!responderUid)return;db.ref(`responders/${responderUid}/active`).set(false);isResponder=false;responderUid=null;$('btn-start-tracking')?.classList.remove('hidden');$('btn-stop-tracking')?.classList.add('hidden');toast('Stopped broadcasting','info');}

// ── Initialization (Appended) ─────────────────────────────────────
async function getIPLocation() {
  try {
    const r = await fetch('https://ipapi.co/json/');
    const d = await r.json();
    if (d.latitude && d.longitude) return { lat: d.latitude, lng: d.longitude, city: d.city };
  } catch(e) {}
  return null;
}

async function bootstrapApp() {
  if (bootstrapped) return;
  bootstrapped = true;

  // Clear any stale location-specific cache from previous sessions
  function clearLocationCache() {
    Object.keys(localStorage).forEach(k => {
      if (k.startsWith('cache_')) localStorage.removeItem(k);
    });
  }

  async function loadServicesAt(lat, lng, label) {
    userLocation = { lat, lng };
    const addrEl = $('nav-address');
    if (addrEl) addrEl.textContent = label || `${lat.toFixed(4)}, ${lng.toFixed(4)}`;
    if (map) { map.setView([lat, lng], 14); if (userMarker) userMarker.setLatLng([lat, lng]); }
    else initMap(lat, lng);

    toast('🔍 Finding services near you...', 'info', 2000);
    clearLocationCache(); // wipe stale location data before fresh fetch
    let services = await fetchServices(lat, lng, 'all', 15000);
    if (!services.length) services = await fetchServices(lat, lng, 'all', 30000);
    renderServices(services);
    if (!services.length) toast('No services found within 25km', 'warning', 4000);
  }

  // Step 1: Show map immediately with IP location while GPS warms up
  let ipLat = 20.5937, ipLng = 78.9629;
  try {
    const r = await fetch('https://ipapi.co/json/');
    const d = await r.json();
    if (d.latitude && d.longitude) { ipLat = d.latitude; ipLng = d.longitude; }
  } catch(e) {}
  initMap(ipLat, ipLng); // init map quickly

  // Step 2: Get real GPS location (wait up to 10s)
  if (navigator.geolocation) {
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        const lat = pos.coords.latitude, lng = pos.coords.longitude;
        await loadServicesAt(lat, lng, `${lat.toFixed(4)}, ${lng.toFixed(4)}`);
      },
      async (err) => {
        console.warn('GPS error:', err.message, '— using IP location');
        await loadServicesAt(ipLat, ipLng, 'IP Location');
      },
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 0 }
    );

    // Step 3: Keep watching GPS — if user moves >2km, refresh services
    navigator.geolocation.watchPosition(
      async (pos) => {
        const lat = pos.coords.latitude, lng = pos.coords.longitude;
        const addrEl = $('nav-address');
        if (addrEl) addrEl.textContent = `${lat.toFixed(4)}, ${lng.toFixed(4)}`;
        if (userMarker) userMarker.setLatLng([lat, lng]);
        const prev = userLocation;
        if (!prev || haversineKm(prev.lat, prev.lng, lat, lng) > 2) {
          userLocation = { lat, lng };
          toast('📍 Location updated — refreshing nearby services...', 'info', 2000);
          clearLocationCache();
          let svcs = await fetchServices(lat, lng, 'all', 15000);
          if (!svcs.length) svcs = await fetchServices(lat, lng, 'all', 30000);
          renderServices(svcs);
        } else {
          userLocation = { lat, lng };
        }
      },
      (err) => console.warn('watchPosition error:', err.message),
      { enableHighAccuracy: true, maximumAge: 10000, timeout: 15000 }
    );
  } else {
    await loadServicesAt(ipLat, ipLng, 'IP Location');
  }

  try { listenToLiveResponders(); } catch(e) {}
  initAccidentDetection();
}


function bindMainEvents() {
  document.querySelectorAll('.bnav-item').forEach(btn => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('.tab-content').forEach(el => el.classList.remove('active'));
      document.querySelectorAll('.bnav-item').forEach(el => el.classList.remove('active'));
      const tab = btn.dataset.tab;
      const tabEl = $(`tab-${tab}`);
      if(tabEl) tabEl.classList.add('active');
      btn.classList.add('active');
      if (tab === 'map') setTimeout(() => window._map?.invalidateSize?.(), 100);
    });
  });
  $('btn-sos-main')?.addEventListener('click', window.sosSendSMS);
  $('btn-whatsapp-sos')?.addEventListener('click', window.sosWhatsApp);
  document.querySelectorAll('.service-tile').forEach(tile => {
    tile.addEventListener('click', () => openServicesListModal(tile.dataset.type));
  });
  document.querySelectorAll('[data-close]').forEach(btn => {
    btn.addEventListener('click', () => closeModal(btn.dataset.close));
  });
  $('btn-language')?.addEventListener('click', () => { renderLanguageList(); openModal('language-modal'); });
  $('btn-contacts')?.addEventListener('click', () => { renderContactsList(); openModal('contacts-modal'); });
  $('btn-add-contact')?.addEventListener('click', () => openModal('add-contact-modal'));
  $('btn-save-contact')?.addEventListener('click', saveNewContact);
  $('search-input')?.addEventListener('input', e => { searchQuery = e.target.value.toLowerCase().trim(); applyFilters(); });
  $('category-chips')?.addEventListener('click', e => {
    const chip = e.target.closest('.chip');
    if (!chip) return;
    document.querySelectorAll('.chip').forEach(c => c.classList.remove('active'));
    chip.classList.add('active');
    activeCategory = chip.dataset.cat;
    applyFilters();
  });
  $('btn-chatbot-open')?.addEventListener('click', () => { const el = $('chatbot-panel'); if(el) el.classList.remove('hidden'); });
  $('btn-chatbot-close')?.addEventListener('click', () => { const el = $('chatbot-panel'); if(el) el.classList.add('hidden'); });
  $('btn-chatbot-send')?.addEventListener('click', sendChatMessage);
  $('chatbot-input')?.addEventListener('keydown', e => { if (e.key === 'Enter') sendChatMessage(); });
}

window.addEventListener('DOMContentLoaded', () => {
  if (typeof initSupabase === 'function') initSupabase();
  if (typeof initFirebaseRTDB === 'function') initFirebaseRTDB();
  if (typeof bindAuthForms === 'function') bindAuthForms();
  if (typeof renderLanguageList === 'function') renderLanguageList();
  setTimeout(() => {
    const ls = $('loading-screen');
    if(ls) { ls.classList.add('fade-out'); setTimeout(() => ls.remove(), 600); }
  }, 500);
  if (localStorage.getItem('isSignedUp') !== 'true') {
    showScreen('login-screen');
  } else {
    showScreen('main-app');
    updateUserUI();
    bindMainEvents();
    bootstrapApp();
  }
});
