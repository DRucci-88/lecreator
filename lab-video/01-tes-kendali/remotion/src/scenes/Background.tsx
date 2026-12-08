import React from 'react';
import {AbsoluteFill} from 'remotion';
import {C} from '../lib/theme';

// Tekstur kertas tipis (deterministik) — sama dengan versi HyperFrames
const PAPER =
  "url(\"data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='360' height='360'><filter id='n'><feTurbulence type='fractalNoise' baseFrequency='0.9' numOctaves='2' seed='7' stitchTiles='stitch'/><feColorMatrix values='0 0 0 0 0.35  0 0 0 0 0.28  0 0 0 0 0.2  0 0 0 0.07 0'/></filter><rect width='100%' height='100%' filter='url(%23n)'/></svg>\")";

const Column: React.FC<{left: number}> = ({left}) => (
  <svg
    viewBox="0 0 90 1000"
    style={{position: 'absolute', left, top: 250, width: 90, height: 1000, fill: 'rgba(122,106,85,0.1)'}}
  >
    <rect x="0" y="0" width="90" height="16" rx="3" />
    <rect x="8" y="22" width="74" height="20" rx="3" />
    <rect x="14" y="50" width="62" height="880" rx="4" />
    <rect x="8" y="938" width="74" height="22" rx="3" />
    <rect x="0" y="966" width="90" height="34" rx="3" />
    <path d="M30 70v840M45 70v840M60 70v840" stroke={C.ground} strokeWidth={4} strokeLinecap="round" />
  </svg>
);

export const Background: React.FC = () => (
  <AbsoluteFill style={{backgroundColor: C.ground, backgroundImage: PAPER}}>
    <Column left={18} />
    <Column left={972} />
    <div
      style={{
        position: 'absolute',
        left: 0,
        top: 1250,
        width: 1080,
        height: 670,
        background:
          'linear-gradient(180deg, rgba(122,106,85,0.1) 0px, rgba(122,106,85,0.1) 14px, rgba(122,106,85,0.05) 14px, rgba(122,106,85,0) 260px)',
      }}
    />
  </AbsoluteFill>
);
