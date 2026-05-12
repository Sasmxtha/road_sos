# RoadSOS — Emergency Road Accident Response Web App

**Hackathon:** Road Safety Hackathon 2026, CoERS, IIT Madras  
**Team:** Felix_felicis

RoadSOS helps accident victims and bystanders instantly locate and contact nearby emergency services. Built as a full-featured **progressive web app** — works on any device with a browser, no installation needed.

---

## Live Demo

Serve the `emergency-portal/` folder with any static host or run locally:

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
| One-tap SOS | Sends SMS + WhatsApp to up to 3 emergency contacts with GPS link |
| Accident Detection | DeviceMotion API (>3G spike) + GPS speed drop — auto-triggers SOS with 30s countdown |
| Nearby Services Map | Hospitals, Police, Ambulance, Towing, Trauma Centres, Puncture Shops, Pharmacy, Fire — via OpenStreetMap Overpass API |
| Trauma Filter | Excludes eye, dental, maternity, skin, ayurvedic, psychiatric and 20+ specialty hospitals |
| Services List | Distance-sorted list with Call and Navigate buttons |
| Routing | OSRM turn-by-turn directions on map |
| AI Chatbot | Cerebras LLaMA 3.1 8B for first aid and emergency guidance |
| Emergency Contacts | Save up to 3 contacts — stored in Supabase PostgreSQL (falls back to localStorage) |
| Login / Register | Supabase Auth (email + password) with guest mode |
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
| Auth + DB | Supabase (free tier — PostgreSQL + Auth) |
| Live Tracking | Firebase Realtime Database (free tier) |
| AI Chatbot | Cerebras API (LLaMA 3.1 8B) |
| Accident Detection | DeviceMotion API + Geolocation API |
| Offline Storage | localStorage cache |

---

## Setup

### 1. Supabase (Auth + Emergency Contacts DB) — Free

1. Go to [supabase.com](https://supabase.com) → **New Project** (free, no credit card)
2. Go to **SQL Editor** and run:

```sql
-- Profiles table
create table profiles (
  id uuid references auth.users primary key,
  name text,
  contact text,
  aadhaar text,
  created_at timestamptz default now()
);

-- Emergency contacts table
-- SMS services can query: SELECT * FROM emergency_contacts WHERE user_id = '<uid>'
create table emergency_contacts (
  id uuid default gen_random_uuid() primary key,
  user_id uuid references auth.users not null,
  name text not null,
  phone text not null,
  created_at timestamptz default now()
);

-- Row Level Security (users only see their own data)
alter table profiles enable row level security;
alter table emergency_contacts enable row level security;

create policy "Users manage own profile"
  on profiles for all
  using (auth.uid() = id);

create policy "Users manage own contacts"
  on emergency_contacts for all
  using (auth.uid() = user_id);
```

3. Go to **Settings → API** → copy **Project URL** and **anon public key**
4. Paste into `emergency-portal/supabase-config.js`:

```js
window.SUPABASE_URL  = 'https://xxxx.supabase.co';
window.SUPABASE_ANON = 'your_anon_key_here';
```

5. In Supabase → **Authentication → Providers** → enable **Email** provider

### 2. Cerebras AI Chatbot — Free

1. Get a free API key at [cloud.cerebras.ai](https://cloud.cerebras.ai)
2. Add to `emergency-portal/supabase-config.js`:

```js
window.CEREBRAS_API_KEY = 'your_key_here';
```

### 3. Firebase Realtime DB (Live Responder Tracking) — Optional, Free

Only needed if you want the live responder broadcast feature.

1. Go to [console.firebase.google.com](https://console.firebase.google.com) → New Project
2. Enable **Realtime Database** (start in test mode)
3. Add config to `emergency-portal/firebase-config.js`:

```js
window._firebaseConfig = {
  apiKey: '...',
  databaseURL: 'https://your-project-default-rtdb.firebaseio.com',
  // ... rest of config
};
```

---

## Project Structure

```
emergency-portal/
├── index.html          # Full app shell — all screens and modals
├── bundle.js           # All app logic (auth, map, SOS, contacts, chatbot)
├── style.css           # Complete dark theme UI
├── supabase-config.js  # Supabase URL + anon key + Cerebras key
├── firebase-config.js  # Firebase config (optional, live responders only)
└── package.json        # npm serve script
```

---

## Database Schema (Supabase PostgreSQL)

```
auth.users              — managed by Supabase Auth
  └── profiles          — user profile (name, contact, aadhaar)
  └── emergency_contacts — up to 3 contacts per user (name, phone)
                          queryable by SMS services via Supabase API
```

To fetch a user's contacts from an external SMS service:

```js
const { data } = await supabase
  .from('emergency_contacts')
  .select('name, phone')
  .eq('user_id', userId);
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

---

## Android Permissions (original Flutter app)

The original Flutter source is preserved in `lib/`, `android/`, `ios/` for reference.

---

## Evaluation Criteria

| Criteria | How It's Addressed |
|----------|-------------------|
| Reliability | localStorage cache + Overpass API with offline fallback |
| Service coverage | 50km radius sync, 8 service categories |
| Offline functionality | Full offline mode with auto-sync on reconnect |
| Innovation | Dual-sensor accident detection + AI chatbot + live responder tracking |
| Global compatibility | OpenStreetMap works worldwide, no Google Maps API needed |
| Data persistence | Supabase PostgreSQL — contacts survive across devices and sessions |
