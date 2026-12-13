import {loadFont} from '@remotion/fonts';
import {staticFile} from 'remotion';

export const C = {
  ground: '#f4ebdd',
  ink: '#2b2b2b',
  muted: '#5c5246',
  brown: '#7a6a55',
  track: '#e3d6c3',
  sage: '#4e7a5b',
  terra: '#b3502e',
  white: '#ffffff',
};
export const SAGE_RGB = '78,122,91';
export const TERRA_RGB = '179,80,46';

export const FONT = 'Plus Jakarta Sans';

// Font lokal (public/fonts) — tidak butuh internet saat render
for (const w of ['600', '800'] as const) {
  loadFont({family: FONT, url: staticFile(`fonts/pjs-${w}.woff2`), weight: w, format: 'woff2'});
}
