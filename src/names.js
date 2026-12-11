// Match a name written in Tamil script against the same name in English letters.
// A Tamil FIR, an English Aadhaar name and a bank record have to be recognised as one person, or sent to a human.
// Tamil writes k/g, t/d, p/b and s/ch with one letter each, so those pairs are folded before comparing.

const CONS = { "க": "k", "ங": "ng", "ச": "s", "ஞ": "nj", "ட": "t", "ண": "n", "த": "th", "ந": "n", "ப": "p", "ம": "m", "ய": "y", "ர": "r", "ல": "l", "வ": "v", "ழ": "zh", "ள": "l", "ற": "r", "ன": "n", "ஜ": "j", "ஷ": "sh", "ஸ": "s", "ஹ": "h" };
const SIGN = { "ா": "aa", "ி": "i", "ீ": "ee", "ு": "u", "ூ": "oo", "ெ": "e", "ே": "e", "ை": "ai", "ொ": "o", "ோ": "o", "ௌ": "au" };
const VOWEL = { "அ": "a", "ஆ": "aa", "இ": "i", "ஈ": "ee", "உ": "u", "ஊ": "oo", "எ": "e", "ஏ": "e", "ஐ": "ai", "ஒ": "o", "ஓ": "o", "ஔ": "au" };
const PULLI = "்";

export const THRESHOLD = 0.8;   // below this, a person looks at both records
export const INITIAL = 0.88;    // an initial against a full name ("M" and "Murugan") counts, but not fully

export function transliterate(s) {
  const ch = [...s.normalize("NFC")];
  let out = "";
  for (let i = 0; i < ch.length; i++) {
    const c = ch[i], n = ch[i + 1];
    if (CONS[c]) {
      out += CONS[c];
      if (n === PULLI) i++;
      else if (SIGN[n]) { out += SIGN[n]; i++; }
      else out += "a";
    } else out += VOWEL[c] || c;
  }
  return out;
}

// Lower case, one spelling for sounds Tamil does not tell apart, no doubled letters. Returns the name as tokens.
export function fold(name) {
  return transliterate(String(name)).toLowerCase().replace(/[^a-z\s]/g, " ")
    .replace(/th|dh/g, "t").replace(/sh|ch/g, "s").replace(/zh/g, "l")
    .replace(/g/g, "k").replace(/d/g, "t").replace(/b/g, "p").replace(/j/g, "s")
    .replace(/aa/g, "a").replace(/ee/g, "i").replace(/oo/g, "u")
    .replace(/(.)\1+/g, "$1")
    .trim().split(/\s+/).filter(Boolean);
}

function distance(a, b) {
  let row = Array.from({ length: b.length + 1 }, (_, j) => j);
  for (let i = 1; i <= a.length; i++) {
    const next = [i];
    for (let j = 1; j <= b.length; j++) next[j] = Math.min(row[j] + 1, next[j - 1] + 1, row[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    row = next;
  }
  return row[b.length];
}

function similar(a, b) {
  if (a === b) return 1;
  if (a.length === 1 || b.length === 1) return a[0] === b[0] ? INITIAL : 0;
  return 1 - distance(a, b) / Math.max(a.length, b.length);
}

// 0 to 1. Each word of the shorter name is paired with its best partner in the longer one.
export function nameMatch(x, y) {
  const a = fold(x), b = fold(y);
  if (!a.length || !b.length) return 0;
  const [short, long] = a.length <= b.length ? [a, b] : [b, a];
  const used = new Set();
  let total = 0;
  for (const t of short) {
    let best = 0, at = -1;
    long.forEach((u, i) => { if (!used.has(i)) { const v = similar(t, u); if (v > best) { best = v; at = i; } } });
    if (at >= 0) used.add(at);
    total += best;
  }
  return Math.round(100 * total / short.length) / 100;
}
