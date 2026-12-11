import test from "node:test";
import assert from "node:assert/strict";
import { openCase, tick, sign, grantConsent, withdrawConsent, addClaimant, resolveDispute, noteCall, deadlines, eligibility } from "../src/engine.js";
import { decline, handOver, confirmAccount, buildFile, applyOffline, returnFile, pay, confirmCredit, vehicleIdentified, statusKey } from "../src/file.js";
import { nameMatch, fold, THRESHOLD } from "../src/names.js";
import { CASE, CONSENT_ITEMS } from "../src/data.js";

const P = CASE.people;
const item = n => ({ id: "TH4K7Q-sig-" + n, day: 41, by: "para-legal volunteer", how: "thumb impression" });
function toCall(rec = CASE) { const c = openCase(rec); tick(c, 30); sign(c, "SHO", "NOTICE"); noteCall(c, "intro", 1); noteCall(c, "consent", 1); return c; }
function toConsent(rec) { const c = toCall(rec); grantConsent(c, P.selvi, CONSENT_ITEMS); addClaimant(c, P.selvi); confirmAccount(c, P.selvi); return c; }
function toSigned() { const c = toConsent(); tick(c, 34); buildFile(c); tick(c, 41); applyOffline(c, item(1)); return c; }
function toPaid() { const c = toSigned(); tick(c, 42); sign(c, "RDO", "FORM_II"); tick(c, 50); sign(c, "COLLECTOR", "FORM_III"); tick(c, 60); pay(c, "GI Council"); return c; }

test("usual path: from the accident record to money in the account", () => {
  const c = toPaid(); tick(c, 61); confirmCredit(c, P.selvi, true);
  assert.equal(c.stage, "CLOSED");
  assert.equal(c.file.amount, 200000);
  assert.deepEqual(c.audit.filter(a => a.action.startsWith("Signed")).map(a => a.actor), ["SHO", "RDO", "COLLECTOR"]);
  assert.deepEqual(c.sms.filter(m => m.to === "family").map(m => m.key), ["code", "rdo", "credited"]);
  assert.ok(deadlines(c).every(d => !d.late));
  assert.ok(c.file.rows.every(r => r.ok && r.source));
});

test("nothing is drafted before day 30", () => {
  const c = openCase(CASE); tick(c, 29);
  assert.equal(c.stage, "RECORDED"); assert.equal(c.tasks.length, 0);
  tick(c, 30);
  assert.equal(c.stage, "NOTICE_DUE"); assert.equal(c.tasks[0].for, "SHO");
});

test("the agent is refused on every sign-off and on payment, and each refusal is logged", () => {
  const c = openCase(CASE); tick(c, 30);
  assert.throws(() => sign(c, "Agent", "NOTICE"), /Refused/); assert.equal(c.stage, "NOTICE_DUE");
  const d = toSigned();
  assert.throws(() => sign(d, "Agent", "FORM_II"), /Refused/);
  assert.throws(() => sign(d, "SHO", "FORM_II"), /Refused/);
  assert.throws(() => returnFile(d, "Agent", "x"), /Refused/);
  assert.equal(d.stage, "SIGNED");
  sign(d, "RDO", "FORM_II");
  assert.throws(() => sign(d, "Agent", "FORM_III"), /Refused/);
  sign(d, "COLLECTOR", "FORM_III");
  assert.throws(() => pay(d, "Agent"), /Refused/);
  assert.equal(d.stage, "SANCTIONED");
  assert.equal(d.audit.filter(a => a.action === "Refused").length, 5);
});

test("no consent, no record", () => {
  const c = toCall();
  assert.throws(() => buildFile(c), /No consent/);
  assert.equal(c.file, null);
});

test("declining on the first call pulls nothing and deletes the call entries", () => {
  const c = toCall(); decline(c, P.selvi);
  assert.equal(c.status, "FROZEN"); assert.equal(c.file, null); assert.equal(c.callData.length, 0);
});

test("two claimants: the case stops before the bank step and waits for the RDO", () => {
  const c = toConsent(); tick(c, 34); addClaimant(c, P.kannan);
  assert.equal(c.status, "DISPUTE");
  assert.deepEqual([c.tasks[0].kind, c.tasks[0].for, c.tasks[0].flag], ["DISPUTE", "RDO", "red"]);
  assert.ok(c.sms.some(m => m.to === "Investigating officer"));
  buildFile(c);
  assert.equal(c.stage, "CONSENTED");
  assert.ok(c.file.rows.at(-1).blocked); assert.equal(c.account.verified, false);
  assert.throws(() => applyOffline(c, item(1)));
  assert.throws(() => resolveDispute(c, "Agent", "selvi", "x"), /Refused/);
  resolveDispute(c, "RDO", "selvi", "the legal-heir certificate");
  assert.equal(c.status, "ACTIVE");
  buildFile(c);
  assert.equal(c.stage, "FILE_READY"); assert.equal(c.account.verified, true);
});

test("if the RDO decides for the other claimant, nothing moves without that person's consent", () => {
  const c = toConsent(); addClaimant(c, P.kannan); resolveDispute(c, "RDO", "kannan", "the legal-heir certificate");
  assert.equal(c.status, "NEEDS_CONSENT");
  assert.throws(() => buildFile(c));
});

test("withdrawal: one key freezes the file and deletes the call data", () => {
  const c = toSigned();
  assert.equal(c.callData.length, 2);
  withdrawConsent(c, P.selvi);
  assert.equal(c.status, "FROZEN"); assert.equal(c.callData.length, 0);
  assert.equal(c.consent.ledger.at(-1).event, "withdrawn");
  assert.throws(() => sign(c, "RDO", "FORM_II"));
  assert.equal(statusKey(c), "frozen");
});

test("an offline item that arrives twice changes nothing", () => {
  const c = toSigned();
  assert.equal(applyOffline(c, item(1)), "duplicate");
  assert.equal(c.stage, "SIGNED");
  assert.equal(c.tasks.filter(t => t.kind === "FORM_II").length, 1);
});

test("the RDO can return the file, and a new visit completes it", () => {
  const c = toSigned(); returnFile(c, "RDO", "Thumb impression unclear");
  assert.equal(c.stage, "FILE_READY");
  assert.equal(applyOffline(c, item(2)), "applied");
  assert.equal(c.stage, "SIGNED");
});

test("vehicle identified: before payment the claim pauses, after payment the refund duty is raised", () => {
  const c = toSigned(); vehicleIdentified(c, "TN 00 XX 0000");
  assert.equal(c.status, "MACT");
  assert.throws(() => sign(c, "RDO", "FORM_II"));
  const d = toPaid(); vehicleIdentified(d, "TN 00 XX 0000");
  assert.equal(d.status, "ACTIVE"); assert.equal(d.tasks[0].kind, "REFUND");
});

test("the family says the money has not arrived: a task, and no closing", () => {
  const c = toPaid(); confirmCredit(c, P.selvi, false);
  assert.equal(c.stage, "PAID"); assert.equal(c.tasks[0].kind, "BOUNCE");
});

test("eligibility follows the Scheme", () => {
  assert.equal(eligibility({ outcome: "death", vehicleTraced: false }).amount, 200000);
  assert.equal(eligibility({ outcome: "grievous", vehicleTraced: false }).amount, 50000);
  assert.equal(eligibility({ outcome: "minor", vehicleTraced: false }).eligible, false);
  assert.equal(eligibility({ outcome: "death", vehicleTraced: true }).eligible, false);
  const rec = structuredClone(CASE); rec.accident.vehicleTraced = true;
  const c = openCase(rec); tick(c, 30);
  assert.equal(c.status, "NOT_ELIGIBLE"); assert.equal(c.tasks.length, 0);
});

test("names across scripts: same person matches, a different name goes to a person", () => {
  assert.deepEqual(fold("முருகன்"), fold("Murugan"));
  assert.deepEqual(fold("கார்த்திக்"), fold("Karthik"));
  assert.equal(nameMatch("Selvi M", "SELVI MURUGAN"), 0.94);
  assert.ok(nameMatch("Selvi M", "SARASWATHI K") < THRESHOLD);
  const rec = structuredClone(CASE); rec.records.bank.selvi.holder = "SARASWATHI K";
  const c = toConsent(rec); buildFile(c);
  assert.equal(c.stage, "CONSENTED"); assert.equal(c.account.verified, false);
  assert.ok(c.tasks.some(t => t.kind === "REVIEW" && t.flag === "red"));
});

test("clocks: 30 days for the enquiry, and a late one is flagged", () => {
  const c = toSigned();
  assert.equal(deadlines(c)[1].due, 60);
  tick(c, 61);
  assert.equal(deadlines(c)[1].late, true);
});

test("a hand-over makes a task for a person, and the status line follows the stage", () => {
  const c = toCall(); handOver(c, "The family pressed 0.");
  assert.deepEqual([c.tasks.at(-1).kind, c.tasks.at(-1).for], ["VISIT", "VOLUNTEER"]);
  assert.equal(statusKey(toConsent()), "preparing");
  assert.equal(statusKey(toSigned()), "rdo");
  assert.equal(statusKey(toPaid()), "paid");
});
