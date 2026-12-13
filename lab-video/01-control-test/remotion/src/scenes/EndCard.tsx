import React from 'react';
import {AbsoluteFill, useCurrentFrame, useVideoConfig} from 'remotion';
import {C, FONT} from '../lib/theme';
import {E, fadeBlurIn, tw} from '../lib/anim';

export const EndCard: React.FC = () => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const t = frame / fps;

  return (
    <AbsoluteFill style={{fontFamily: FONT, color: C.ink}}>
      <svg
        viewBox="0 0 80 96"
        style={{
          position: 'absolute',
          left: 464,
          top: 380,
          width: 80,
          height: 96,
          color: C.brown,
          opacity: tw(t, 0.05, 0.6, 0, 1, E.expoOut),
          transform: `translateY(${tw(t, 0.05, 0.6, 16, 0, E.expoOut)}px)`,
        }}
      >
        <g fill="none" stroke="currentColor" strokeWidth={4} strokeLinecap="round" strokeLinejoin="round">
          <path d="M8 10h64M14 18h52" />
          <path d="M20 22v56M33 22v56M47 22v56M60 22v56" />
          <path d="M14 82h52M8 90h64" />
        </g>
      </svg>
      <div
        style={{
          position: 'absolute',
          left: 120,
          top: 500,
          width: 768,
          textAlign: 'center',
          fontWeight: 800,
          fontSize: 64,
          letterSpacing: '-0.02em',
          ...fadeBlurIn(t, 0.15, 0.2),
        }}
      >
        Dikotomi Kendali
      </div>
      <div
        style={{
          position: 'absolute',
          left: 120,
          top: 590,
          width: 768,
          textAlign: 'center',
          fontWeight: 600,
          fontSize: 32,
          lineHeight: 1.35,
          color: C.muted,
          ...fadeBlurIn(t, 0.35, 0.2),
        }}
      >
        dari buku <i>Filosofi Teras</i>
        <br />
        Henry Manampiring
      </div>
      <div
        style={{
          position: 'absolute',
          left: 150,
          top: 760,
          width: 600,
          height: 120,
          borderRadius: 36,
          background: C.white,
          boxShadow: '0 14px 32px rgba(60,40,20,0.12)',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          fontWeight: 800,
          fontSize: 38,
          opacity: tw(t, 0.6, 0.7, 0, 1, E.expoOut),
          transform: `translateY(${tw(t, 0.6, 0.7, 40, 0, E.expoOut)}px)`,
        }}
      >
        <div>
          <span style={{color: C.sage}}>Kiri</span> atau <span style={{color: C.terra}}>kanan</span>?
        </div>
        <div style={{fontWeight: 600, fontSize: 28, color: C.brown, marginTop: 4}}>Tulis di komentar</div>
      </div>
    </AbsoluteFill>
  );
};
