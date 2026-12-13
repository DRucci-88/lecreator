import React from 'react';
import {AbsoluteFill, useCurrentFrame, useVideoConfig} from 'remotion';
import {C, FONT} from '../lib/theme';
import {E, tw} from '../lib/anim';
import {words, type Word} from '../lib/timing';

// Adegan yang teksnya sudah tampil besar di layar tidak diberi caption
const SKIP_SCENES = new Set(['s01', 's09', 's10']);
const MAX_WORDS = 4; // 3–5 kata per grup
const PAUSE_BREAK = 0.15; // jeda ≥150 ms memutus grup

type Group = {words: Word[]; open: number; close: number};

const buildGroups = (): Group[] => {
  const list = words.filter((w) => !SKIP_SCENES.has(w.scene));
  const raw: Word[][] = [];
  let cur: Word[] = [];
  list.forEach((w, i) => {
    cur.push(w);
    const next = list[i + 1];
    const sentenceEnd = /[.!?…:]$/.test(w.text);
    const pause = next ? next.start - w.end >= PAUSE_BREAK : true;
    const sceneChange = next ? next.scene !== w.scene : true;
    if (cur.length >= MAX_WORDS || sentenceEnd || pause || sceneChange) {
      raw.push(cur);
      cur = [];
    }
  });
  return raw.map((g, i) => {
    const open = Math.max(0.1, g[0].start - 0.05);
    const nextOpen = raw[i + 1] ? Math.max(0.1, raw[i + 1][0].start - 0.05) : Infinity;
    const close = Math.min(g[g.length - 1].end + 0.25, nextOpen - 0.02);
    return {words: g, open, close};
  });
};

const GROUPS = buildGroups();

export const Captions: React.FC = () => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const t = frame / fps;
  const g = GROUPS.find((x) => t >= x.open && t < x.close);
  if (!g) return null;

  const opacity = tw(t, g.open, 0.15, 0, 1, E.p2out) * tw(t, g.close - 0.12, 0.12, 1, 0, E.p2in);
  const y = tw(t, g.open, 0.15, 10, 0, E.p2out);

  return (
    <AbsoluteFill style={{fontFamily: FONT}}>
      <div
        style={{
          position: 'absolute',
          left: 120,
          top: 1110,
          width: 660,
          textAlign: 'center',
          fontWeight: 600,
          fontSize: 50,
          lineHeight: 1.18,
          color: C.ink,
          opacity,
          transform: `translateY(${y}px)`,
        }}
      >
        {g.words.map((w, i) => (
          <React.Fragment key={w.id}>
            <span style={{color: t >= w.start && t < Math.max(w.end, w.start + 0.07) ? C.terra : C.ink}}>{w.text}</span>
            {i < g.words.length - 1 ? ' ' : null}
          </React.Fragment>
        ))}
      </div>
    </AbsoluteFill>
  );
};
