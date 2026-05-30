# RoadSOS — Emergency Road Accident Response Web App

**Hackathon:** Road Safety Hackathon 2026, CoERS, IIT Madras  
**Team:** Felix_felicis

RoadSOS helps accident victims and bystanders instantly locate and contact nearby emergency services. Built as a **progressive web app** — works on any device with a browser, no installation needed.

---

## Live Demo

Serve the `emergency-portal/` folder locally:

```bash
cd emergency-portal
npm install
npm start
# Open http://localhost:3000
```

---

## Features

| Feature | Details |
|---------|---------|
| One-Tap SOS | Opens native SMS app + WhatsApp with GPS link pre-filled — sends to up to 3 emergency contacts |
| Accident Detection | DeviceMotion API (>3G impact spike) + GPS speed drop — auto-triggers SOS with 30s countdown |
| Nearby Services Map | Hospitals, Police, Ambulance, Towing, Trauma Centres, Puncture Shops, Pharmacy, Fire — via OpenStreetMap Overpass API |
| Trauma Filter | Excludes eye, dental, maternity, skin, ayurvedic, psychiatric and other non-trauma specialty hospitals |
| Services List | Distance-sorted list with Call and Navigate buttons |
| Routing | OSRM turn-by-turn directions on map |
| AI Chatbot | Cerebras LLaMA 3.1 8B for first aid and emergency guidance |
| Emergency Contacts | Save up to 3 contacts — stored in localStorage (persists on device) |
| Onboarding | One-time signup screen for profile + first emergency contact |
| Live Responder Tracking | Firebase Realtime DB — responders broadcast live location on map |
| Offline Mode | Caches services in localStorage, auto-syncs when back online |
| 10 Languages | English, Hindi, Tamil, Telugu, Kannada, Malayalam, Bengali, Marathi, Gujarati, Punjabi |

---

## Tech Stack

| Component | Technology |
|-----------|-----------|
| Frontend | Vanilla HTML/CSS/JS (no framework) |
| Maps | Leaflet.js + OpenStreetMap |
| POI Data | Overpass API (OpenStreetMap) |
| Routing | OSRM via Leaflet Routing Machine |
| Geocoding | Nominatim |
| SOS Alerts | Native `sms:` URI + WhatsApp `wa.me` deep links (free, no API needed) |
| Live Tracking | Firebase Realtime Database (free tier) |
| AI Chatbot | Cerebras API (LLaMA 3.1 8B) — free tier |
| Accident Detection | DeviceMotion API + Geolocation API |
| Offline Storage | localStorage cache |

---

## Setup

### 1. Cerebras AI Chatbot — Free

1. Get a free API key at [cloud.cerebras.ai](https://cloud.cerebras.ai)
2. Add to `emergency-portal/supabase-config.js`:

```js
window.CEREBRAS_API_KEY = 'your_cerebras_key_here';
```

### 2. Firebase Realtime DB (Live Responder Tracking) — Optional, Free

Only needed if you want the live responder broadcast feature.

1. Go to [console.firebase.google.com](https://console.firebase.google.com) → New Project
2. Enable **Realtime Database** (start in locked mode)
3. Deploy the rules in `firebase-rules.json` (restricts writes to authenticated users only)
4. Add your config to `emergency-portal/firebase-config.js`:

```js
window._firebaseConfig = {
  apiKey:            "...",
  authDomain:        "your-project.firebaseapp.com",
  databaseURL:       "https://your-project-default-rtdb.firebaseio.com",
  projectId:         "your-project-id",
  storageBucket:     "your-project.appspot.com",
  messagingSenderId: "...",
  appId:             "..."
};
```

> ⚠️ **Never commit real API keys.** Both `supabase-config.js` and `firebase-config.js` are in `.gitignore` for this reason. Use the `*.example` pattern to share config structure without leaking secrets.

---

## Why not Twilio or Fast2SMS for SMS?

Both require paid plans — Twilio charges per message, Fast2SMS requires a ₹100+ recharge to activate its API. RoadSOS uses a zero-cost approach instead:

- **Native SMS** via `sms:` URI — opens the user's own messaging app with the emergency message pre-filled. Uses their SIM plan, no backend needed.
- **WhatsApp** via `wa.me` deep link — pre-fills the emergency message with live GPS coordinates, opens in one tap.

This means SOS alerts go out through the user's own phone — no API limits, no service outages, no cost.

---

## Project Structure

```
emergency-portal/
├── index.html          # Full app shell — all screens and modals
├── app.js              # Main app logic (SOS, contacts, chatbot, tabs, accident popup)
├── map.js              # Leaflet map, markers, routing
├── api.js              # Overpass API service fetcher
├── accident.js         # Dual-sensor accident detection (DeviceMotion + GPS)
├── cerebras.js         # Cerebras AI chatbot integration
├── storage.js          # localStorage helpers (profile, contacts)
├── i18n.js             # 10-language translation strings
├── style.css           # Complete dark theme UI
├── supabase-config.js  # Cerebras key (⚠️ gitignored — do not commit real keys)
├── firebase-config.js  # Firebase config + Cerebras key (⚠️ gitignored)
├── firebase-rules.json # Firebase Realtime DB security rules
└── package.json        # npm serve script
```

---

## Deployment

Deploy `emergency-portal/` to any static host:

```bash
# Netlify (drag and drop the emergency-portal folder)
# or via CLI:
npx netlify deploy --dir emergency-portal --prod

# Vercel
npx vercel emergency-portal

# Railway (already configured via railway.json)
# push to GitHub and connect repo in Railway dashboard
```

> Before deploying, make sure your real API keys are set in `supabase-config.js` and `firebase-config.js` locally — these files are gitignored and must be configured on each deployment environment manually or via environment variables.

---

## Evaluation Criteria

| Criteria | How It's Addressed |
|----------|-------------------|
| Reliability & Data Accuracy | Overpass API (real-time OSM data) + localStorage cache fallback for offline use |
| Number of Contacts Fetched | 8 service categories, 50km radius, distance-sorted |
| Offline Functionality | Full offline mode — services cached on first load, auto-syncs on reconnect |
| Innovation | Dual-sensor accident detection + AI first aid chatbot + live responder tracking |
| Global Compatibility | OpenStreetMap works worldwide — no Google Maps API or region lock |
| Information Integration | Single platform covers hospitals, police, ambulance, towing, pharmacy, fire, trauma, puncture |
