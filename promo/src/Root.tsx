import React from 'react';
import { Composition, Still } from 'remotion';
import { FPS, HEIGHT, TOTAL_FRAMES, WIDTH } from './theme';
import { F2P_FPS, F2P_HEIGHT, F2P_TOTAL_FRAMES, F2P_WIDTH } from './f2pTheme';
import { KeynoteVideo } from './KeynoteVideo';
import { KeynotePoster } from './scenes/KeynotePoster';
import { FlowToProseFilm } from './FlowToProseFilm';
import { FlowToProsePoster } from './scenes/f2p/FlowToProsePoster';

export const RemotionRoot: React.FC = () => {
  return (
    <>
      {/* Film 1: Full Product Overview (Keynote 3.0 — 86s) */}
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

      {/* Film 2: Dedicated Workflow Film — Idea/Template -> Flowchart -> Chapter Plan -> Prose (80s) */}
      <Composition
        id="FlowToProseFilm"
        component={FlowToProseFilm}
        durationInFrames={F2P_TOTAL_FRAMES}
        fps={F2P_FPS}
        width={F2P_WIDTH}
        height={F2P_HEIGHT}
      />
      <Still
        id="FlowToProsePoster"
        component={FlowToProsePoster}
        width={F2P_WIDTH}
        height={F2P_HEIGHT}
      />
    </>
  );
};
