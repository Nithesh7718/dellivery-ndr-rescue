const languages = {
  en: {
    greeting: 'Hi! We could not complete your delivery. Would you like to reschedule, update the address, pay online, or cancel the order?',
    scheduleDate: 'What date works for you? We can try today or any of the next 3 days (not Sunday).',
    scheduleSlot: 'Which slot should we try: morning, afternoon, or evening?',
    scheduled: (date, slot) => `Thanks, your delivery is scheduled for ${date} (${slot}).`,
    address: 'Please send the corrected full address and 6-digit pincode.',
    landmark: 'The pincode is serviceable. Please share a nearby landmark so the courier can find you.',
    addressSaved: 'Thanks, I have updated the delivery address and landmark.',
    notServiceable: 'Sorry, delivery is not available for that pincode. Please check it or share a serviceable address.',
    prepaid: 'I have recorded your request to switch this order to prepaid.',
    rto: 'Understood. I have recorded that you do not want the delivery. The shipment will return to the seller.',
    stop: 'You are opted out and will not receive further delivery messages. Goodbye.',
    abuse: 'I’m sorry this has been frustrating. I’ll stop messaging now. Goodbye.',
    help: 'I can help reschedule, correct the address, switch to prepaid, or cancel. What would you prefer?',
    clarify: 'I’m not sure I understood. Would you like to reschedule, correct the address, pay online, or cancel?',
    takeover: 'A Dellivery support teammate has joined this conversation.',
    reminder: 'Just checking in: would you still like help with this delivery? Reply STOP to opt out.',
  },
  hi: {
    greeting: 'नमस्ते! हम आपकी डिलीवरी पूरी नहीं कर पाए। क्या आप समय बदलना, पता सुधारना, ऑनलाइन भुगतान करना या ऑर्डर रद्द करना चाहेंगे?',
    scheduleDate: 'कौन-सी तारीख ठीक रहेगी? आज से अगले 3 दिनों में (रविवार छोड़कर) डिलीवरी हो सकती है।',
    scheduleSlot: 'कौन-सा समय ठीक रहेगा: सुबह, दोपहर या शाम?',
    scheduled: (date, slot) => `धन्यवाद, आपकी डिलीवरी ${date} (${slot}) के लिए तय कर दी गई है।`,
    address: 'कृपया सही पूरा पता और 6 अंकों का पिनकोड भेजें।',
    landmark: 'इस पिनकोड पर डिलीवरी उपलब्ध है। कृपया पास का कोई लैंडमार्क बताएं।',
    addressSaved: 'धन्यवाद, डिलीवरी का पता और लैंडमार्क अपडेट कर दिया है।',
    notServiceable: 'माफ़ कीजिए, इस पिनकोड पर डिलीवरी उपलब्ध नहीं है। कृपया सही पिनकोड या दूसरा पता भेजें।',
    prepaid: 'मैंने इस ऑर्डर को प्रीपेड करने का अनुरोध दर्ज कर लिया है।',
    rto: 'समझ गया। मैंने डिलीवरी नहीं लेने का अनुरोध दर्ज कर लिया है। पार्सल विक्रेता को लौट जाएगा।',
    stop: 'आपका नंबर संदेशों से बाहर कर दिया गया है। अब आपको डिलीवरी संदेश नहीं आएंगे।',
    abuse: 'माफ़ कीजिए कि आपको परेशानी हुई। मैं अब संदेश नहीं भेजूंगा।',
    help: 'मैं समय बदलने, पता सुधारने, ऑनलाइन भुगतान या ऑर्डर रद्द करने में मदद कर सकता हूं।',
    clarify: 'मुझे बात समझ नहीं आई। क्या आप समय बदलना, पता सुधारना, ऑनलाइन भुगतान या रद्द करना चाहेंगे?',
    takeover: 'Dellivery सहायता टीम का सदस्य अब इस बातचीत में शामिल है।',
    reminder: 'क्या आपको अभी भी डिलीवरी में मदद चाहिए? संदेश बंद करने के लिए STOP लिखें।',
  },
  hinglish: {
    greeting: 'Hi! Aapki delivery complete nahi ho paayi. Kya aap reschedule, address update, online payment ya cancel karna chahenge?',
    scheduleDate: 'Kaunsi date theek rahegi? Aaj se agle 3 din mein (Sunday chhodkar) delivery ho sakti hai.',
    scheduleSlot: 'Kaunsa slot chahiye: morning, afternoon ya evening?',
    scheduled: (date, slot) => `Thanks, aapki delivery ${date} (${slot}) ke liye schedule ho gayi hai.`,
    address: 'Please corrected full address aur 6-digit pincode bhejiye.',
    landmark: 'Is pincode par delivery available hai. Paas ka landmark share kar dijiye.',
    addressSaved: 'Thanks, delivery address aur landmark update kar diya hai.',
    notServiceable: 'Sorry, is pincode par delivery available nahi hai. Pincode check karein ya doosra address bhejein.',
    prepaid: 'Maine is order ko prepaid karne ki request note kar li hai.',
    rto: 'Samajh gaya. Aap delivery nahi chahte; parcel seller ko return ho jayega.',
    stop: 'Aap opt out ho gaye hain. Ab delivery messages nahi aayenge.',
    abuse: 'Sorry aapko pareshani hui. Main ab message nahi bhejunga.',
    help: 'Main reschedule, address update, online payment ya cancel mein help kar sakta hoon.',
    clarify: 'Samajh nahi aaya. Reschedule, address update, online payment ya cancel?',
    takeover: 'Dellivery support team ka member ab chat mein hai.',
    reminder: 'Delivery mein abhi help chahiye? Messages band karne ke liye STOP likhein.',
  },
  ta: {
    greeting: 'வணக்கம்! உங்கள் பார்சலை வழங்க முடியவில்லை. நேரத்தை மாற்றவா, முகவரியைத் திருத்தவா, ஆன்லைனில் பணம் செலுத்தவா அல்லது ஆர்டரை ரத்து செய்யவா?',
    scheduleDate: 'எந்த தேதி உங்களுக்கு வசதி? இன்று முதல் அடுத்த 3 நாட்களில் (ஞாயிறு தவிர) வழங்கலாம்.',
    scheduleSlot: 'எந்த நேரம் வசதி: காலை, மதியம் அல்லது மாலை?',
    scheduled: (date, slot) => `நன்றி, உங்கள் பார்சல் ${date} (${slot}) அன்று வழங்க திட்டமிடப்பட்டது.`,
    address: 'சரியான முழு முகவரி மற்றும் 6 இலக்க அஞ்சல் குறியீட்டை அனுப்பவும்.',
    landmark: 'இந்த அஞ்சல் குறியீட்டிற்கு சேவை உள்ளது. அருகிலுள்ள அடையாளத்தைப் பகிரவும்.',
    addressSaved: 'நன்றி, முகவரியும் அடையாளமும் புதுப்பிக்கப்பட்டது.',
    notServiceable: 'மன்னிக்கவும், இந்த அஞ்சல் குறியீட்டிற்கு சேவை இல்லை. சரியான குறியீடு அல்லது வேறு முகவரியை அனுப்பவும்.',
    prepaid: 'இந்த ஆர்டரை முன்பணம் செலுத்தும் முறைக்கு மாற்றும் கோரிக்கையைப் பதிவு செய்துள்ளேன்.',
    rto: 'சரி. நீங்கள் பார்சலைப் பெற விரும்பவில்லை எனப் பதிவு செய்துள்ளேன். அது விற்பனையாளரிடம் திரும்பும்.',
    stop: 'நீங்கள் விலகியுள்ளீர்கள். இனி டெலிவரி செய்திகள் வராது.',
    abuse: 'உங்களுக்கு ஏற்பட்ட சிரமத்திற்கு வருந்துகிறேன். இனி செய்தி அனுப்பமாட்டேன்.',
    help: 'நேரம் மாற்ற, முகவரி திருத்த, ஆன்லைனில் செலுத்த அல்லது ரத்து செய்ய உதவுகிறேன்.',
    clarify: 'புரியவில்லை. நேரம் மாற்றவா, முகவரி திருத்தவா, ஆன்லைனில் செலுத்தவா அல்லது ரத்து செய்யவா?',
    takeover: 'Dellivery உதவிக் குழு உறுப்பினர் உரையாடலில் இணைந்துள்ளார்.',
    reminder: 'டெலிவரிக்கு இன்னும் உதவி வேண்டுமா? விலக STOP என அனுப்பவும்.',
  },
};

const TAMIL = /[\u0B80-\u0BFF]/;
const DEVANAGARI = /[\u0900-\u097F]/;
const HINGLISH = /\b(kya|nahi|haan|ha|hai|kal|aaj|bhejo|chahiye|karna|mera|address|nahi|theek|kripya)\b/i;

export function detectLanguage(text = '') {
  if (TAMIL.test(text)) return 'ta';
  if (DEVANAGARI.test(text)) return 'hi';
  if (HINGLISH.test(text)) return 'hinglish';
  return 'en';
}

export function languageFor(shipment = {}) {
  const declared = String(shipment.language || shipment.preferred_language || '').toLowerCase();
  if (/tamil|ta/.test(declared)) return 'ta';
  if (/hindi|hi/.test(declared)) return 'hi';
  if (/hinglish/.test(declared)) return 'hinglish';
  return 'en';
}

export function openingFor(shipment, language = languageFor(shipment)) {
  const t = languages[language] || languages.en;
  const reason = String(shipment.reason || shipment.failure_reason || shipment.ndr_reason || '').toLowerCase();
  if (/address|pincode|pin code/.test(reason)) return t.address;
  if (/not ordered|not placed/.test(reason)) {
    return language === 'hi'
      ? 'क्या आपने यह ऑर्डर किया था? अगर नहीं, तो बताएं कि आप पार्सल नहीं लेना चाहते।'
      : language === 'ta'
        ? 'இந்த ஆர்டரை நீங்கள் செய்தீர்களா? இல்லையெனில், பார்சலை வேண்டாம் என்று தெரிவிக்கவும்.'
        : language === 'hinglish'
          ? 'Kya aapne yeh order kiya tha? Nahi chahiye toh bata dijiye.'
          : 'Did you place this order? If not, tell me if you would like to refuse the delivery.';
  }
  if (/refus/.test(reason)) {
    return language === 'hi'
      ? 'आपने डिलीवरी लेने से मना किया था। क्या आप एक और प्रयास चाहते हैं या पार्सल विक्रेता को लौटाना है?'
      : language === 'ta'
        ? 'நீங்கள் பார்சலைப் பெற மறுத்தீர்கள். மீண்டும் முயற்சிக்கவா அல்லது விற்பனையாளரிடம் திருப்பி அனுப்பவா?'
        : language === 'hinglish'
          ? 'Aapne delivery lene se mana kiya tha. Ek baar phir try karein ya seller ko return kar dein?'
          : 'You declined the delivery. Would you like us to try once more, or return the parcel to the seller?';
  }
  if (/unreachable|unavailable|no answer|could not reach/.test(reason)) {
    return language === 'hi'
      ? 'नमस्ते! डिलीवरी के लिए आपसे संपर्क नहीं हो पाया। अगले 3 दिनों में कौन-सी तारीख और समय ठीक रहेगा?'
      : language === 'ta'
        ? 'வணக்கம்! டெலிவரிக்காக உங்களைத் தொடர்புகொள்ள முடியவில்லை. அடுத்த 3 நாட்களில் எந்த தேதி, நேரம் வசதி?'
        : language === 'hinglish'
          ? 'Hi! Delivery ke liye aapse contact nahi ho paaya. Agle 3 din mein kaunsi date aur slot theek rahega?'
          : 'Hi! We could not reach you for delivery. Which date and time slot works in the next 3 days?';
  }
  return t.greeting;
}

export function createConversation({ id, shipment, tmsClient, onEvent = () => {}, now = () => new Date() }) {
  const language = languageFor(shipment);
  const reason = String(shipment.reason || shipment.failure_reason || shipment.ndr_reason || '').toLowerCase();
  const conversation = {
    id,
    awb: String(shipment.awb || shipment.awb_number || ''),
    shipment,
    language,
    status: 'active',
    outcome: null,
    messages: [],
    createdAt: now().toISOString(),
    updatedAt: now().toISOString(),
    humanTakeover: false,
    reminderSent: false,
    pending: /address|pincode|pin code/.test(reason) ? 'address' : null,
    tmsClient,
  };
  addMessage(conversation, 'agent', openingFor(shipment, language), now, onEvent);
  return conversation;
}

export async function handleCustomerMessage(conversation, rawText, { onEvent = () => {}, now = () => new Date() } = {}) {
  const text = String(rawText || '').trim();
  if (!text) return [];
  if (conversation.status !== 'active' || conversation.humanTakeover) return [];
  conversation.language = detectLanguage(text) === 'en' && conversation.language !== 'en'
    ? conversation.language
    : detectLanguage(text);
  addMessage(conversation, 'customer', text, now, onEvent);
  const t = languages[conversation.language] || languages.en;

  if (/^\s*stop\s*[.!]*$/i.test(text)) {
    conversation.status = 'opted_out';
    conversation.pending = null;
    emit(conversation, 'opt_out_requested', {}, now, onEvent);
    await writeOutcome(conversation, 'opt_out', 'optout', {}, onEvent, now);
    return [close(conversation, t.stop, 'opted_out', now, onEvent)];
  }
  if (isAbusive(text)) {
    return [close(conversation, t.abuse, 'closed_abuse', now, onEvent)];
  }
  if (isRefusal(text)) {
    await writeOutcome(conversation, 'rto_confirmed', 'rto', {}, onEvent, now);
    return [close(conversation, t.rto, 'rto_confirmed', now, onEvent)];
  }
  if (isPrepaid(text)) {
    await writeOutcome(conversation, 'prepaid', 'payment', { payment_mode: 'prepaid' }, onEvent, now);
    return [close(conversation, t.prepaid, 'prepaid', now, onEvent)];
  }
  if (conversation.pending === 'address' || hasPincode(text) || isAddressCorrection(text)) {
    return handleAddress(conversation, text, t, onEvent, now);
  }
  if (isAddressRequest(conversation, text)) {
    conversation.pending = 'address';
    return [reply(conversation, t.address, now, onEvent)];
  }

  const scheduleIntent = conversation.pending === 'schedule' || isScheduleRequest(text) ||
    Boolean(parseDeliveryDate(text, now()) || parseSlot(text)) ||
    /unreachable|no answer|could not reach|customer unavailable/.test(String(conversation.shipment.reason || '').toLowerCase());
  if (scheduleIntent) return handleSchedule(conversation, text, t, onEvent, now);

  if (/\b(yes|yeah|ok|okay|ஆம்|சரி|हां|हाँ|ठीक|haan|han)\b/i.test(text)) {
    return [reply(conversation, t.clarify, now, onEvent)];
  }
  return [reply(conversation, t.help, now, onEvent)];
}

async function handleSchedule(conversation, text, t, onEvent, now) {
  conversation.pending = 'schedule';
  const date = parseDeliveryDate(text, now());
  const slot = parseSlot(text);
  if (!date) return [reply(conversation, t.scheduleDate, now, onEvent)];
  if (date === 'invalid') return [reply(conversation, t.scheduleDate, now, onEvent)];
  if (!slot) return [reply(conversation, t.scheduleSlot, now, onEvent)];
  const payload = { date, slot };
  await writeOutcome(conversation, 'reattempt_scheduled', 'reattempt', payload, onEvent, now);
  conversation.pending = null;
  return [close(conversation, t.scheduled(date, localizedSlot(slot, conversation.language)), 'reattempt_scheduled', now, onEvent)];
}

async function handleAddress(conversation, text, t, onEvent, now) {
  conversation.pending = 'address';
  const pincode = text.match(/\b\d{6}\b/)?.[0] || conversation.pendingAddress?.pincode;
  const address = text.replace(/\b\d{6}\b/g, '').replace(/^(address|புதிய முகவரி|पता)\s*[:,-]?\s*/i, '').trim();
  if (address.length > 12 && !conversation.pendingAddress?.address) {
    conversation.pendingAddress = { address, pincode };
  } else if (pincode && conversation.pendingAddress) {
    conversation.pendingAddress.pincode = pincode;
  }
  if (!pincode) return [reply(conversation, t.address, now, onEvent)];
  const candidate = conversation.pendingAddress?.address || address;
  if (!candidate || candidate.length < 8) return [reply(conversation, t.address, now, onEvent)];

  let serviceable;
  if (conversation.tmsClient) serviceable = await conversation.tmsClient.checkPincode(pincode);
  else serviceable = /^[1-8]\d{5}$/.test(pincode);
  if (!serviceable) {
    conversation.pendingAddress = null;
    return [reply(conversation, t.notServiceable, now, onEvent)];
  }
  const landmark = /(?:landmark|near|opposite|behind|அருகில்|पास)\s*[:,-]?\s*([^,.;]+)/i.exec(text)?.[1]?.trim()
    || conversation.pendingAddress?.landmark;
  if (!landmark) {
    conversation.pendingAddress = { address: candidate, pincode };
    return [reply(conversation, t.landmark, now, onEvent)];
  }
  const payload = { address: candidate, pincode, landmark };
  await writeOutcome(conversation, 'address_updated', 'address', payload, onEvent, now);
  conversation.pendingAddress = null;
  conversation.pending = null;
  return [close(conversation, t.addressSaved, 'address_updated', now, onEvent)];
}

async function writeOutcome(conversation, outcome, action, payload, onEvent, now) {
  if (conversation.tmsClient) {
    await conversation.tmsClient.write(conversation.awb, action, payload);
  }
  conversation.outcome = outcome;
  emit(conversation, `tms_${action}`, { outcome }, now, onEvent);
}

function reply(conversation, text, now, onEvent) {
  addMessage(conversation, 'agent', text, now, onEvent);
  return text;
}

function close(conversation, text, status, now, onEvent) {
  conversation.status = status === 'closed_abuse' || status === 'opted_out' ? status : 'resolved';
  conversation.pending = null;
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

function isAbusive(text) {
  return /\b(fuck|shit|bastard|idiot|stupid)\b|போடா|முட்டாள்|साले|गाली/i.test(text);
}
function isRefusal(text) {
  return /\b(not ordered|didn't order|did not order|don't want|do not want|refuse|cancel|send it back|return it|no longer need|cancel kar|nahi chahiye)\b|வேண்டாம்|ரத்து|नहीं चाहिए|नही चाहिए|वापस/i.test(text);
}
function isPrepaid(text) {
  return /\b(prepaid|pay online|online payment|pay now|card|upi|pre-pay|online pay|prepaid kar)\b|ऑनलाइन भुगतान|प्रीपेड|ஆன்லைன் பணம்|முன்பணம்/i.test(text);
}
function isAddressRequest(conversation, text) {
  return /wrong address|address (is )?wrong|change (my )?address|update (my )?address|முகவரி.*(திருத்த|தவறு)|पता.*(गलत|बदल)/i.test(text)
    || (/address|முகவரி|पता/i.test(String(conversation.shipment.reason || '')) && !conversation.pending);
}
function isAddressCorrection(text) { return /new address|correct address|my address is|address:/i.test(text); }
function hasPincode(text) { return /\b\d{6}\b/.test(text); }
function isScheduleRequest(text) {
  return /\b(reschedule|another time|come (again|tomorrow)|try again|deliver (today|tomorrow)|delivery tomorrow|time slot|நாளை|நேரம்|समय बदल|कल आना|reschedule kar)\b/i.test(text);
}

function parseDeliveryDate(text, now) {
  const match = text.match(/\b(20\d{2}-\d{2}-\d{2})\b/);
  let target;
  const base = indiaDate(now);
  if (match) target = new Date(`${match[1]}T00:00:00Z`);
  else if (/\b(today|aaj)\b|இன்று|आज/i.test(text)) target = new Date(`${base}T00:00:00Z`);
  else if (/\b(tomorrow|kal)\b|நாளை|कल/i.test(text)) target = addDays(base, 1);
  else if (/\bday after tomorrow\b|நாளை மறுநாள்|परसों/i.test(text)) target = addDays(base, 2);
  else return null;
  if (Number.isNaN(target.getTime())) return 'invalid';
  const value = target.toISOString().slice(0, 10);
  const days = Math.round((target - new Date(`${base}T00:00:00Z`)) / 86400000);
  if (days < 0 || days > 3 || target.getUTCDay() === 0) return 'invalid';
  return value;
}

function parseSlot(text) {
  if (/morning|सुबह|காலை|காலை|morning/i.test(text)) return 'morning';
  if (/afternoon|noon|दोपहर|மதியம்/i.test(text)) return 'afternoon';
  if (/evening|night|शाम|மாலை/i.test(text)) return 'evening';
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
