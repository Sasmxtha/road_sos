import json
import re
from deep_translator import GoogleTranslator

with open('emergency-portal/i18n.js', 'r', encoding='utf-8') as f:
    text = f.read()

# Extract TRANSLATIONS dictionary
start_idx = text.find('export const TRANSLATIONS = ') + len('export const TRANSLATIONS = ')
end_idx = text.find(';\n\nlet currentLang')
json_str = text[start_idx:end_idx]

translations = json.loads(json_str)
en_dict = translations['en']

langs = ['te', 'kn', 'ml', 'bn', 'mr', 'gu', 'pa', 'hi', 'ta']
results = {'en': en_dict}

for lang in langs:
    print(f"Translating {lang}...")
    results[lang] = {}
    translator = GoogleTranslator(source='en', target=lang)
    for key, value in en_dict.items():
        if isinstance(value, str) and value.strip() != "":
            try:
                if '{count}' in value:
                    parts = value.split('{count}')
                    res_parts = []
                    for i, p in enumerate(parts):
                        if p:
                            res_parts.append(translator.translate(p))
                        if i < len(parts) - 1:
                            res_parts.append('{count}')
                    results[lang][key] = "".join(res_parts)
                else:
                    results[lang][key] = translator.translate(value)
            except Exception as e:
                print(f"Error on key {key} for lang {lang}: {e}")
                results[lang][key] = value
        else:
            results[lang][key] = value

js_content = """export const LANGUAGES = {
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

export const TRANSLATIONS = """ + json.dumps(results, ensure_ascii=False, indent=2) + """;

let currentLang = 'en';

export function initI18n(lang) {
  currentLang = TRANSLATIONS[lang] ? lang : 'en';
}

export function t(key) {
  return (TRANSLATIONS[currentLang] || TRANSLATIONS.en)[key] || TRANSLATIONS.en[key] || key;
}
"""

with open('emergency-portal/i18n.js', 'w', encoding='utf-8') as f:
    f.write(js_content)

print("Done")
