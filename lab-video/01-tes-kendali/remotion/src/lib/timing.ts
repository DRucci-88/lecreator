// Semua waktu animasi diturunkan dari src/data/timing.json + src/data/words.json.
// File default berisi PERKIRAAN; tools/tts-elevenlabs.mjs menimpanya dengan waktu narasi asli.
// (Ini padanan tools/apply-timing.mjs di versi HyperFrames — di Remotion cukup dihitung saat render.)
import timingJson from '../data/timing.json';
import wordsJson from '../data/words.json';

export const FPS = 30;

export type Word = {id: string; scene: string; text: string; start: number; end: number};
type Part = {start: number; duration: number; text?: string};
type Scene = {scene: string; start: number; duration: number; audio: string | null; parts?: Part[]};
type TimingFile = {total: number; pause: number; narration?: boolean; scenes: Scene[]};

const tj = timingJson as unknown as TimingFile;
export const words = wordsJson as unknown as Word[];

const S: Record<string, Scene> = Object.fromEntries(tj.scenes.map((s) => [s.scene, s]));
const end = (id: string) => S[id].start + S[id].duration;
const r = (n: number) => Math.round(n * 100) / 100;

const norm = (s: string) => s.toLowerCase().replace(/[^\p{L}\p{N}-]/gu, '');
/** Waktu (detik video) sebuah kata di adegan; nth: 0 = pertama, -1 = terakhir. */
function word(scene: string, text: string, nth = 0): number {
  const hits = words.filter((w) => w.scene === scene && norm(w.text) === norm(text));
  const w = nth < 0 ? hits[hits.length + nth] : hits[nth];
  if (!w) throw new Error(`Kata "${text}" tidak ditemukan di ${scene}. Naskah berubah? Sesuaikan src/lib/timing.ts.`);
  return w.start;
}
const beforePause = (id: string) => {
  const p = S[id].parts?.[0];
  return p ? S[id].start + p.start + p.duration : S[id].start + 1.5;
};

const hook = {start: 0, dur: S.s01.duration};
const kotak = {start: S.s02.start, dur: end('s08') - S.s02.start};
const penutup = {start: S.s09.start, dur: S.s09.duration};
const endcard = {start: S.s10.start, dur: S.s10.duration};

export type Side = 'L' | 'R';
export type Quiz = {n: 1 | 2 | 3 | 4 | 5; start: number; cd: number; side: Side; heavy?: boolean};

const K = (t: number) => r(t - kotak.start);
const quiz: Quiz[] = (
  [
    ['s03', 1, 'R'],
    ['s04', 2, 'L'],
    ['s05', 3, 'R'],
    ['s06', 4, 'L'],
    ['s07', 5, 'R'],
  ] as const
).map(([id, n, side]) => ({
  n,
  side,
  start: K(S[id].start),
  cd: r(beforePause(id) - S[id].start + 0.05),
  heavy: n === 5,
}));
const dan = word('s07', 'Dan');
const P = (t: number) => r(t - penutup.start);

export const timing = {
  total: endcard.start + endcard.dur,
  narration: Boolean(tj.narration),
  hook: {...hook, T: {q0: r(word('s01', 'Ini')), gap: 0.38, out: r(hook.dur - 0.25)}},
  kotak: {
    ...kotak,
    T: {
      when: 0.2,
      name: K(word('s02', 'Epictetus,')),
      sub: K(word('s02', 'filsuf')),
      boxes: K(word('s02', 'dua', -1)),
      kiri: K(word('s02', 'Kiri:')),
      kanan: K(word('s02', 'Kanan:')),
      epiOut: K(S.s03.start - 0.6),
      quiz,
      bubbles: [0.2, 0.8, 1.4, 2.0].map((d) => K(dan + d)),
      zoom: K(S.s08.start),
      pile: K(word('s08', 'numpuk')),
      dim: K(word('s08', 'Padahal')),
      energy: K(word('s08', 'kepakai')),
      out: r(kotak.dur - 0.45),
    },
  },
  penutup: {
    ...penutup,
    T: {
      a: 0.1,
      b: P(word('s09', 'tanya')),
      big: P(word('s09', 'ini')),
      r1: P(word('s09', 'Kalau', 0)),
      r2: P(word('s09', 'Kalau', 1)),
      out: r(penutup.dur - 0.35),
    },
  },
  endcard,
  captionsEnd: endcard.start,
};

export type KotakT = typeof timing.kotak.T;
export type HookT = typeof timing.hook.T;
export type PenutupT = typeof timing.penutup.T;
