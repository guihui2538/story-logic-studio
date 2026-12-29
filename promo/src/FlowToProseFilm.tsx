import React from 'react';
import { AbsoluteFill, Audio, Sequence, staticFile } from 'remotion';
import { COLORS } from './theme';
import { F2P_ACTS } from './f2pTheme';
import { FontStyles } from './styles/fonts';
import { F2PAct1Start } from './scenes/f2p/F2PAct1Start';
import { F2PAct2IdeaToGraph } from './scenes/f2p/F2PAct2IdeaToGraph';
import { F2PAct3ExtractTemplate } from './scenes/f2p/F2PAct3ExtractTemplate';
import { F2PAct4CompileAndProse } from './scenes/f2p/F2PAct4CompileAndProse';
import { F2PAct5Closure } from './scenes/f2p/F2PAct5Closure';

export const FlowToProseFilm: React.FC = () => {
  return (
    <AbsoluteFill style={{ backgroundColor: COLORS.bgPrimary }}>
      <FontStyles />

      {/* Dedicated 80.0s 112-BPM D-Major Apple Launch Soundtrack + Precision SFX */}
      <Audio src={staticFile('f2p_audio.wav')} volume={0.96} />

      {/* 5-Act End-to-End "Idea / Template -> Flowchart -> Chapter Plan -> Prose" Film */}
      <Sequence from={F2P_ACTS.act1.from} durationInFrames={F2P_ACTS.act1.duration} name="F2P_Act1_TwoStartingPoints">
        <F2PAct1Start />
      </Sequence>

      <Sequence from={F2P_ACTS.act2.from} durationInFrames={F2P_ACTS.act2.duration} name="F2P_Act2_IdeaToGraph">
        <F2PAct2IdeaToGraph />
      </Sequence>

      <Sequence from={F2P_ACTS.act3.from} durationInFrames={F2P_ACTS.act3.duration} name="F2P_Act3_DeconstructTemplate">
        <F2PAct3ExtractTemplate />
      </Sequence>

      <Sequence from={F2P_ACTS.act4.from} durationInFrames={F2P_ACTS.act4.duration} name="F2P_Act4_CompileAndProse">
        <F2PAct4CompileAndProse />
      </Sequence>

      <Sequence from={F2P_ACTS.act5.from} durationInFrames={F2P_ACTS.act5.duration} name="F2P_Act5_PipelineFinale">
        <F2PAct5Closure />
      </Sequence>
    </AbsoluteFill>
  );
};
