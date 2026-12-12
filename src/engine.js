// Thedi rules core. No model in this file: every decision that matters is a rule.
// Time is a day count from the accident (day 0), so a whole case can be replayed and tested.

export const AMOUNT = { death: 200000, grievous: 50000 };
export const SIGNER = { NOTICE: "SHO", FORM_II: "RDO", FORM_III: "COLLECTOR" };
export const LIMIT = { notice: 30, enquiry: 30, sanction: 15, payment: 15 };
export const STAGES = ["RECORDED", "NOTICE_DUE", "CALLING", "CONSENTED", "FILE_READY", "SIGNED", "ENQUIRY_DONE", "SANCTIONED", "PAID", "CLOSED"];
// The languages a family can pick on the keypad. The spoken and SMS text for each is in src/say/.
export const LANGUAGES = [
  { id: "ta", key: "1", name: "Tamil", own: "தமிழ்", bcp: "ta-IN" },
  { id: "or", key: "2", name: "Odia", own: "ଓଡ଼ିଆ", bcp: "or-IN" },
  { id: "hi", key: "3", name: "Hindi", own: "हिन्दी", bcp: "hi-IN" },
  { id: "te", key: "4", name: "Telugu", own: "తెలుగు", bcp: "te-IN" },
  { id: "bn", key: "5", name: "Bengali", own: "বাংলা", bcp: "bn-IN" },
  { id: "en", key: "6", name: "English", own: "English", bcp: "en-IN" },
];
export const langName = c => LANGUAGES.find(l => l.id === c.lang).name;

export function log(c, actor, action, detail = "") { c.audit.push({ day: c.day, actor, action, detail }); }
export function need(ok, msg) { if (!ok) throw new Error(msg); }
export function task(c, t, first = false) { const x = { open: true, day: c.day, ...t }; if (first) c.tasks.unshift(x); else c.tasks.push(x); return x; }
export function closeTask(c, kind) { for (const t of c.tasks) if (t.kind === kind) t.open = false; }
export const rupees = n => "Rs " + n.toLocaleString("en-IN");

// An SMS to the family. It is sent in the language the family has chosen, and keeps that language.
export function notify(c, key) { c.sms.push({ to: "family", key, day: c.day, lang: c.lang }); }

// The family picks the language on the keypad. Every later call and SMS uses it, and it can be changed on any call.
export function setLanguage(c, person, id) {
  const l = LANGUAGES.find(x => x.id === id);
  need(l, "Unknown language " + id);
  const changed = c.langChosen && c.lang !== id;
  c.lang = id; c.langChosen = true;
  log(c, person.name, (changed ? "Changed" : "Chose") + " the language (pressed " + l.key + ")", l.name + ". Every later call and SMS is in " + l.name + ".");
  return c;
}

export function eligibility(acc) {
  if (acc.vehicleTraced) return { eligible: false, reason: "The vehicle is identified, so the claim goes to the Motor Accident Claims Tribunal." };
  if (!AMOUNT[acc.outcome]) return { eligible: false, reason: "The Scheme covers death and grievous hurt only." };
  return { eligible: true, amount: AMOUNT[acc.outcome], reason: (acc.outcome === "death" ? "Death" : "Grievous hurt") + ", vehicle not identified." };
}

export function openCase(rec) {
  const c = { code: rec.code, rec: structuredClone(rec), stage: "RECORDED", status: "ACTIVE", day: 0,
    consent: { state: "none", by: null, items: [], ledger: [] }, claimants: [], rightful: null, account: null,
    file: null, tasks: [], sms: [], audit: [], callData: [], seen: {}, marks: {},
    lang: (rec.family && rec.family.lang) || "ta", langChosen: false };
  log(c, "Agent", "Case file opened", "From eDAR record " + rec.accident.edarId + ". Nobody is contacted yet.");
  return c;
}

// Move the clock. On day 30 with the vehicle still untraced, the notice falls due.
export function tick(c, day) {
  need(day >= c.day, "The clock cannot go back.");
  c.day = day;
  if (c.stage === "RECORDED" && c.status === "ACTIVE" && day >= LIMIT.notice) {
    const e = eligibility(c.rec.accident);
    if (!e.eligible) { c.status = "NOT_ELIGIBLE"; log(c, "Agent", "No notice drafted", e.reason); return c; }
    c.stage = "NOTICE_DUE";
    task(c, { kind: "NOTICE", for: "SHO", text: "Sign the written notice to the family: vehicle untraced for " + LIMIT.notice + " days", due: day });
    log(c, "Agent", "Notice drafted for the SHO", e.reason + " Amount under the Scheme: " + rupees(e.amount) + ".");
  }
  return c;
}

// The three sign-offs. Anyone but the named officer is refused, and the refusal is logged.
export function sign(c, role, form) {
  need(SIGNER[form], "Unknown form " + form);
  if (role !== SIGNER[form]) {
    log(c, role, "Refused", "Only the " + SIGNER[form] + " can sign this.");
    throw new Error("Refused: only the " + SIGNER[form] + " can sign this.");
  }
  need(c.status === "ACTIVE", "The case is " + c.status + ", so nothing can be signed.");
  if (form === "NOTICE") {
    need(c.stage === "NOTICE_DUE", "No notice is due.");
    c.stage = "CALLING"; c.marks.far = c.day;
    log(c, role, "Signed the written notice", "First Accident Report sent to the Claims Enquiry Officer. Enquiry due by day " + (c.day + LIMIT.enquiry) + ".");
  } else if (form === "FORM_II") {
    need(c.stage === "SIGNED", "The file is not complete yet.");
    c.stage = "ENQUIRY_DONE"; c.marks.formII = c.day;
    task(c, { kind: "FORM_III", for: "COLLECTOR", text: "Form II received: sanction the claim (Form III)", due: c.day + LIMIT.sanction });
    log(c, role, "Signed Form II", "Rightful claimant: " + claimantName(c) + ". Sanction due by day " + (c.day + LIMIT.sanction) + ".");
  } else {
    need(c.stage === "ENQUIRY_DONE", "Form II is not signed yet.");
    c.stage = "SANCTIONED"; c.marks.formIII = c.day;
    log(c, role, "Signed Form III (sanction)", "Payment due by day " + (c.day + LIMIT.payment) + ".");
  }
  closeTask(c, form);
  return c;
}

export function noteCall(c, node, key) { if (c.status !== "FROZEN") c.callData.push({ day: c.day, node, key }); }

export function grantConsent(c, person, items) {
  need(c.stage === "CALLING" && c.status === "ACTIVE", "There is no call in progress.");
  c.consent = { state: "granted", by: person.id, items, ledger: [...c.consent.ledger, { day: c.day, event: "granted", by: person.id, items }] };
  c.stage = "CONSENTED";
  notify(c, "code");
  log(c, person.name, "Gave consent (pressed 1)", "For: " + items.join(", ") + ". SMS receipt sent with the case code.");
  return c;
}

// Withdrawal is as easy as consent: one key. The file freezes and the call data is deleted.
export function withdrawConsent(c, person) {
  need(c.consent.state === "granted", "There is no consent to withdraw.");
  const n = c.callData.length;
  c.callData = [];
  c.consent = { ...c.consent, state: "withdrawn", ledger: [...c.consent.ledger, { day: c.day, event: "withdrawn", by: person.id }] };
  c.status = "FROZEN";
  notify(c, "frozen");
  log(c, person.name, "Withdrew consent (pressed 9)", "File frozen. " + n + " call entries deleted. No further record is pulled.");
  return c;
}

// A second person claiming stops the case. The agent records both statements and never ranks them.
export function addClaimant(c, person) {
  need(c.status === "ACTIVE" || c.status === "DISPUTE", "The case is " + c.status + ".");
  if (!c.claimants.some(x => x.id === person.id)) c.claimants.push({ id: person.id, name: person.name, idName: person.idName || person.name, relation: person.relation, statement: person.statement, day: c.day });
  log(c, "Agent", "Claimant statement recorded", person.name + " (" + person.relation + "): " + person.statement);
  if (c.claimants.length > 1 && c.status === "ACTIVE" && !c.rightful) {
    c.status = "DISPUTE";
    const due = (c.marks.far ?? c.day) + LIMIT.enquiry;
    const names = c.claimants.map(x => x.name + " (" + x.relation + ")").join(" and ");
    task(c, { kind: "DISPUTE", for: "RDO", flag: "red", text: "Claimant dispute: " + names + " both claim", due }, true);
    task(c, { kind: "HEIR", for: "RDO", text: "Legal-heir certificate request, pre-filled for the Tahsildar" });
    c.sms.push({ to: "Investigating officer", day: c.day, en: "Case " + c.code + ": two claimants. Stopped before the bank step. The RDO decides by day " + due + "." });
    notify(c, "dispute");
    log(c, "Agent", "Stopped: claimant dispute", "Both statements kept; the agent does not rank claimants. Each caller is told the RDO decides by day " + due + ". Red flag at the top of the RDO's queue, and a line in the Monitoring Committee report.");
  }
  return c;
}

export function resolveDispute(c, role, claimantId, basis) {
  if (role !== "RDO") {
    log(c, role, "Refused", "Only the RDO decides who the rightful claimant is.");
    throw new Error("Refused: only the RDO decides who the rightful claimant is.");
  }
  need(c.status === "DISPUTE", "There is no dispute to decide.");
  const who = c.claimants.find(x => x.id === claimantId);
  need(who, "Unknown claimant.");
  c.rightful = who.id; closeTask(c, "DISPUTE"); closeTask(c, "HEIR");
  c.status = c.consent.by === who.id ? "ACTIVE" : "NEEDS_CONSENT";
  log(c, role, "Decided the rightful claimant", who.name + " (" + who.relation + "), on " + basis + ".");
  return c;
}

export function claimant(c) { return c.claimants.find(x => x.id === (c.rightful || c.consent.by)) || null; }
export function claimantName(c) { const w = claimant(c); return w ? w.name + " (" + w.relation + ")" : "not recorded"; }

// The statutory clocks, with what is late.
export function deadlines(c) {
  const m = c.marks, d = [{ what: "Written notice to the family", who: "SHO", start: 0, due: LIMIT.notice, done: m.far }];
  if (m.far != null) d.push({ what: "Enquiry and Form II", who: "RDO", start: m.far, due: m.far + LIMIT.enquiry, done: m.formII });
  if (m.formII != null) d.push({ what: "Sanction, Form III", who: "Collector", start: m.formII, due: m.formII + LIMIT.sanction, done: m.formIII });
  if (m.formIII != null) d.push({ what: "Payment", who: "GI Council", start: m.formIII, due: m.formIII + LIMIT.payment, done: m.paid });
  return d.map(x => ({ ...x, late: x.done == null ? c.day > x.due : x.done > x.due }));
}
