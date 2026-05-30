// RoadSOS — Auth+DB: Supabase (free PostgreSQL), fallback: localStorage
// Live responders: Firebase RTDB (optional)

const LANGUAGES={en:{name:'English',native:'English',flag:'🇬🇧'},hi:{name:'Hindi',native:'हिंदी',flag:'🇮🇳'},ta:{name:'Tamil',native:'தமிழ்',flag:'🇮🇳'},te:{name:'Telugu',native:'తెలుగు',flag:'🇮🇳'},kn:{name:'Kannada',native:'ಕನ್ನಡ',flag:'🇮🇳'},ml:{name:'Malayalam',native:'മലയാളം',flag:'🇮🇳'},bn:{name:'Bengali',native:'বাংলা',flag:'🇮🇳'},mr:{name:'Marathi',native:'मराठी',flag:'🇮🇳'},gu:{name:'Gujarati',native:'ગુજરાતી',flag:'🇮🇳'},pa:{name:'Punjabi',native:'ਪੰਜਾਬੀ',flag:'🇮🇳'}};
let currentLang=localStorage.getItem('language')||'en';
const TRANSLATIONS={en:{offline:'Offline',offlineBanner:'Offline Mode — Using Cached Services',home:'Home',map:'Map',settings:'Settings',sosHint:'Tap the button below to send instant alert to emergency contacts',emergency:'EMERGENCY',whatsappSos:'WhatsApp SOS',nearbyServices:'Nearby Services',hospital:'Hospital',police:'Police',ambulance:'Ambulance',towing:'Towing',trauma:'Trauma',puncture:'Puncture',tapCardHint:'Tap a card to see nearby services',searchPlaceholder:'Search services…',all:'All',pharmacy:'Pharmacy',fire:'Fire',fetching:'Fetching…',liveResponders:'Live Responders',noLiveResponders:'No live responders',iAmResponder:'I am a Responder',responderNamePlaceholder:'Your name / vehicle',punctureShop:'Puncture Shop',fireBrigade:'Fire Brigade',startBroadcast:'Start Broadcasting',stopBroadcast:'⏹ Stop',distance:'Distance',eta:'ETA',getDirections:'🗺 Get Directions',general:'GENERAL',language:'Language',emergencySection:'EMERGENCY',emergencyContacts:'Emergency Contacts',manageContacts:'Manage SOS contacts',syncOffline:'Sync Offline Data',downloadServices:'Download services within 50km',about:'ABOUT',version:'Version',account:'ACCOUNT',logout:'Logout',logoutSub:'Sign out of your account',loading:'Loading…',contactsInfo:'ℹ️ These contacts receive SMS + WhatsApp with your GPS location when SOS is triggered.',addContact:'+ Add Contact',addEmergencyContact:'Add Emergency Contact',name:'Name',contactNamePlaceholder:'Contact name',phoneNumber:'Phone Number',cancel:'Cancel',save:'Save',selectLanguage:'Select Language',sosTitle:'Emergency SOS',call112:'📞 Call 112 (Emergency)',call108:'🚑 Call 108 (Ambulance)',call101:'🚒 Call 101 (Fire)',call100:'🚔 Call 100 (Police)',sendSmsContacts:'💬 Send SMS to Contacts',whatsappSosBtn:'💚 WhatsApp SOS',shareLocation:'📤 Share My Location',close:'Close',accidentDetected:'Accident Detected!',accidentDesc:'Possible accident detected. Sending SOS automatically in:',seconds:'seconds',imOk:"I'm OK",sendSosNow:'Send SOS Now',aiAssistant:'AI Assistant',aiWelcome:'Ask about hospitals, first aid, or emergency tips!',thinking:'Thinking…',aiPlaceholder:'Type your message…',noContactsWarning:'No emergency contacts! Add some in Settings.',sosSent:'SOS sent to {count} contacts!',maxContactsWarning:'Maximum 3 emergency contacts allowed.'},hi:{offline:'ऑफलाइन',offlineBanner:'ऑफलाइन मोड — कैश्ड सेवाएं उपयोग हो रही हैं',home:'होम',map:'नक्शा',settings:'सेटिंग्स',sosHint:'आपातकालीन संपर्कों को तुरंत अलर्ट भेजने के लिए नीचे बटन दबाएं',emergency:'आपातकाल',whatsappSos:'WhatsApp SOS',nearbyServices:'नज़दीकी सेवाएं',hospital:'अस्पताल',police:'पुलिस',ambulance:'एम्बुलेंस',towing:'टोइंग',trauma:'ट्रॉमा',puncture:'पंचर',tapCardHint:'नज़दीकी सेवाएं देखने के लिए कार्ड पर टैप करें',searchPlaceholder:'सेवाएं खोजें…',all:'सभी',pharmacy:'फार्मेसी',fire:'अग्निशमन',fetching:'लोड हो रहा है…',liveResponders:'लाइव रेस्पॉन्डर',noLiveResponders:'कोई लाइव रेस्पॉन्डर नहीं',iAmResponder:'मैं एक रेस्पॉन्डर हूं',responderNamePlaceholder:'आपका नाम / वाहन',punctureShop:'पंचर शॉप',fireBrigade:'दमकल',startBroadcast:'प्रसारण शुरू करें',stopBroadcast:'⏹ रोकें',distance:'दूरी',eta:'अनुमानित समय',getDirections:'🗺 दिशा-निर्देश',general:'सामान्य',language:'भाषा',emergencySection:'आपातकाल',emergencyContacts:'आपातकालीन संपर्क',manageContacts:'SOS संपर्क प्रबंधित करें',syncOffline:'ऑफलाइन डेटा सिंक करें',downloadServices:'50km के भीतर सेवाएं डाउनलोड करें',about:'जानकारी',version:'संस्करण',account:'खाता',logout:'लॉगआउट',logoutSub:'अपने खाते से साइन आउट करें',loading:'लोड हो रहा है…',contactsInfo:'ℹ️ SOS ट्रिगर होने पर ये संपर्क आपके GPS स्थान के साथ SMS + WhatsApp प्राप्त करते हैं।',addContact:'+ संपर्क जोड़ें',addEmergencyContact:'आपातकालीन संपर्क जोड़ें',name:'नाम',contactNamePlaceholder:'संपर्क का नाम',phoneNumber:'फ़ोन नंबर',cancel:'रद्द करें',save:'सहेजें',selectLanguage:'भाषा चुनें',sosTitle:'आपातकालीन SOS',call112:'📞 112 कॉल करें (आपातकाल)',call108:'🚑 108 कॉल करें (एम्बुलेंस)',call101:'🚒 101 कॉल करें (अग्नि)',call100:'🚔 100 कॉल करें (पुलिस)',sendSmsContacts:'💬 संपर्कों को SMS भेजें',whatsappSosBtn:'💚 WhatsApp SOS',shareLocation:'📤 मेरा स्थान साझा करें',close:'बंद करें',accidentDetected:'दुर्घटना का पता चला!',accidentDesc:'संभावित दुर्घटना का पता चला। SOS स्वचालित रूप से भेजा जाएगा:',seconds:'सेकंड',imOk:'मैं ठीक हूं',sendSosNow:'अभी SOS भेजें',aiAssistant:'AI सहायक',aiWelcome:'अस्पताल, प्राथमिक चिकित्सा या आपातकालीन सुझावों के बारे में पूछें!',thinking:'सोच रहा है…',aiPlaceholder:'संदेश टाइप करें…',noContactsWarning:'कोई आपातकालीन संपर्क नहीं! सेटिंग्स में जोड़ें।',sosSent:'{count} संपर्कों को SOS भेजा गया!',maxContactsWarning:'अधिकतम 3 आपातकालीन संपर्क की अनुमति है।'},ta:{offline:'ஆஃப்லைன்',offlineBanner:'ஆஃப்லைன் பயன்முறை — சேமிக்கப்பட்ட சேவைகள் பயன்படுத்தப்படுகின்றன',home:'முகப்பு',map:'வரைபடம்',settings:'அமைப்புகள்',sosHint:'அவசர தொடர்புகளுக்கு உடனடி எச்சரிக்கை அனுப்ப கீழே உள்ள பொத்தானை அழுத்தவும்',emergency:'அவசரநிலை',whatsappSos:'WhatsApp SOS',nearbyServices:'அருகில் உள்ள சேவைகள்',hospital:'மருத்துவமனை',police:'காவல்துறை',ambulance:'ஆம்புலன்ஸ்',towing:'டோயிங்',trauma:'அதிர்ச்சி சிகிச்சை',puncture:'பஞ்சர்',tapCardHint:'அருகில் உள்ள சேவைகளை காண அட்டையை தட்டவும்',searchPlaceholder:'சேவைகளை தேடுங்கள்…',all:'அனைத்தும்',pharmacy:'மருந்தகம்',fire:'தீயணைப்பு',fetching:'பெறுகிறது…',liveResponders:'நேரடி பதிலாளர்கள்',noLiveResponders:'நேரடி பதிலாளர்கள் இல்லை',iAmResponder:'நான் ஒரு பதிலாளர்',responderNamePlaceholder:'உங்கள் பெயர் / வாகனம்',punctureShop:'பஞ்சர் கடை',fireBrigade:'தீயணைப்பு படை',startBroadcast:'ஒளிபரப்பு தொடங்கு',stopBroadcast:'⏹ நிறுத்து',distance:'தூரம்',eta:'வருகை நேரம்',getDirections:'🗺 வழிகாட்டுதல்கள்',general:'பொது',language:'மொழி',emergencySection:'அவசரநிலை',emergencyContacts:'அவசர தொடர்புகள்',manageContacts:'SOS தொடர்புகளை நிர்வகிக்கவும்',syncOffline:'ஆஃப்லைன் தரவை ஒத்திசைக்கவும்',downloadServices:'50கி.மீ. உள்ளே உள்ள சேவைகளை பதிவிறக்கவும்',about:'பற்றி',version:'பதிப்பு',account:'கணக்கு',logout:'வெளியேறு',logoutSub:'உங்கள் கணக்கிலிருந்து வெளியேறவும்',loading:'ஏற்றுகிறது…',contactsInfo:'ℹ️ SOS தூண்டப்படும்போது இந்த தொடர்புகள் உங்கள் GPS இருப்பிடத்துடன் SMS + WhatsApp பெறுகின்றனர்.',addContact:'+ தொடர்பு சேர்',addEmergencyContact:'அவசர தொடர்பு சேர்',name:'பெயர்',contactNamePlaceholder:'தொடர்பு பெயர்',phoneNumber:'தொலைபேசி எண்',cancel:'ரத்து செய்',save:'சேமி',selectLanguage:'மொழி தேர்ந்தெடு',sosTitle:'அவசர SOS',call112:'📞 112 அழைக்கவும் (அவசரநிலை)',call108:'🚑 108 அழைக்கவும் (ஆம்புலன்ஸ்)',call101:'🚒 101 அழைக்கவும் (தீ)',call100:'🚔 100 அழைக்கவும் (காவல்துறை)',sendSmsContacts:'💬 தொடர்புகளுக்கு SMS அனுப்பு',whatsappSosBtn:'💚 WhatsApp SOS',shareLocation:'📤 என் இருப்பிடத்தை பகிர்',close:'மூடு',accidentDetected:'விபத்து கண்டறியப்பட்டது!',accidentDesc:'சாத்தியமான விபத்து கண்டறியப்பட்டது. SOS தானாக அனுப்பப்படும்:',seconds:'வினாடிகள்',imOk:'நான் சரியாக இருக்கிறேன்',sendSosNow:'இப்போது SOS அனுப்பு',aiAssistant:'AI உதவியாளர்',aiWelcome:'மருத்துவமனைகள், முதலுதவி அல்லது அவசர குறிப்புகள் பற்றி கேளுங்கள்!',thinking:'யோசிக்கிறது…',aiPlaceholder:'உங்கள் செய்தியை தட்டச்சு செய்யுங்கள்…',noContactsWarning:'அவசர தொடர்புகள் இல்லை! அமைப்புகளில் சேர்க்கவும்.',sosSent:'{count} தொடர்புகளுக்கு SOS அனுப்பப்பட்டது!',maxContactsWarning:'அதிகபட்சம் 3 அவசர தொடர்புகள் அனுமதிக்கப்படும்.'},te:{offline:'ఆఫ్‌లైన్',offlineBanner:'ఆఫ్‌లైన్ మోడ్ — కాష్ చేసిన సేవలు ఉపయోగించడం',home:'హోమ్',map:'మ్యాప్',settings:'సెట్టింగ్‌లు',sosHint:'అత్యవసర పరిచయాలకు తక్షణ హెచ్చరిక పంపడానికి క్రింద బటన్ నొక్కండి',emergency:'అత్యవసరం',whatsappSos:'WhatsApp SOS',nearbyServices:'సమీప సేవలు',hospital:'ఆస్పత్రి',police:'పోలీసు',ambulance:'అంబులెన్స్',towing:'టోయింగ్',trauma:'ట్రామా',puncture:'పంక్చర్',tapCardHint:'సమీప సేవలు చూడటానికి కార్డ్ నొక్కండి',searchPlaceholder:'సేవలు వెతకండి…',all:'అన్నీ',pharmacy:'ఫార్మసీ',fire:'అగ్నిమాపక',fetching:'లోడ్ అవుతోంది…',liveResponders:'లైవ్ రెస్పాండర్లు',noLiveResponders:'లైవ్ రెస్పాండర్లు లేరు',iAmResponder:'నేను రెస్పాండర్ని',responderNamePlaceholder:'మీ పేరు / వాహనం',punctureShop:'పంక్చర్ షాప్',fireBrigade:'అగ్నిమాపక దళం',startBroadcast:'ప్రసారం ప్రారంభించు',stopBroadcast:'⏹ ఆపు',distance:'దూరం',eta:'అంచనా సమయం',getDirections:'🗺 దిశలు పొందండి',general:'సాధారణ',language:'భాష',emergencySection:'అత్యవసరం',emergencyContacts:'అత్యవసర పరిచయాలు',manageContacts:'SOS పరిచయాలు నిర్వహించండి',syncOffline:'ఆఫ్‌లైన్ డేటా సమకాలీకరించు',downloadServices:'50కి.మీ లోపల సేవలు డౌన్‌లోడ్ చేయండి',about:'గురించి',version:'వెర్షన్',account:'ఖాతా',logout:'లాగ్అవుట్',logoutSub:'మీ ఖాతా నుండి సైన్ అవుట్ చేయండి',loading:'లోడ్ అవుతోంది…',contactsInfo:'ℹ️ SOS ట్రిగ్గర్ అయినప్పుడు ఈ పరిచయాలు మీ GPS స్థానంతో SMS + WhatsApp అందుకుంటారు.',addContact:'+ పరిచయం జోడించు',addEmergencyContact:'అత్యవసర పరిచయం జోడించు',name:'పేరు',contactNamePlaceholder:'పరిచయం పేరు',phoneNumber:'ఫోన్ నంబర్',cancel:'రద్దు చేయి',save:'సేవ్',selectLanguage:'భాష ఎంచుకోండి',sosTitle:'అత్యవసర SOS',call112:'📞 112 కాల్ చేయండి (అత్యవసరం)',call108:'🚑 108 కాల్ చేయండి (అంబులెన్స్)',call101:'🚒 101 కాల్ చేయండి (అగ్ని)',call100:'🚔 100 కాల్ చేయండి (పోలీసు)',sendSmsContacts:'💬 పరిచయాలకు SMS పంపండి',whatsappSosBtn:'💚 WhatsApp SOS',shareLocation:'📤 నా స్థానం షేర్ చేయి',close:'మూసివేయి',accidentDetected:'ప్రమాదం గుర్తించబడింది!',accidentDesc:'సంభావ్య ప్రమాదం గుర్తించబడింది. SOS స్వయంచాలకంగా పంపబడుతుంది:',seconds:'సెకన్లు',imOk:'నేను సరే ఉన్నాను',sendSosNow:'ఇప్పుడు SOS పంపండి',aiAssistant:'AI అసిస్టెంట్',aiWelcome:'ఆస్పత్రులు, ప్రాథమిక చికిత్స లేదా అత్యవసర చిట్కాల గురించి అడగండి!',thinking:'ఆలోచిస్తోంది…',aiPlaceholder:'మీ సందేశం టైప్ చేయండి…',noContactsWarning:'అత్యవసర పరిచయాలు లేవు! సెట్టింగ్‌లలో జోడించండి.',sosSent:'{count} పరిచయాలకు SOS పంపబడింది!',maxContactsWarning:'గరిష్టంగా 3 అత్యవసర పరిచయాలు అనుమతించబడతాయి.'},kn:{offline:'ಆಫ್‌ಲೈನ್',offlineBanner:'ಆಫ್‌ಲೈನ್ ಮೋಡ್ — ಕ್ಯಾಶ್ ಮಾಡಿದ ಸೇವೆಗಳನ್ನು ಬಳಸಲಾಗುತ್ತಿದೆ',home:'ಮುಖಪುಟ',map:'ನಕ್ಷೆ',settings:'ಸೆಟ್ಟಿಂಗ್‌ಗಳು',sosHint:'ತುರ್ತು ಸಂಪರ್ಕಗಳಿಗೆ ತಕ್ಷಣ ಎಚ್ಚರಿಕೆ ಕಳುಹಿಸಲು ಕೆಳಗೆ ಬಟನ್ ಒತ್ತಿ',emergency:'ತುರ್ತು',whatsappSos:'WhatsApp SOS',nearbyServices:'ಹತ್ತಿರದ ಸೇವೆಗಳು',hospital:'ಆಸ್ಪತ್ರೆ',police:'ಪೊಲೀಸ್',ambulance:'ಆಂಬ್ಯುಲೆನ್ಸ್',towing:'ಟೋಯಿಂಗ್',trauma:'ಟ್ರಾಮಾ',puncture:'ಪಂಕ್ಚರ್',tapCardHint:'ಹತ್ತಿರದ ಸೇವೆಗಳನ್ನು ನೋಡಲು ಕಾರ್ಡ್ ಟ್ಯಾಪ್ ಮಾಡಿ',searchPlaceholder:'ಸೇವೆಗಳನ್ನು ಹುಡುಕಿ…',all:'ಎಲ್ಲಾ',pharmacy:'ಔಷಧಾಲಯ',fire:'ಅಗ್ನಿಶಾಮಕ',fetching:'ಲೋಡ್ ಆಗುತ್ತಿದೆ…',liveResponders:'ಲೈವ್ ರೆಸ್ಪಾಂಡರ್‌ಗಳು',noLiveResponders:'ಯಾವುದೇ ಲೈವ್ ರೆಸ್ಪಾಂಡರ್‌ಗಳಿಲ್ಲ',iAmResponder:'ನಾನು ರೆಸ್ಪಾಂಡರ್',responderNamePlaceholder:'ನಿಮ್ಮ ಹೆಸರು / ವಾಹನ',punctureShop:'ಪಂಕ್ಚರ್ ಅಂಗಡಿ',fireBrigade:'ಅಗ್ನಿಶಾಮಕ ದಳ',startBroadcast:'ಪ್ರಸಾರ ಪ್ರಾರಂಭಿಸಿ',stopBroadcast:'⏹ ನಿಲ್ಲಿಸಿ',distance:'ದೂರ',eta:'ಅಂದಾಜು ಸಮಯ',getDirections:'🗺 ದಿಕ್ಕುಗಳನ್ನು ಪಡೆಯಿರಿ',general:'ಸಾಮಾನ್ಯ',language:'ಭಾಷೆ',emergencySection:'ತುರ್ತು',emergencyContacts:'ತುರ್ತು ಸಂಪರ್ಕಗಳು',manageContacts:'SOS ಸಂಪರ್ಕಗಳನ್ನು ನಿರ್ವಹಿಸಿ',syncOffline:'ಆಫ್‌ಲೈನ್ ಡೇಟಾ ಸಿಂಕ್ ಮಾಡಿ',downloadServices:'50ಕಿ.ಮೀ ಒಳಗಿನ ಸೇವೆಗಳನ್ನು ಡೌನ್‌ಲೋಡ್ ಮಾಡಿ',about:'ಕುರಿತು',version:'ಆವೃತ್ತಿ',account:'ಖಾತೆ',logout:'ಲಾಗ್‌ಔಟ್',logoutSub:'ನಿಮ್ಮ ಖಾತೆಯಿಂದ ಸೈನ್ ಔಟ್ ಮಾಡಿ',loading:'ಲೋಡ್ ಆಗುತ್ತಿದೆ…',contactsInfo:'ℹ️ SOS ಪ್ರಚೋದಿಸಲ್ಪಟ್ಟಾಗ ಈ ಸಂಪರ್ಕಗಳು ನಿಮ್ಮ GPS ಸ್ಥಳದೊಂದಿಗೆ SMS + WhatsApp ಸ್ವೀಕರಿಸುತ್ತಾರೆ.',addContact:'+ ಸಂಪರ್ಕ ಸೇರಿಸಿ',addEmergencyContact:'ತುರ್ತು ಸಂಪರ್ಕ ಸೇರಿಸಿ',name:'ಹೆಸರು',contactNamePlaceholder:'ಸಂಪರ್ಕ ಹೆಸರು',phoneNumber:'ಫೋನ್ ಸಂಖ್ಯೆ',cancel:'ರದ್ದು ಮಾಡಿ',save:'ಉಳಿಸಿ',selectLanguage:'ಭಾಷೆ ಆಯ್ಕೆ ಮಾಡಿ',sosTitle:'ತುರ್ತು SOS',call112:'📞 112 ಕರೆ ಮಾಡಿ (ತುರ್ತು)',call108:'🚑 108 ಕರೆ ಮಾಡಿ (ಆಂಬ್ಯುಲೆನ್ಸ್)',call101:'🚒 101 ಕರೆ ಮಾಡಿ (ಅಗ್ನಿ)',call100:'🚔 100 ಕರೆ ಮಾಡಿ (ಪೊಲೀಸ್)',sendSmsContacts:'💬 ಸಂಪರ್ಕಗಳಿಗೆ SMS ಕಳುಹಿಸಿ',whatsappSosBtn:'💚 WhatsApp SOS',shareLocation:'📤 ನನ್ನ ಸ್ಥಳವನ್ನು ಹಂಚಿಕೊಳ್ಳಿ',close:'ಮುಚ್ಚಿ',accidentDetected:'ಅಪಘಾತ ಪತ್ತೆಯಾಗಿದೆ!',accidentDesc:'ಸಂಭಾವ್ಯ ಅಪಘಾತ ಪತ್ತೆಯಾಗಿದೆ. SOS ಸ್ವಯಂಚಾಲಿತವಾಗಿ ಕಳುಹಿಸಲಾಗುವುದು:',seconds:'ಸೆಕೆಂಡ್‌ಗಳು',imOk:'ನಾನು ಸರಿ ಇದ್ದೇನೆ',sendSosNow:'ಈಗ SOS ಕಳುಹಿಸಿ',aiAssistant:'AI ಸಹಾಯಕ',aiWelcome:'ಆಸ್ಪತ್ರೆಗಳು, ಪ್ರಥಮ ಚಿಕಿತ್ಸೆ ಅಥವಾ ತುರ್ತು ಸಲಹೆಗಳ ಬಗ್ಗೆ ಕೇಳಿ!',thinking:'ಯೋಚಿಸುತ್ತಿದೆ…',aiPlaceholder:'ನಿಮ್ಮ ಸಂದೇಶ ಟೈಪ್ ಮಾಡಿ…',noContactsWarning:'ತುರ್ತು ಸಂಪರ್ಕಗಳಿಲ್ಲ! ಸೆಟ್ಟಿಂಗ್‌ಗಳಲ್ಲಿ ಸೇರಿಸಿ.',sosSent:'{count} ಸಂಪರ್ಕಗಳಿಗೆ SOS ಕಳುಹಿಸಲಾಗಿದೆ!',maxContactsWarning:'ಗರಿಷ್ಠ 3 ತುರ್ತು ಸಂಪರ್ಕಗಳನ್ನು ಅನುಮತಿಸಲಾಗಿದೆ.'},ml:{offline:'ഓഫ്‌ലൈൻ',offlineBanner:'ഓഫ്‌ലൈൻ മോഡ് — കാഷ് ചെയ്ത സേവനങ്ങൾ ഉപയോഗിക്കുന്നു',home:'ഹോം',map:'മാപ്പ്',settings:'ക്രമീകരണങ്ങൾ',sosHint:'അടിയന്തര ബന്ധപ്പെടലുകൾക്ക് ഉടനടി മുന്നറിയിപ്പ് അയക്കാൻ ചുവടെ ബട്ടൺ അമർത്തുക',emergency:'അടിയന്തരം',whatsappSos:'WhatsApp SOS',nearbyServices:'സമീപ സേവനങ്ങൾ',hospital:'ആശുപത്രി',police:'പോലീസ്',ambulance:'ആംബുലൻസ്',towing:'ടോയിംഗ്',trauma:'ട്രോമ',puncture:'പഞ്ചർ',tapCardHint:'സമീപ സേവനങ്ങൾ കാണാൻ കാർഡ് ടാപ്പ് ചെയ്യുക',searchPlaceholder:'സേവനങ്ങൾ തിരയുക…',all:'എല്ലാം',pharmacy:'ഫാർമസി',fire:'അഗ്നിശമനം',fetching:'ലോഡ് ആകുന്നു…',liveResponders:'ലൈവ് റെസ്‌പോണ്ടർമാർ',noLiveResponders:'ലൈവ് റെസ്‌പോണ്ടർമാർ ഇല്ല',iAmResponder:'ഞാൻ ഒരു റെസ്‌പോണ്ടർ ആണ്',responderNamePlaceholder:'നിങ്ങളുടെ പേര് / വാഹനം',punctureShop:'പഞ്ചർ ഷോപ്പ്',fireBrigade:'അഗ്നിശമന സേന',startBroadcast:'ബ്രോഡ്‌കാസ്റ്റ് ആരംഭിക്കുക',stopBroadcast:'⏹ നിർത്തുക',distance:'ദൂരം',eta:'കണക്കാക്കിയ സമയം',getDirections:'🗺 ദിശകൾ നേടുക',general:'പൊതു',language:'ഭാഷ',emergencySection:'അടിയന്തരം',emergencyContacts:'അടിയന്തര ബന്ധപ്പെടലുകൾ',manageContacts:'SOS ബന്ധപ്പെടലുകൾ നിയന്ത്രിക്കുക',syncOffline:'ഓഫ്‌ലൈൻ ഡേറ്റ സമന്വയിപ്പിക്കുക',downloadServices:'50കി.മി ഉള്ളിലെ സേവനങ്ങൾ ഡൗൺലോഡ് ചെയ്യുക',about:'കുറിച്ച്',version:'പതിപ്പ്',account:'അക്കൗണ്ട്',logout:'ലോഗ്ഔട്ട്',logoutSub:'നിങ്ങളുടെ അക്കൗണ്ടിൽ നിന്ന് സൈൻ ഔട്ട് ചെയ്യുക',loading:'ലോഡ് ആകുന്നു…',contactsInfo:'ℹ️ SOS ട്രിഗർ ആകുമ്പോൾ ഈ ബന്ധപ്പെടലുകൾ നിങ്ങളുടെ GPS സ്ഥലത്തോടൊപ്പം SMS + WhatsApp ലഭിക്കും.',addContact:'+ ബന്ധപ്പെടൽ ചേർക്കുക',addEmergencyContact:'അടിയന്തര ബന്ധപ്പെടൽ ചേർക്കുക',name:'പേര്',contactNamePlaceholder:'ബന്ധപ്പെടലിന്റെ പേര്',phoneNumber:'ഫോൺ നമ്പർ',cancel:'റദ്ദാക്കുക',save:'സേവ് ചെയ്യുക',selectLanguage:'ഭാഷ തിരഞ്ഞെടുക്കുക',sosTitle:'അടിയന്തര SOS',call112:'📞 112 വിളിക്കുക (അടിയന്തരം)',call108:'🚑 108 വിളിക്കുക (ആംബുലൻസ്)',call101:'🚒 101 വിളിക്കുക (തീ)',call100:'🚔 100 വിളിക്കുക (പോലീസ്)',sendSmsContacts:'💬 ബന്ധപ്പെടലുകൾക്ക് SMS അയക്കുക',whatsappSosBtn:'💚 WhatsApp SOS',shareLocation:'📤 എന്റെ സ്ഥലം പങ്കിടുക',close:'അടയ്ക്കുക',accidentDetected:'അപകടം കണ്ടെത്തി!',accidentDesc:'സാദ്ധ്യമായ അപകടം കണ്ടെത്തി. SOS സ്വയം അയക്കപ്പെടും:',seconds:'സെക്കൻഡുകൾ',imOk:'ഞാൻ ഓകെ ആണ്',sendSosNow:'ഇപ്പോൾ SOS അയക്കുക',aiAssistant:'AI അസിസ്റ്റന്റ്',aiWelcome:'ആശുപത്രികൾ, പ്രഥമ ചികിത്സ, അടിയന്തര നുറുങ്ങുകൾ എന്നിവ ചോദിക്കുക!',thinking:'ചിന്തിക്കുന്നു…',aiPlaceholder:'നിങ്ങളുടെ സന്ദേശം ടൈപ്പ് ചെയ്യുക…',noContactsWarning:'അടിയന്തര ബന്ധപ്പെടലുകൾ ഇല്ല! ക്രമീകരണങ്ങളിൽ ചേർക്കുക.',sosSent:'{count} ബന്ധപ്പെടലുകൾക്ക് SOS അയച്ചു!',maxContactsWarning:'പരമാവധി 3 അടിയന്തര ബന്ധപ്പെടലുകൾ അനുവദനീയം.'},bn:{offline:'অফলাইন',offlineBanner:'অফলাইন মোড — ক্যাশড সেবা ব্যবহার করা হচ্ছে',home:'হোম',map:'মানচিত্র',settings:'সেটিংস',sosHint:'জরুরি পরিচিতিদের তাৎক্ষণিক সতর্কতা পাঠাতে নিচের বোতাম চাপুন',emergency:'জরুরি',whatsappSos:'WhatsApp SOS',nearbyServices:'কাছের সেবাসমূহ',hospital:'হাসপাতাল',police:'পুলিশ',ambulance:'অ্যাম্বুলেন্স',towing:'টোয়িং',trauma:'ট্রমা',puncture:'পাংচার',tapCardHint:'কাছের সেবা দেখতে কার্ড ট্যাপ করুন',searchPlaceholder:'সেবা খুঁজুন…',all:'সব',pharmacy:'ফার্মেসি',fire:'দমকল',fetching:'লোড হচ্ছে…',liveResponders:'লাইভ রেসপন্ডার',noLiveResponders:'কোনো লাইভ রেসপন্ডার নেই',iAmResponder:'আমি একজন রেসপন্ডার',responderNamePlaceholder:'আপনার নাম / যানবাহন',punctureShop:'পাংচার শপ',fireBrigade:'দমকল বাহিনী',startBroadcast:'সম্প্রচার শুরু করুন',stopBroadcast:'⏹ থামুন',distance:'দূরত্ব',eta:'আনুমানিক সময়',getDirections:'🗺 দিকনির্দেশনা',general:'সাধারণ',language:'ভাষা',emergencySection:'জরুরি',emergencyContacts:'জরুরি পরিচিতি',manageContacts:'SOS পরিচিতি পরিচালনা করুন',syncOffline:'অফলাইন ডেটা সিঙ্ক করুন',downloadServices:'50কি.মি এর মধ্যে সেবা ডাউনলোড করুন',about:'সম্পর্কে',version:'সংস্করণ',account:'অ্যাকাউন্ট',logout:'লগআউট',logoutSub:'আপনার অ্যাকাউন্ট থেকে সাইন আউট করুন',loading:'লোড হচ্ছে…',contactsInfo:'ℹ️ SOS ট্রিগার হলে এই পরিচিতিরা আপনার GPS অবস্থান সহ SMS + WhatsApp পাবেন।',addContact:'+ পরিচিতি যোগ করুন',addEmergencyContact:'জরুরি পরিচিতি যোগ করুন',name:'নাম',contactNamePlaceholder:'পরিচিতির নাম',phoneNumber:'ফোন নম্বর',cancel:'বাতিল',save:'সংরক্ষণ',selectLanguage:'ভাষা নির্বাচন করুন',sosTitle:'জরুরি SOS',call112:'📞 112 কল করুন (জরুরি)',call108:'🚑 108 কল করুন (অ্যাম্বুলেন্স)',call101:'🚒 101 কল করুন (অগ্নি)',call100:'🚔 100 কল করুন (পুলিশ)',sendSmsContacts:'💬 পরিচিতিদের SMS পাঠান',whatsappSosBtn:'💚 WhatsApp SOS',shareLocation:'📤 আমার অবস্থান শেয়ার করুন',close:'বন্ধ করুন',accidentDetected:'দুর্ঘটনা সনাক্ত হয়েছে!',accidentDesc:'সম্ভাব্য দুর্ঘটনা সনাক্ত হয়েছে। SOS স্বয়ংক্রিয়ভাবে পাঠানো হবে:',seconds:'সেকেন্ড',imOk:'আমি ঠিক আছি',sendSosNow:'এখনই SOS পাঠান',aiAssistant:'AI সহকারী',aiWelcome:'হাসপাতাল, প্রাথমিক চিকিৎসা বা জরুরি টিপস সম্পর্কে জিজ্ঞাসা করুন!',thinking:'ভাবছে…',aiPlaceholder:'আপনার বার্তা টাইপ করুন…',noContactsWarning:'কোনো জরুরি পরিচিতি নেই! সেটিংসে যোগ করুন।',sosSent:'{count} পরিচিতিতে SOS পাঠানো হয়েছে!',maxContactsWarning:'সর্বোচ্চ ৩টি জরুরি পরিচিতি অনুমোদিত।'},mr:{offline:'ऑफलाइन',offlineBanner:'ऑफलाइन मोड — कॅश केलेल्या सेवा वापरल्या जात आहेत',home:'मुख्यपृष्ठ',map:'नकाशा',settings:'सेटिंग्ज',sosHint:'आपत्कालीन संपर्कांना त्वरित सूचना पाठवण्यासाठी खालील बटण दाबा',emergency:'आपत्काल',whatsappSos:'WhatsApp SOS',nearbyServices:'जवळच्या सेवा',hospital:'रुग्णालय',police:'पोलीस',ambulance:'रुग्णवाहिका',towing:'टोइंग',trauma:'ट्रॉमा',puncture:'पंक्चर',tapCardHint:'जवळच्या सेवा पाहण्यासाठी कार्डवर टॅप करा',searchPlaceholder:'सेवा शोधा…',all:'सर्व',pharmacy:'औषधालय',fire:'अग्निशमन',fetching:'लोड होत आहे…',liveResponders:'लाइव्ह रेस्पॉन्डर',noLiveResponders:'कोणतेही लाइव्ह रेस्पॉन्डर नाहीत',iAmResponder:'मी एक रेस्पॉन्डर आहे',responderNamePlaceholder:'तुमचे नाव / वाहन',punctureShop:'पंक्चर शॉप',fireBrigade:'अग्निशमन दल',startBroadcast:'प्रसारण सुरू करा',stopBroadcast:'⏹ थांबवा',distance:'अंतर',eta:'अंदाजित वेळ',getDirections:'🗺 दिशा मिळवा',general:'सामान्य',language:'भाषा',emergencySection:'आपत्काल',emergencyContacts:'आपत्कालीन संपर्क',manageContacts:'SOS संपर्क व्यवस्थापित करा',syncOffline:'ऑफलाइन डेटा सिंक करा',downloadServices:'50कि.मी आत सेवा डाउनलोड करा',about:'बद्दल',version:'आवृत्ती',account:'खाते',logout:'लॉगआउट',logoutSub:'तुमच्या खात्यातून साइन आउट करा',loading:'लोड होत आहे…',contactsInfo:'ℹ️ SOS ट्रिगर झाल्यावर हे संपर्क तुमच्या GPS स्थानासह SMS + WhatsApp प्राप्त करतात.',addContact:'+ संपर्क जोडा',addEmergencyContact:'आपत्कालीन संपर्क जोडा',name:'नाव',contactNamePlaceholder:'संपर्काचे नाव',phoneNumber:'फोन नंबर',cancel:'रद्द करा',save:'जतन करा',selectLanguage:'भाषा निवडा',sosTitle:'आपत्कालीन SOS',call112:'📞 112 कॉल करा (आपत्काल)',call108:'🚑 108 कॉल करा (रुग्णवाहिका)',call101:'🚒 101 कॉल करा (अग्नि)',call100:'🚔 100 कॉल करा (पोलीस)',sendSmsContacts:'💬 संपर्कांना SMS पाठवा',whatsappSosBtn:'💚 WhatsApp SOS',shareLocation:'📤 माझे स्थान शेअर करा',close:'बंद करा',accidentDetected:'अपघात आढळला!',accidentDesc:'संभाव्य अपघात आढळला. SOS आपोआप पाठवले जाईल:',seconds:'सेकंद',imOk:'मी ठीक आहे',sendSosNow:'आत्ता SOS पाठवा',aiAssistant:'AI सहाय्यक',aiWelcome:'रुग्णालये, प्रथमोपचार किंवा आपत्कालीन टिप्सबद्दल विचारा!',thinking:'विचार करत आहे…',aiPlaceholder:'तुमचा संदेश टाइप करा…',noContactsWarning:'कोणतेही आपत्कालीन संपर्क नाहीत! सेटिंग्जमध्ये जोडा.',sosSent:'{count} संपर्कांना SOS पाठवले!',maxContactsWarning:'जास्तीत जास्त 3 आपत्कालीन संपर्कांना परवानगी आहे.'},gu:{offline:'ઑફલાઇન',offlineBanner:'ઑફલાઇન મોડ — કૅશ કરેલ સેવાઓ ઉપયોગ થઈ રહી છે',home:'હોમ',map:'નકશો',settings:'સેટિંગ્સ',sosHint:'કટોકટી સંપર્કોને તાત્કાલિક ચેતવણી મોકલવા નીચે બટન દબાવો',emergency:'કટોકટી',whatsappSos:'WhatsApp SOS',nearbyServices:'નજીકની સેવાઓ',hospital:'હૉસ્પિટલ',police:'પોલીસ',ambulance:'એમ્બ્યુલન્સ',towing:'ટોઇંગ',trauma:'ટ્રૉમા',puncture:'પંક્ચર',tapCardHint:'નજીકની સેવાઓ જોવા કાર્ડ ટૅપ કરો',searchPlaceholder:'સેવાઓ શોધો…',all:'બધા',pharmacy:'ફાર્મસી',fire:'અગ્નિશામક',fetching:'લોડ થઈ રહ્યું છે…',liveResponders:'લાઇવ રિસ્પૉન્ડર',noLiveResponders:'કોઈ લાઇવ રિસ્પૉન્ડર નથી',iAmResponder:'હું એક રિસ્પૉન્ડર છું',responderNamePlaceholder:'તમારું નામ / વાહન',punctureShop:'પંક્ચર શૉપ',fireBrigade:'અગ્નિશામક દળ',startBroadcast:'પ્રસારણ શરૂ કરો',stopBroadcast:'⏹ રોકો',distance:'અંતર',eta:'અંદાજિત સમય',getDirections:'🗺 દિશા મેળવો',general:'સામાન્ય',language:'ભાષા',emergencySection:'કટોકટી',emergencyContacts:'કટોકટી સંપર્કો',manageContacts:'SOS સંપર્કો સંચાલિત કરો',syncOffline:'ઑફલાઇન ડેટા સિંક કરો',downloadServices:'50કિ.મી અંદર સેવાઓ ડાઉનલોડ કરો',about:'વિશે',version:'આવૃત્તિ',account:'ખાતું',logout:'લૉગઆઉટ',logoutSub:'તમારા ખાતામાંથી સાઇન આઉટ કરો',loading:'લોડ થઈ રહ્યું છે…',contactsInfo:'ℹ️ SOS ટ્રિગર થાય ત્યારે આ સંપર્કો તમારા GPS સ્થાન સાથે SMS + WhatsApp મેળવે છે.',addContact:'+ સંપર્ક ઉમેરો',addEmergencyContact:'કટોકટી સંપર્ક ઉમેરો',name:'નામ',contactNamePlaceholder:'સંપર્કનું નામ',phoneNumber:'ફોન નંબર',cancel:'રદ કરો',save:'સેવ કરો',selectLanguage:'ભાષા પસંદ કરો',sosTitle:'કટોકટી SOS',call112:'📞 112 કૉલ કરો (કટોકટી)',call108:'🚑 108 કૉલ કરો (એમ્બ્યુલન્સ)',call101:'🚒 101 કૉલ કરો (અગ્નિ)',call100:'🚔 100 કૉલ કરો (પોલીસ)',sendSmsContacts:'💬 સંપર્કોને SMS મોકલો',whatsappSosBtn:'💚 WhatsApp SOS',shareLocation:'📤 મારું સ્થાન શેર કરો',close:'બંધ કરો',accidentDetected:'અકસ્માત શોધી કઢ્યો!',accidentDesc:'સંભવિત અકસ્માત શોધી કઢ્યો. SOS આપોઆપ મોકલવામાં આવશે:',seconds:'સેકંડ',imOk:'હું ઠીક છું',sendSosNow:'હમણાં SOS મોકલો',aiAssistant:'AI સહાયક',aiWelcome:'હૉસ્પિટલ, પ્રાથમિક સારવાર અથવા કટોકટી ટિપ્સ વિશે પૂછો!',thinking:'વિચારી રહ્યું છે…',aiPlaceholder:'તમારો સંદેશ ટાઇપ કરો…',noContactsWarning:'કોઈ કટોકટી સંપર્ક નથી! સેટિંગ્સમાં ઉમેરો.',sosSent:'{count} સંપર્કોને SOS મોકલ્યો!',maxContactsWarning:'મહત્તમ 3 કટોકટી સંપર્કો મંજૂર.'},pa:{offline:'ਆਫਲਾਈਨ',offlineBanner:'ਆਫਲਾਈਨ ਮੋਡ — ਕੈਸ਼ ਕੀਤੀਆਂ ਸੇਵਾਵਾਂ ਵਰਤੀਆਂ ਜਾ ਰਹੀਆਂ ਹਨ',home:'ਹੋਮ',map:'ਨਕਸ਼ਾ',settings:'ਸੈਟਿੰਗਾਂ',sosHint:'ਐਮਰਜੈਂਸੀ ਸੰਪਰਕਾਂ ਨੂੰ ਤੁਰੰਤ ਚੇਤਾਵਨੀ ਭੇਜਣ ਲਈ ਹੇਠਾਂ ਬਟਨ ਦਬਾਓ',emergency:'ਐਮਰਜੈਂਸੀ',whatsappSos:'WhatsApp SOS',nearbyServices:'ਨੇੜੇ ਦੀਆਂ ਸੇਵਾਵਾਂ',hospital:'ਹਸਪਤਾਲ',police:'ਪੁਲਿਸ',ambulance:'ਐਂਬੂਲੈਂਸ',towing:'ਟੋਇੰਗ',trauma:'ਟਰੌਮਾ',puncture:'ਪੰਕਚਰ',tapCardHint:'ਨੇੜੇ ਦੀਆਂ ਸੇਵਾਵਾਂ ਦੇਖਣ ਲਈ ਕਾਰਡ ਟੈਪ ਕਰੋ',searchPlaceholder:'ਸੇਵਾਵਾਂ ਖੋਜੋ…',all:'ਸਭ',pharmacy:'ਫਾਰਮੇਸੀ',fire:'ਅਗਨੀਸ਼ਾਮਕ',fetching:'ਲੋਡ ਹੋ ਰਿਹਾ ਹੈ…',liveResponders:'ਲਾਈਵ ਰਿਸਪਾਂਡਰ',noLiveResponders:'ਕੋਈ ਲਾਈਵ ਰਿਸਪਾਂਡਰ ਨਹੀਂ',iAmResponder:'ਮੈਂ ਇੱਕ ਰਿਸਪਾਂਡਰ ਹਾਂ',responderNamePlaceholder:'ਤੁਹਾਡਾ ਨਾਮ / ਵਾਹਨ',punctureShop:'ਪੰਕਚਰ ਸ਼ਾਪ',fireBrigade:'ਅਗਨੀਸ਼ਾਮਕ ਦਸਤਾ',startBroadcast:'ਪ੍ਰਸਾਰਣ ਸ਼ੁਰੂ ਕਰੋ',stopBroadcast:'⏹ ਰੋਕੋ',distance:'ਦੂਰੀ',eta:'ਅਨੁਮਾਨਿਤ ਸਮਾਂ',getDirections:'🗺 ਦਿਸ਼ਾਵਾਂ ਲਓ',general:'ਆਮ',language:'ਭਾਸ਼ਾ',emergencySection:'ਐਮਰਜੈਂਸੀ',emergencyContacts:'ਐਮਰਜੈਂਸੀ ਸੰਪਰਕ',manageContacts:'SOS ਸੰਪਰਕ ਪ੍ਰਬੰਧਿਤ ਕਰੋ',syncOffline:'ਆਫਲਾਈਨ ਡੇਟਾ ਸਿੰਕ ਕਰੋ',downloadServices:'50ਕਿ.ਮੀ ਦੇ ਅੰਦਰ ਸੇਵਾਵਾਂ ਡਾਊਨਲੋਡ ਕਰੋ',about:'ਬਾਰੇ',version:'ਵਰਜ਼ਨ',account:'ਖਾਤਾ',logout:'ਲੌਗਆਉਟ',logoutSub:'ਆਪਣੇ ਖਾਤੇ ਤੋਂ ਸਾਈਨ ਆਉਟ ਕਰੋ',loading:'ਲੋਡ ਹੋ ਰਿਹਾ ਹੈ…',contactsInfo:"ℹ️ SOS ਟਰਿੱਗਰ ਹੋਣ 'ਤੇ ਇਹ ਸੰਪਰਕ ਤੁਹਾਡੀ GPS ਲੋਕੇਸ਼ਨ ਨਾਲ SMS + WhatsApp ਪ੍ਰਾਪਤ ਕਰਦੇ ਹਨ।",addContact:'+ ਸੰਪਰਕ ਜੋੜੋ',addEmergencyContact:'ਐਮਰਜੈਂਸੀ ਸੰਪਰਕ ਜੋੜੋ',name:'ਨਾਮ',contactNamePlaceholder:'ਸੰਪਰਕ ਦਾ ਨਾਮ',phoneNumber:'ਫੋਨ ਨੰਬਰ',cancel:'ਰੱਦ ਕਰੋ',save:'ਸੇਵ ਕਰੋ',selectLanguage:'ਭਾਸ਼ਾ ਚੁਣੋ',sosTitle:'ਐਮਰਜੈਂਸੀ SOS',call112:'📞 112 ਕਾਲ ਕਰੋ (ਐਮਰਜੈਂਸੀ)',call108:'🚑 108 ਕਾਲ ਕਰੋ (ਐਂਬੂਲੈਂਸ)',call101:'🚒 101 ਕਾਲ ਕਰੋ (ਅੱਗ)',call100:'🚔 100 ਕਾਲ ਕਰੋ (ਪੁਲਿਸ)',sendSmsContacts:'💬 ਸੰਪਰਕਾਂ ਨੂੰ SMS ਭੇਜੋ',whatsappSosBtn:'💚 WhatsApp SOS',shareLocation:'📤 ਮੇਰੀ ਲੋਕੇਸ਼ਨ ਸਾਂਝੀ ਕਰੋ',close:'ਬੰਦ ਕਰੋ',accidentDetected:'ਦੁਰਘਟਨਾ ਦਾ ਪਤਾ ਲੱਗਾ!',accidentDesc:'ਸੰਭਾਵਿਤ ਦੁਰਘਟਨਾ ਦਾ ਪਤਾ ਲੱਗਾ। SOS ਆਪਣੇ ਆਪ ਭੇਜਿਆ ਜਾਵੇਗਾ:',seconds:'ਸਕਿੰਟ',imOk:'ਮੈਂ ਠੀਕ ਹਾਂ',sendSosNow:'ਹੁਣੇ SOS ਭੇਜੋ',aiAssistant:'AI ਸਹਾਇਕ',aiWelcome:'ਹਸਪਤਾਲਾਂ, ਪਹਿਲੀ ਸਹਾਇਤਾ ਜਾਂ ਐਮਰਜੈਂਸੀ ਸੁਝਾਵਾਂ ਬਾਰੇ ਪੁੱਛੋ!',thinking:'ਸੋਚ ਰਿਹਾ ਹੈ…',aiPlaceholder:'ਆਪਣਾ ਸੁਨੇਹਾ ਟਾਈਪ ਕਰੋ…',noContactsWarning:'ਕੋਈ ਐਮਰਜੈਂਸੀ ਸੰਪਰਕ ਨਹੀਂ! ਸੈਟਿੰਗਾਂ ਵਿੱਚ ਜੋੜੋ।',sosSent:'{count} ਸੰਪਰਕਾਂ ਨੂੰ SOS ਭੇਜਿਆ!',maxContactsWarning:'ਵੱਧ ਤੋਂ ਵੱਧ 3 ਐਮਰਜੈਂਸੀ ਸੰਪਰਕਾਂ ਦੀ ਆਗਿਆ ਹੈ।'}};
function t(k){const lang=TRANSLATIONS[currentLang]||TRANSLATIONS.en;const v=lang[k];return v===undefined?k:v;}
function applyTranslations(){const lang=TRANSLATIONS[currentLang]||TRANSLATIONS.en;document.querySelectorAll('[data-i18n]').forEach(el=>{const key=el.dataset.i18n;if(lang[key]!==undefined)el.textContent=lang[key];});document.querySelectorAll('[data-i18n-placeholder]').forEach(el=>{const key=el.dataset.i18nPlaceholder;if(lang[key]!==undefined)el.placeholder=lang[key];});}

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
    parts=`node["amenity"="hospital"]["emergency"="yes"](around:${radius},${lat},${lng});\nnode["amenity"="hospital"]["healthcare:speciality"~"emergency|trauma",i](around:${radius},${lat},${lng});`;
  } else {
    // node-only queries are 2-3x faster than nwr; Indian POIs are almost always nodes
    if (type === 'all') {
      parts=`node["amenity"~"hospital|clinic|pharmacy|police|fire_station"](around:${radius},${lat},${lng});\nnode["emergency"="ambulance_station"](around:${radius},${lat},${lng});\nnode["shop"~"car_repair|tyres"](around:${radius},${lat},${lng});`;
    } else {
      const pairMap={
        hospital: `node["amenity"~"hospital|clinic"](around:${radius},${lat},${lng});`,
        ambulance: `node["emergency"="ambulance_station"](around:${radius},${lat},${lng});\nnode["amenity"="hospital"](around:${radius},${lat},${lng});`,
        pharmacy: `node["amenity"="pharmacy"](around:${radius},${lat},${lng});`,
        police: `node["amenity"="police"](around:${radius},${lat},${lng});`,
        fire: `node["amenity"="fire_station"](around:${radius},${lat},${lng});`,
        towing: `node["shop"="car_repair"](around:${radius},${lat},${lng});`,
        puncture: `node["shop"~"car_repair|tyres"](around:${radius},${lat},${lng});`
      };
      parts = pairMap[type] || pairMap['hospital'];
    }
  }
  const query=`[out:json][timeout:25];\n(\n${parts}\n);\nout;`;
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
window.setLanguage=function(code){currentLang=code;localStorage.setItem('language',code);const el=$('current-language-label');if(el)el.textContent=LANGUAGES[code]?.name||'English';applyTranslations();renderLanguageList();closeModal('language-modal');toast(`Language: ${LANGUAGES[code]?.name}`,'success');};

// ── Chatbot ───────────────────────────────────────────────────────
function appendChatMsg(role,content){const empty=document.querySelector('.chatbot-empty');if(empty)empty.remove();const msgs=$('chatbot-messages');if(!msgs)return;const div=document.createElement('div');div.className=`chat-msg ${role}`;div.innerHTML=`<div class="chat-bubble">${content.replace(/</g,'&lt;').replace(/\n/g,'<br>')}</div>`;msgs.appendChild(div);msgs.scrollTop=msgs.scrollHeight;}
async function sendChatMessage(){const input=$('chatbot-input');if(!input)return;const text=input.value.trim();if(!text)return;input.value='';appendChatMsg('user',text);chatHistory.push({role:'user',content:text});$('chatbot-typing')?.classList.remove('hidden');const reply=await callCerebras(text,chatHistory.slice(0,-1));$('chatbot-typing')?.classList.add('hidden');appendChatMsg('assistant',reply);chatHistory.push({role:'assistant',content:reply});}
async function callCerebras(prompt,history=[]){const apiKey=window.CEREBRAS_API_KEY||'';if(!apiKey||apiKey==='your_cerebras_api_key_here')return"Hello! I'm RoadSOS AI. Add your Cerebras API key to supabase-config.js to enable AI.";const langName=LANGUAGES[currentLang]?.native||'English';const addr=$('nav-address')?.textContent||'';let locCtx='Location unknown.';if(userLocation)locCtx='User GPS: '+userLocation.lat.toFixed(5)+', '+userLocation.lng.toFixed(5)+(addr&&addr!=='Fetching location…'?' ('+addr+')':'');let svcCtx='No nearby services loaded yet.';if(allServices.length){const top=allServices.slice().sort((a,b)=>a.distKm-b.distKm).slice(0,12);svcCtx='Nearby services ('+allServices.length+' found):
'+top.map(s=>{const cfg=CAT[s.cat]||{icon:'📍',label:s.cat};const dist=s.distKm<1?(s.distKm*1000).toFixed(0)+'m':s.distKm.toFixed(1)+'km';return'- '+cfg.icon+' '+s.name+' ('+cfg.label+') '+dist+(s.phone?' 📞'+s.phone:'');}).join('
');}const sysMsg='You are the emergency assistant for RoadSOS, an emergency road accident response app in India.
IMPORTANT: Respond ONLY in '+langName+'. Always reply in '+langName+' regardless of what language the user writes in, unless they explicitly ask for another language.
'+locCtx+'
'+svcCtx+'
Help with first aid, nearby services, and emergency guidance. Be concise and empathetic. When asked about nearby hospitals/police/ambulance/towing/pharmacy, refer to the services list above with names and distances.';const messages=[{role:'system',content:sysMsg},...history,{role:'user',content:prompt}];try{const res=await fetch('https://api.cerebras.ai/v1/chat/completions',{method:'POST',headers:{'Authorization':'Bearer '+apiKey,'Content-Type':'application/json'},body:JSON.stringify({model:'llama3.1-8b',messages,max_tokens:500})});if(!res.ok)return'AI error: '+res.status;const data=await res.json();return data.choices?.[0]?.message?.content||'No response.';}catch{return"Couldn't connect to AI service.";}}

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
    let services = await fetchServices(lat, lng, 'all', 10000);
    if (!services.length) services = await fetchServices(lat, lng, 'all', 20000);
    renderServices(services);
    if (!services.length) toast('No services found within 20km', 'warning', 4000);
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
          let svcs = await fetchServices(lat, lng, 'all', 10000);
          if (!svcs.length) svcs = await fetchServices(lat, lng, 'all', 20000);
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
  if (typeof applyTranslations === 'function') applyTranslations();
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
