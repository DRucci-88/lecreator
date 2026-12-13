// Narasi per adegan dengan ElevenLabs + waktu tiap kata.
//
// Butuh: Node 18+, FFmpeg & FFprobe di PATH, API key ElevenLabs.
// PowerShell (Windows):
//   $env:ELEVENLABS_API_KEY = "isi_key_kamu"
//   $env:ELEVENLABS_VOICE_ID = "id_suara"
//   npm run tts
//
// Opsi: --storyboard ../storyboard.json  --model eleven_multilingual_v2
//       --pause 1.0 (diam untuk "(jeda)")  --gap 0.35 (jarak antar adegan)  --endcard 3
//
// Hasil:
//   public/audio/scenes/sXX.mp3   narasi per adegan
//   public/audio/narasi.mp3       semua adegan digabung di posisi waktunya
//   src/data/words.json           waktu tiap kata (waktu video)
//   src/data/timing.json          mulai & durasi tiap adegan (+ narration: true)
// Lanjutkan dengan: npm run render  (Remotion menghitung ulang semua waktu animasi otomatis)

import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { execFileSync } from "node:child_process";

const args = Object.fromEntries(
  process.argv.slice(2).reduce((acc, a, i, arr) => (a.startsWith("--") ? [...acc, [a.slice(2), arr[i + 1]]] : acc), []),
);
const API_KEY = process.env.ELEVENLABS_API_KEY;
const VOICE = args.voice || process.env.ELEVENLABS_VOICE_ID;
const MODEL = args.model || "eleven_multilingual_v2";
const PAUSE = Number(args.pause ?? 1.0);
const GAP = Number(args.gap ?? 0.35);
const ENDCARD = Number(args.endcard ?? 3);
const SB = args.storyboard || "../storyboard.json";

if (!API_KEY || !VOICE) {
  console.error("✗ Set ELEVENLABS_API_KEY dan ELEVENLABS_VOICE_ID dulu (lihat komentar di atas file ini).");
  process.exit(1);
}

const sb = JSON.parse(readFileSync(SB, "utf8"));
mkdirSync("public/audio/scenes/parts", { recursive: true });
mkdirSync("src/data", { recursive: true });

const probe = (f) =>
  Number(execFileSync("ffprobe", ["-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", f]).toString().trim());

// Semua potongan teks berurutan, untuk previous_text / next_text (intonasi nyambung)
const pieces = [];
for (const sc of sb.scenes) {
  if (!sc.narration) continue;
  sc.narration
    .split("(jeda)")
    .map((t) => t.trim())
    .filter(Boolean)
    .forEach((text, pi) => pieces.push({ scene: sc.id, pi, text }));
}

async function tts(piece, idx) {
  const body = {
    text: piece.text,
    model_id: MODEL,
    voice_settings: { stability: 0.5, similarity_boost: 0.75 },
    previous_text: pieces[idx - 1]?.text,
    next_text: pieces[idx + 1]?.text,
  };
  const res = await fetch(`https://api.elevenlabs.io/v1/text-to-speech/${VOICE}/with-timestamps?output_format=mp3_44100_128`, {
    method: "POST",
    headers: { "xi-api-key": API_KEY, "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  if (!res.ok) throw new Error(`ElevenLabs ${res.status}: ${await res.text()}`);
  return res.json();
}

function wordsFromAlignment(al, offset, scene) {
  const out = [];
  let cur = null;
  al.characters.forEach((ch, i) => {
    if (/\s/.test(ch)) {
      if (cur) out.push(cur), (cur = null);
      return;
    }
    const s = al.character_start_times_seconds[i];
    const e = al.character_end_times_seconds[i];
    if (!cur) cur = { scene, text: "", start: s + offset, end: e + offset };
    cur.text += ch;
    cur.end = e + offset;
  });
  if (cur) out.push(cur);
  return out;
}

const scenes = [];
let t = 0;
const allWords = [];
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
    const idx = pieces.indexOf(p);
    process.stdout.write(`… ${sc.id} bagian ${p.pi + 1}: "${p.text.slice(0, 40)}"\n`);
    const r = await tts(p, idx);
    const f = `public/audio/scenes/parts/${sc.id}-${p.pi + 1}.mp3`;
    writeFileSync(f, Buffer.from(r.audio_base64, "base64"));
    const dur = probe(f);
    allWords.push(...wordsFromAlignment(r.alignment, t + local, sc.id));
    parts.push({ text: p.text, start: +local.toFixed(3), duration: +dur.toFixed(3) });
    partFiles.push(f);
    local += dur + PAUSE;
  }
  local -= PAUSE;

  // Gabungkan bagian dengan diam PAUSE detik di antaranya
  const sceneFile = `public/audio/scenes/${sc.id}.mp3`;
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
execFileSync("ffmpeg", ["-y", "-v", "error", ...ins, "-filter_complex", `${delays};${mix}`, "-map", "[a]", "-ar", "44100", "public/audio/narasi.mp3"]);

const words = allWords.map((w, i) => ({ id: `w${i}`, scene: w.scene, text: w.text, start: +w.start.toFixed(3), end: +w.end.toFixed(3) }));
writeFileSync("src/data/words.json", JSON.stringify(words, null, 2));
writeFileSync("src/data/timing.json", JSON.stringify({ total: +t.toFixed(3), pause: PAUSE, narration: true, scenes }, null, 2));
console.log(`✓ ${scenes.length} adegan, total ${t.toFixed(1)} s → src/data/timing.json, src/data/words.json, public/audio/narasi.mp3`);
console.log("Lanjut: npm run render  (atau lihat dulu di npm run dev)");
