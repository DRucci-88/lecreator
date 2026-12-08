import React from 'react';
import {AbsoluteFill, Audio, Sequence, staticFile} from 'remotion';
import './lib/theme'; // memuat font
import {FPS, timing} from './lib/timing';
import {Background} from './scenes/Background';
import {Hook} from './scenes/Hook';
import {Kotak} from './scenes/Kotak';
import {Penutup} from './scenes/Penutup';
import {EndCard} from './scenes/EndCard';
import {Captions} from './scenes/Captions';

const fr = (s: number) => Math.round(s * FPS);

export const TesKendali: React.FC = () => {
  const {hook, kotak, penutup, endcard} = timing;
  return (
    <AbsoluteFill>
      <Background />
      <Sequence name="Hook" from={fr(hook.start)} durationInFrames={fr(hook.dur)}>
        <Hook T={hook.T} />
      </Sequence>
      <Sequence name="Kotak (setup, kuis, insight)" from={fr(kotak.start)} durationInFrames={fr(kotak.dur)}>
        <Kotak T={kotak.T} />
      </Sequence>
      <Sequence name="Penutup" from={fr(penutup.start)} durationInFrames={fr(penutup.dur)}>
        <Penutup T={penutup.T} />
      </Sequence>
      <Sequence name="End card" from={fr(endcard.start)} durationInFrames={fr(endcard.dur)}>
        <EndCard />
      </Sequence>
      <Sequence name="Caption" from={0} durationInFrames={fr(timing.captionsEnd)}>
        <Captions />
      </Sequence>
      {/* Narasi aktif otomatis setelah `npm run tts` (timing.json → narration: true) */}
      {timing.narration ? <Audio src={staticFile('audio/narasi.mp3')} /> : null}
    </AbsoluteFill>
  );
};
