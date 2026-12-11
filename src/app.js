// The page: its state, the action behind every button, and the order in which the story runs.
import { openCase, tick, sign, grantConsent, withdrawConsent, addClaimant, resolveDispute, noteCall, log } from "./engine.js";
import { decline, handOver, confirmAccount, buildFile, applyOffline, returnFile, pay, confirmCredit, vehicleIdentified, statusKey } from "./file.js";
import { CASE, CONSENT_ITEMS } from "./data.js";
import { STATUS } from "./script.js";
import { view, bar, nextInfo, said } from "./view.js";

const P = CASE.people;
const S = { scenario: "usual", c: null, call: null, role: "SHO", tablet: null, flash: "", visits: 0, voice: false, canSpeak: "speechSynthesis" in window };
window.thedi = S;   // so the state can be read in the browser console

function start(scenario) { Object.assign(S, { scenario, c: openCase(CASE), call: null, role: "SHO", tablet: null, flash: "", visits: 0 }); }
const day = d => tick(S.c, Math.max(S.c.day, d));

// Read the current call step aloud with the browser's own voice: Tamil if the browser has one, English otherwise.
function speak() {
  const say = said(S);
  if (!S.voice || !S.canSpeak || !say) return;
  try {
    const ta = speechSynthesis.getVoices().find(v => (v.lang || "").toLowerCase().startsWith("ta"));
    const u = new SpeechSynthesisUtterance(ta ? say.ta : say.en);
    if (ta) u.voice = ta;
    u.lang = ta ? ta.lang : "en-IN";
    speechSynthesis.cancel(); speechSynthesis.speak(u);
  } catch (e) { /* the page works without a voice */ }
}
function ring(node) { S.call = node; speak(); }

// The steps that happen without a person: the clock, the agent's work, the GI Council's payment.
const NEXT = {
  go30() { day(30); S.role = "SHO"; },
  build() {
    const c = S.c;
    if (!c.file) day(34);
    if (S.scenario === "dispute" && c.claimants.length < 2) addClaimant(c, P.kannan);   // the father rings the station about the same case
    buildFile(c);
    S.role = "RDO";
  },
  visit() { day(42); S.tablet = { online: false, item: null, result: null, again: false }; },
  pay() { day(60); pay(S.c, "GI Council"); },
  closing() { day(61); ring("closing"); },
};

// The family's keypad. Key 9 stops the case on any call; key 0 asks for a person.
function key(k) {
  const c = S.c, node = S.call, say = said(S);
  if (!say || !say.keys[k]) return;
  noteCall(c, node, k);
  if (k === "9") { if (c.consent.state === "granted") withdrawConsent(c, P.selvi); else decline(c, P.selvi); S.tablet = null; return ring("stopped"); }
  if (k === "0") { handOver(c, "The family asked for a person (pressed 0)."); return ring("person"); }
  if (node === "intro") return ring("consent");
  if (node === "consent") { grantConsent(c, P.selvi, CONSENT_ITEMS); return ring("q1"); }
  if (node === "q1") {
    if (k === "1") { addClaimant(c, P.selvi); return ring("q2"); }
    handOver(c, "The person on the call says she is not the claimant (pressed 2)."); return ring("person");
  }
  if (node === "q2") {
    if (k === "1") { confirmAccount(c, P.selvi); return ring("end1"); }
    handOver(c, "The account read out is not the right one (pressed 2)."); return ring("person");
  }
  if (node === "closing") { confirmCredit(c, P.selvi, k === "1"); if (k !== "1") S.role = "RDO"; return ring(k === "1" ? "thanks" : "notyet"); }
}

const ACT = {
  scenario(a) { start(a); },
  next() { const n = nextInfo(S); if (n.kind) NEXT[n.kind](); },
  key(a) { key(a); },
  missed() {
    const k = statusKey(S.c);
    log(S.c, P.selvi.name, "Gave a missed call", "Called back with the status: " + STATUS[k].en);
    ring("status:" + k);
  },
  role(a) { S.role = a; },
  sign(a) {
    if (a === "FORM_II") day(42);
    if (a === "FORM_III") day(50);
    sign(S.c, S.role, a);
    if (a === "NOTICE") ring("intro");
    if (a === "FORM_II") { S.tablet = null; S.role = "COLLECTOR"; }
  },
  agentsign(a) { sign(S.c, "Agent", a); },
  agentdecide() { resolveDispute(S.c, "Agent", S.c.claimants[0].id, "its own reading"); },
  decide(a) { resolveDispute(S.c, S.role, a, "the legal-heir certificate from the Tahsildar"); },
  return() { returnFile(S.c, S.role, "The thumb impression is unclear. Please take it again."); S.tablet = null; },
  offline(a) {
    const c = S.c, t = S.tablet;
    if (a === "take") { S.visits++; t.item = { id: c.code + "-sig-" + S.visits, day: c.day, by: "the para-legal volunteer", how: "thumb impression" }; }
    if (a === "sync") { t.online = true; t.result = applyOffline(c, t.item); S.role = "RDO"; }
    if (a === "again") { applyOffline(c, t.item); t.again = true; }
  },
  vehicle() { vehicleIdentified(S.c, "TN 00 XX 0000"); S.tablet = null; S.role = "RDO"; },
  voice() { S.voice = !S.voice; if (S.voice) speak(); else speechSynthesis.cancel(); },
};

function render() {
  document.getElementById("bar").innerHTML = bar(S);
  document.getElementById("app").innerHTML = view(S);
}

// Every button carries data-act (and sometimes data-arg). A refused or impossible action shows its reason on the desk.
function run(act, arg) {
  S.flash = "";
  try { ACT[act](arg); } catch (e) { S.flash = e.message; }
  render();
}
document.addEventListener("click", e => {
  const b = e.target.closest("[data-act]");
  if (b && !b.disabled) run(b.dataset.act, b.dataset.arg);
});

start(new URLSearchParams(location.search).get("s") === "dispute" ? "dispute" : "usual");
render();
