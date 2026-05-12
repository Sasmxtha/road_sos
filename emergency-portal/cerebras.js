// ================================================================
//  RoadSOS — Cerebras AI Chatbot
// ================================================================

const CEREBRAS_URL = 'https://api.cerebras.ai/v1/chat/completions';
const SYSTEM_PROMPT = 'You are the intelligent emergency assistant for RoadSOS, an app designed to help users during road accidents. Help them with first aid, locating nearby services, or understanding app functionality. Be concise and empathetic.';

export async function chatWithCerebras(prompt, history = []) {
  const apiKey = window.CEREBRAS_API_KEY || '';

  if (!apiKey || apiKey === 'your_cerebras_api_key_here') {
    return "Hello! I'm your RoadSOS assistant. To enable AI responses, add your Cerebras API key to the .env file as CEREBRAS_API_KEY.";
  }

  const messages = [
    { role: 'system', content: SYSTEM_PROMPT },
    ...history,
    { role: 'user', content: prompt },
  ];

  try {
    const res = await fetch(CEREBRAS_URL, {
      method: 'POST',
      headers: { 'Authorization': `Bearer ${apiKey}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ model: 'llama3.1-8b', messages, max_tokens: 300 }),
    });
    if (!res.ok) return `Sorry, AI server error: ${res.status}`;
    const data = await res.json();
    return data.choices?.[0]?.message?.content || 'No response received.';
  } catch (err) {
    return "Sorry, I couldn't connect to the AI service. Please check your internet connection.";
  }
}
