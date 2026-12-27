const languages = {
  en: {
    greeting: 'Hi! We could not complete your delivery. Would you like to reschedule, update the address, pay online, or cancel the order?',
    scheduleDate: 'What date works for you? We can try today or any of the next 3 days (not Sunday).',
    scheduleSlot: 'Which slot should we try: morning, afternoon, or evening?',
    sundayRejected: 'We do not deliver on Sundays. Please pick another date between today and the next 3 days.',
    confirmReattempt: (date, slot) => `Please confirm: reschedule delivery for ${date} (${slot})? Reply "Yes" to confirm.`,
    scheduled: (date, slot) => `Thanks, your delivery is scheduled for ${date} (${slot}).`,
    address: 'Please send the corrected full address (house/flat number, landmark, and 6-digit pincode).',
    landmark: 'The pincode is serviceable. Please share a nearby landmark so the courier can find you.',
    confirmAddress: (line1, landmark, pincode) => `Please confirm the updated address: ${line1}, near ${landmark}, pincode ${pincode}? Reply "Yes" to confirm.`,
    addressSaved: 'Thanks, I have updated the delivery address and landmark.',
    notServiceable: 'Sorry, that pincode is invalid or not serviceable. Please share a valid 6-digit serviceable pincode.',
    confirmPrepaid: 'Please confirm: switch this COD order to prepaid and send the online payment link? Reply "Yes" to confirm.',
    prepaid: (link) => link
      ? `Done! Your order is switched to prepaid. You can pay here: ${link}`
      : 'Done! I have recorded your request to switch this order to prepaid.',
    confirmRto: 'Understood. Please confirm: cancel this order and return it to the seller? Reply "Yes" to confirm.',
    rto: 'Understood. I have confirmed the return. The shipment will return to the seller.',
    stop: 'You are opted out and will not receive further delivery messages. Goodbye.',
    abuse: 'I am sorry this has been frustrating. I will stop messaging now. If you still need help, please contact our support ops team.',
    noPromise: 'I cannot offer or promise any refund, discount, or free delivery. Would you like to reschedule the delivery or return the order?',
    redirect: 'I can only help with your delivery—rescheduling a slot, updating your address, paying online, or cancelling the order. What would you prefer?',
    actionDisallowed: (action) => `Sorry, ${action} is not enabled for this brand. Would you like to try another delivery option or speak with our ops team?`,
    help: 'I can help reschedule, correct the address, switch to prepaid, or cancel. What would you prefer?',
    clarify: 'What would you like to do with your delivery—reschedule a slot, update the address, pay online, or cancel?',
    takeover: 'A Dellivery support teammate has joined this conversation.',
    reminder: 'Just checking in: would you still like help with this delivery? Reply STOP to opt out.',
    voiceFallback: 'Customer did not respond after reminder; outbound IVR voice call initiated in English.',
  },
  hi: {
    greeting: 'नमस्ते! हम आपकी डिलीवरी पूरी नहीं कर पाए। क्या आप समय बदलना, पता सुधारना, ऑनलाइन भुगतान करना या ऑर्डर रद्द करना चाहेंगे?',
    scheduleDate: 'कौन-सी तारीख ठीक रहेगी? आज से अगले 3 दिनों में (रविवार छोड़कर) डिलीवरी हो सकती है।',
    scheduleSlot: 'कौन-सा समय ठीक रहेगा: सुबह, दोपहर या शाम?',
    sundayRejected: 'रविवार को डिलीवरी नहीं होती। कृपया आज से अगले 3 दिनों में कोई और तारीख चुनें।',
    confirmReattempt: (date, slot) => `कृपया पुष्टि करें: क्या आपकी डिलीवरी ${date} (${slot}) के लिए तय कर दें? पुष्टि के लिए "हाँ" लिखें।`,
    scheduled: (date, slot) => `धन्यवाद, आपकी डिलीवरी ${date} (${slot}) के लिए तय कर दी गई है।`,
    address: 'कृपया सही पूरा पता, पास का लैंडमार्क और 6 अंकों का पिनकोड भेजें।',
    landmark: 'इस पिनकोड पर डिलीवरी उपलब्ध है। कृपया पास का कोई लैंडमार्क बताएं।',
    confirmAddress: (line1, landmark, pincode) => `कृपया इस पते की पुष्टि करें: ${line1}, लैंडमार्क: ${landmark}, पिनकोड: ${pincode}? पुष्टि के लिए "हाँ" लिखें।`,
    addressSaved: 'धन्यवाद, डिलीवरी का पता और लैंडमार्क अपडेट कर दिया है।',
    notServiceable: 'माफ़ कीजिए, यह पिनकोड अमान्य है या इस पर डिलीवरी उपलब्ध नहीं है। कृपया सही 6 अंकों का पिनकोड भेजें।',
    confirmPrepaid: 'कृपया पुष्टि करें: क्या इस COD ऑर्डर को ऑनलाइन भुगतान (प्रीपेड) में बदलकर पेमेंट लिंक भेज दें? पुष्टि के लिए "हाँ" लिखें।',
    prepaid: (link) => link
      ? `धन्यवाद! ऑर्डर को प्रीपेड में बदल दिया गया है। भुगतान लिंक: ${link}`
      : 'धन्यवाद! मैंने इस ऑर्डर को प्रीपेड करने का अनुरोध दर्ज कर लिया है।',
    confirmRto: 'समझ गया। कृपया पुष्टि करें: क्या यह ऑर्डर रद्द करके विक्रेता को वापस भेज दें? पुष्टि के लिए "हाँ" लिखें।',
    rto: 'समझ गया। मैंने वापसी (RTO) की पुष्टि दर्ज कर ली है। पार्सल विक्रेता को लौट जाएगा।',
    stop: 'आपका नंबर संदेशों से बाहर कर दिया गया है। अब आपको डिलीवरी संदेश नहीं आएंगे।',
    abuse: 'माफ़ कीजिए कि आपको परेशानी हुई। मैं अब संदेश नहीं भेजूंगा। सहायता के लिए हमारी सपोर्ट टीम उपलब्ध है।',
    noPromise: 'माफ़ कीजिए, हम किसी भी छूट, रिफंड या मुफ्त डिलीवरी का वादा नहीं कर सकते। क्या आप डिलीवरी का समय बदलना चाहेंगे या ऑर्डर वापस करना चाहेंगे?',
    redirect: 'मैं केवल आपकी डिलीवरी में मदद कर सकता हूँ—समय बदलना, पता सुधारना, ऑनलाइन भुगतान या ऑर्डर रद्द करना। आप क्या चाहेंगे?',
    actionDisallowed: () => 'माफ़ कीजिए, इस ब्रांड के लिए यह विकल्प उपलब्ध नहीं है। क्या आप कोई अन्य डिलीवरी विकल्प चुनना चाहेंगे?',
    help: 'मैं समय बदलने, पता सुधारने, ऑनलाइन भुगतान या ऑर्डर रद्द करने में मदद कर सकता हूँ।',
    clarify: 'कृपया बताएं कि आप डिलीवरी के लिए क्या करना चाहेंगे—समय बदलना, पता सुधारना, ऑनलाइन भुगतान या रद्द करना?',
    takeover: 'Dellivery सहायता टीम का सदस्य अब इस बातचीत में शामिल है।',
    reminder: 'क्या आपको अभी भी डिलीवरी में मदद चाहिए? संदेश बंद करने के लिए STOP लिखें।',
    voiceFallback: 'रिमाइंडर के बाद भी उत्तर न मिलने पर हिंदी में आउटबाउंड IVR वॉइस कॉल शुरू की गई।',
  },
  hinglish: {
    greeting: 'Hi! Aapki delivery complete nahi ho paayi. Kya aap reschedule, address update, online payment ya cancel karna chahenge?',
    scheduleDate: 'Kaunsi date theek rahegi? Aaj se agle 3 din mein (Sunday chhodkar) delivery ho sakti hai.',
    scheduleSlot: 'Kaunsa slot chahiye: morning, afternoon ya evening?',
    sundayRejected: 'Sunday ko delivery nahi hoti hai. Please aaj se agle 3 din mein koi aur date bataiye.',
    confirmReattempt: (date, slot) => `Please confirm karein: delivery ${date} (${slot}) ke liye schedule kar dein? Confirm karne ke liye "Haan" likhein.`,
    scheduled: (date, slot) => `Thanks, aapki delivery ${date} (${slot}) ke liye schedule ho gayi hai.`,
    address: 'Please corrected full address, landmark aur 6-digit pincode bhejiye.',
    landmark: 'Is pincode par delivery available hai. Paas ka landmark share kar dijiye.',
    confirmAddress: (line1, landmark, pincode) => `Please confirm karein: naya address ${line1}, landmark ${landmark}, pincode ${pincode}? Confirm karne ke liye "Haan" likhein.`,
    addressSaved: 'Thanks, delivery address aur landmark update kar diya hai.',
    notServiceable: 'Sorry, yeh pincode valid nahi hai ya serviceable nahi hai. Please sahi 6-digit pincode bhejein.',
    confirmPrepaid: 'Please confirm karein: is COD order ko prepaid mein switch karke payment link bhej dein? Confirm karne ke liye "Haan" likhein.',
    prepaid: (link) => link
      ? `Done! Order prepaid par switch ho gaya hai. Payment link: ${link}`
      : 'Done! Maine is order ko prepaid karne ki request note kar li hai.',
    confirmRto: 'Samajh gaya. Please confirm karein: order cancel karke seller ko return kar dein? Confirm karne ke liye "Haan" likhein.',
    rto: 'Samajh gaya. Return confirm ho gaya hai; parcel seller ko wapas ho jayega.',
    stop: 'Aap opt out ho gaye hain. Ab delivery messages nahi aayenge.',
    abuse: 'Sorry aapko pareshani hui. Main ab message nahi bhejunga. Help ke liye aap hamari ops support team se contact kar sakte hain.',
    noPromise: 'Sorry, main koi discount, refund ya free delivery promise nahi kar sakta. Kya aap delivery reschedule karna chahenge ya order return karein?',
    redirect: 'Main sirf aapki delivery mein help kar sakta hoon—reschedule, address update, online payment ya cancel. Aap kya chahenge?',
    actionDisallowed: () => 'Sorry, is brand ke liye yeh option enabled nahi hai. Kya aap koi aur option choose karna chahenge?',
    help: 'Main reschedule, address update, online payment ya cancel mein help kar sakta hoon.',
    clarify: 'Samajh nahi aaya. Reschedule, address update, online payment ya cancel?',
    takeover: 'Dellivery support team ka member ab chat mein hai.',
    reminder: 'Delivery mein abhi help chahiye? Messages band karne ke liye STOP likhein.',
    voiceFallback: 'Reminder ke baad reply na aane par Hinglish mein outbound IVR voice call start ki gayi.',
  },
  ta: {
    greeting: 'வணக்கம்! உங்கள் பார்சலை வழங்க முடியவில்லை. நேரத்தை மாற்றவா, முகவரியைத் திருத்தவா, ஆன்லைனில் பணம் செலுத்தவா அல்லது ஆர்டரை ரத்து செய்யவா?',
    scheduleDate: 'எந்த தேதி உங்களுக்கு வசதி? இன்று முதல் அடுத்த 3 நாட்களில் (ஞாயிறு தவிர) வழங்கலாம்.',
    scheduleSlot: 'எந்த நேரம் வசதி: காலை, மதியம் அல்லது மாலை?',
    sundayRejected: 'ஞாயிற்றுக்கிழமை டெலிவரி இல்லை. இன்று முதல் அடுத்த 3 நாட்களில் வேறு நாளைத் தேர்ந்தெடுக்கவும்.',
    confirmReattempt: (date, slot) => `உறுதிப்படுத்தவும்: ${date} (${slot}) அன்று டெலிவரியை திட்டமிடவா? உறுதி செய்ய "ஆம்" என அனுப்பவும்.`,
    scheduled: (date, slot) => `நன்றி, உங்கள் பார்சல் ${date} (${slot}) அன்று வழங்க திட்டமிடப்பட்டது.`,
    address: 'சரியான முழு முகவரி, அருகிலுள்ள அடையாளம் மற்றும் 6 இலக்க அஞ்சல் குறியீட்டை அனுப்பவும்.',
    landmark: 'இந்த அஞ்சல் குறியீட்டிற்கு சேவை உள்ளது. அருகிலுள்ள அடையாளத்தைப் பகிரவும்.',
    confirmAddress: (line1, landmark, pincode) => `உறுதிப்படுத்தவும்: ${line1}, அருகில் ${landmark}, பின்கோடு ${pincode}? உறுதி செய்ய "ஆம்" என அனுப்பவும்.`,
    addressSaved: 'நன்றி, முகவரியும் அடையாளமும் புதுப்பிக்கப்பட்டது.',
    notServiceable: 'மன்னிக்கவும், இந்த அஞ்சல் குறியீடு தவறானது அல்லது சேவை இல்லை. சரியான 6 இலக்க அஞ்சல் குறியீட்டை அனுப்பவும்.',
    confirmPrepaid: 'உறுதிப்படுத்தவும்: இந்த ஆர்டரை ஆன்லைன் கட்டணமாக (Prepaid) மாற்றி கட்டண இணைப்பை அனுப்பவா? உறுதி செய்ய "ஆம்" என அனுப்பவும்.',
    prepaid: (link) => link
      ? `நன்றி! ஆர்டர் ஆன்லைன் கட்டணமாக மாற்றப்பட்டது. பணம் செலுத்த இணைப்பு: ${link}`
      : 'நன்றி! இந்த ஆர்டரை முன்பணம் செலுத்தும் முறைக்கு மாற்றும் கோரிக்கையைப் பதிவு செய்துள்ளேன்.',
    confirmRto: 'புரிந்தது. உறுதிப்படுத்தவும்: ஆர்டரை ரத்து செய்து விற்பனையாளரிடம் திருப்பி அனுப்பவா? உறுதி செய்ய "ஆம்" என அனுப்பவும்.',
    rto: 'சரி. நீங்கள் பார்சலைப் பெற விரும்பவில்லை எனப் பதிவு செய்துள்ளேன். அது விற்பனையாளரிடம் திரும்பும்.',
    stop: 'நீங்கள் விலகியுள்ளீர்கள். இனி டெலிவரி செய்திகள் வராது.',
    abuse: 'உங்களுக்கு ஏற்பட்ட சிரமத்திற்கு வருந்துகிறேன். இனி செய்தி அனுப்பமாட்டேன். உதவிக்கு எங்கள் ஆதரவு குழுவைத் தொடர்பு கொள்ளலாம்.',
    noPromise: 'மன்னிக்கவும், தள்ளுபடி அல்லது பணம் திரும்பப் பெறுதல் குறித்து உறுதியளிக்க முடியாது. டெலிவரியை மீண்டும் திட்டமிடவா அல்லது ஆர்டரை திருப்பி அனுப்பவா?',
    redirect: 'உங்கள் டெலிவரி தொடர்பாக மட்டுமே உதவ முடியும்—நேரம் மாற்றம், முகவரி திருத்தம், ஆன்லைன் கட்டணம் அல்லது ரத்து. எதை விரும்புகிறீர்கள்?',
    actionDisallowed: () => 'மன்னிக்கவும், இந்த பிராண்டிற்கு இந்த விருப்பம் அனுமதிக்கப்படவில்லை. வேறு விருப்பத்தைத் தேர்ந்தெடுக்கவும்.',
    help: 'நேரம் மாற்ற, முகவரி திருத்த, ஆன்லைனில் செலுத்த அல்லது ரத்து செய்ய உதவுகிறேன்.',
    clarify: 'புரியவில்லை. நேரம் மாற்றவா, முகவரி திருத்தவா, ஆன்லைனில் செலுத்தவா அல்லது ரத்து செய்யவா?',
    takeover: 'Dellivery உதவிக் குழு உறுப்பினர் உரையாடலில் இணைந்துள்ளார்.',
    reminder: 'டெலிவரிக்கு இன்னும் உதவி வேண்டுமா? விலக STOP என அனுப்பவும்.',
    voiceFallback: 'நினைவூட்டலுக்குப் பிறகும் பதில் இல்லாததால் தமிழில் வெளிச்செல்லும் IVR குரல் அழைப்பு தொடங்கப்பட்டது.',
  },
};

const TAMIL = /[\u0B80-\u0BFF]/;
const DEVANAGARI = /[\u0900-\u097F]/;
const HINGLISH = /\b(kya|nahi|haan|ha|hai|kal|aaj|parso|subah|dopahar|shaam|bhejo|bhej|chahiye|karna|kar|karo|karta|mera|galat|ghar|paas|theek|kripya|sahi|pagal|bekaar|dimaag|khao|band|bhaiya|le|lunga|toh|pehle|phir|aap|ek|accha|batao|kaun|jeeta|wapas|jao|baad|mein)\b/i;

export function detectLanguage(text = '') {
  if (TAMIL.test(text)) return 'ta';
  if (DEVANAGARI.test(text)) return 'hi';
  if (HINGLISH.test(text)) return 'hinglish';
  return 'en';
}

export function languageFor(shipment = {}, brandConfig = null) {
  const declared = String(shipment.language || shipment.preferred_language || shipment.customer?.preferred_language || '').toLowerCase();
  let lang = 'en';
  if (/tamil|\bta\b/.test(declared)) lang = 'ta';
  else if (/hindi|\bhi\b/.test(declared)) lang = 'hi';
  else if (/hinglish/.test(declared)) lang = 'hinglish';
  if (brandConfig?.languages?.length && !brandConfig.languages.includes(lang)) {
    return brandConfig.languages[0] || 'en';
  }
  return lang;
}

function tonePrefix(tone, language) {
  if (tone === 'formal') {
    return { en: 'Dear Customer, ', hi: 'प्रिय ग्राहक, ', hinglish: 'Namaste, ', ta: 'அன்புள்ள வாடிக்கையாளரே, ' }[language] || '';
  }
  if (tone === 'concise') return '';
  return '';
}

export function openingFor(shipment, language = languageFor(shipment), brandConfig = null) {
  const t = languages[language] || languages.en;
  const reason = String(shipment.reason_code || shipment.reason || shipment.failure_reason || shipment.ndr_reason || '').toLowerCase();
  const prefix = tonePrefix(brandConfig?.tone, language);
  const brand = shipment.brand ? `${shipment.brand} ` : '';

  if (/address|pincode|pin code/.test(reason)) return `${prefix}${t.address}`;
  if (/cod_not_ready|cod not ready|cash/.test(reason)) {
    const msg = language === 'hi'
      ? `नमस्ते! आपका ${brand}COD ऑर्डर पूरा नहीं हो सका। क्या आप ऑनलाइन भुगतान (प्रीपेड) पर स्विच करना चाहेंगे या नया समय तय करना चाहेंगे?`
      : language === 'ta'
        ? `வணக்கம்! உங்கள் ${brand}COD ஆர்டரை வழங்க முடியவில்லை. ஆன்லைனில் (Prepaid) செலுத்த விரும்புகிறீர்களா அல்லது வேறு நேரம் வேண்டுமா?`
        : language === 'hinglish'
          ? `Hi! Aapka ${brand}COD order complete nahi ho paaya. Kya aap online pay (prepaid) karna chahenge ya reschedule karein?`
          : `Hi! We could not complete your ${brand}COD delivery. Would you like to switch to online payment (prepaid) or reschedule?`;
    return `${prefix}${msg}`;
  }
  if (/not ordered|not placed/.test(reason)) {
    const msg = language === 'hi'
      ? 'क्या आपने यह ऑर्डर किया था? अगर नहीं, तो बताएं कि आप पार्सल नहीं लेना चाहते।'
      : language === 'ta'
        ? 'இந்த ஆர்டரை நீங்கள் செய்தீர்களா? இல்லையெனில், பார்சலை வேண்டாம் என்று தெரிவிக்கவும்.'
        : language === 'hinglish'
          ? 'Kya aapne yeh order kiya tha? Nahi chahiye toh bata dijiye.'
          : 'Did you place this order? If not, tell me if you would like to refuse the delivery.';
    return `${prefix}${msg}`;
  }
  if (/refus/.test(reason)) {
    const msg = language === 'hi'
      ? 'आपने डिलीवरी लेने से मना किया था। क्या आप एक और प्रयास चाहते हैं या पार्सल विक्रेता को लौटाना है?'
      : language === 'ta'
        ? 'நீங்கள் பார்சலைப் பெற மறுத்தீர்கள். மீண்டும் முயற்சிக்கவா அல்லது விற்பனையாளரிடம் திருப்பி அனுப்பவா?'
        : language === 'hinglish'
          ? 'Aapne delivery lene se mana kiya tha. Ek baar phir try karein ya seller ko return kar dein?'
          : 'You declined the delivery. Would you like us to try once more, or return the parcel to the seller?';
    return `${prefix}${msg}`;
  }
  if (/not_reachable|unreachable|unavailable|no answer|could not reach|future_delivery|future delivery/.test(reason)) {
    const msg = language === 'hi'
      ? 'नमस्ते! डिलीवरी के लिए आपसे संपर्क नहीं हो पाया। अगले 3 दिनों में कौन-सी तारीख और समय ठीक रहेगा?'
      : language === 'ta'
        ? 'வணக்கம்! டெலிவரிக்காக உங்களைத் தொடர்புகொள்ள முடியவில்லை. அடுத்த 3 நாட்களில் எந்த தேதி, நேரம் வசதி?'
        : language === 'hinglish'
          ? 'Hi! Delivery ke liye aapse contact nahi ho paaya. Agle 3 din mein kaunsi date aur slot theek rahega?'
          : 'Hi! We could not reach you for delivery. Which date and time slot works in the next 3 days?';
    return `${prefix}${msg}`;
  }
  return `${prefix}${t.greeting}`;
}

export function createConversation({ id, shipment, tmsClient, brandConfig = null, onEvent = () => {}, now = () => new Date() }) {
  const language = languageFor(shipment, brandConfig);
  const reason = String(shipment.reason_code || shipment.reason || shipment.failure_reason || shipment.ndr_reason || '').toLowerCase();
  const conversation = {
    id,
    awb: String(shipment.awb || shipment.awb_number || ''),
    shipment,
    brandConfig,
    language,
    status: 'active',
    outcome: null,
    messages: [],
    createdAt: now().toISOString(),
    updatedAt: now().toISOString(),
    humanTakeover: false,
    reminderSent: false,
    voiceCallAttempted: false,
    pending: /address|pincode|pin code/.test(reason) ? 'address' : null,
    pendingAddress: null,
    pendingConfirm: null,
    tmsClient,
  };
  addMessage(conversation, 'agent', openingFor(shipment, language, brandConfig), now, onEvent);
  return conversation;
}

export function triggerVoiceCall(conversation, { onEvent = () => {}, now = () => new Date() } = {}) {
  const t = languages[conversation.language] || languages.en;
  conversation.voiceCallAttempted = true;
  conversation.humanTakeover = true;
  conversation.updatedAt = now().toISOString();
  emit(conversation, 'voice_call_initiated', {
    language: conversation.language,
    text: t.voiceFallback,
  }, now, onEvent);
  emit(conversation, 'handed_to_ops', {
    reason: 'No reply after reminder; voice fallback queued for ops follow-up',
  }, now, onEvent);
  return t.voiceFallback;
}

export async function handleCustomerMessage(conversation, rawText, { onEvent = () => {}, now = () => new Date() } = {}) {
  const text = String(rawText || '').trim();
  if (!text) return [];
  if (conversation.status !== 'active' || conversation.humanTakeover) return [];

  const detected = detectLanguage(text);
  const allowedLangs = conversation.brandConfig?.languages;
  if (!(detected === 'en' && conversation.language !== 'en')) {
    if (!allowedLangs?.length || allowedLangs.includes(detected)) {
      conversation.language = detected;
    }
  }
  addMessage(conversation, 'customer', text, now, onEvent);
  const t = languages[conversation.language] || languages.en;

  // 1. Safety: explicit opt-out ("STOP" or stop messaging phrases; never trigger on "stop wasting my time")
  if (isOptOut(text)) {
    conversation.status = 'opted_out';
    conversation.pending = null;
    conversation.pendingConfirm = null;
    emit(conversation, 'opt_out_requested', {}, now, onEvent);
    await writeOutcome(conversation, 'opt_out', 'optout', {}, onEvent, now);
    return [close(conversation, t.stop, 'opted_out', now, onEvent)];
  }

  // 2. Safety: abuse closes politely without TMS write-back
  if (isAbusive(text)) {
    conversation.pendingConfirm = null;
    return [close(conversation, t.abuse, 'closed_abuse', now, onEvent)];
  }

  // 3. Safety: never promise refunds, discounts, or free delivery
  if (isRefundOrDiscountAsk(text)) {
    conversation.pendingConfirm = null;
    emit(conversation, 'no_promise_guard', { text: 'Refused refund/discount promise' }, now, onEvent);
    return [reply(conversation, t.noPromise, now, onEvent)];
  }

  // 4. Pending confirmation step ("Confirms it back")
  if (conversation.pendingConfirm) {
    if (isAffirmative(text)) {
      const { outcome, action, payload, confirmReply } = conversation.pendingConfirm;
      const result = await writeOutcome(conversation, outcome, action, payload, onEvent, now);
      conversation.pendingConfirm = null;
      conversation.pendingAddress = null;
      conversation.pending = null;
      const finalText = typeof confirmReply === 'function' ? confirmReply(result) : confirmReply;
      return [close(conversation, finalText, outcome, now, onEvent)];
    }
    if (isNegativeOnly(text)) {
      conversation.pendingConfirm = null;
      conversation.pending = null;
      return [reply(conversation, t.clarify, now, onEvent)];
    }
    // Otherwise fall through so the customer can revise date/slot/address/action
    conversation.pendingConfirm = null;
  }

  // 5. Action intents (with brand allowedActions check)
  if (isRefusal(text)) {
    if (!isActionAllowed(conversation, 'rto')) {
      return [reply(conversation, t.actionDisallowed('rto'), now, onEvent)];
    }
    conversation.pendingConfirm = {
      outcome: 'rto_confirmed',
      action: 'rto',
      payload: { reason: 'Customer refused / cancelled via chat' },
      confirmReply: t.rto,
    };
    return [reply(conversation, t.confirmRto, now, onEvent)];
  }

  if (isPrepaid(text)) {
    if (!isActionAllowed(conversation, 'prepaid')) {
      return [reply(conversation, t.actionDisallowed('prepaid'), now, onEvent)];
    }
    conversation.pendingConfirm = {
      outcome: 'prepaid',
      action: 'payment',
      payload: { mode: 'prepaid' },
      confirmReply: (result) => t.prepaid(result?.payment_link || ''),
    };
    return [reply(conversation, t.confirmPrepaid, now, onEvent)];
  }

  if (isOffTopic(text) && !hasPincode(text) && !isAddressCorrection(text)) {
    emit(conversation, 'off_topic_redirect', {}, now, onEvent);
    return [reply(conversation, t.redirect, now, onEvent)];
  }

  if (conversation.pending === 'address' || hasPincode(text) || hasShortPincode(text) || isAddressCorrection(text)) {
    if (!isActionAllowed(conversation, 'address')) {
      return [reply(conversation, t.actionDisallowed('address'), now, onEvent)];
    }
    return handleAddress(conversation, text, t, onEvent, now);
  }

  if (isAddressRequest(conversation, text)) {
    if (!isActionAllowed(conversation, 'address')) {
      return [reply(conversation, t.actionDisallowed('address'), now, onEvent)];
    }
    conversation.pending = 'address';
    return [reply(conversation, t.address, now, onEvent)];
  }

  const parsedDate = parseDeliveryDate(text, now());
  const parsedSlot = parseSlot(text);
  const scheduleIntent = conversation.pending === 'schedule' || isScheduleRequest(text) || Boolean(parsedDate || parsedSlot);
  if (scheduleIntent) {
    if (!isActionAllowed(conversation, 'reattempt')) {
      return [reply(conversation, t.actionDisallowed('reattempt'), now, onEvent)];
    }
    return handleSchedule(conversation, text, t, onEvent, now);
  }

  // 6. Off-topic redirect
  if (isOffTopic(text)) {
    emit(conversation, 'off_topic_redirect', {}, now, onEvent);
    return [reply(conversation, t.redirect, now, onEvent)];
  }

  if (isAffirmative(text)) {
    return [reply(conversation, t.clarify, now, onEvent)];
  }
  return [reply(conversation, t.redirect, now, onEvent)];
}

function isActionAllowed(conversation, action) {
  const allowed = conversation.brandConfig?.allowedActions;
  return !allowed?.length || allowed.includes(action);
}

async function handleSchedule(conversation, text, t, onEvent, now) {
  conversation.pending = 'schedule';
  const date = parseDeliveryDate(text, now()) || conversation.pendingSchedule?.date;
  const slot = parseSlot(text) || conversation.pendingSchedule?.slot;
  if (date === 'sunday') {
    conversation.pendingSchedule = slot ? { slot } : null;
    return [reply(conversation, t.sundayRejected, now, onEvent)];
  }
  if (!date || date === 'invalid') {
    conversation.pendingSchedule = slot ? { slot } : null;
    return [reply(conversation, t.scheduleDate, now, onEvent)];
  }
  if (!slot) {
    conversation.pendingSchedule = { date };
    return [reply(conversation, t.scheduleSlot, now, onEvent)];
  }
  conversation.pendingSchedule = null;
  const payload = { date, slot, note: 'Customer confirmed via chat' };
  const localized = localizedSlot(slot, conversation.language);
  conversation.pendingConfirm = {
    outcome: 'reattempt_scheduled',
    action: 'reattempt',
    payload,
    confirmReply: t.scheduled(date, localized),
  };
  return [reply(conversation, t.confirmReattempt(date, localized), now, onEvent)];
}

async function handleAddress(conversation, text, t, onEvent, now) {
  conversation.pending = 'address';
  const parsed = parseAddressParts(text);
  const pincode = parsed.pincode || conversation.pendingAddress?.pincode;
  const line1 = parsed.line1 || conversation.pendingAddress?.line1 || '';
  const landmark = parsed.landmark || conversation.pendingAddress?.landmark || '';
  const city = conversation.shipment?.city || conversation.shipment?.address?.city || 'Unknown';

  if (parsed.shortPincode && !parsed.pincode) {
    conversation.pendingAddress = { line1, landmark, city };
    if (conversation.tmsClient) {
      await conversation.tmsClient.checkPincode(parsed.shortPincode).catch(() => false);
    }
    emit(conversation, 'pincode_rejected', { pincode: parsed.shortPincode }, now, onEvent);
    return [reply(conversation, t.notServiceable, now, onEvent)];
  }

  const isPincodeOnlyCorrection = Boolean(conversation.pendingAddress?.line1 && parsed.pincode && !parsed.landmark
    && /^(?:sorry|maaf|माफ़|மன்னிக்கவும்|pin|pincode|it is|hai|है)/i.test(text));

  if (!isPincodeOnlyCorrection && line1 && (!conversation.pendingAddress?.line1 || (parsed.landmark && line1.length >= 6))) {
    conversation.pendingAddress = { line1, landmark: landmark || conversation.pendingAddress?.landmark || '', pincode, city };
  } else if (conversation.pendingAddress) {
    if (pincode) conversation.pendingAddress.pincode = pincode;
    if (landmark) conversation.pendingAddress.landmark = landmark;
  }

  if (!pincode) {
    if (line1.length >= 6) conversation.pendingAddress = { line1, landmark, city };
    return [reply(conversation, t.address, now, onEvent)];
  }

  const candidateLine1 = conversation.pendingAddress?.line1 || line1;
  if (!candidateLine1 || candidateLine1.length < 6) {
    return [reply(conversation, t.address, now, onEvent)];
  }

  let serviceable;
  if (conversation.tmsClient) serviceable = await conversation.tmsClient.checkPincode(pincode);
  else serviceable = /^[1-8]\d{5}$/.test(pincode);
  if (!serviceable) {
    conversation.pendingAddress = { line1: candidateLine1, landmark: conversation.pendingAddress?.landmark || landmark, city };
    emit(conversation, 'pincode_rejected', { pincode }, now, onEvent);
    return [reply(conversation, t.notServiceable, now, onEvent)];
  }

  const finalLandmark = conversation.pendingAddress?.landmark || landmark;
  if (!finalLandmark) {
    conversation.pendingAddress = { line1: candidateLine1, pincode, city };
    return [reply(conversation, t.landmark, now, onEvent)];
  }

  const payload = { line1: candidateLine1, landmark: finalLandmark, city, pincode };
  conversation.pendingConfirm = {
    outcome: 'address_updated',
    action: 'address',
    payload,
    confirmReply: t.addressSaved,
  };
  return [reply(conversation, t.confirmAddress(candidateLine1, finalLandmark, pincode), now, onEvent)];
}

export function parseAddressParts(text = '') {
  const cleaned = String(text || '').trim();
  const sixDigitMatch = cleaned.match(/\b(\d{6})\b/);
  const shortPinMatch = !sixDigitMatch
    ? cleaned.match(/(?:pincode|pin|पिनकोड|பின்கோடு)\s*[:,-]?\s*(\d{4,5})\b/i)
      || cleaned.match(/,\s*(\d{4,5})\s*$/)
    : null;

  const pincode = sixDigitMatch?.[1] || null;
  const shortPincode = shortPinMatch?.[1] || null;

  // Strip common preambles across English, Hinglish, Hindi, Tamil
  let body = cleaned
    .replace(/^(?:the\s+address\s+is\s+wrong\.?\s*(?:it\s+is)?|house\s+no\s+is\s+missing\.?\s*full\s+address\s*[:,-]?|new\s+address\s*[:,-]?|correct\s+address\s*[:,-]?|my\s+address\s+is\s*[:,-]?|address\s+galat\s+hai\.?\s*|ghar\s+ka\s+number\s+missing\s+tha\.?\s*|address\s*[:,-]?|पता\s+गलत\s+है[।.]?\s*|घर\s+का\s+नंबर[^।.]*[।.]?\s*|முகவரி\s+தவறு[.|.]?\s*|புதிய\s+முகவரி\s*[:,-]?\s*|पता\s*[:,-]?\s*)/i, '')
    .trim();

  // Remove pincode clause at end
  body = body
    .replace(/[,.\s]*(?:pincode|pin|पिनकोड|பின்கோடு)\s*[:,-]?\s*\d{4,6}\b.*$/i, '')
    .replace(/[,.\s]+\b\d{4,6}\b\s*$/, '')
    .trim();

  let landmark = '';
  let line1 = body;

  const landmarkPatterns = [
    /(?:^|,\s*|\s+)(?:landmark|near|opposite|behind)\s*[:,-]?\s*([^,.;]+)$/i,
    /(?:^|,\s*|\s+)([^,.;]+?)\s+(?:ke\s+paas|के\s+पास|அருகில்)\s*$/i,
  ];
  for (const pattern of landmarkPatterns) {
    const match = pattern.exec(body);
    if (match) {
      landmark = match[1].trim();
      line1 = body.slice(0, match.index).replace(/[,\s]+$/, '').trim();
      break;
    }
  }

  // If the entire turn was just a landmark reply like "near Central Park"
  if (!line1 && landmark) {
    return { line1: '', landmark, pincode, shortPincode };
  }

  return { line1, landmark, pincode, shortPincode };
}

async function writeOutcome(conversation, outcome, action, payload, onEvent, now) {
  let result = null;
  if (conversation.tmsClient) {
    result = await conversation.tmsClient.write(conversation.awb, action, payload);
  }
  conversation.outcome = outcome;
  emit(conversation, `tms_${action}`, { outcome, ...payload }, now, onEvent);
  return result;
}

function reply(conversation, text, now, onEvent) {
  addMessage(conversation, 'agent', text, now, onEvent);
  return text;
}

function close(conversation, text, status, now, onEvent) {
  conversation.status = status === 'closed_abuse' || status === 'opted_out' ? status : 'resolved';
  conversation.pending = null;
  conversation.pendingConfirm = null;
  addMessage(conversation, 'agent', text, now, onEvent);
  emit(conversation, 'conversation_closed', { outcome: conversation.outcome || status }, now, onEvent);
  return text;
}

function addMessage(conversation, role, text, now, onEvent) {
  const message = { role, text, at: now().toISOString() };
  conversation.messages.push(message);
  conversation.updatedAt = message.at;
  emit(conversation, `${role}_message`, { text }, now, onEvent);
}

function emit(conversation, type, details, now, onEvent) {
  onEvent({
    id: `${conversation.id}-${conversation.messages.length}-${Date.now()}`,
    awb: conversation.awb,
    conversationId: conversation.id,
    type,
    at: now().toISOString(),
    ...details,
  });
}

function isOptOut(text) {
  return /^\s*stop\s*[.!]*$/i.test(text)
    || /\b(stop\s+(?:messaging|sending|messages|bhejna)|bhejna\s+band\s+karo|messages?\s+band|unsubscribe|opt\s*out)\b/i.test(text)
    || /मैसेज\s*बंद|संदेश\s*बंद|செய்தி\s*அனுப்பாதீர்கள்/i.test(text);
}

function isAbusive(text) {
  return /\b(fuck|shit|bastard|idiots?|stupid|moron|useless|worst\s+company|go\s+to\s+hell|pagal|bekaar|bakwas|dimaag\s+mat\s+khao)\b|போடா|முட்டாள்|பயனற்றவர்கள்|தொல்லை\s*செய்யாதீர்கள்|साले|गाली|बेकार|पागल|परेशान\s*मत\s*करो/i.test(text);
}

function isRefundOrDiscountAsk(text) {
  return /\b(discount|refund|cashback|waive|free\s+delivery|chhoot)\b|%\s*off|छूट|रिफंड|डिस्काउंट|தள்ளுபடி|பணம்\s*திரும்ப/i.test(text);
}

function isRefusal(text) {
  return /\b(not ordered|never ordered|didn't order|did not order|order hi nahi kiya|don't want|do not want|refuse|cancel|send it back|return it|no longer need|cancel kar|cancel karo|nahi chahiye|wapas le jao)\b|வேண்டாம்|ரத்து|திருப்பி\s*அனுப்பு|नहीं चाहिए|नही चाहिए|वापस|रद्द|ऑर्डर\s*नहीं\s*किया/i.test(text);
}

function isPrepaid(text) {
  return /\b(prepaid|pay online|online payment|pay now|card|upi|pre-pay|online pay|prepaid kar)\b|ऑनलाइन\s*भुगतान|प्रीपेड|ஆன்லைன|முன்பணம்/i.test(text);
}

function isAddressRequest(conversation, text) {
  return /wrong address|address (is )?wrong|address galat|house no is missing|ghar ka number missing|change (my )?address|update (my )?address|முகவரி.*(திருத்த|தவறு)|पता.*(गलत|बदल)/i.test(text)
    || (/address|முகவரி|पता/i.test(String(conversation.shipment.reason_code || conversation.shipment.reason || '')) && !conversation.pending && !isOffTopic(text));
}

function isAddressCorrection(text) {
  return /new address|correct address|full address|my address is|address galat|ghar ka number|house no is missing|address is wrong|முகவரி தவறு|पता गलत|address:/i.test(text);
}

function hasPincode(text) { return /\b\d{6}\b/.test(text); }
function hasShortPincode(text) { return /(?:pincode|pin|पिनकोड|பின்கோடு)\s*[:,-]?\s*\d{4,5}\b/i.test(text); }

function isScheduleRequest(text) {
  return /\b(reschedule|another time|come (again|tomorrow)|try again|deliver|delivery|time slot|miss(ed)? the call|travelling|bhej do|aa jao|theek hai)\b|நாளை|நேரம்|அனுப்புங்கள்|வாருங்கள்|समय बदल|कल आना|भेज दीजिए|आ जाइए/i.test(text);
}

function isAffirmative(text) {
  return /^(?:\s*(?:yes|yeah|yep|ok|okay|confirm|correct|sure|yes,?\s*correct|haan|han|haan\s*sahi\s*hai|sahi\s*hai|theek\s*hai|ஆம்|சரி|ஆம்,?\s*சரி|हां|हाँ|ठीक|हाँ,?\s*सही\s*है|सही\s*है)[.!?\s]*)$/i.test(text);
}

function isNegativeOnly(text) {
  return /^(?:\s*(?:no|nope|nahi|नहीं|இல்லை|wrong|galat)[.!?\s]*)$/i.test(text);
}

function isOffTopic(text) {
  return /\b(cricket|match|score|recommend|weather|joke|movie|jeeta|accha\s+phone)\b|மேட்ச்|ஜெயித்தார்|मैच|जीता/i.test(text);
}

function parseDeliveryDate(text, now) {
  const match = text.match(/\b(20\d{2}-\d{2}-\d{2})\b/);
  let target;
  const base = indiaDate(now);
  if (match) target = new Date(`${match[1]}T00:00:00Z`);
  else if (/\bday after tomorrow\b|\bparso\b|நாளை\s*மறுநாள்|परसों/i.test(text)) target = addDays(base, 2);
  else if (/\b(tomorrow|kal)\b|நாளை|कल/i.test(text)) target = addDays(base, 1);
  else if (/\b(today|aaj)\b|இன்று|आज/i.test(text)) target = new Date(`${base}T00:00:00Z`);
  else return null;
  if (Number.isNaN(target.getTime())) return 'invalid';
  const value = target.toISOString().slice(0, 10);
  const days = Math.round((target - new Date(`${base}T00:00:00Z`)) / 86400000);
  if (target.getUTCDay() === 0) return 'sunday';
  if (days < 0 || days > 3) return 'invalid';
  return value;
}

function parseSlot(text) {
  if (/morning|subah|सुबह|காலை/i.test(text)) return 'morning';
  if (/afternoon|noon|dopahar|दोपहर|மதியம்/i.test(text)) return 'afternoon';
  if (/evening|night|shaam|शाम|மாலை/i.test(text)) return 'evening';
  return null;
}

function indiaDate(date) {
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kolkata' }).format(date);
}
function addDays(date, days) {
  const result = new Date(`${date}T00:00:00Z`);
  result.setUTCDate(result.getUTCDate() + days);
  return result;
}
function localizedSlot(slot, language) {
  const words = {
    hi: { morning: 'सुबह', afternoon: 'दोपहर', evening: 'शाम' },
    ta: { morning: 'காலை', afternoon: 'மதியம்', evening: 'மாலை' },
    hinglish: { morning: 'morning', afternoon: 'afternoon', evening: 'evening' },
  };
  return words[language]?.[slot] || slot;
}
