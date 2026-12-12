// What the family hears and reads, in six languages. The text of each language is in src/say/.
// Each call asks one thing at a time and takes its answer from the keypad.
import ta from "./say/ta.js";
import or from "./say/or.js";
import hi from "./say/hi.js";
import te from "./say/te.js";
import bn from "./say/bn.js";
import en from "./say/en.js";

export const TEXT = { ta, or, hi, te, bn, en };

// Each step of a call: its heading on the page, and what each key means there.
const STAR = { "*": "language" };
export const NODES = {
  lang: { head: "Choose a language", keys: { 1: "Tamil", 2: "Odia", 3: "Hindi", 4: "Telugu", 5: "Bengali", 6: "English" } },
  intro: { head: "Call from the police station", keys: { 1: "continue", 9: "stop", 0: "a person", ...STAR } },
  consent: { head: "Consent", keys: { 1: "agree", 9: "stop", 0: "a person", ...STAR } },
  q1: { head: "Question 1 of 2", keys: { 1: "yes", 2: "no", 9: "stop", ...STAR } },
  q2: { head: "Question 2 of 2", keys: { 1: "yes", 2: "no", 9: "stop", ...STAR } },
  end1: { head: "Call ended", keys: {} },
  closing: { head: "Closing call", keys: { 1: "yes", 2: "no", ...STAR } },
  thanks: { head: "Call ended", keys: {} },
  notyet: { head: "Call ended", keys: {} },
  stopped: { head: "Call ended", keys: {} },
  person: { head: "Call ended", keys: {} },
};

// A line of text for this case in one language: the victim's name in that script, the account, the case code.
export function line(c, key, lang = c.lang) {
  const v = { victim: c.rec.family.victim[lang], last4: c.rec.records.bank[c.rec.cast.claimant].last4, code: c.code };
  return TEXT[lang][key].replace(/\{(\w+)\}/g, (m, k) => v[k] ?? m);
}
