import React from 'react';
import {AbsoluteFill, useCurrentFrame, useVideoConfig} from 'remotion';
import {C, FONT} from '../lib/theme';
import {E, exitBlur, fadeBlurIn, tw} from '../lib/anim';
import type {PenutupT} from '../lib/timing';

const BIG: {text: string; accent?: boolean; br?: boolean}[] = [
  {text: 'Ini'},
  {text: 'di'},
  {text: 'tanganku,', br: true},
  {text: 'atau', accent: true},
  {text: 'bukan?', accent: true},
];

const Rule: React.FC<{top: number; bg: string; tag: string; text: string; t: number; at: number; from: number}> = ({
  top,
  bg,
  tag,
  text,
  t,
  at,
  from,
}) => (
  <div
    style={{
      position: 'absolute',
      left: 140,
      top,
      width: 620,
      height: 86,
      borderRadius: 28,
      background: bg,
      display: 'flex',
      alignItems: 'center',
      gap: 18,
      paddingLeft: 26,
      fontWeight: 800,
      fontSize: 36,
      color: C.white,
      opacity: tw(t, at, 0.6, 0, 1, E.expoOut),
      transform: `translateX(${tw(t, at, 0.6, from, 0, E.expoOut)}px)`,
    }}
  >
    <span style={{fontWeight: 600, opacity: 0.85}}>{tag}</span> {text}
  </div>
);

export const Penutup: React.FC<{T: PenutupT}> = ({T}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const t = frame / fps;
  const [o, b] = exitBlur(t, T.out, 0.25);

  const small: React.CSSProperties = {
    position: 'absolute',
    left: 120,
    width: 768,
    textAlign: 'center',
    fontWeight: 600,
    fontSize: 42,
    color: C.muted,
  };

  return (
    <AbsoluteFill style={{fontFamily: FONT, color: C.ink, opacity: o, filter: `blur(${b}px)`}}>
      <div style={{...small, top: 360, ...fadeBlurIn(t, T.a)}}>Jadi, tiap kali cemas,</div>
      <div style={{...small, top: 420, ...fadeBlurIn(t, T.b)}}>tanya satu hal:</div>
      <div
        style={{
          position: 'absolute',
          left: 120,
          top: 520,
          width: 768,
          textAlign: 'center',
          fontWeight: 800,
          fontSize: 88,
          lineHeight: 1.08,
          letterSpacing: '-0.03em',
        }}
      >
        {BIG.map((w, i) => (
          <React.Fragment key={w.text}>
            <span
              style={{
                display: 'inline-block',
                margin: '0 0.1em',
                color: w.accent ? C.terra : C.ink,
                ...fadeBlurIn(t, T.big + i * 0.42, 0.13, 6),
              }}
            >
              {w.text}
            </span>
            {w.br ? <br /> : null}
          </React.Fragment>
        ))}
      </div>
      <Rule top={880} bg={C.terra} tag="Bukan →" text="lepaskan hasilnya" t={t} at={T.r1} from={-60} />
      <Rule top={984} bg={C.sage} tag="Iya →" text="kerjakan sebaik mungkin" t={t} at={T.r2} from={60} />
    </AbsoluteFill>
  );
};
