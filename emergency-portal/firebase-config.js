// ============================================================
//  RoadSOS — Firebase + API Configuration
//  Replace values below with your own Firebase project.
//  Get them from: https://console.firebase.google.com/
// ============================================================

window._firebaseConfig = {
  apiKey:            "YOUR_API_KEY",
  authDomain:        "YOUR_PROJECT.firebaseapp.com",
  databaseURL:       "https://YOUR_PROJECT-default-rtdb.firebaseio.com",
  projectId:         "YOUR_PROJECT_ID",
  storageBucket:     "YOUR_PROJECT.appspot.com",
  messagingSenderId: "YOUR_SENDER_ID",
  appId:             "YOUR_APP_ID"
};

// Cerebras AI API key — get a free key at https://cloud.cerebras.ai
// ⚠️  DO NOT commit a real key here — this file is served to the browser
window.CEREBRAS_API_KEY = 'your_cerebras_api_key_here';
