import test from "node:test";
import assert from "node:assert/strict";
import { S, start, run } from "../src/play.js";
import { autoStep } from "../src/auto.js";
import { said, view, bar } from "../src/view.js";
import { CASES } from "../src/data.js";

function go() { let n = 0; while (S.auto.on && !S.auto.wait && n++ < 80) run("autostep"); }

// Has to stay the first test of this file: it reads the state before any other test has chosen a family.
test("the sample opens on the family in Odisha, and her first call starts in Odia", () => {
  assert.equal(S.family, "od"); assert.equal(Object.keys(CASES)[0], "od");
  assert.ok(bar(S).indexOf("Sasmita") < bar(S).indexOf("Selvi"));
  start(); run("next"); run("sign", "NOTICE");
  assert.equal(S.c.rec.family.id, "od"); assert.equal(S.call, "lang"); assert.equal(said(S).lines[0].lang, "or");
  run("key", "2");
  assert.equal(S.c.lang, "or"); assert.equal(S.c.langChosen, true); assert.match(said(S).lines[0].text, /[\u0B00-\u0B7F]/);
});

for (const f of ["tn", "od"]) test("automatic run, usual path, family " + f + ": from the accident record to the closing call", () => {
  start("usual", f); run("auto"); go();
  const c = S.c;
  assert.equal(S.flash, ""); assert.equal(c.stage, "CLOSED"); assert.equal(S.auto.done, true); assert.equal(S.auto.on, false);
  assert.equal(c.lang, CASES[f].family.lang); assert.equal(c.langChosen, true);
  assert.ok(c.sms.filter(m => m.to === "family").every(m => m.lang === c.lang));
  assert.deepEqual(c.audit.filter(a => a.action.startsWith("Signed")).map(a => a.actor), ["SHO", "RDO", "COLLECTOR"]);
  assert.deepEqual([S.auto.steps, S.auto.count], [16, { agent: 5, family: 6, officer: 3, helper: 1, gic: 1 }]);
  assert.equal(c.audit.filter(a => a.action.startsWith("Pulled the record")).length, 4);
  assert.ok(c.file.formIV.includes(f === "od" ? "read aloud in Odia by the CSC operator" : "read aloud in Tamil by the para-legal volunteer"));
  assert.ok(view(S).length > 2000 && bar(S).includes("Run the whole case"));
});

for (const f of ["od", "tn"]) test("automatic run, failure path, family " + f + ": it stops at the RDO's decision and goes on only after it", () => {
  start("dispute", f); run("auto"); go();
  const c = S.c;
  assert.equal(c.status, "DISPUTE"); assert.equal(S.auto.on, true); assert.equal(S.auto.done, false);
  assert.match(S.auto.wait, /only the RDO/);
  assert.equal(autoStep(S), null); assert.equal(c.account.verified, false);
  run("agentdecide");
  assert.match(S.flash, /Refused/); assert.equal(c.status, "DISPUTE"); assert.equal(S.auto.on, true);
  S.role = "RDO"; run("decide", CASES[f].cast.claimant);
  assert.equal(c.status, "ACTIVE");
  let n = 0; while (S.auto.on && n++ < 80) run("autostep");
  assert.equal(c.stage, "CLOSED"); assert.equal(c.account.verified, true); assert.equal(S.auto.done, true);
});

test("key * changes the language in the middle of a call and returns to the same question; key 9 still stops", () => {
  start("usual", "tn"); run("next"); run("sign", "NOTICE");
  assert.equal(S.call, "lang"); assert.equal(said(S).lines.length, 6); assert.equal(said(S).lines[0].lang, "ta");
  run("key", "1"); run("key", "1"); run("key", "1");
  assert.equal(S.call, "q1"); assert.match(said(S).lines[0].text, /[\u0B80-\u0BFF]/);
  run("key", "*"); assert.equal(S.call, "lang");
  run("key", "3");
  assert.equal(S.call, "q1"); assert.equal(S.c.lang, "hi"); assert.match(said(S).lines[0].text, /[\u0900-\u097F]/);
  assert.equal(S.c.consent.state, "granted");
  run("key", "9");
  assert.equal(S.c.status, "FROZEN"); assert.equal(S.c.callData.length, 0); assert.equal(S.c.sms.at(-1).lang, "hi");
});

test("the run can be paused and resumed, and a hand-played case can be finished by the run", () => {
  start("usual", "tn"); run("auto"); run("autostep"); run("autostep");
  run("auto"); assert.equal(S.auto.on, false); run("autostep"); assert.equal(S.auto.steps, 2);
  run("auto"); go();
  assert.equal(S.c.stage, "CLOSED");
  run("auto"); assert.equal(S.c.stage, "RECORDED"); assert.equal(S.auto.steps, 0);
});
