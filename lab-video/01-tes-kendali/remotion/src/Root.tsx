import React from 'react';
import {Composition} from 'remotion';
import {TesKendali} from './TesKendali';
import {FPS, timing} from './lib/timing';

export const RemotionRoot: React.FC = () => (
  <Composition
    id="TesKendali"
    component={TesKendali}
    durationInFrames={Math.round(timing.total * FPS)}
    fps={FPS}
    width={1080}
    height={1920}
  />
);
