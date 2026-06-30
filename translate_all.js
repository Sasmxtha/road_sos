const fs = require('fs');

async function translateAll() {
  const i18nText = fs.readFileSync('./emergency-portal/i18n.js', 'utf8');
  
  const transStart = i18nText.indexOf('const TRANSLATIONS = {');
  const enStart = i18nText.indexOf('en: {', transStart);
  const hiStart = i18nText.indexOf('hi: {', enStart);
  const enBlock = i18nText.substring(enStart + 4, hiStart).trim().replace(/,\s*$/, '');
  
  const enMatch = true;


  // Evaluate using Function
  const enDict = new Function('return ' + enBlock)();
  
  const langs = ['te', 'kn', 'ml', 'bn', 'mr', 'gu', 'pa', 'hi', 'ta'];
  const langNames = {
    te: 'Telugu', kn: 'Kannada', ml: 'Malayalam', bn: 'Bengali', mr: 'Marathi', gu: 'Gujarati', pa: 'Punjabi', hi: 'Hindi', ta: 'Tamil'
  };

  const results = { en: enDict };

  for (const lang of langs) {
    console.log(`Translating ${langNames[lang]}...`);
    
    const prompt = `Translate the following JSON object values to ${langNames[lang]}. Return ONLY valid JSON format and nothing else. No markdown wrapping. Keep the keys identical.\n\n` + JSON.stringify(enDict, null, 2);

    try {
      const res = await fetch('http://localhost:3000/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          model: 'gpt-oss-120b',
          messages: [{ role: 'user', content: prompt }],
          max_tokens: 2500
        })
      });

      if (!res.ok) {
        console.error(`Error for ${lang}:`, await res.text());
        continue;
      }
      
      const data = await res.json();
      let text = data.choices[0].message.content.trim();
      if (text.startsWith('\`\`\`json')) text = text.replace(/^\`\`\`json/, '');
      if (text.startsWith('\`\`\`')) text = text.replace(/^\`\`\`/, '');
      if (text.endsWith('\`\`\`')) text = text.replace(/\`\`\`$/, '');
      text = text.trim();
      
      const translated = JSON.parse(text);
      results[lang] = translated;
      console.log(`Success for ${lang}`);
    } catch (e) {
      console.error(`Failed for ${lang}:`, e.message);
    }
  }

  const jsContent = `export const LANGUAGES = {
  en: { name: 'English',    native: 'English',   flag: '🇺🇸' },
  hi: { name: 'Hindi',      native: 'हिन्दी',      flag: '🇮🇳' },
  ta: { name: 'Tamil',      native: 'தமிழ்',      flag: '🇮🇳' },
  te: { name: 'Telugu',     native: 'తెలుగు',     flag: '🇮🇳' },
  kn: { name: 'Kannada',    native: 'ಕನ್ನಡ',      flag: '🇮🇳' },
  ml: { name: 'Malayalam',  native: 'മലയാളം',  flag: '🇮🇳' },
  bn: { name: 'Bengali',    native: 'বাংলা',     flag: '🇮🇳' },
  mr: { name: 'Marathi',    native: 'मराठी',      flag: '🇮🇳' },
  gu: { name: 'Gujarati',   native: 'ગુજરાતી',    flag: '🇮🇳' },
  pa: { name: 'Punjabi',    native: 'ਪੰਜਾਬੀ',     flag: '🇮🇳' }
};

export const TRANSLATIONS = ${JSON.stringify(results, null, 2)};

let currentLang = 'en';

export function initI18n(lang) {
  currentLang = TRANSLATIONS[lang] ? lang : 'en';
}

export function t(key) {
  return (TRANSLATIONS[currentLang] || TRANSLATIONS.en)[key] || TRANSLATIONS.en[key] || key;
}
`;

  fs.writeFileSync('./emergency-portal/i18n.js', jsContent);
  console.log('Successfully wrote i18n.js');
}

translateAll();
