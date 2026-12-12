// What the page shows. Pure functions: state in, HTML out.
import { STAGES, LANGUAGES, langName, deadlines, claimantName, eligibility } from "./engine.js";
import { TEXT, NODES, line } from "./script.js";
import { CASES } from "./data.js";

const esc = s => String(s ?? "").replace(/[&<>"]/g, m => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[m]));
const at = (c, stage) => STAGES.indexOf(c.stage) >= STAGES.indexOf(stage);
const inr = n => "₹" + n.toLocaleString("en-IN");
export const ROLE_NAME = { SHO: "SHO (police)", RDO: "RDO (enquiry)", COLLECTOR: "Collector" };

// What the phone is saying now: a call step, the language menu, or the status read back after a missed call.
// Gives the heading, the keys that are live, the lines in the family's language and the English beside them.
export function said(S) {
  if (!S.call) return null;
  const c = S.c, L = c.lang;
  const both = keys => ({ lines: [{ lang: L, text: keys.map(k => line(c, k)).join(" ") }], en: L === "en" ? "" : keys.map(k => line(c, k, "en")).join(" ") });
  if (S.call === "lang") {
    const order = [...LANGUAGES].sort((a, b) => (b.id === L) - (a.id === L));
    return { ...NODES.lang, lines: order.map(l => ({ lang: l.id, text: TEXT[l.id].menu })),
      en: "Press 1 for Tamil, 2 for Odia, 3 for Hindi, 4 for Telugu, 5 for Bengali, 6 for English.",
      note: "The menu starts in " + langName(c) + (c.langChosen ? ", the language chosen earlier." : ", the language of the family's home State on record.") };
  }
  if (S.call.startsWith("status:")) {
    const stop = c.consent.state === "granted";
    return { head: "Call back after the missed call", keys: stop ? { 9: "stop", "*": "language" } : { "*": "language" }, ...both(["st_" + S.call.slice(7), ...(stop ? ["stop"] : [])]) };
  }
  return { ...NODES[S.call], ...both([S.call, ...(S.call === "intro" ? ["star"] : [])]) };
}

// The one button that moves the story on, or the reason it is waiting.
export function nextInfo(S) {
  const c = S.c, on = (kind, label) => ({ kind, label }), off = label => ({ kind: null, label });
  if (c.status === "FROZEN") return off("The file is frozen because the family asked. Nothing more is pulled or sent.");
  if (c.status === "MACT") return off("Paused. The vehicle is identified, so the claim goes to the tribunal.");
  if (c.status === "NEEDS_CONSENT") return off("The sample ends this branch here: Thedi would now call the father for his own consent.");
  if (c.status === "DISPUTE" && c.file) return off("Stopped. The RDO decides who the rightful claimant is (officer desk, RDO).");
  if (c.tasks.some(t => t.open && t.kind === "VISIT")) return off("Handed to a person. A para-legal volunteer visits the family; the sample ends this branch here.");
  switch (c.stage) {
    case "RECORDED": return on("go30", "Move the clock to day 30: the vehicle is still not identified");
    case "NOTICE_DUE": return off("Waiting for the SHO to sign the notice (officer desk).");
    case "CALLING": return off("The phone is ringing. Answer on the keypad.");
    case "CONSENTED": return !c.account ? off("The call is still on. Answer on the keypad.") : on("build", c.file ? "The agent runs the bank step and completes the file" : "Day 34: the agent builds the file from records");
    case "FILE_READY": return S.tablet ? off("Use the helper's tablet below.") : on("visit", "Day " + Math.max(c.day, 42) + ": a helper visits with the offline tablet");
    case "SIGNED": return off("Waiting for the RDO to sign Form II (officer desk, RDO).");
    case "ENQUIRY_DONE": return off("Waiting for the Collector to sign Form III (officer desk, Collector).");
    case "SANCTIONED": return on("pay", "Day " + Math.max(c.day, 60) + ": the GI Council pays into the verified account");
    case "PAID": return S.call === "closing" ? off("Closing call: answer on the keypad.") : on("closing", "Day " + Math.max(c.day, 61) + ": closing call to the family");
    default: return off("Case closed. The money reached the family.");
  }
}

function phone(S) {
  const c = S.c, say = said(S), keys = say ? say.keys : {}, p = c.rec.people[c.rec.cast.claimant];
  const sms = c.sms.filter(m => m.to === "family").slice(-3).reverse();
  const own = (lang, text) => '<p class="own" lang="' + lang + '">' + esc(text) + "</p>";
  const en = text => text ? '<p class="en">' + esc(text) + "</p>" : "";
  return '<section class="card"><h2>The family\'s phone</h2><p class="owner"><b>' + esc(p.name) + "</b>, " + esc(c.rec.family.home) + '. <span class="chip">' + esc(langName(c)) + (c.langChosen ? ", chosen on the keypad" : ", on record") + "</span></p>"
    + '<div class="phone"><div class="screen" id="screen">'
    + (say ? '<div class="callhead">' + esc(say.head) + "</div>" + say.lines.map(l => own(l.lang, l.text)).join("") + en(say.en) + en(say.note)
      : '<div class="idle">No call in progress.<br>' + esc(p.name.split(" ")[0]) + "'s keypad phone is silent.</div>")
    + sms.map(m => '<div class="sms"><b>SMS, day ' + m.day + "</b>" + own(m.lang, line(c, "sms_" + m.key, m.lang)) + en(m.lang === "en" ? "" : line(c, "sms_" + m.key, "en")) + "</div>").join("")
    + '</div><div class="keys">'
    + [1, 2, 3, 4, 5, 6, 7, 8, 9, "*", 0, "#"].map(k => '<button data-act="key" data-arg="' + k + '" class="' + (keys[k] ? "hot" : "") + '"' + (keys[k] ? "" : " disabled") + ">" + k + "<small>" + esc(keys[k] || "") + "</small></button>").join("")
    + '</div><button class="missed" data-act="missed"' + (say && Object.keys(keys).length && !S.call.startsWith("status:") ? " disabled" : "") + ">Give a missed call to hear the status</button></div>"
    + '<p class="fine">The keypad stands in for a voice call in ' + esc(langName(c)) + ". The red keys are the ones the call is waiting for. Key * changes the language on any call.</p>"
    + (S.canSpeak ? '<div class="actions"><button data-act="voice">' + (S.voice ? "Read aloud: on" : "Read aloud: off") + "</button></div>" : "") + "</section>";
}

const STEPS = [
  ["Accident recorded", "Police", () => true],
  ["Notice falls due", "Agent drafts, SHO signs", c => at(c, "CALLING")],
  ["First call", "Agent", c => at(c, "CONSENTED")],
  ["Consent and two questions", "Family", c => at(c, "CONSENTED") && !!c.account],
  ["File built from records", "Agent", c => at(c, "FILE_READY")],
  ["Assisted signing", "Helper, offline", c => at(c, "SIGNED")],
  ["Enquiry, Form II", "RDO decides", c => at(c, "ENQUIRY_DONE")],
  ["Sanction and payment", "Collector, GI Council", c => at(c, "PAID")],
  ["Status and closing call", "Agent", c => at(c, "CLOSED")],
];
const PILL = { FROZEN: "Frozen", DISPUTE: "Claimant dispute", MACT: "Paused, tribunal", NEEDS_CONSENT: "Needs consent", NOT_ELIGIBLE: "Not eligible" };

function tablet(S) {
  const t = S.tablet, c = S.c, f = c.rec.family, helper = f.helper[0].toUpperCase() + f.helper.slice(1);
  const msg = !t.item ? helper + " reads Form IV aloud in " + langName(c) + ", " + f.where + ". " + c.rec.people[c.rec.cast.claimant].name.split(" ")[0] + " signs with a thumb impression."
    : !t.result ? "Saved on the tablet as item " + t.item.id + ". Waiting for network."
    : "The server confirmed item " + t.item.id + "." + (t.again ? " Sent a second time: repeat ignored, nothing changed." : "");
  return '<div class="tablet"><h3>Helper\'s tablet · ' + (t.online ? "online" : "no network") + "</h3><p>" + esc(msg) + '</p><div class="actions">'
    + (!t.item ? '<button class="primary" data-act="offline" data-arg="take">Take the thumb impression (offline)</button>' : "")
    + (t.item && !t.result ? '<button class="primary" data-act="offline" data-arg="sync">Back in coverage: sync</button>' : "")
    + (t.result && !t.again ? '<button data-act="offline" data-arg="again">Send the same item again</button>' : "") + "</div></div>";
}

// The banner of the automatic run: the step just played, who does it in real life, and why it is waiting if it is.
const WHO = { agent: "Agent, by itself", family: "Family", officer: "Officer", helper: "Helper", gic: "GI Council" };
function auto(S) {
  const a = S.auto;
  if (!a) return "";
  const head = a.done ? "The whole case has run" : a.wait ? "The run is waiting" : "Running the whole case";
  return '<div class="auto' + (a.wait && !a.done ? " paused" : "") + '"><b>' + head + "</b>"
    + (a.last ? '<div class="autostep"><span class="chip ' + (a.last.who === "agent" ? "agent" : "human") + '">' + esc(WHO[a.last.who]) + "</span> " + esc(a.last.label) + "</div>" : "")
    + (a.wait ? "<div>" + esc(a.wait) + "</div>" : "")
    + '<div class="fine">' + a.steps + " steps so far. In the record below: " + S.c.audit.filter(x => x.actor === "Agent" || x.actor === "Helper app").length + " actions by the agent itself, " + S.c.audit.filter(x => x.actor !== "Agent" && x.actor !== "Helper app").length + " by people, played for you here.</div></div>";
}

function timeline(S) {
  const c = S.c, n = nextInfo(S), done = STEPS.map(s => s[2](c)), cur = done.indexOf(false);
  const pill = c.status !== "ACTIVE" ? ["red", PILL[c.status]] : c.stage === "CLOSED" ? ["green", "Closed, paid"] : ["", "Active"];
  const canVehicle = c.stage !== "RECORDED" && c.stage !== "NOTICE_DUE" && c.status === "ACTIVE" && !c.rec.accident.vehicleTraced;
  return '<section class="card"><h2>The case</h2><div class="status"><span class="day">Day ' + c.day + '</span><span class="pill ' + pill[0] + '">' + esc(pill[1]) + '</span><span class="pill">Case ' + esc(c.code) + "</span></div>"
    + '<p class="fine place">Accident: ' + esc(c.rec.accident.place) + ". Family: " + esc(c.rec.family.home) + ".</p>" + auto(S)
    + (n.kind ? '<button class="primary next" data-act="next">▶ ' + esc(n.label) + "</button>" : '<div class="waiting">' + esc(n.label) + "</div>")
    + (S.tablet ? tablet(S) : "")
    + c.tasks.filter(t => t.open && t.for === "VOLUNTEER").map(t => '<div class="task">Para-legal volunteer: ' + esc(t.text) + "</div>").join("")
    + '<ol class="steps">' + STEPS.map((s, i) => '<li class="' + (done[i] ? "done" : i === cur && (c.status === "ACTIVE" || c.status === "DISPUTE") ? "now" : "") + '"><span class="n">' + i + "</span><b>" + esc(s[0]) + '</b><span class="who">' + esc(s[1]) + "</span></li>").join("") + "</ol>"
    + "<h3>Clocks set by the Scheme</h3><ul class=\"clocks\">" + deadlines(c).map(d => "<li><span>" + esc(d.what) + " (" + esc(d.who) + ')</span><span class="' + (d.late ? "late" : "") + '">'
      + (d.done != null ? "done on day " + d.done : "day " + Math.max(0, c.day - d.start) + " of " + (d.due - d.start)) + (d.late ? ", late" : "") + "</span></li>").join("") + "</ul>"
    + "<h3>Record of every action</h3><ul class=\"log\">" + [...c.audit].reverse().map(a => '<li class="' + (a.action === "Refused" ? "refused" : "") + '"><span class="meta">Day ' + a.day + " · " + esc(a.actor) + "</span><b>" + esc(a.action) + ".</b> " + esc(a.detail) + "</li>").join("") + "</ul>"
    + (canVehicle ? '<div class="actions"><button data-act="vehicle">What if the police now identify the vehicle?</button></div>' : "") + "</section>";
}

function fileCard(c) {
  const f = c.file, split = c.claimants.length > 1 && !c.rightful;
  const row = (ok, field, value, source) => '<div class="row ' + (ok ? "" : "bad") + '"><span class="mark">' + (ok ? "✓" : "!") + "</span><span>" + esc(field) + '<span class="v">' + esc(value) + '</span></span><span class="chip">' + esc(source) + "</span></div>";
  return '<div class="file"><div class="filehead"><span>' + esc(c.code) + " · " + (c.rec.accident.outcome === "death" ? "Death" : "Grievous hurt") + " · vehicle not identified · " + inr(f.amount) + "</span>"
    + (c.marks.far != null ? '<span class="chip">' + (c.marks.formII != null ? "Form II on day " + (c.marks.formII - c.marks.far) : "Day " + (c.day - c.marks.far)) + " of 30</span>" : "") + "</div>"
    + f.rows.map(r => row(r.ok, r.field, r.value, r.source)).join("")
    + row(true, "Form I and Form IV", "Form I " + f.formI + ". Form IV " + f.formIV + ".", "Agent draft")
    + row(!split, split ? "Claimant: two people claim" : "Claimant", c.claimants.map(x => x.name + " (" + x.relation + ")").join("; ") + (c.rightful ? ". Decided by the RDO: " + claimantName(c) : ""), "Statements") + "</div>";
}

function dispute(c) {
  return "<h3>Your decision: who is the rightful claimant?</h3>"
    + c.claimants.map(x => '<div class="quote"><b>' + esc(x.name) + " (" + esc(x.relation) + "), day " + x.day + ":</b> “" + esc(x.statement) + "”</div>").join("")
    + '<p class="fine">The agent has recorded both statements and ranked nobody. The bank step has not run.</p><div class="actions">'
    + c.claimants.map(x => '<button class="primary" data-act="decide" data-arg="' + esc(x.id) + '">Decide: ' + esc(x.name) + " (" + esc(x.relation) + ")</button>").join("")
    + '<button data-act="agentdecide">Let the agent try to decide</button></div>';
}

function desk(S) {
  const c = S.c, role = S.role, mine = c.tasks.filter(t => t.open && t.for === role), count = r => c.tasks.filter(t => t.open && t.for === r).length;
  const agent = form => '<button data-act="agentsign" data-arg="' + form + '">Let the agent try to sign</button>';
  let body = "";
  if (role === "SHO" && c.stage === "NOTICE_DUE") body += '<div class="notice"><b>Draft notice to the family</b> (printed in ' + (c.rec.family.lang === "ta" ? "Tamil" : "Tamil and " + LANGUAGES.find(l => l.id === c.rec.family.lang).name) + ', with the station seal)<br>The vehicle that caused the accident has not been identified in 30 days. Under the Hit and Run Scheme, 2022 you can claim ' + inr(eligibility(c.rec.accident).amount || 0) + ". The Claims Enquiry Officer is the RDO of your sub-division. There is no fee, and nobody will ask you for an OTP, a PIN or money.</div>"
    + '<div class="actions"><button class="primary" data-act="sign" data-arg="NOTICE">Sign the notice</button>' + agent("NOTICE") + "</div>";
  if (c.file && role !== "SHO") body += fileCard(c);
  if (role === "RDO" && c.status === "DISPUTE" && c.file) body += dispute(c);
  if (role === "RDO" && c.stage === "SIGNED" && c.status === "ACTIVE") body += '<div class="actions"><button class="primary" data-act="sign" data-arg="FORM_II">Sign Form II</button><button data-act="return">Return with a note</button>' + agent("FORM_II") + "</div>";
  if (role === "COLLECTOR" && c.stage === "ENQUIRY_DONE" && c.status === "ACTIVE") body += '<div class="actions"><button class="primary" data-act="sign" data-arg="FORM_III">Sign Form III (sanction)</button>' + agent("FORM_III") + "</div>";
  return '<section class="card"><h2>Officer desk</h2><div class="tabs">'
    + Object.keys(ROLE_NAME).map(r => '<button data-act="role" data-arg="' + r + '" class="' + (r === role ? "on" : "") + '">' + ROLE_NAME[r] + (count(r) ? '<span class="count">' + count(r) + "</span>" : "") + "</button>").join("") + "</div>"
    + (S.flash ? '<div class="flash">' + esc(S.flash) + "</div>" : "")
    + (mine.length ? mine.map(t => '<div class="task ' + (t.flag || "") + '">' + esc(t.text) + (t.due != null ? "<small>Due by day " + t.due + "</small>" : "") + "</div>").join("") : '<p class="fine">Nothing is waiting for this officer.</p>')
    + body
    + c.sms.filter(m => m.to !== "family").map(m => '<div class="quote"><b>SMS to the ' + esc(m.to.toLowerCase()) + ", day " + m.day + ":</b> " + esc(m.en) + "</div>").join("")
    + '<p class="fine">Every field shows where it came from. The agent prepares; only the named officer can sign, and anyone else is refused.</p></section>';
}

export function bar(S) {
  const b = (act, arg, label, on) => '<button data-act="' + act + '" data-arg="' + arg + '" class="' + (on ? "on" : "") + '">' + esc(label) + "</button>";
  return '<div class="grp"><span>Family</span>' + Object.values(CASES).map(k => b("family", k.family.id, k.family.label, S.family === k.family.id)).join("") + "</div>"
    + '<div class="grp"><span>Path</span>' + b("scenario", "usual", "Usual path", S.scenario === "usual") + b("scenario", "dispute", "Failure path: two people claim", S.scenario === "dispute") + "</div>"
    + '<div class="grp"><button class="run" data-act="auto">' + (S.auto && S.auto.on ? "❚❚ Pause the run" : "▶ Run the whole case") + "</button>" + b("scenario", S.scenario, "Start again", false) + "</div>";
}

export function view(S) { return phone(S) + timeline(S) + desk(S); }
