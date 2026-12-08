// Membuat subs/words.json berisi PERKIRAAN waktu tiap kata (sebelum ada narasi asli).
// Setelah narasi ElevenLabs dibuat, file ini diganti oleh tools/tts-elevenlabs.mjs.
// Pakai: node tools/estimate-words.mjs
import { writeFileSync, mkdirSync } from "node:fs";

// [scene, mulai (s, waktu video), selesai, teks]
const SEGMENTS = [
  ["s01", 0.2, 1.4, "Tes sepuluh detik."],
  ["s01", 1.6, 3.6, "Ini dalam kendalimu… atau bukan?"],
  ["s02", 4.0, 6.1, "Hampir dua ribu tahun lalu,"],
  ["s02", 6.3, 6.9, "Epictetus,"],
  ["s02", 7.0, 8.9, "filsuf yang pernah jadi budak,"],
  ["s02", 9.1, 11.0, "membagi hidup ke dalam dua kotak."],
  ["s02", 11.4, 13.1, "Kiri: yang tergantung pada kita."],
  ["s02", 13.5, 14.7, "Kanan: yang bukan."],
  ["s03", 15.5, 18.0, "Chat kamu dibaca, tapi nggak dibalas."],
  ["s03", 19.1, 19.6, "Kanan."],
  ["s03", 19.7, 21.1, "Balasan dia, urusan dia."],
  ["s04", 21.5, 23.2, "Jam berapa kamu berangkat."],
  ["s04", 24.3, 24.8, "Kiri."],
  ["s05", 26.0, 27.3, "Macet di jalan."],
  ["s05", 28.4, 28.9, "Kanan."],
  ["s06", 30.0, 32.1, "Seberapa siap kamu sebelum presentasi."],
  ["s06", 33.2, 33.7, "Kiri."],
  ["s07", 34.5, 36.2, "Pendapat orang tentang kamu."],
  ["s07", 37.3, 37.8, "Kanan."],
  ["s07", 38.1, 41.0, "Dan yang ini paling sering bikin capek."],
  ["s08", 41.5, 42.3, "Coba lihat."],
  ["s08", 42.6, 46.4, "Yang bikin kita overthinking hampir semuanya numpuk di kotak kanan."],
  ["s08", 46.8, 50.8, "Padahal tenaga kita cuma benar-benar kepakai di kotak kiri."],
  ["s09", 51.6, 53.0, "Jadi, tiap kali cemas,"],
  ["s09", 53.1, 54.2, "tanya satu hal:"],
  ["s09", 54.4, 56.7, "ini di tanganku, atau bukan?"],
  ["s09", 57.2, 59.2, "Kalau bukan, lepaskan hasilnya."],
  ["s09", 59.5, 61.7, "Kalau iya, kerjakan sebaik mungkin."],
];

const words = [];
for (const [scene, start, end, text] of SEGMENTS) {
  const parts = text.split(/\s+/);
  const weights = parts.map((p) => p.replace(/[^\p{L}\p{N}]/gu, "").length + 1);
  const total = weights.reduce((a, b) => a + b, 0);
  let t = start;
  parts.forEach((p, i) => {
    const d = ((end - start) * weights[i]) / total;
    words.push({ id: `w${words.length}`, scene, text: p, start: +t.toFixed(3), end: +(t + d * 0.92).toFixed(3) });
    t += d;
  });
}
mkdirSync("subs", { recursive: true });
writeFileSync("subs/words.json", JSON.stringify(words, null, 2));
console.log(`subs/words.json: ${words.length} kata (perkiraan)`);
