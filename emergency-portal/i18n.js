// ================================================================
//  RoadSOS — Internationalization (10 Indian languages)
// ================================================================

const TRANSLATIONS = {
  en: {
    appTitle:'RoadSOS', sosButtonLabel:'EMERGENCY', sosSubtext:'Tap the button below to send instant alert to emergency contacts',
    quickServicesTitle:'Nearby Services', hospitalLabel:'Hospital', policeLabel:'Police', ambulanceLabel:'Ambulance',
    towingLabel:'Towing', traumaLabel:'Trauma', punctureLabel:'Puncture', homeLabel:'Home', mapLabel:'Map',
    settingsLabel:'Settings', offlineBanner:'Offline Mode — Using Cached Services', accidentDetected:'Accident Detected!',
    accidentMessage:'Possible accident detected. Sending SOS automatically in:', seconds:'seconds',
    iAmOk:"I'm OK", sendSosNow:'Send SOS Now', noContactsWarning:'No emergency contacts! Add some in Settings.',
    sosSent:'SOS sent to {count} contacts!', emergencyContacts:'Emergency Contacts',
    emergencyContactsSubtext:'These contacts receive SMS + WhatsApp with your GPS location when SOS is triggered.',
    addContact:'Add Emergency Contact', nameLabel:'Name', phoneLabel:'Phone Number', cancel:'Cancel', save:'Save',
    maxContactsWarning:'Maximum 3 emergency contacts allowed.', settingsGeneral:'General', languageLabel:'Language',
    selectLanguage:'Select Language', emergencySettings:'Emergency', manageContacts:'Manage SOS contacts',
    syncOfflineData:'Sync Offline Data', syncDescription:'Download services within 50km',
    setupTitle:'Emergency Setup', welcomeSubtext:'Complete your profile to enable emergency features.',
    personalDetails:'Personal Details', fullName:'Full Name', yourContact:'Your Contact Number',
    aadhaarNumber:'Aadhaar Number', primaryEmergencyContact:'Emergency Contact',
    primaryContactSubtext:'This contact receives SMS & WhatsApp SOS alerts.',
    contactName:'Contact Name', contactNumber:'Contact Number', completeSetup:'Complete Setup',
    chatbotTitle:'AI Assistant', chatbotPlaceholder:'Ask about hospitals, first aid, or emergency tips!',
    tapForList:'Tap a card for list view',
  },
  hi: {
    appTitle:'रोडSOS', sosButtonLabel:'आपातकाल', sosSubtext:'आपातकालीन संपर्कों को तत्काल अलर्ट भेजने के लिए बटन दबाएं',
    quickServicesTitle:'नजदीकी सेवाएं', hospitalLabel:'अस्पताल', policeLabel:'पुलिस', ambulanceLabel:'एम्बुलेंस',
    towingLabel:'टोइंग', traumaLabel:'ट्रॉमा', punctureLabel:'पंक्चर', homeLabel:'होम', mapLabel:'नक्शा',
    settingsLabel:'सेटिंग्स', offlineBanner:'ऑफलाइन मोड — कैश्ड सेवाएं उपयोग हो रही हैं',
    accidentDetected:'दुर्घटना का पता चला!', accidentMessage:'संभावित दुर्घटना का पता चला। SOS स्वचालित रूप से भेजा जाएगा:',
    seconds:'सेकंड', iAmOk:'मैं ठीक हूं', sendSosNow:'अभी SOS भेजें',
    noContactsWarning:'कोई आपातकालीन संपर्क नहीं! सेटिंग्स में जोड़ें।',
    sosSent:'{count} संपर्कों को SOS भेजा गया!', emergencyContacts:'आपातकालीन संपर्क',
    emergencyContactsSubtext:'SOS दबाने पर ये संपर्क आपके GPS स्थान के साथ SMS + WhatsApp प्राप्त करते हैं।',
    addContact:'आपातकालीन संपर्क जोड़ें', nameLabel:'नाम', phoneLabel:'फोन नंबर', cancel:'रद्द करें', save:'सहेजें',
    maxContactsWarning:'अधिकतम 3 आपातकालीन संपर्क अनुमत हैं।', settingsGeneral:'सामान्य', languageLabel:'भाषा',
    selectLanguage:'भाषा चुनें', emergencySettings:'आपातकाल', manageContacts:'SOS संपर्क प्रबंधित करें',
    syncOfflineData:'ऑफलाइन डेटा सिंक करें', syncDescription:'50km के भीतर सेवाएं डाउनलोड करें',
    setupTitle:'आपातकालीन सेटअप', welcomeSubtext:'आपातकालीन सुविधाएं सक्षम करने के लिए अपनी प्रोफ़ाइल पूरी करें।',
    personalDetails:'व्यक्तिगत विवरण', fullName:'पूरा नाम', yourContact:'आपका संपर्क नंबर',
    aadhaarNumber:'आधार नंबर', primaryEmergencyContact:'आपातकालीन संपर्क',
    primaryContactSubtext:'यह संपर्क SOS अलर्ट प्राप्त करेगा।',
    contactName:'संपर्क का नाम', contactNumber:'संपर्क नंबर', completeSetup:'सेटअप पूरा करें',
    chatbotTitle:'AI सहायक', chatbotPlaceholder:'अस्पताल, प्राथमिक चिकित्सा या आपातकालीन सुझावों के बारे में पूछें!',
    tapForList:'सूची देखने के लिए टैप करें',
  },
  ta: {
    appTitle:'ரோட்SOS', sosButtonLabel:'அவசரநிலை', sosSubtext:'அவசர தொடர்புகளுக்கு உடனடி எச்சரிக்கை அனுப்ப பொத்தானை அழுத்தவும்',
    quickServicesTitle:'அருகிலுள்ள சேவைகள்', hospitalLabel:'மருத்துவமனை', policeLabel:'காவல்துறை',
    ambulanceLabel:'ஆம்புலன்ஸ்', towingLabel:'டோவிங்', traumaLabel:'அதிர்ச்சி சிகிச்சை', punctureLabel:'பஞ்சர்',
    homeLabel:'முகப்பு', mapLabel:'வரைபடம்', settingsLabel:'அமைப்புகள்',
    offlineBanner:'ஆஃப்லைன் பயன்முறை — தற்காலிக சேவைகள் பயன்படுத்தப்படுகின்றன',
    accidentDetected:'விபத்து கண்டறியப்பட்டது!', accidentMessage:'சாத்தியமான விபத்து கண்டறியப்பட்டது. SOS தானாக அனுப்பப்படும்:',
    seconds:'வினாடிகள்', iAmOk:'நான் சரியாக இருக்கிறேன்', sendSosNow:'இப்போது SOS அனுப்பு',
    noContactsWarning:'அவசர தொடர்புகள் இல்லை! அமைப்புகளில் சேர்க்கவும்.',
    sosSent:'{count} தொடர்புகளுக்கு SOS அனுப்பப்பட்டது!', emergencyContacts:'அவசர தொடர்புகள்',
    emergencyContactsSubtext:'SOS அழுத்தும்போது இந்த தொடர்புகள் உங்கள் GPS இருப்பிடத்துடன் SMS + WhatsApp பெறுகின்றன.',
    addContact:'அவசர தொடர்பு சேர்க்கவும்', nameLabel:'பெயர்', phoneLabel:'தொலைபேசி எண்',
    cancel:'ரத்து செய்', save:'சேமி', maxContactsWarning:'அதிகபட்சம் 3 அவசர தொடர்புகள் அனுமதிக்கப்படுகின்றன.',
    settingsGeneral:'பொது', languageLabel:'மொழி', selectLanguage:'மொழியை தேர்ந்தெடுக்கவும்',
    emergencySettings:'அவசரநிலை', manageContacts:'SOS தொடர்புகளை நிர்வகிக்கவும்',
    syncOfflineData:'ஆஃப்லைன் தரவை ஒத்திசைக்கவும்', syncDescription:'50km க்குள் சேவைகளை பதிவிறக்கவும்',
    setupTitle:'அவசர அமைப்பு', welcomeSubtext:'அவசர அம்சங்களை இயக்க உங்கள் சுயவிவரத்தை நிறைவு செய்யுங்கள்.',
    personalDetails:'தனிப்பட்ட விவரங்கள்', fullName:'முழு பெயர்', yourContact:'உங்கள் தொடர்பு எண்',
    aadhaarNumber:'ஆதார் எண்', primaryEmergencyContact:'அவசர தொடர்பு',
    primaryContactSubtext:'இந்த தொடர்பு SOS எச்சரிக்கைகளை பெறும்.',
    contactName:'தொடர்பு பெயர்', contactNumber:'தொடர்பு எண்', completeSetup:'அமைப்பை முடிக்கவும்',
    chatbotTitle:'AI உதவியாளர்', chatbotPlaceholder:'மருத்துவமனைகள், முதலுதவி அல்லது அவசர குறிப்புகளைப் பற்றி கேளுங்கள்!',
    tapForList:'பட்டியல் காட்சிக்கு தட்டவும்',
  },
};

// Remaining languages use English as fallback with key terms translated
const LANG_PARTIAL = {
  te: { appTitle:'రోడ్SOS', sosButtonLabel:'అత్యవసర', hospitalLabel:'ఆసుపత్రి', policeLabel:'పోలీసు', ambulanceLabel:'అంబులెన్స్', towingLabel:'టోయింగ్', traumaLabel:'ట్రామా', punctureLabel:'పంక్చర్', homeLabel:'హోమ్', mapLabel:'మ్యాప్', settingsLabel:'సెట్టింగ్స్', languageLabel:'భాష', selectLanguage:'భాష ఎంచుకోండి', cancel:'రద్దు', save:'సేవ్', fullName:'పూర్తి పేరు', completeSetup:'సెటప్ పూర్తి చేయండి', chatbotTitle:'AI సహాయకుడు' },
  kn: { appTitle:'ರೋಡ್SOS', sosButtonLabel:'ತುರ್ತು', hospitalLabel:'ಆಸ್ಪತ್ರೆ', policeLabel:'ಪೊಲೀಸ್', ambulanceLabel:'ಆಂಬ್ಯುಲೆನ್ಸ್', towingLabel:'ಟೋಯಿಂಗ್', traumaLabel:'ಟ್ರಾಮಾ', punctureLabel:'ಪಂಕ್ಚರ್', homeLabel:'ಮನೆ', mapLabel:'ನಕ್ಷೆ', settingsLabel:'ಸೆಟ್ಟಿಂಗ್ಸ್', languageLabel:'ಭಾಷೆ', selectLanguage:'ಭಾಷೆ ಆಯ್ಕೆ ಮಾಡಿ', cancel:'ರದ್ದು', save:'ಉಳಿಸಿ', fullName:'ಪೂರ್ಣ ಹೆಸರು', completeSetup:'ಸೆಟಪ್ ಪೂರ್ಣಗೊಳಿಸಿ', chatbotTitle:'AI ಸಹಾಯಕ' },
  ml: { appTitle:'റോഡ്SOS', sosButtonLabel:'അടിയന്തരം', hospitalLabel:'ആശുപത്രി', policeLabel:'പോലീസ്', ambulanceLabel:'ആംബുലൻസ്', towingLabel:'ടോയിംഗ്', traumaLabel:'ട്രോമ', punctureLabel:'പഞ്ചർ', homeLabel:'ഹോം', mapLabel:'മാപ്പ്', settingsLabel:'ക്രമീകരണങ്ങൾ', languageLabel:'ഭാഷ', selectLanguage:'ഭാഷ തിരഞ്ഞെടുക്കുക', cancel:'റദ്ദാക്കുക', save:'സേവ്', fullName:'പൂർണ്ണ നാമം', completeSetup:'സജ്ജീകരണം പൂർത്തിയാക്കുക', chatbotTitle:'AI അസിസ്റ്റന്റ്' },
  bn: { appTitle:'রোডSOS', sosButtonLabel:'জরুরি', hospitalLabel:'হাসপাতাল', policeLabel:'পুলিশ', ambulanceLabel:'অ্যাম্বুলেন্স', towingLabel:'টোয়িং', traumaLabel:'ট্রমা', punctureLabel:'পাংচার', homeLabel:'হোম', mapLabel:'মানচিত্র', settingsLabel:'সেটিংস', languageLabel:'ভাষা', selectLanguage:'ভাষা নির্বাচন করুন', cancel:'বাতিল', save:'সংরক্ষণ', fullName:'পুরো নাম', completeSetup:'সেটআপ সম্পূর্ণ করুন', chatbotTitle:'AI সহকারী' },
  mr: { appTitle:'रोडSOS', sosButtonLabel:'आणीबाणी', hospitalLabel:'रुग्णालय', policeLabel:'पोलीस', ambulanceLabel:'रुग्णवाहिका', towingLabel:'टोइंग', traumaLabel:'ट्रॉमा', punctureLabel:'पंक्चर', homeLabel:'होम', mapLabel:'नकाशा', settingsLabel:'सेटिंग्ज', languageLabel:'भाषा', selectLanguage:'भाषा निवडा', cancel:'रद्द करा', save:'जतन करा', fullName:'पूर्ण नाव', completeSetup:'सेटअप पूर्ण करा', chatbotTitle:'AI सहाय्यक' },
  gu: { appTitle:'રોડSOS', sosButtonLabel:'કટોકટી', hospitalLabel:'હોસ્પિટલ', policeLabel:'પોલીસ', ambulanceLabel:'એમ્બ્યુલન્સ', towingLabel:'ટોઇંગ', traumaLabel:'ટ્રોમા', punctureLabel:'પંક્ચર', homeLabel:'હોમ', mapLabel:'નકશો', settingsLabel:'સેટિંગ્સ', languageLabel:'ભાષા', selectLanguage:'ભાષા પસંદ કરો', cancel:'રદ કરો', save:'સાચવો', fullName:'પૂરું નામ', completeSetup:'સેટઅપ પૂર્ણ કરો', chatbotTitle:'AI સહાયક' },
  pa: { appTitle:'ਰੋਡSOS', sosButtonLabel:'ਐਮਰਜੈਂਸੀ', hospitalLabel:'ਹਸਪਤਾਲ', policeLabel:'ਪੁਲਿਸ', ambulanceLabel:'ਐਂਬੂਲੈਂਸ', towingLabel:'ਟੋਇੰਗ', traumaLabel:'ਟਰਾਮਾ', punctureLabel:'ਪੰਕਚਰ', homeLabel:'ਹੋਮ', mapLabel:'ਨਕਸ਼ਾ', settingsLabel:'ਸੈਟਿੰਗਾਂ', languageLabel:'ਭਾਸ਼ਾ', selectLanguage:'ਭਾਸ਼ਾ ਚੁਣੋ', cancel:'ਰੱਦ ਕਰੋ', save:'ਸੁਰੱਖਿਅਤ ਕਰੋ', fullName:'ਪੂਰਾ ਨਾਮ', completeSetup:'ਸੈੱਟਅੱਪ ਪੂਰਾ ਕਰੋ', chatbotTitle:'AI ਸਹਾਇਕ' },
};

// Merge partial translations with English fallback
Object.entries(LANG_PARTIAL).forEach(([code, partial]) => {
  TRANSLATIONS[code] = { ...TRANSLATIONS.en, ...partial };
});

let currentLang = 'en';

export function initI18n(lang) {
  currentLang = TRANSLATIONS[lang] ? lang : 'en';
}

export function t(key) {
  return (TRANSLATIONS[currentLang] || TRANSLATIONS.en)[key] || TRANSLATIONS.en[key] || key;
}
