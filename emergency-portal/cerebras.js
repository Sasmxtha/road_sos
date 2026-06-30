// ================================================================
//  RoadSOS — Cerebras AI Chatbot
// ================================================================

import { getMedicalProfile } from './storage.js';

const CEREBRAS_URL = 'https://api.cerebras.ai/v1/chat/completions';
const BASE_SYSTEM_PROMPT = `You are a medical triage assistant for RoadSOS. Your job is to provide critical first-aid instructions for accidents.
Rules:
1. Keep responses under 50 words.
2. Be extremely concise, use bullet points.
3. NEVER invent hospital data or medical profiles. Rely ONLY on the provided context.
4. If a medical profile is provided, highlight critical risks (like allergies/blood thinners) immediately.
5. ALWAYS respond in the SAME language the user is speaking.`;

const OFFLINE_FA_DB = {
  'cpr': '1. Call emergency. 2. Place hands on center of chest. 3. Push hard and fast (100-120/min).',
  'severe bleeding': '1. Apply direct pressure with clean cloth. 2. Elevate wound above heart. 3. Do not remove cloth, add more if it soaks through.',
  'unconscious': '1. Check breathing. 2. If breathing, place in recovery position. 3. If not, start CPR.',
  'broken bone': '1. Do not move the person. 2. Stop bleeding if any. 3. Immobilize injured area.',
  'shock': '1. Lay person down, elevate legs. 2. Keep them warm. 3. Do not give food/drink.',
  'burns': '1. Cool with running water for 20 mins. 2. Cover with clean non-stick dressing. 3. Do not apply ice or ointments.'
};

async function buildContext(userLocation) {
  let context = "Context:\n";
  try {
    const profile = await getMedicalProfile();
    if (profile) {
      context += `- Patient Blood Group: ${profile.bloodGroup}\n`;
      context += `- Allergies: ${profile.allergies?.join(', ') || 'None'}\n`;
      context += `- Meds: ${profile.medications?.join(', ') || 'None'}\n`;
      context += `- Conditions: ${profile.chronic_conditions?.join(', ') || 'None'}\n`;
    } else {
      context += "- Medical Profile: None available\n";
    }
  } catch(e) {
    context += "- Medical Profile: Error loading\n";
  }

  if (userLocation) {
    context += `- User Location: Lat ${userLocation.lat.toFixed(5)}, Lng ${userLocation.lng.toFixed(5)}\n`;
    try {
      const types = ['hospital', 'pharmacy', 'police', 'ambulance'];
      let combinedServices = [];
      for (const t of types) {
        const cached = localStorage.getItem('cache_' + t);
        if (cached) {
          combinedServices = combinedServices.concat(JSON.parse(cached).slice(0, 3));
        }
      }
      if (combinedServices.length === 0) {
        const cacheAll = localStorage.getItem('cache_all');
        if (cacheAll) combinedServices = JSON.parse(cacheAll).slice(0, 8);
      }

      if (combinedServices.length > 0) {
        context += `- Nearby Services (OSM Data):\n`;
        combinedServices.forEach(s => {
          const dist = s.distKm ? `${s.distKm.toFixed(1)}km` : 'nearby';
          context += `  * ${s.name || 'Unknown'} (${s.type}) - ${dist}\n`;
        });
        context += `If the user asks about hospitals, pharmacies, police, or help nearby, recommend these specific locations from OSM.\n`;
      }
    } catch(e) {}
  }

  return context;
}

export async function chatWithCerebras(prompt, history = [], userLocation = null) {
  if (!navigator.onLine) {
    const lowerPrompt = prompt.toLowerCase();
    for (const [key, val] of Object.entries(OFFLINE_FA_DB)) {
      if (lowerPrompt.includes(key)) {
        return `[OFFLINE MODE] ${val}`;
      }
    }
    return "[OFFLINE MODE] You are offline. Please follow basic first aid: ensure safety, call for help, apply pressure to bleeding, and perform CPR if breathing stops.";
  }

  const contextStr = await buildContext(userLocation);
  
  // Get language from localStorage, map it to its full name
  const langCode = localStorage.getItem('language') || 'en';
  const languageNames = {
    en: 'English', hi: 'Hindi', ta: 'Tamil', te: 'Telugu',
    kn: 'Kannada', ml: 'Malayalam', bn: 'Bengali', mr: 'Marathi',
    gu: 'Gujarati', pa: 'Punjabi'
  };
  const selectedLang = languageNames[langCode] || 'English';

  const messages = [
    { role: 'system', content: BASE_SYSTEM_PROMPT + '\n\n' + contextStr + '\n\nCRITICAL RULE: RESPOND STRICTLY IN ' + selectedLang.toUpperCase() + ' AND NO OTHER LANGUAGE.' },
    ...history,
    { role: 'user', content: prompt },
  ];

  try {
    const res = await fetch('/api/chat', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ model: 'gpt-oss-120b', messages, max_tokens: 1000 }),
    });
    if (!res.ok) return `Sorry, AI server error: ${res.status}`;
    const data = await res.json();
    const content = data.choices?.[0]?.message?.content;
    if (content) return content;
    return `No response received. Debug: ${JSON.stringify(data)}`;
  } catch (err) {
    return "Sorry, I couldn't connect to the AI service. Please check your internet connection.";
  }
}
