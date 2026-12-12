import test from "node:test";
import assert from "node:assert/strict";
import { LANGUAGES, openCase, tick, sign, setLanguage, grantConsent } from "../src/engine.js";
import { TEXT, NODES, line } from "../src/script.js";
import { CASE_OD, CONSENT_ITEMS } from "../src/data.js";
import { nameMatch, THRESHOLD } from "../src/names.js";

// The danda (U+0964, U+0965) sits in the Devanagari block but ends sentences in Odia and Bengali too, so it is left out.
const SCRIPT = { ta: /[\u0B80-\u0BFF]/, or: /[\u0B00-\u0B7F]/, hi: /[\u0900-\u0963\u0966-\u097F]/, te: /[\u0C00-\u0C7F]/, bn: /[\u0980-\u09FF]/, en: /[a-z]/ };

test("every language has every line, with the same blanks to fill", () => {
  const blanks = s => (s.match(/\{\w+\}/g) || []).sort().join();
  for (const l of LANGUAGES) {
    assert.deepEqual(Object.keys(TEXT[l.id]).sort(), Object.keys(TEXT.en).sort(), l.name);
    for (const k in TEXT.en) {
      assert.ok(TEXT[l.id][k].trim().length > 3, l.name + " " + k);
      assert.equal(blanks(TEXT[l.id][k]), blanks(TEXT.en[k]), l.name + " " + k);
    }
  }
});

test("each language is written in its own script, with no letters of another, and its menu line names its own key", () => {
  for (const l of LANGUAGES) {
    for (const k in TEXT[l.id]) {
      assert.match(TEXT[l.id][k], SCRIPT[l.id], l.name + " " + k);
      for (const o of LANGUAGES) if (o.id !== l.id && o.id !== "en") assert.doesNotMatch(TEXT[l.id][k], SCRIPT[o.id], l.name + " " + k + " has " + o.name + " letters");
    }
    assert.ok(TEXT[l.id].menu.includes(l.key), l.name);
    assert.equal(NODES.lang.keys[l.key], l.name);
  }
});

test("a line is filled from the case: the victim's name in that script, the account, the code", () => {
  const c = openCase(CASE_OD);
  assert.ok(line(c, "intro", "or").includes("ରମେଶ"));
  assert.ok(line(c, "intro", "ta").includes("ரமேஷ்"));
  assert.ok(line(c, "q2", "hi").includes("xx7302"));
  assert.ok(line(c, "sms_code", "bn").includes("TH9R2M"));
  for (const l of LANGUAGES) for (const k in TEXT.en) assert.doesNotMatch(line(c, k, l.id), /[{}]/, l.name + " " + k);
});

test("the language is the family's choice, and an SMS keeps the language it was sent in", () => {
  const c = openCase(CASE_OD), p = CASE_OD.people.sasmita;
  assert.equal(c.lang, "or"); assert.equal(c.langChosen, false);
  tick(c, 30); sign(c, "SHO", "NOTICE");
  setLanguage(c, p, "hi");
  assert.equal(c.lang, "hi"); assert.equal(c.langChosen, true);
  grantConsent(c, p, CONSENT_ITEMS);
  setLanguage(c, p, "or");
  assert.equal(c.sms.at(-1).lang, "hi");
  assert.deepEqual(c.audit.filter(a => a.action.includes("the language")).map(a => a.action.split(" ")[0]), ["Chose", "Changed"]);
  assert.throws(() => setLanguage(c, p, "xx"), /Unknown language/);
});

test("names in the second case: a Tamil FIR against an English certificate, and two spellings of one surname", () => {
  assert.ok(nameMatch("ரமேஷ் சாஹு", "Ramesh Sahu") >= THRESHOLD);
  assert.equal(nameMatch("Sasmita Sahu", "SASMITA SAHOO"), 1);
  assert.ok(nameMatch("Sasmita Sahu", "BHAGABAN SAHU") < THRESHOLD);
});
