# RoadSOS — Web App

Full-featured emergency road accident response web application. All features from the original Flutter mobile app, rebuilt as a progressive web app.

## Features

- **SOS Button** — One-tap SMS + WhatsApp alert to emergency contacts with GPS location
- **Accident Detection** — DeviceMotion API (accelerometer) + GPS speed drop detection, auto-triggers SOS with 30-second countdown
- **Nearby Services Map** — Hospitals, Police, Ambulance, Towing, Trauma Centers, Puncture Shops via OpenStreetMap/Overpass API
- **Services List View** — Distance-sorted list with Call and Navigate buttons
- **AI Chatbot** — Cerebras LLaMA 3.1 8B for first aid and emergency guidance
- **Emergency Contacts** — Save up to 3 contacts (stored in localStorage)
- **Live Responder Tracking** — Firebase Realtime Database for real-time responder locations
- **Offline Mode** — Caches services in localStorage, auto-syncs when back online
- **10 Languages** — English, Hindi, Tamil, Telugu, Kannada, Malayalam, Bengali, Marathi, Gujarati, Punjabi
- **Routing** — OSRM turn-by-turn directions on map
- **User Onboarding** — Signup screen with profile + emergency contact setup

## Setup

1. Edit `firebase-config.js` — add your Firebase project credentials
2. Edit `firebase-config.js` — add your Cerebras API key (`window.CEREBRAS_API_KEY`)
3. Serve the folder:

```bash
npm install
npm start
```

Or open `index.html` directly in a browser (some features require HTTPS for GPS/DeviceMotion).

## Deployment

Deploy the `emergency-portal/` folder to any static host:
- **Netlify**: drag and drop the folder
- **Railway**: already configured via `railway.json`
- **Vercel**: `vercel --cwd emergency-portal`

## Tech Stack

| Component | Technology |
|-----------|-----------|
| Maps | Leaflet.js + OpenStreetMap |
| POI Data | Overpass API |
| Routing | OSRM via Leaflet Routing Machine |
| Geocoding | Nominatim |
| Live Tracking | Firebase Realtime Database |
| AI Chatbot | Cerebras API (LLaMA 3.1 8B) |
| Storage | localStorage (replaces SQLite) |
| Accident Detection | DeviceMotion API + Geolocation API |
