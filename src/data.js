// Two made-up cases. No real person, record number or account appears here.
// The fields follow what Form I of the Hit and Run Scheme asks for and where each one lives today.

// The victim's name as it is spoken or written in each language the family can choose.
const MURUGAN = { ta: "முருகன்", or: "ମୁରୁଗନ", hi: "मुरुगन", te: "మురుగన్", bn: "মুরুগান", en: "Murugan" };
const RAMESH = { ta: "ரமேஷ்", or: "ରମେଶ", hi: "रमेश", te: "రమేష్", bn: "রমেশ", en: "Ramesh" };

// A family in the district of the accident.
export const CASE = {
  code: "TH4K7Q",
  family: { id: "tn", lang: "ta", label: "Selvi · Tamil Nadu · Tamil", home: "a village off GST Road, Chengalpattu district, Tamil Nadu",
    helper: "the para-legal volunteer", where: "at the family's door", victim: MURUGAN },
  cast: { claimant: "selvi", rival: "kannan" },
  accident: { edarId: "EDAR-SAMPLE-0412877", place: "GST Road, Chengalpattu district (made up)", outcome: "death", vehicleTraced: false },
  people: {
    selvi: { id: "selvi", name: "Selvi M", idName: "Selvi M", relation: "wife", statement: "I am his wife and I claim the compensation." },
    kannan: { id: "kannan", name: "Kannan P", idName: "Kannan P", relation: "father", statement: "I am his father. The money should come to me." },
  },
  records: {
    edar: { accidentId: "EDAR-SAMPLE-0412877", victimId: "V1" },
    cctns: { firNo: "412/2026", station: "highway police station (sample)", vehicle: "not identified", victimNameTa: "முருகன்" },
    hospital: { pmNo: "PM 1183/2026", name: "government hospital (sample)" },
    crs: { regNo: "D/2026/001927", name: "Murugan K" },
    bank: { selvi: { last4: "4417", holder: "SELVI MURUGAN" } },
  },
};

// A migrant worker's family in another State. The accident, the police station and the RDO are still in Tamil Nadu;
// the call is in Odia and the signature is taken at the family's nearest common service centre (CSC).
export const CASE_OD = {
  code: "TH9R2M",
  family: { id: "od", lang: "or", label: "Sasmita · Odisha · Odia", home: "a village in Ganjam district, Odisha",
    helper: "the CSC operator", where: "at the common service centre nearest the family, in Ganjam", victim: RAMESH },
  cast: { claimant: "sasmita", rival: "bhagaban" },
  accident: { edarId: "EDAR-SAMPLE-0413302", place: "OMR, Chengalpattu district (made up)", outcome: "death", vehicleTraced: false },
  people: {
    sasmita: { id: "sasmita", name: "Sasmita Sahu", idName: "Sasmita Sahu", relation: "wife", statement: "I am his wife and I claim the compensation." },
    bhagaban: { id: "bhagaban", name: "Bhagaban Sahu", idName: "Bhagaban Sahu", relation: "father", statement: "I am his father. The money should come to me." },
  },
  records: {
    edar: { accidentId: "EDAR-SAMPLE-0413302", victimId: "V1" },
    cctns: { firNo: "538/2026", station: "highway police station (sample)", vehicle: "not identified", victimNameTa: "ரமேஷ் சாஹு" },
    hospital: { pmNo: "PM 1402/2026", name: "government hospital (sample)" },
    crs: { regNo: "D/2026/002314", name: "Ramesh Sahu" },
    bank: { sasmita: { last4: "7302", holder: "SASMITA SAHOO" } },
  },
};

export const CASES = { od: CASE_OD, tn: CASE };   // in the order of the buttons; the page opens on the first

// What is read out before any record is pulled, and why each item is needed.
export const CONSENT_ITEMS = [
  "police record (shows the vehicle was not identified)",
  "post-mortem report (shows the cause of death)",
  "death certificate (proof of death)",
  "Aadhaar, last 4 digits kept (to match the name)",
  "bank account, last 4 digits kept (to pay the money)",
];
