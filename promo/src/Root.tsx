import React from 'react';
import { Composition, Still } from 'remotion';
import { FPS, HEIGHT, TOTAL_FRAMES, WIDTH } from './theme';
import { KeynoteVideo } from './KeynoteVideo';
import { KeynotePoster } from './scenes/KeynotePoster';

export const RemotionRoot: React.FC = () => {
  return (
    <>
      <Composition
        id="StoryLogicKeynote"
        component={KeynoteVideo}
        durationInFrames={TOTAL_FRAMES}
        fps={FPS}
        width={WIDTH}
        height={HEIGHT}
      />
      <Still
        id="KeynotePoster"
        component={KeynotePoster}
        width={WIDTH}
        height={HEIGHT}
      />
    </>
  );
};
