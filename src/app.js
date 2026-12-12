// The page: it draws the story from src/play.js, reads the call aloud if asked, and keeps the automatic run moving.
import { LANGUAGES } from "./engine.js";
import { S, start, run } from "./play.js";
import { view, bar, said } from "./view.js";
import { autoStep } from "./auto.js";

S.canSpeak = "speechSynthesis" in window;
window.thedi = S;   // so the state can be read in the browser console

// Read the current call step aloud with the browser's own voice: in the family's language if the browser has that voice, in English otherwise.
function speak() {
  const say = said(S);
  if (!S.voice || !S.canSpeak) return;
  try {
    speechSynthesis.cancel();
    if (!say) return;
    const l = say.lines.length === 1 ? LANGUAGES.find(x => x.id === say.lines[0].lang) : null;
    const v = l && speechSynthesis.getVoices().find(x => (x.lang || "").toLowerCase().startsWith(l.id));
    const u = new SpeechSynthesisUtterance(v ? say.lines[0].text : say.en || say.lines[0].text);
    if (v) u.voice = v;
    u.lang = v ? v.lang : "en-IN";
    speechSynthesis.speak(u);
  } catch (e) { /* the page works without a voice */ }
}

let heard = "";
function render() {
  document.getElementById("bar").innerHTML = bar(S);
  document.getElementById("app").innerHTML = view(S);
  const now = S.voice + "|" + S.call + "|" + S.c.lang;
  if (now !== heard) { heard = now; speak(); }
}
function go(act, arg) { run(act, arg); render(); }

document.addEventListener("click", e => {
  const b = e.target.closest("[data-act]");
  if (b && !b.disabled) go(b.dataset.act, b.dataset.arg);
});

// ?s=dispute opens the failure path, ?f=tn the family in Tamil Nadu (the page opens on the family in Odisha), ?auto=1 starts the automatic run, ?ms=800 sets its pace.
const q = new URLSearchParams(location.search);

// The automatic run: one step every 1.6 seconds unless ?ms says otherwise. While it waits for a person, the page is left alone.
setInterval(() => { if (S.auto && S.auto.on && (autoStep(S) || !S.auto.wait)) go("autostep"); }, Math.max(100, Number(q.get("ms")) || 1600));
start(q.get("s") === "dispute" ? "dispute" : "usual", q.get("f") === "tn" ? "tn" : "od");
if (q.get("auto")) run("auto");
render();
