import React from 'react';
import {AbsoluteFill, useCurrentFrame, useVideoConfig} from 'remotion';
import {
  AlarmClock,
  ArrowDown,
  Banknote,
  BatteryCharging,
  Bell,
  Car,
  CloudRain,
  MessageCircleCheck,
  MessagesSquare,
  Presentation,
  Smartphone,
  TrendingDown,
  Users,
} from 'lucide-react';
import {C, FONT, SAGE_RGB, TERRA_RGB} from '../lib/theme';
import {E, exitBlur, fadeBlurIn, glow, punch, tw} from '../lib/anim';
import type {BoxT, Quiz, Side} from '../lib/timing';

type IconT = typeof AlarmClock;

// Komponen QuizCard dipakai ulang 5x — isi tiap kartu di sini
const QUIZ: Record<Quiz['n'], {label: string; chip: string; Icon: IconT}> = {
  1: {label: 'Chat dibaca, nggak dibalas', chip: 'Nggak dibalas', Icon: MessageCircleCheck},
  2: {label: 'Jam berapa kamu berangkat', chip: 'Jam berangkat', Icon: AlarmClock},
  3: {label: 'Macet di jalan', chip: 'Macet', Icon: Car},
  4: {label: 'Seberapa siap kamu presentasi', chip: 'Persiapanmu', Icon: Presentation},
  5: {label: 'Pendapat orang tentang kamu', chip: 'Pendapat orang', Icon: MessagesSquare},
};

const BOX = {L: {left: 120}, R: {left: 518}, top: 600, w: 370, h: 235};
const BOX_DX = 199; // pusat kartu → pusat kotak (horizontal)
const BOX_DY = 272; // pusat kartu → pusat kotak (vertikal)
const SLOT_TOP = [80, 130, 180];

const PILE: {left: number; top: number; Icon: IconT}[] = [
  {left: 540, top: 556, Icon: CloudRain},
  {left: 612, top: 540, Icon: TrendingDown},
  {left: 684, top: 552, Icon: Users},
  {left: 756, top: 538, Icon: Bell},
  {left: 578, top: 484, Icon: Smartphone},
  {left: 652, top: 476, Icon: Banknote},
  {left: 724, top: 480, Icon: MessagesSquare},
];
const BUBBLES = [
  {left: 540, top: 520},
  {left: 690, top: 470},
  {left: 560, top: 410},
  {left: 700, top: 360},
];

const dropTime = (q: Quiz) => q.start + q.cd + 1.0;

const Chip: React.FC<{side: Side; slot: number; t: number; at: number; children: React.ReactNode}> = ({
  side,
  slot,
  t,
  at,
  children,
}) => (
  <div
    style={{
      position: 'absolute',
      left: 21,
      top: SLOT_TOP[slot],
      width: 320,
      height: 44,
      borderRadius: 22,
      background: C.white,
      display: 'flex',
      alignItems: 'center',
      gap: 10,
      paddingLeft: 14,
      fontWeight: 600,
      fontSize: 28,
      color: C.ink,
      boxShadow: '0 4px 10px rgba(60,40,20,0.08)',
      opacity: tw(t, at, 0.35, 0, 1, E.backOut),
      transform: `scale(${tw(t, at, 0.35, 0.6, 1, E.backOut)})`,
    }}
  >
    {children}
  </div>
);

const QuizCard: React.FC<{q: Quiz; t: number}> = ({q, t}) => {
  const {label, Icon} = QUIZ[q.n];
  const tc = q.start + q.cd; // hitung mundur 1 detik
  const td = tc + 1.0; // jatuh ke kotak
  if (t < q.start - 0.05 || t > td + 0.6) return null;

  const opacity = tw(t, q.start, 0.6, 0, 1, E.expoOut) * tw(t, td + 0.4, 0.12, 1, 0, E.p2in);
  const y = t < td ? tw(t, q.start, 0.6, -240, 0, E.expoOut) : tw(t, td, 0.5, 0, BOX_DY, E.p3in);
  const x = tw(t, td, 0.5, 0, q.side === 'L' ? -BOX_DX : BOX_DX, E.p1out);
  const scale = tw(t, td, 0.5, 1, 0.35, E.p2in);
  const blur = tw(t, q.start, 0.6, 10, 0, E.expoOut);
  const ring = tw(t, tc, 1.0, 238.8, 0);

  return (
    <div
      style={{
        position: 'absolute',
        left: 204,
        top: 340,
        width: 600,
        height: 200,
        borderRadius: 36,
        background: C.white,
        boxShadow: '0 18px 40px rgba(60,40,20,0.12)',
        opacity,
        filter: `blur(${blur}px)`,
        transform: `translate(${x}px, ${y}px) scale(${scale})`,
      }}
    >
      <div
        style={{
          position: 'absolute',
          left: 28,
          top: 52,
          width: 96,
          height: 96,
          borderRadius: 48,
          background: C.ground,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        <Icon size={54} color={C.ink} strokeWidth={2} />
      </div>
      <div
        style={{
          position: 'absolute',
          left: 144,
          top: 0,
          width: 316,
          height: 200,
          display: 'flex',
          alignItems: 'center',
          fontWeight: 800,
          fontSize: 38,
          lineHeight: 1.12,
          letterSpacing: '-0.01em',
        }}
      >
        {label}
      </div>
      <svg viewBox="0 0 92 92" style={{position: 'absolute', left: 480, top: 54, width: 92, height: 92}}>
        <circle cx={46} cy={46} r={38} fill="none" stroke={C.track} strokeWidth={8} />
        <g transform="rotate(-90 46 46)">
          <circle
            cx={46}
            cy={46}
            r={38}
            fill="none"
            stroke={C.terra}
            strokeWidth={8}
            strokeLinecap="round"
            strokeDasharray={238.8}
            strokeDashoffset={ring}
          />
        </g>
        <text x={46} y={60} textAnchor="middle" style={{fontFamily: FONT, fontWeight: 800, fontSize: 40, fill: C.ink}}>
          ?
        </text>
      </svg>
    </div>
  );
};

const SideBox: React.FC<{
  side: Side;
  t: number;
  T: BoxT;
  fps: number;
  children: React.ReactNode;
}> = ({side, t, T, fps, children}) => {
  const color = side === 'L' ? C.sage : C.terra;
  const rgb = side === 'L' ? SAGE_RGB : TERRA_RGB;
  const riseAt = T.boxes + (side === 'L' ? 0 : 0.12);

  // Cahaya: saat disebut ("Kiri"/"Kanan") dan, untuk kiri, saat "kepakai"
  const g = Math.max(glow(t, side === 'L' ? T.kiri : T.kanan), side === 'L' ? glow(t, T.energy, null) : 0);

  // Tendangan saat kartu mendarat
  let sx = 1;
  let sy = 1;
  T.quiz
    .filter((q) => q.side === side)
    .forEach((q) => {
      const a = punch(t, dropTime(q) + 0.45, fps);
      if (q.heavy) {
        sx += 0.07 * a;
        sy -= 0.12 * a;
      } else {
        sx += 0.05 * a;
        sy += 0.05 * a;
      }
    });

  return (
    <div
      style={{
        position: 'absolute',
        left: BOX[side].left,
        top: BOX.top,
        width: BOX.w,
        height: BOX.h,
        opacity: tw(t, riseAt, 0.7, 0, 1, E.expoOut),
        transform: `translateY(${tw(t, riseAt, 0.7, 140, 0, E.expoOut)}px)`,
      }}
    >
      <div
        style={{
          position: 'absolute',
          inset: 0,
          borderRadius: 32,
          border: `4px solid ${color}`,
          background: `rgba(${rgb},0.1)`,
          transformOrigin: '50% 100%',
          transform: `scale(${sx}, ${sy})`,
          boxShadow: `0 0 0 ${16 * g}px rgba(${rgb},${0.28 * g})`,
        }}
      >
        <div
          style={{
            position: 'absolute',
            left: 12,
            right: 12,
            top: 12,
            height: 56,
            borderRadius: 20,
            background: color,
            color: C.white,
            fontWeight: 800,
            fontSize: 28,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          {side === 'L' ? 'DI TANGANKU' : 'BUKAN DI TANGANKU'}
        </div>
        {children}
      </div>
    </div>
  );
};

export const Box: React.FC<{T: BoxT}> = ({T}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const t = frame / fps;

  const [exitO, exitB] = exitBlur(t, T.out, 0.3);
  const [epiO, epiB] = exitBlur(t, T.epiOut);
  const stageY = tw(t, T.zoom, 0.8, 0, -16, E.p2inOut);
  const rightDim = tw(t, T.dim, 0.5, 1, 0.35, E.p2inOut);

  const chipsFor = (side: Side) =>
    T.quiz
      .filter((q) => q.side === side)
      .map((q, slot) => {
        const {chip, Icon} = QUIZ[q.n];
        return (
          <Chip key={q.n} side={side} slot={slot} t={t} at={dropTime(q) + 0.45}>
            <Icon size={26} color={side === 'L' ? C.sage : C.terra} strokeWidth={2} />
            {chip}
          </Chip>
        );
      });

  const name = 'Epictetus'.split('');
  const energyWords = ['Tenagamu', 'kepakai', 'di', 'sini'];

  return (
    <AbsoluteFill style={{fontFamily: FONT, color: C.ink, opacity: exitO, filter: `blur(${exitB}px)`}}>
      <AbsoluteFill style={{transform: `translateY(${stageY}px)`}}>
        {/* Epictetus */}
        <div
          style={{
            position: 'absolute',
            left: 120,
            top: 296,
            width: 768,
            height: 290,
            textAlign: 'center',
            opacity: epiO,
            filter: `blur(${epiB}px)`,
          }}
        >
          <div
            style={{
              position: 'absolute',
              left: 0,
              top: 0,
              width: 768,
              fontWeight: 600,
              fontSize: 34,
              color: C.brown,
              ...fadeBlurIn(t, T.when),
            }}
          >
            Hampir 2.000 tahun lalu
          </div>
          <svg
            viewBox="0 0 80 96"
            style={{
              position: 'absolute',
              left: 344,
              top: 54,
              width: 80,
              height: 96,
              color: C.brown,
              opacity: tw(t, T.name - 0.2, 0.6, 0, 1, E.expoOut),
              transform: `translateY(${tw(t, T.name - 0.2, 0.6, 16, 0, E.expoOut)}px)`,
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
              left: 0,
              top: 156,
              width: 768,
              fontWeight: 800,
              fontSize: 80,
              lineHeight: 1,
              letterSpacing: '-0.02em',
            }}
          >
            {name.map((ch, i) => (
              <span key={i} style={{display: 'inline-block', ...fadeBlurIn(t, T.name + i * 0.05, 0.12, 4)}}>
                {ch}
              </span>
            ))}
          </div>
          <div
            style={{
              position: 'absolute',
              left: 0,
              top: 248,
              width: 768,
              fontWeight: 600,
              fontSize: 32,
              color: C.muted,
              ...fadeBlurIn(t, T.sub),
            }}
          >
            filsuf Stoa · pernah jadi budak
          </div>
        </div>

        {/* Bayangan lantai */}
        {[130, 528].map((left) => (
          <div
            key={left}
            style={{
              position: 'absolute',
              left,
              top: 846,
              width: 350,
              height: 26,
              borderRadius: '50%',
              background: 'rgba(60,40,20,0.1)',
              opacity: tw(t, T.boxes + 0.2, 0.5, 0, 1, E.p2out),
            }}
          />
        ))}

        {/* Kotak kiri */}
        <SideBox side="L" t={t} T={T} fps={fps}>
          {chipsFor('L')}
          {/* Baterai tenaga (insight) */}
          <Chip side="L" slot={2} t={t} at={T.energy}>
            <BatteryCharging size={26} color={C.sage} strokeWidth={2} />
            <div style={{width: 196, height: 14, borderRadius: 7, background: C.track, overflow: 'hidden'}}>
              <div
                style={{
                  width: 196,
                  height: 14,
                  background: C.sage,
                  transformOrigin: '0 50%',
                  transform: `scaleX(${tw(t, T.energy + 0.2, 1.2, 0, 1, E.p2out)})`,
                }}
              />
            </div>
          </Chip>
        </SideBox>

        {/* Kotak kanan + tumpukan (meredup saat insight) */}
        <AbsoluteFill style={{opacity: rightDim}}>
          <SideBox side="R" t={t} T={T} fps={fps}>
            {chipsFor('R')}
          </SideBox>
          {PILE.map(({left, top, Icon}, i) => {
            const at = T.pile + i * 0.09;
            return (
              <div
                key={i}
                style={{
                  position: 'absolute',
                  left,
                  top,
                  width: 72,
                  height: 72,
                  borderRadius: 36,
                  background: C.white,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  boxShadow: '0 6px 14px rgba(60,40,20,0.12)',
                  opacity: tw(t, at, 0.45, 0, 1, E.p3in),
                  transform: `translateY(${tw(t, at, 0.45, -520, 0, E.p3in)}px)`,
                }}
              >
                <Icon size={38} color={C.terra} strokeWidth={2} />
              </div>
            );
          })}
        </AbsoluteFill>

        {/* "katanya…" */}
        {BUBBLES.map((b, i) => {
          const at = T.bubbles[i];
          const opacity = tw(t, at, 0.3, 0, 1, E.backOut) * tw(t, at + 1.3, 0.25, 1, 0, E.p2in);
          return (
            <div
              key={i}
              style={{
                position: 'absolute',
                left: b.left,
                top: b.top,
                height: 52,
                padding: '0 22px',
                borderRadius: '26px 26px 26px 6px',
                background: C.white,
                color: C.terra,
                fontWeight: 600,
                fontSize: 28,
                display: 'flex',
                alignItems: 'center',
                boxShadow: '0 6px 14px rgba(60,40,20,0.1)',
                opacity,
                transform: `translateY(${tw(t, at, 0.3, 20, 0, E.backOut)}px) scale(${tw(t, at, 0.3, 0.6, 1, E.backOut)})`,
              }}
            >
              katanya…
            </div>
          );
        })}

        {/* Kartu kuis */}
        {T.quiz.map((q) => (
          <QuizCard key={q.n} q={q} t={t} />
        ))}

        {/* Label tenaga + panah */}
        <div
          style={{
            position: 'absolute',
            left: 120,
            top: 372,
            width: 370,
            textAlign: 'center',
            fontWeight: 800,
            fontSize: 44,
            lineHeight: 1.12,
            color: C.sage,
          }}
        >
          {energyWords.map((w, i) => (
            <span key={w} style={{display: 'inline-block', margin: '0 0.1em', ...fadeBlurIn(t, T.energy + i * 0.08, 0.13, 6)}}>
              {w}
            </span>
          ))}
        </div>
        <div
          style={{
            position: 'absolute',
            left: 273,
            top: 500,
            width: 64,
            height: 64,
            opacity: tw(t, T.energy + 0.3, 0.5, 0, 1, E.expoOut),
            transform: `translateY(${tw(t, T.energy + 0.3, 0.5, -20, 0, E.expoOut)}px)`,
          }}
        >
          <ArrowDown size={64} color={C.sage} strokeWidth={2} />
        </div>
      </AbsoluteFill>
    </AbsoluteFill>
  );
};
