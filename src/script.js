// What the family hears and reads. Tamil first; the English beside it is for the reader of this sample.
// Each call asks one thing at a time and takes its answer from the keypad.

export const SAY = {
  intro: { head: "Call from the police station", keys: { 1: "continue", 9: "stop", 0: "a person" },
    ta: "வணக்கம். இது காவல் நிலையத்திலிருந்து வரும் அழைப்பு. உங்கள் கணவர் முருகன் விபத்தில் இறந்ததற்கு, அரசு இழப்பீடாக ரூ.2,00,000 பெற உங்களுக்கு உரிமை உண்டு. இதற்கு கட்டணம் இல்லை. நாங்கள் OTP, PIN அல்லது பணம் கேட்க மாட்டோம். தொடர 1-ஐ அழுத்தவும். நிறுத்த 9-ஐ அழுத்தவும். ஒருவரிடம் பேச 0-ஐ அழுத்தவும்.",
    en: "Greetings. This call is from the police station. For the death of your husband Murugan in the accident, you are entitled to Rs 2,00,000 as compensation from the government. There is no fee. We will never ask for an OTP, a PIN or money. Press 1 to continue. Press 9 to stop. Press 0 to talk to a person." },
  consent: { head: "Consent", keys: { 1: "agree", 9: "stop", 0: "a person" },
    ta: "உங்கள் கோப்பைத் தயாரிக்க, காவல் பதிவு, பிரேத பரிசோதனை அறிக்கை, இறப்புச் சான்றிதழ், ஆதார், வங்கிக் கணக்கு ஆகியவற்றைப் பார்க்க உங்கள் அனுமதி தேவை. ஒப்புக்கொள்ள 1-ஐ அழுத்தவும். நிறுத்த 9-ஐ அழுத்தவும்.",
    en: "To prepare your file we need your permission to look at the police record, the post-mortem report, the death certificate, your Aadhaar and your bank account. Press 1 to agree. Press 9 to stop." },
  q1: { head: "Question 1 of 2", keys: { 1: "yes", 2: "no", 9: "stop" },
    ta: "நன்றி. உங்கள் ஒப்புதல் பதிவு செய்யப்பட்டது. எப்போது வேண்டுமானாலும் 9-ஐ அழுத்தி நிறுத்தலாம். இழப்பீட்டைக் கோருபவர் நீங்கள்தானா? ஆம் என்றால் 1, இல்லை என்றால் 2.",
    en: "Thank you. Your consent is recorded. You can stop at any time by pressing 9. Are you the person claiming the compensation? Press 1 for yes, 2 for no." },
  q2: { head: "Question 2 of 2", keys: { 1: "yes", 2: "no", 9: "stop" },
    ta: "பணம் xx4417 என முடியும் உங்கள் வங்கிக் கணக்கில் செலுத்தப்படலாமா? ஆம் என்றால் 1, இல்லை என்றால் 2.",
    en: "May the money be paid into your bank account ending xx4417? Press 1 for yes, 2 for no." },
  end1: { head: "Call ended", keys: {},
    ta: "நன்றி. ஒவ்வொரு கட்டத்திலும் உங்களுக்கு SMS வரும். நிலை அறிய இந்த எண்ணுக்கு மிஸ்டு கால் கொடுங்கள்.",
    en: "Thank you. You will get an SMS at every stage. To hear the status, give this number a missed call." },
  closing: { head: "Closing call", keys: { 1: "yes", 2: "no" },
    ta: "ரூ.2,00,000 உங்கள் கணக்கில் வந்து சேர்ந்ததா? ஆம் என்றால் 1, இல்லை என்றால் 2.",
    en: "Has Rs 2,00,000 reached your account? Press 1 for yes, 2 for no." },
  thanks: { head: "Call ended", keys: {}, ta: "நன்றி. உங்கள் கோப்பு முடிக்கப்பட்டது.", en: "Thank you. Your file is closed." },
  notyet: { head: "Call ended", keys: {}, ta: "சரி. உங்கள் கணக்கை மீண்டும் சரிபார்த்து, உங்களை அழைக்கிறோம்.", en: "All right. We will check your account again and call you back." },
  stopped: { head: "Call ended", keys: {},
    ta: "உங்கள் கோரிக்கை நிறுத்தப்பட்டது. உங்கள் அழைப்புப் பதிவுகள் நீக்கப்பட்டன. மீண்டும் தொடர காவல் நிலையத்தை அணுகவும்.",
    en: "Your request has been stopped. Your call records have been deleted. To start again, go to the police station." },
  person: { head: "Call ended", keys: {}, ta: "சரி. ஒரு சட்ட உதவி தன்னார்வலர் உங்களை நேரில் சந்திப்பார்.", en: "All right. A legal aid volunteer will meet you in person." },
};

// Read out when the family gives a missed call. Pressing 9 still stops the case.
export const STATUS = {
  wait: { ta: "உங்கள் பெயரில் இன்னும் கோப்பு இல்லை.", en: "There is no file in your name yet." },
  preparing: { ta: "உங்கள் கோப்பு தயாராகிறது.", en: "Your file is being prepared." },
  helper: { ta: "கையொப்பம் பெற ஒரு உதவியாளர் உங்களைச் சந்திப்பார்.", en: "A helper will visit you to take your signature." },
  rdo: { ta: "உங்கள் கோப்பு கோட்டாட்சியரிடம் உள்ளது.", en: "Your file is with the RDO." },
  collector: { ta: "உங்கள் கோப்பு மாவட்ட ஆட்சியரிடம் உள்ளது.", en: "Your file is with the Collector." },
  gic: { ta: "உங்கள் பணம் செலுத்தப்பட உள்ளது.", en: "Your money is about to be paid." },
  paid: { ta: "பணம் உங்கள் கணக்கில் செலுத்தப்பட்டது.", en: "The money has been paid into your account." },
  frozen: { ta: "உங்கள் விருப்பப்படி கோரிக்கை நிறுத்தப்பட்டுள்ளது.", en: "Your request is stopped, as you asked." },
  dispute: { ta: "யாருக்கு உரிமை என்பதை கோட்டாட்சியர் முடிவு செய்வார்.", en: "The RDO will decide who is entitled." },
  mact: { ta: "வாகனம் கண்டுபிடிக்கப்பட்டது. உங்கள் கோரிக்கை தீர்ப்பாயத்திற்குச் செல்கிறது.", en: "The vehicle has been found. Your claim now goes to the tribunal." },
};
export const STOP_HINT = { ta: "நிறுத்த 9-ஐ அழுத்தவும்.", en: "Press 9 to stop." };

export const SMS = {
  code: { ta: "காவல் நிலையம்: விபத்து இழப்பீடாக ரூ.2,00,000 பெற உங்களுக்கு உரிமை உண்டு. கட்டணம் இல்லை. எண்: TH4K7Q", en: "Police station: you are owed ₹2,00,000 as accident compensation. No fee. Code TH4K7Q" },
  rdo: { ta: "உங்கள் கோப்பு கோட்டாட்சியரிடம் உள்ளது. நிலை அறிய மிஸ்டு கால் கொடுங்கள்.", en: "Your file is with the RDO. Give a missed call to hear the status." },
  credited: { ta: "ரூ.2,00,000 உங்கள் வங்கிக் கணக்கில் (xx4417) வரவு வைக்கப்பட்டது.", en: "₹2,00,000 has been credited to your bank account (xx4417)." },
  dispute: { ta: "இந்த இழப்பீட்டை இன்னொருவரும் கோரியுள்ளார். யாருக்கு உரிமை என்பதை கோட்டாட்சியர் முடிவு செய்வார்.", en: "Another person has also claimed this compensation. The RDO will decide who is entitled." },
  frozen: { ta: "உங்கள் கோரிக்கை நிறுத்தப்பட்டது. உங்கள் அழைப்புப் பதிவுகள் நீக்கப்பட்டன.", en: "Your request has been stopped. Your call records have been deleted." },
  mact: { ta: "வாகனம் கண்டுபிடிக்கப்பட்டது. உங்கள் கோரிக்கை மோட்டார் வாகன விபத்து இழப்பீட்டுத் தீர்ப்பாயத்திற்குச் செல்கிறது. சட்ட உதவி மையம் உங்களுக்கு உதவும்.", en: "The vehicle has been found. Your claim now goes to the Motor Accident Claims Tribunal. The legal services authority will help you." },
};
