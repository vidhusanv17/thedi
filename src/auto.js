// The whole case, played without clicks. Every step goes through the same action as its button on the page,
// so the automatic run cannot do anything the rules refuse.
import { LANGUAGES } from "./engine.js";
import { nextInfo, said } from "./view.js";

// The next step of the story: the action, who does it in real life, and a line for the banner.
// Returns null when the case has ended, or when a person has to make a decision the run must not make.
export function autoStep(S) {
  const c = S.c, n = nextInfo(S), say = said(S), first = c.rec.people[c.rec.cast.claimant].name.split(" ")[0];
  const step = (who, label, act, arg, role) => ({ who, label, act, arg, role });
  if (c.status !== "ACTIVE") return null;
  if (S.call === "lang") {
    const l = LANGUAGES.find(x => x.id === c.rec.family.lang);
    return step("family", first + " presses " + l.key + ": " + l.name, "key", l.key);
  }
  if (say && say.keys[1]) return step("family", first + " presses 1: " + say.keys[1], "key", "1");
  if (S.tablet && !S.tablet.item) return step("helper", "The helper takes the thumb impression, with no network", "offline", "take");
  if (S.tablet && !S.tablet.result) return step("agent", "Back in coverage: the helper's app syncs the signature", "offline", "sync");
  if (n.kind) return step(n.kind === "pay" ? "gic" : "agent", n.label, "next");
  if (c.stage === "NOTICE_DUE") return step("officer", "The SHO reads the draft and signs the notice", "sign", "NOTICE", "SHO");
  if (c.stage === "SIGNED") return step("officer", "The RDO checks the file and signs Form II", "sign", "FORM_II", "RDO");
  if (c.stage === "ENQUIRY_DONE") return step("officer", "The Collector signs Form III, the sanction", "sign", "FORM_III", "COLLECTOR");
  return null;
}

// Why the run is not moving, and whether that is the end of the case.
export function autoWait(S) {
  const c = S.c;
  if (c.status === "DISPUTE") return { done: false, text: "Stopped here on purpose. Two people claim, and only the RDO may decide who is entitled. Decide on the officer desk; the run then goes on by itself." };
  if (c.stage === "CLOSED" && c.status === "ACTIVE") return { done: true, text: "Day " + c.day + ": the money has reached the family. Three officers signed; the agent decided nothing." };
  return { done: true, text: nextInfo(S).label };
}
