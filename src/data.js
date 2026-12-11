// One made-up case. No real person, record number or account appears here.
// The fields follow what Form I of the Hit and Run Scheme asks for and where each one lives today.

export const CASE = {
  code: "TH4K7Q",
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

// What is read out before any record is pulled, and why each item is needed.
export const CONSENT_ITEMS = [
  "police record (shows the vehicle was not identified)",
  "post-mortem report (shows the cause of death)",
  "death certificate (proof of death)",
  "Aadhaar, last 4 digits kept (to match the name)",
  "bank account, last 4 digits kept (to pay the money)",
];
