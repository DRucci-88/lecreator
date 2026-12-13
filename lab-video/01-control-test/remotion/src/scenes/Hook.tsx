import React from 'react';
import {AbsoluteFill, useCurrentFrame, useVideoConfig} from 'remotion';
import {C, FONT} from '../lib/theme';
import {E, exitBlur, tw} from '../lib/anim';
import type {HookT} from '../lib/timing';

const Q: {text: string; accent?: boolean; br?: boolean}[] = [
  {text: 'Ini'},
  {text: 'dalam'},
  {text: 'kendalimu…', br: true},
  {text: 'atau', accent: true},
  {text: 'bukan?', accent: true},
];

export const Hook: React.FC<{T: HookT}> = ({T}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const t = frame / fps;

  const ring = tw(t, 0, T.out - 0.15, 1068, 0);
  const tenScale = tw(t, 0, 0.5, 1.06, 1, E.expoOut);
  const [exitO, exitB] = exitBlur(t, T.out);

  return (
    <AbsoluteFill style={{fontFamily: FONT, color: C.ink}}>
      <div
        style={{position: 'absolute', left: 120, top: 360, width: 768, height: 760, opacity: exitO, filter: `blur(${exitB}px)`}}
      >
        <svg viewBox="0 0 380 380" style={{position: 'absolute', left: 194, top: 0, width: 380, height: 380}}>
          <circle cx={190} cy={190} r={170} fill="none" stroke={C.track} strokeWidth={18} />
          <g transform="rotate(-90 190 190)">
            <circle
              cx={190}
              cy={190}
              r={170}
              fill="none"
              stroke={C.terra}
              strokeWidth={18}
              strokeLinecap="round"
              strokeDasharray={1068}
              strokeDashoffset={ring}
            />
          </g>
        </svg>
        <div
          style={{
            position: 'absolute',
            left: 0,
            top: 0,
            width: 768,
            height: 380,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            fontWeight: 800,
            fontSize: 190,
            letterSpacing: '-0.04em',
            lineHeight: 1,
            transform: `scale(${tenScale})`,
          }}
        >
          10
        </div>
        <div
          style={{
            position: 'absolute',
            left: 0,
            top: 410,
            width: 768,
            textAlign: 'center',
            fontWeight: 800,
            fontSize: 96,
            letterSpacing: '-0.03em',
            lineHeight: 1,
          }}
        >
          DETIK
        </div>
        <div
          style={{position: 'absolute', left: 0, top: 560, width: 660, textAlign: 'center', fontWeight: 600, fontSize: 54, lineHeight: 1.2}}
        >
          {Q.map((w, i) => {
            const at = T.q0 + i * T.gap;
            return (
              <React.Fragment key={w.text}>
                <span
                  style={{
                    display: 'inline-block',
                    margin: '0 0.12em',
                    color: w.accent ? C.terra : C.ink,
                    fontWeight: w.accent ? 800 : 600,
                    opacity: tw(t, at, 0.13, 0, 1, E.p2out),
                    filter: `blur(${tw(t, at, 0.13, 6, 0, E.p2out)}px)`,
                  }}
                >
                  {w.text}
                </span>
                {w.br ? <br /> : null}
              </React.Fragment>
            );
          })}
        </div>
      </div>
    </AbsoluteFill>
  );
};
