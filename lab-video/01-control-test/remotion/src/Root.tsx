import React from 'react';
import {Composition} from 'remotion';
import {ControlTest} from './ControlTest';
import {FPS, timing} from './lib/timing';

export const RemotionRoot: React.FC = () => (
  <Composition
    id="ControlTest"
    component={ControlTest}
    durationInFrames={Math.round(timing.total * FPS)}
    fps={FPS}
    width={1080}
    height={1920}
  />
);
