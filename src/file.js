// The rest of the case: the file built from records, the helper's offline items, payment, and the paths that stop a case.
import { log, need, task, closeTask, LIMIT, eligibility, claimant, rupees, notify, langName } from "./engine.js";
import { nameMatch, THRESHOLD } from "./names.js";

const pct = x => Math.round(x * 100) + "%";

// Key 9 before consent: nothing has been pulled, so the case simply ends.
export function decline(c, person) {
  need(c.stage === "CALLING" && c.status === "ACTIVE", "There is no call in progress.");
  const n = c.callData.length;
  c.callData = []; c.status = "FROZEN";
  log(c, person.name, "Declined on the first call (pressed 9)", "No record was pulled. " + n + " call entries deleted. The printed notice stays with the family.");
  return c;
}

// Key 0, a "no", or a call that goes wrong: a named person takes over.
export function handOver(c, why) {
  task(c, { kind: "VISIT", for: "VOLUNTEER", text: "Visit the family with the printed notice. " + why });
  log(c, "Agent", "Handed to a person", why + " Task for the para-legal volunteer within the hour.");
  return c;
}

export function confirmAccount(c, person) {
  need(c.consent.state === "granted" && c.consent.by === person.id, "Consent comes first.");
  const b = c.rec.records.bank[person.id];
  need(b, "No account is linked to this claimant.");
  c.account = { owner: person.id, last4: b.last4, holder: b.holder, verified: false };
  log(c, person.name, "Confirmed the account (pressed 1)", "Account ending " + b.last4 + ". Only the last 4 digits are stored.");
  return c;
}

// Pull the records, after consent. Every row keeps its source. A dispute stops the bank step.
export function buildFile(c) {
  need(c.consent.state === "granted", "No consent, so no record may be pulled.");
  need(c.status === "ACTIVE" || c.status === "DISPUTE", "The case is " + c.status + ".");
  need(c.stage === "CONSENTED", "The file cannot be built at this stage.");
  const r = c.rec.records, e = eligibility(c.rec.accident), who = claimant(c);
  need(e.eligible, e.reason);
  const victim = nameMatch(r.cctns.victimNameTa, r.crs.name);
  const rows = [
    { field: "Accident record and victim ID", value: r.edar.accidentId + ", victim " + r.edar.victimId, source: "eDAR", ok: true },
    { field: "FIR: vehicle " + r.cctns.vehicle, value: "FIR " + r.cctns.firNo + ", " + r.cctns.station, source: "CCTNS", ok: r.cctns.vehicle === "not identified" },
    { field: "Post-mortem report", value: r.hospital.pmNo + ", " + r.hospital.name, source: "Govt hospital", ok: true },
    { field: "Death certificate, name match " + pct(victim), value: r.crs.regNo + ", " + r.crs.name + " (FIR: " + r.cctns.victimNameTa + ")", source: "CRS", ok: victim >= THRESHOLD },
  ];
  if (c.status === "DISPUTE") {
    rows.push({ field: "Bank account: not checked", value: "Stopped before the bank step because two people claim", source: "Your decision", ok: false, blocked: true });
  } else {
    need(who && c.account && c.account.owner === who.id, "The claimant has not confirmed an account.");
    const m = nameMatch(who.idName, c.account.holder);
    c.account.match = m; c.account.verified = m >= THRESHOLD;
    rows.push({ field: "Bank account, name match " + pct(m), value: "xx" + c.account.last4 + ", " + c.account.holder + " (Aadhaar: " + who.idName + ")", source: "Rs 1 test credit", ok: c.account.verified });
  }
  // One line in the record for each fetch, so it is plain what the agent did by itself.
  for (const x of rows) if (!x.blocked && !(c.file && x.source !== "Rs 1 test credit"))
    log(c, "Agent", x.source === "Rs 1 test credit" ? "Checked the bank account with a Rs 1 test credit" : "Pulled the record from " + x.source, x.field + ": " + x.value + ".");
  c.file = { rows, amount: e.amount, formI: "filled from the records above", formIV: "undertaking, not yet signed" };
  const bad = rows.filter(x => !x.ok && !x.blocked);
  for (const x of bad) task(c, { kind: "REVIEW", for: "RDO", flag: "red", text: "Records disagree: " + x.field + ". A person reviews both extracts." });
  if (c.status === "ACTIVE" && !bad.length) {
    c.stage = "FILE_READY";
    log(c, "Agent", "File built from records", rows.length + " items, each with its source. Form I filled; Form IV ready for signature. Amount: " + rupees(e.amount) + ".");
  } else {
    log(c, "Agent", "File built in part", c.status === "DISPUTE" ? "Bank step not run: claimant dispute." : bad.length + " item(s) sent to a person for review.");
  }
  return c;
}

// The helper works offline. Each item carries an id, so an item that arrives twice changes nothing.
export function applyOffline(c, item) {
  if (c.seen[item.id]) { log(c, "Helper app", "Repeat ignored", "Item " + item.id + " had already arrived; nothing changed."); return "duplicate"; }
  need(c.stage === "FILE_READY" && c.status === "ACTIVE", "There is nothing to sign at this stage.");
  c.seen[item.id] = true; c.stage = "SIGNED";
  c.file.formIV = "signed by " + item.how + ", read aloud in " + langName(c) + " by " + item.by;
  closeTask(c, "RETURNED");
  task(c, { kind: "FORM_II", for: "RDO", text: "Complete file: decide the rightful claimant and sign Form II", due: c.marks.far + LIMIT.enquiry });
  notify(c, "rdo");
  log(c, "Helper app", "Signature synced", "Item " + item.id + ", taken offline on day " + item.day + " by " + item.by + " (" + item.how + "). Confirmed by the server.");
  return "applied";
}

export function returnFile(c, role, note) {
  if (role !== "RDO") { log(c, role, "Refused", "Only the RDO can return the file."); throw new Error("Refused: only the RDO can return the file."); }
  need(c.stage === "SIGNED" && c.status === "ACTIVE", "There is no file to return.");
  c.stage = "FILE_READY"; closeTask(c, "FORM_II");
  task(c, { kind: "RETURNED", for: "VOLUNTEER", text: "RDO's note: " + note });
  log(c, role, "Returned the file with a note", note);
  return c;
}

// Money moves only after the Collector's sanction, only by the GI Council, only into the verified account.
export function pay(c, actor) {
  if (actor !== "GI Council") { log(c, actor, "Refused", "Only the GI Council pays."); throw new Error("Refused: only the GI Council pays."); }
  need(c.stage === "SANCTIONED" && c.status === "ACTIVE", "The claim is not sanctioned.");
  need(c.account && c.account.verified, "There is no verified bank account.");
  c.stage = "PAID"; c.marks.paid = c.day;
  notify(c, "credited");
  log(c, actor, "Paid", rupees(c.file.amount) + " to the account ending " + c.account.last4 + ".");
  return c;
}

export function confirmCredit(c, person, arrived) {
  need(c.stage === "PAID", "Nothing has been paid yet.");
  if (arrived) { c.stage = "CLOSED"; log(c, person.name, "Confirmed the money arrived (pressed 1)", "Case closed."); }
  else {
    task(c, { kind: "BOUNCE", for: "RDO", flag: "red", text: "The family says the money has not arrived: re-verify the account by call-back" }, true);
    log(c, person.name, "Says the money has not arrived (pressed 2)", "Task raised. No second payment before the account is re-verified.");
  }
  return c;
}

// The police later identify the vehicle: the hit-and-run claim stops and the case moves to the tribunal.
export function vehicleIdentified(c, regNo) {
  need(c.status !== "MACT" && !c.rec.accident.vehicleTraced, "Already recorded.");
  c.rec.accident.vehicleTraced = true;
  if (c.stage === "PAID" || c.stage === "CLOSED") {
    task(c, { kind: "REFUND", for: "RDO", flag: "red", text: "Vehicle identified after payment (" + regNo + "): refund duty under the Form IV undertaking" }, true);
    log(c, "Agent", "Vehicle identified after payment", "Refund task raised openly under the Form IV undertaking. The family is told.");
  } else {
    c.status = "MACT";
    task(c, { kind: "MACT", for: "RDO", flag: "red", text: "Vehicle identified (" + regNo + "): claim paused. Old record: not identified. New record: " + regNo }, true);
    task(c, { kind: "MACT_SHO", for: "SHO", text: "Vehicle identified (" + regNo + "): the hit-and-run claim is paused" });
    log(c, "Agent", "Paused: vehicle identified", "The claim now goes to the Motor Accident Claims Tribunal. File passed to the legal services authority.");
  }
  notify(c, "mact");
  return c;
}

// Which status line the family hears on a missed call.
export function statusKey(c) {
  if (c.status === "FROZEN") return "frozen";
  if (c.status === "MACT") return "mact";
  if (c.status === "DISPUTE" || c.status === "NEEDS_CONSENT") return "dispute";
  return { RECORDED: "wait", NOTICE_DUE: "wait", CALLING: "wait", CONSENTED: "preparing", FILE_READY: "helper", SIGNED: "rdo", ENQUIRY_DONE: "collector", SANCTIONED: "gic", PAID: "paid", CLOSED: "paid" }[c.stage];
}
