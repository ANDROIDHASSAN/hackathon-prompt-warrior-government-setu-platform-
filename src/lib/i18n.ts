/**
 * UI localization. Every visible string has a key; the language picker swaps the
 * whole UI (claude.md §10). Falls back to English for any missing key.
 */
export const LANGUAGES = [
  { code: "en", label: "English", native: "English" },
  { code: "hi", label: "Hindi", native: "हिन्दी" },
  { code: "mr", label: "Marathi", native: "मराठी" },
  { code: "ta", label: "Tamil", native: "தமிழ்" },
  { code: "bn", label: "Bengali", native: "বাংলা" },
  { code: "te", label: "Telugu", native: "తెలుగు" },
] as const;

export type LangCode = (typeof LANGUAGES)[number]["code"];

type Dict = Record<string, string>;

const en: Dict = {
  "app.name": "SETU",
  "app.tagline": "Speak. SETU does the rest.",
  "home.ask": "Ask me anything about government help",
  "home.hint": "Tap the circle and speak in your language — or type below.",
  "home.listening": "Listening…",
  "home.thinking": "Working…",
  "home.speaking": "Speaking…",
  "home.idle": "Tap to speak",
  "home.example.scheme": "I need a housing scheme",
  "home.example.document": "How do I get a birth certificate?",
  "home.example.complaint": "There's no water in my area",
  "home.example.status": "Track my complaint",
  "home.welcome": "Namaste 🙏 I am SETU",
  "home.start": "Tap the circle to start — I'll guide you by voice",
  "home.greeting":
    "Namaste. I am SETU, your government helper. You can speak to me in your own language. Tell me what you need — a scheme you may qualify for, help with a document, or to file a complaint. What would you like to do?",
  "home.dashboard": "What can I help you with?",
  "card.schemes.title": "Find schemes",
  "card.schemes.desc": "Discover government schemes you qualify for",
  "card.documents.title": "Document help",
  "card.documents.desc": "Know which documents a service needs",
  "card.complaints.title": "File a complaint",
  "card.complaints.desc": "Report a problem and get a tracking ID",
  "card.track.title": "Track status",
  "card.track.desc": "Check the status of your complaints",
  "nav.home": "Home",
  "nav.chat": "Chat",
  "nav.schemes": "Schemes",
  "nav.complaints": "Complaints",
  "nav.profile": "Profile",
  "nav.about": "About",
  "chat.placeholder": "Type or tap the mic to speak…",
  "chat.send": "Send",
  "chat.activity": "Agent Activity",
  "chat.you": "You",
  "chat.setu": "SETU",
  "schemes.title": "Schemes for you",
  "schemes.eligible": "Eligible",
  "schemes.check": "Needs more info",
  "schemes.notEligible": "Not eligible",
  "schemes.apply": "How to apply",
  "schemes.source": "Source",
  "complaints.title": "Your complaints",
  "complaints.empty": "No complaints yet. Tell me what's wrong and I'll file it for you.",
  "complaints.track": "Track a complaint",
  "complaints.trackingId": "Tracking ID",
  "complaints.status": "Status",
  "profile.title": "Your profile",
  "profile.hint": "This helps SETU find schemes you qualify for. You can fill it by voice.",
  "profile.age": "Age",
  "profile.gender": "Gender",
  "profile.income": "Annual income (₹)",
  "profile.occupation": "Occupation",
  "profile.state": "State",
  "profile.category": "Category",
  "profile.save": "Save profile",
  "common.repeat": "Repeat",
  "common.stop": "Stop",
  "common.help": "Help",
  "common.readAloud": "Read this page aloud",
  "voice.micDenied": "I need microphone access to hear you. You can still type your question.",
  "voice.networkError": "Something went wrong. Please try again.",
};

const hi: Dict = {
  "app.tagline": "बोलिए। बाकी SETU करेगा।",
  "home.ask": "सरकारी मदद के बारे में कुछ भी पूछिए",
  "home.hint": "गोले को दबाइए और अपनी भाषा में बोलिए — या नीचे लिखिए।",
  "home.listening": "सुन रहा हूँ…",
  "home.thinking": "काम कर रहा हूँ…",
  "home.speaking": "बोल रहा हूँ…",
  "home.idle": "बोलने के लिए दबाएँ",
  "home.example.scheme": "मुझे घर के लिए योजना चाहिए",
  "home.example.document": "जन्म प्रमाणपत्र कैसे बनेगा?",
  "home.example.complaint": "मेरे इलाके में पानी नहीं आ रहा",
  "home.example.status": "मेरी शिकायत ट्रैक करें",
  "home.welcome": "नमस्ते 🙏 मैं हूँ SETU",
  "home.start": "शुरू करने के लिए गोले को दबाइए — मैं बोलकर मदद करूँगा",
  "home.greeting":
    "नमस्ते। मैं SETU हूँ, आपका सरकारी सहायक। आप मुझसे अपनी भाषा में बात कर सकते हैं। बताइए आपको क्या चाहिए — कोई योजना, किसी दस्तावेज़ में मदद, या कोई शिकायत दर्ज करनी है? आप क्या करना चाहेंगे?",
  "home.dashboard": "मैं आपकी किसमें मदद करूँ?",
  "card.schemes.title": "योजनाएँ खोजें",
  "card.schemes.desc": "आपके लिए उपयुक्त सरकारी योजनाएँ",
  "card.documents.title": "दस्तावेज़ मदद",
  "card.documents.desc": "किसी सेवा के लिए ज़रूरी दस्तावेज़ जानें",
  "card.complaints.title": "शिकायत दर्ज करें",
  "card.complaints.desc": "समस्या बताएँ और ट्रैकिंग आईडी पाएँ",
  "card.track.title": "स्थिति देखें",
  "card.track.desc": "अपनी शिकायतों की स्थिति जानें",
  "nav.home": "होम",
  "nav.chat": "बातचीत",
  "nav.schemes": "योजनाएँ",
  "nav.complaints": "शिकायतें",
  "nav.profile": "प्रोफ़ाइल",
  "nav.about": "जानकारी",
  "chat.placeholder": "लिखिए या माइक दबाकर बोलिए…",
  "chat.send": "भेजें",
  "chat.activity": "एजेंट गतिविधि",
  "chat.you": "आप",
  "chat.setu": "SETU",
  "schemes.title": "आपके लिए योजनाएँ",
  "schemes.eligible": "पात्र",
  "schemes.check": "और जानकारी चाहिए",
  "schemes.notEligible": "पात्र नहीं",
  "schemes.apply": "आवेदन कैसे करें",
  "schemes.source": "स्रोत",
  "complaints.title": "आपकी शिकायतें",
  "complaints.empty": "अभी कोई शिकायत नहीं। बताइए क्या समस्या है, मैं दर्ज कर दूँगा।",
  "complaints.track": "शिकायत ट्रैक करें",
  "complaints.trackingId": "ट्रैकिंग आईडी",
  "complaints.status": "स्थिति",
  "profile.title": "आपकी प्रोफ़ाइल",
  "profile.hint": "इससे SETU आपके लिए सही योजनाएँ ढूँढता है। आप इसे बोलकर भी भर सकते हैं।",
  "profile.age": "उम्र",
  "profile.gender": "लिंग",
  "profile.income": "वार्षिक आय (₹)",
  "profile.occupation": "व्यवसाय",
  "profile.state": "राज्य",
  "profile.category": "श्रेणी",
  "profile.save": "प्रोफ़ाइल सहेजें",
  "common.repeat": "दोहराएँ",
  "common.stop": "रुकें",
  "common.help": "मदद",
  "common.readAloud": "यह पेज पढ़कर सुनाएँ",
  "voice.micDenied": "आपको सुनने के लिए माइक चाहिए। आप लिखकर भी पूछ सकते हैं।",
  "voice.networkError": "कुछ गड़बड़ हुई। कृपया फिर से कोशिश करें।",
};

// Marathi / Tamil / Bengali / Telugu inherit English for any missing key.
const mr: Dict = {
  "app.tagline": "बोला. बाकीचं SETU करेल.",
  "home.ask": "सरकारी मदतीबद्दल काहीही विचारा",
  "home.idle": "बोलण्यासाठी दाबा",
  "home.example.complaint": "माझ्या भागात पाणी येत नाही",
  "nav.schemes": "योजना",
  "nav.complaints": "तक्रारी",
};

const ta: Dict = {
  "app.tagline": "பேசுங்கள். மற்றதை SETU செய்யும்.",
  "home.ask": "அரசு உதவி பற்றி எதையும் கேளுங்கள்",
  "home.idle": "பேச தட்டவும்",
  "nav.schemes": "திட்டங்கள்",
  "nav.complaints": "புகார்கள்",
};

const bn: Dict = {
  "app.tagline": "বলুন। বাকিটা SETU করবে।",
  "home.ask": "সরকারি সাহায্য সম্পর্কে যা খুশি জিজ্ঞাসা করুন",
  "home.idle": "বলতে ট্যাপ করুন",
  "nav.schemes": "প্রকল্প",
  "nav.complaints": "অভিযোগ",
};

const te: Dict = {
  "app.tagline": "మాట్లాడండి. మిగతాది SETU చూసుకుంటుంది.",
  "home.ask": "ప్రభుత్వ సహాయం గురించి ఏదైనా అడగండి",
  "home.idle": "మాట్లాడటానికి నొక్కండి",
  "nav.schemes": "పథకాలు",
  "nav.complaints": "ఫిర్యాదులు",
};

const DICTS: Record<LangCode, Dict> = { en, hi, mr, ta, bn, te };

export function t(lang: LangCode, key: string): string {
  return DICTS[lang]?.[key] ?? en[key] ?? key;
}

export function isLangCode(v: string): v is LangCode {
  return LANGUAGES.some((l) => l.code === v);
}
