import {Easing, interpolate, spring} from 'remotion';

type Ease = (t: number) => number;

// Padanan ease GSAP yang dipakai di versi HyperFrames
export const E = {
  linear: Easing.linear,
  expoOut: Easing.out(Easing.exp),
  p1out: Easing.out(Easing.quad), // power1.out
  p2out: Easing.out(Easing.cubic), // power2.out
  p2in: Easing.in(Easing.cubic), // power2.in
  p2inOut: Easing.inOut(Easing.cubic), // power2.inOut
  p3in: Easing.in(Easing.poly(4)), // power3.in
  backOut: Easing.out(Easing.back(1.6)), // back.out(1.6)
};

/** Nilai dari `from` ke `to` antara detik `start` dan `start + dur` (di luar rentang: dijepit). */
export const tw = (t: number, start: number, dur: number, from: number, to: number, ease: Ease = E.linear) =>
  interpolate(t, [start, start + dur], [from, to], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: ease,
  });

/** Muncul dengan blur → tajam (gaya "blur swap" versi HyperFrames). */
export const fadeBlurIn = (t: number, start: number, dur = 0.18, blur = 8) => ({
  opacity: tw(t, start, dur, 0, 1, E.p2out),
  filter: `blur(${tw(t, start, dur, blur, 0, E.p2out)}px)`,
});

/** Keluar: opacity turun + blur naik. Mengembalikan [opacity, blurPx]. */
export const exitBlur = (t: number, start: number, dur = 0.2, blur = 8): [number, number] => [
  tw(t, start, dur, 1, 0, E.p3in),
  tw(t, start, dur, 0, blur, E.p3in),
];

/**
 * "Tendangan" kotak saat kartu mendarat: naik cepat 0,1 s lalu memantul (spring) ke 0.
 * Mengembalikan 0..1 (bisa sedikit negatif saat memantul).
 */
export const punch = (t: number, at: number, fps: number) => {
  const dt = t - at;
  if (dt < 0) return 0;
  if (dt < 0.1) return dt / 0.1;
  const s = spring({frame: (dt - 0.1) * fps, fps, config: {damping: 8, stiffness: 170, mass: 0.7}});
  return 1 - s;
};

/** Cahaya di sekeliling kotak: muncul 0,18 s, lalu (opsional) hilang setelah `hold` detik. */
export const glow = (t: number, at: number, hold: number | null = 0.9) => {
  const up = tw(t, at, 0.18, 0, 1, E.p2out);
  if (hold === null) return up;
  return up * (1 - tw(t, at + hold, 0.6, 0, 1, E.p2inOut));
};
