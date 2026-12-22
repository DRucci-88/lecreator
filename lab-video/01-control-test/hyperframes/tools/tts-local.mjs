// Narasi dari file WAV lokal (mis. Audio8 di voices/) — padanan tts-elevenlabs.mjs tanpa API.
//
// Butuh: Node 18+, FFmpeg & FFprobe di PATH.
// Input: satu folder hasil voices/audio8/audio8_tts.py dengan line01.wav, line02.wav, ... — satu file per
// potongan narasi storyboard (narasi dipecah di "(jeda)"), urutan sama. Untuk Lab 01: test-scripts/id-01.txt.
//
// PowerShell (dari folder hyperframes):
//   node tools/tts-local.mjs --dir ../../../voices/results/audio8/ref-rucci-explainer-lines
//   (lalu) node tools/apply-timing.mjs; node tools/build-captions.mjs; npm run check; npm run render -- -o ../render/lab01-hyperframes-audio8.mp4
//
// Opsi: --storyboard ../storyboard.json  --pause 1.0 (diam untuk "(jeda)")  --gap 0.35 (jarak antar adegan)
//       --endcard 3
//
// Hasil (sama seperti tts-elevenlabs.mjs):
//   assets/audio/scenes/sXX.wav   narasi per adegan
//   assets/audio/narasi.mp3       semua adegan digabung di posisi waktunya (loudnorm -16 LUFS)
//   subs/words.json           waktu tiap kata — PERKIRAAN: durasi bicara dibagi rata per huruf
//                                 (Audio8 tidak memberi waktu kata; nanti bisa diganti Whisper alignment)
//   subs/timing.json          mulai & durasi tiap adegan (+ narration: true)
// Lanjutkan dengan: node tools/apply-timing.mjs && node tools/build-captions.mjs

import { readFileSync, writeFileSync, mkdirSync, existsSync } from "node:fs";
import { execFileSync } from "node:child_process";
import path from "node:path";

const args = Object.fromEntries(
  process.argv.slice(2).reduce((acc, a, i, arr) => (a.startsWith("--") ? [...acc, [a.slice(2), arr[i + 1]]] : acc), []),
);
// --dir <folder>, or the folder as a plain argument (PowerShell's npm sometimes eats "--dir")
const DIR = args.dir || process.argv.slice(2).find((a, i, arr) => !a.startsWith("--") && !(arr[i - 1] || "").startsWith("--"));
const PAUSE = Number(args.pause ?? 1.0);
const GAP = Number(args.gap ?? 0.35);
const ENDCARD = Number(args.endcard ?? 3);
const SB = args.storyboard || "../storyboard.json";

if (!DIR || !existsSync(DIR)) {
  console.error("✗ Pakai --dir <folder berisi line01.wav, line02.wav, ...>");
  process.exit(1);
}

const sb = JSON.parse(readFileSync(SB, "utf8"));
mkdirSync("assets/audio/scenes", { recursive: true });
mkdirSync("subs", { recursive: true });

const probe = (f) =>
  Number(execFileSync("ffprobe", ["-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", f]).toString().trim());

/** Awal & akhir bicara (detik) di dalam file, lewat silencedetect. */
function speechSpan(f) {
  const dur = probe(f);
  let log = "";
  try {
    execFileSync("ffmpeg", ["-hide_banner", "-i", f, "-af", "silencedetect=noise=-45dB:d=0.05", "-f", "null", "-"], {
      stdio: ["ignore", "ignore", "pipe"],
    });
  } catch (e) {
    log = String(e.stderr || "");
  }
  // ffmpeg menulis log ke stderr; execFileSync hanya melempar kalau exit code != 0, jadi ambil ulang bila perlu
  if (!log) {
    log = execFileSync("ffmpeg", ["-hide_banner", "-i", f, "-af", "silencedetect=noise=-45dB:d=0.05", "-f", "null", "-", "-loglevel", "info"], {
      stdio: ["ignore", "pipe", "pipe"],
      encoding: "utf8",
    });
  }
  const starts = [...log.matchAll(/silence_start: ([\d.]+)/g)].map((m) => Number(m[1]));
  const ends = [...log.matchAll(/silence_end: ([\d.]+)/g)].map((m) => Number(m[1]));
  let s = 0;
  let e = dur;
  if (starts.length && starts[0] < 0.01 && ends.length) s = ends[0]; // diam di awal
  const lastStart = starts[starts.length - 1];
  if (lastStart !== undefined && (ends.length < starts.length || ends[ends.length - 1] >= dur - 0.01)) e = lastStart; // diam di akhir
  return { dur, s, e: Math.max(e, s + 0.1) };
}

/** Perkiraan waktu kata: rentang bicara dibagi menurut jumlah huruf (+1 per kata untuk jeda kecil). */
function estimateWords(text, span, offset, scene) {
  const toks = text.split(/\s+/).filter(Boolean);
  const weight = toks.map((w) => w.replace(/[^\p{L}\p{N}]/gu, "").length + 1);
  const total = weight.reduce((a, b) => a + b, 0);
  let t = span.s;
  return toks.map((w, i) => {
    const d = ((span.e - span.s) * weight[i]) / total;
    const out = { scene, text: w, start: offset + t, end: offset + t + d * 0.9 };
    t += d;
    return out;
  });
}

// Potongan narasi berurutan (dipecah di "(jeda)"), harus sama urutannya dengan lineNN.wav
const pieces = [];
for (const sc of sb.scenes) {
  if (!sc.narration) continue;
  sc.narration
    .split("(jeda)")
    .map((t) => t.trim())
    .filter(Boolean)
    .forEach((text, pi) => pieces.push({ scene: sc.id, pi, text }));
}
const files = pieces.map((_, i) => path.join(DIR, `line${String(i + 1).padStart(2, "0")}.wav`));
const missing = files.filter((f) => !existsSync(f));
if (missing.length) {
  console.error(`✗ Storyboard punya ${pieces.length} potongan, tapi file ini tidak ada:\n  ${missing.join("\n  ")}`);
  process.exit(1);
}

// Cek teks: run.json menyimpan file teks yang dipakai audio8_tts.py
const runJson = path.join(DIR, "run.json");
if (existsSync(runJson)) {
  const run = JSON.parse(readFileSync(runJson, "utf8"));
  const txt = path.resolve(DIR, "../../../audio8", run.text_file);
  if (existsSync(txt)) {
    const lines = readFileSync(txt, "utf8").split(/\r?\n/).map((l) => l.trim()).filter((l) => l && !l.startsWith("#"));
    const norm = (s) => s.toLowerCase().replace(/[^\p{L}\p{N}]/gu, "");
    pieces.forEach((p, i) => {
      if (norm(lines[i] || "") !== norm(p.text)) console.warn(`⚠ potongan ${i + 1} beda teks:\n   storyboard: ${p.text}\n   audio:      ${lines[i]}`);
    });
  }
}

const scenes = [];
const allWords = [];
let t = 0;
let k = 0;
for (const sc of sb.scenes) {
  if (!sc.narration) {
    scenes.push({ scene: sc.id, start: +t.toFixed(3), duration: ENDCARD, audio: null });
    t += ENDCARD;
    continue;
  }
  const myPieces = pieces.filter((p) => p.scene === sc.id);
  const partFiles = [];
  const parts = [];
  let local = 0;
  for (const p of myPieces) {
    const f = files[k++];
    const span = speechSpan(f);
    allWords.push(...estimateWords(p.text, span, t + local, sc.id));
    parts.push({ text: p.text, start: +local.toFixed(3), duration: +span.dur.toFixed(3) });
    partFiles.push(f);
    local += span.dur + PAUSE;
  }

  // Gabungkan bagian dengan diam PAUSE detik di antaranya
  const sceneFile = `assets/audio/scenes/${sc.id}.wav`;
  const inputs = partFiles.flatMap((f) => ["-i", f]);
  const chain = partFiles
    .map((_, i) => (i < partFiles.length - 1 ? `[${i}:a]apad=pad_dur=${PAUSE}[p${i}];` : ""))
    .join("");
  const labels = partFiles.map((_, i) => (i < partFiles.length - 1 ? `[p${i}]` : `[${i}:a]`)).join("");
  execFileSync("ffmpeg", ["-y", "-v", "error", ...inputs, "-filter_complex", `${chain}${labels}concat=n=${partFiles.length}:v=0:a=1[a]`, "-map", "[a]", sceneFile]);

  const sceneDur = probe(sceneFile);
  scenes.push({ scene: sc.id, start: +t.toFixed(3), duration: +(sceneDur + GAP).toFixed(3), audio: sceneFile, parts });
  t += sceneDur + GAP;
}

// Narasi lengkap: tiap adegan diletakkan di waktu mulainya
const withAudio = scenes.filter((s) => s.audio);
const ins = withAudio.flatMap((s) => ["-i", s.audio]);
const delays = withAudio.map((s, i) => `[${i}:a]adelay=${Math.round(s.start * 1000)}:all=1[d${i}]`).join(";");
const mix = withAudio.map((_, i) => `[d${i}]`).join("") + `amix=inputs=${withAudio.length}:normalize=0,loudnorm=I=-16:TP=-1.5:LRA=11[a]`;
execFileSync("ffmpeg", ["-y", "-v", "error", ...ins, "-filter_complex", `${delays};${mix}`, "-map", "[a]", "-ar", "44100", "-b:a", "192k", "assets/audio/narasi.mp3"]);

const words = allWords.map((w, i) => ({ id: `w${i}`, scene: w.scene, text: w.text, start: +w.start.toFixed(3), end: +w.end.toFixed(3) }));
writeFileSync("subs/words.json", JSON.stringify(words, null, 2));
writeFileSync("subs/timing.json", JSON.stringify({ total: +t.toFixed(3), pause: PAUSE, narration: true, scenes }, null, 2));
console.log(`✓ ${scenes.length} adegan, total ${t.toFixed(1)} s → subs/timing.json, subs/words.json, assets/audio/narasi.mp3`);
console.log("  waktu kata = perkiraan (per huruf); cek animasi di npm run dev setelah apply-timing");
console.log("Lanjut: node tools/apply-timing.mjs; node tools/build-captions.mjs");
