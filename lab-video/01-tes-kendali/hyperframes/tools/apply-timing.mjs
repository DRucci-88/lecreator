// Menyesuaikan waktu animasi dengan narasi asli.
// Membaca subs/timing.json + subs/words.json (hasil tools/tts-elevenlabs.mjs), lalu menulis ulang:
//   - index.html: mulai/durasi tiap adegan, durasi video, dan mengaktifkan <audio id="narasi">
//   - konstanta `const T = {...}` di compositions/hook.html, kotak.html, penutup.html
// Pakai: node tools/apply-timing.mjs   (lalu: node tools/build-captions.mjs)
import { readFileSync, writeFileSync } from "node:fs";

const timing = JSON.parse(readFileSync("subs/timing.json", "utf8"));
const words = JSON.parse(readFileSync("subs/words.json", "utf8"));
const S = Object.fromEntries(timing.scenes.map((s) => [s.scene, s]));
const r = (n) => Math.round(n * 100) / 100;
const end = (id) => S[id].start + S[id].duration;

// Cari kata (waktu video) di sebuah adegan; nth = kemunculan ke-n (0 = pertama, -1 = terakhir)
function word(scene, text, nth = 0) {
  const norm = (s) => s.toLowerCase().replace(/[^\p{L}\p{N}-]/gu, "");
  const hits = words.filter((w) => w.scene === scene && norm(w.text) === norm(text));
  const w = nth < 0 ? hits[hits.length + nth] : hits[nth];
  if (!w) throw new Error(`Kata "${text}" tidak ditemukan di ${scene}. Naskah berubah? Sesuaikan tools/apply-timing.mjs.`);
  return w.start;
}
// Akhir bagian sebelum "(jeda)" di adegan kuis
const beforePause = (id) => S[id].start + S[id].parts[0].start + S[id].parts[0].duration;

// ---------- Adegan (sub-komposisi) ----------
const hook = { start: 0, dur: S.s01.duration };
const kotak = { start: S.s02.start, dur: end("s08") - S.s02.start };
const penutup = { start: S.s09.start, dur: S.s09.duration };
const endcard = { start: S.s10.start, dur: S.s10.duration };
const total = endcard.start + endcard.dur;

// ---------- index.html ----------
let idx = readFileSync("index.html", "utf8");
function host(id, start, dur) {
  const re = new RegExp(`(id="${id}"[\\s\\S]*?data-start=")[^"]*("[\\s\\S]*?data-duration=")[^"]*(")`);
  if (!re.test(idx)) throw new Error(`Host #${id} tidak ditemukan di index.html`);
  idx = idx.replace(re, `$1${r(start)}$2${r(dur)}$3`);
}
idx = idx.replace(/(data-composition-id="main"[\s\S]*?data-duration=")[^"]*(")/, `$1${r(total)}$2`);
host("hook", hook.start, hook.dur);
host("kotak", kotak.start, kotak.dur);
host("penutup", penutup.start, penutup.dur);
host("endcard", endcard.start, endcard.dur);
host("captions", 0, endcard.start);
// Aktifkan narasi
idx = idx.replace(/<!--\s*(<audio id="narasi"[^>]*><\/audio>)\s*-->/, "$1");
idx = idx.replace(/(<audio id="narasi"[^>]*?)(\s*data-duration="[^"]*")?(\s*data-track-index)/, `$1 data-duration="${r(endcard.start)}"$3`);
writeFileSync("index.html", idx);

// ---------- Konstanta T ----------
function setT(file, block) {
  const f = `compositions/${file}`;
  const src = readFileSync(f, "utf8");
  const re = /const T = \{[^\n]*\};|const T = \{[\s\S]*?\n    \};/;
  if (!re.test(src)) throw new Error(`Blok "const T" tidak ditemukan di ${f}`);
  writeFileSync(f, src.replace(re, block));
}

// hook (lokal = waktu video)
setT("hook.html", `const T = { q0: ${r(word("s01", "Ini"))}, gap: 0.38, out: ${r(hook.dur - 0.25)} };`);

// kotak (lokal = waktu video - mulai kotak)
const K = (t) => r(t - kotak.start);
const quiz = [
  ["s03", 1, "R"],
  ["s04", 2, "L"],
  ["s05", 3, "R"],
  ["s06", 4, "L"],
  ["s07", 5, "R"],
].map(([id, n, side]) => {
  const start = K(S[id].start);
  const cd = r(beforePause(id) - S[id].start + 0.05);
  return `        { n: ${n}, start: ${start}, cd: ${cd}, side: "${side}"${n === 5 ? ", heavy: true" : ""} },`;
});
const dan = word("s07", "Dan");
setT(
  "kotak.html",
  `const T = {
      when: 0.2,
      name: ${K(word("s02", "Epictetus,"))},
      sub: ${K(word("s02", "filsuf"))},
      boxes: ${K(word("s02", "dua", -1))},
      kiri: ${K(word("s02", "Kiri:"))},
      kanan: ${K(word("s02", "Kanan:"))},
      epiOut: ${K(S.s03.start - 0.6)},
      quiz: [
${quiz.join("\n")}
      ],
      bubbles: [${[0.2, 0.8, 1.4, 2.0].map((d) => K(dan + d)).join(", ")}],
      zoom: ${K(S.s08.start)},
      pile: ${K(word("s08", "numpuk"))},
      dim: ${K(word("s08", "Padahal"))},
      energy: ${K(word("s08", "kepakai"))},
      out: ${r(kotak.dur - 0.45)},
    };`,
);

// penutup (lokal = waktu video - mulai penutup)
const P = (t) => r(t - penutup.start);
setT(
  "penutup.html",
  `const T = { a: 0.1, b: ${P(word("s09", "tanya"))}, big: ${P(word("s09", "ini"))}, r1: ${P(word("s09", "Kalau", 0))}, r2: ${P(word("s09", "Kalau", 1))}, out: ${r(penutup.dur - 0.35)} };`,
);

console.log(`✓ Waktu diterapkan. Total video ${r(total)} s. Lanjut: node tools/build-captions.mjs, lalu cek & render.`);
