// The story: its state, the action behind every button, and the order in which it runs.
// Nothing here touches the page, so the whole story can be run and tested in Node.
import { openCase, tick, sign, grantConsent, withdrawConsent, addClaimant, resolveDispute, noteCall, setLanguage, log, langName, LANGUAGES } from "./engine.js";
import { decline, handOver, confirmAccount, buildFile, applyOffline, returnFile, pay, confirmCredit, vehicleIdentified, statusKey } from "./file.js";
import { CASES, CONSENT_ITEMS } from "./data.js";
import { line } from "./script.js";
import { nextInfo, said } from "./view.js";
import { autoStep, autoWait } from "./auto.js";

export const S = { scenario: "usual", family: "tn", c: null, call: null, back: null, role: "SHO", tablet: null, flash: "", visits: 0, voice: false, canSpeak: false, auto: null };

export function start(scenario = S.scenario, family = S.family) {
  Object.assign(S, { scenario, family, c: openCase(CASES[family]), call: null, back: null, role: "SHO", tablet: null, flash: "", visits: 0, auto: null });
}
const me = () => S.c.rec.people[S.c.rec.cast.claimant];
const day = d => tick(S.c, Math.max(S.c.day, d));
const ring = node => { S.call = node; };
const cap = s => s[0].toUpperCase() + s.slice(1);

// The steps that happen without a person: the clock, the agent's work, the GI Council's payment.
const NEXT = {
  go30() { day(30); S.role = "SHO"; },
  build() {
    const c = S.c;
    if (!c.file) day(34);
    if (S.scenario === "dispute" && c.claimants.length < 2) addClaimant(c, c.rec.people[c.rec.cast.rival]);   // the father rings the station about the same case
    buildFile(c);
    S.role = "RDO";
  },
  visit() {
    const c = S.c, f = c.rec.family;
    day(42);
    log(c, "Agent", "Booked the signing visit", cap(f.helper) + ", " + f.where + ". Form IV will be read aloud in " + langName(c) + ".");
    S.tablet = { online: false, item: null, result: null, again: false };
  },
  pay() { day(60); pay(S.c, "GI Council"); },
  closing() { day(61); log(S.c, "Agent", "Placed the closing call", "In " + langName(S.c) + ", to ask whether the money has arrived."); ring("closing"); },
};

// The family's keypad. Key 9 stops the case on any call, key 0 asks for a person, key * changes the language.
function key(k) {
  const c = S.c, node = S.call, say = said(S), p = me();
  if (!say || !say.keys[k]) return;
  noteCall(c, node, k);
  if (node === "lang") { setLanguage(c, p, LANGUAGES.find(l => l.key === k).id); const to = S.back || "intro"; S.back = null; return ring(to); }
  if (k === "*") { S.back = node; return ring("lang"); }
  if (k === "9") { if (c.consent.state === "granted") withdrawConsent(c, p); else decline(c, p); S.tablet = null; return ring("stopped"); }
  if (k === "0") { handOver(c, "The family asked for a person (pressed 0)."); return ring("person"); }
  if (node === "intro") return ring("consent");
  if (node === "consent") { grantConsent(c, p, CONSENT_ITEMS); return ring("q1"); }
  if (node === "q1") {
    if (k === "1") { addClaimant(c, p); return ring("q2"); }
    handOver(c, "The person on the call says she is not the claimant (pressed 2)."); return ring("person");
  }
  if (node === "q2") {
    if (k === "1") { confirmAccount(c, p); return ring("end1"); }
    handOver(c, "The account read out is not the right one (pressed 2)."); return ring("person");
  }
  if (node === "closing") { confirmCredit(c, p, k === "1"); if (k !== "1") S.role = "RDO"; return ring(k === "1" ? "thanks" : "notyet"); }
}

export const ACT = {
  scenario(a) { start(a, S.family); },
  family(a) { start(S.scenario, a); },
  next() { const n = nextInfo(S); if (n.kind) NEXT[n.kind](); },
  key(a) { key(String(a)); },
  missed() {
    const k = statusKey(S.c);
    log(S.c, me().name, "Gave a missed call", "Called back in " + langName(S.c) + " with the status: " + line(S.c, "st_" + k, "en"));
    ring("status:" + k);
  },
  role(a) { S.role = a; },
  sign(a) {
    const c = S.c;
    if (a === "FORM_II") day(42);
    if (a === "FORM_III") day(50);
    sign(c, S.role, a);
    if (a === "NOTICE") {
      log(c, "Agent", "Placed the first call", "From the police station's number. The language menu starts in " + langName(c) + ", from the home State on record.");
      S.back = null; ring("lang");
    }
    if (a === "FORM_II") { S.tablet = null; S.role = "COLLECTOR"; }
  },
  agentsign(a) { sign(S.c, "Agent", a); },
  agentdecide() { resolveDispute(S.c, "Agent", S.c.claimants[0].id, "its own reading"); },
  decide(a) { resolveDispute(S.c, S.role, a, "the legal-heir certificate from the Tahsildar"); },
  return() { returnFile(S.c, S.role, "The thumb impression is unclear. Please take it again."); S.tablet = null; },
  offline(a) {
    const c = S.c, t = S.tablet;
    if (a === "take") { S.visits++; t.item = { id: c.code + "-sig-" + S.visits, day: c.day, by: c.rec.family.helper, how: "thumb impression" }; }
    if (a === "sync") { t.online = true; t.result = applyOffline(c, t.item); S.role = "RDO"; }
    if (a === "again") { applyOffline(c, t.item); t.again = true; }
  },
  vehicle() { vehicleIdentified(S.c, "TN 00 XX 0000"); S.tablet = null; S.role = "RDO"; },
  voice() { S.voice = !S.voice; },
  // Start, pause or resume the automatic run. A case that has ended starts again first.
  auto() {
    if (S.auto && S.auto.on) { S.auto.on = false; S.auto.wait = "Paused by you. Press Run to go on."; return; }
    if (S.auto && !S.auto.done) { S.auto.on = true; S.auto.wait = ""; return; }
    if (!autoStep(S)) start();
    S.auto = { on: true, steps: 0, count: { agent: 0, family: 0, officer: 0, helper: 0, gic: 0 }, last: null, wait: "", done: false };
  },
  // One step of the automatic run.
  autostep() {
    const a = S.auto;
    if (!a || !a.on) return;
    const st = autoStep(S);
    if (!st) { const w = autoWait(S); a.wait = w.text; a.done = w.done; if (w.done) a.on = false; return; }
    a.wait = ""; a.steps++; a.count[st.who]++; a.last = st;
    if (st.role) S.role = st.role;
    try { ACT[st.act](st.arg); } catch (e) { a.on = false; a.wait = "Stopped: " + e.message; throw e; }
  },
};

// Every button goes through here. A refused or impossible action shows its reason on the desk.
export function run(act, arg) {
  S.flash = "";
  try { ACT[act](arg); } catch (e) { S.flash = e.message; }
}
