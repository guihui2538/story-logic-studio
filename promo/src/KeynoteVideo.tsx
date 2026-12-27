import React from 'react';
import { AbsoluteFill, Audio, Sequence, staticFile } from 'remotion';
import { ACTS, COLORS } from './theme';
import { FontStyles } from './styles/fonts';
import { Act1IntroV3 } from './scenes/Act1IntroV3';
import { Act2DungReduction } from './scenes/Act2DungReduction';
import { Act3DeepAudit } from './scenes/Act3DeepAudit';
import { Act4WriteOdometer } from './scenes/Act4WriteOdometer';
import { Act5BlueprintAndDuel } from './scenes/Act5BlueprintAndDuel';
import { Act6McpWipeFinale } from './scenes/Act6McpWipeFinale';

export const KeynoteVideo: React.FC = () => {
  return (
    <AbsoluteFill style={{ backgroundColor: COLORS.bgPrimary }}>
      <FontStyles />

      {/* 86.0s 112-BPM Modern Apple Launch Soundtrack + Precision VFX SFX */}
      <Audio src={staticFile('keynote_audio.wav')} volume={0.96} />

      {/* 6-Act Punchy, Deep-Tech Apple Launch Choreography (86.0s @ 30fps = 2580 frames) */}
      <Sequence from={ACTS.act1.from} durationInFrames={ACTS.act1.duration} name="Act1_Desk_Glitch_Shutter">
        <Act1IntroV3 />
      </Sequence>

      <Sequence from={ACTS.act2.from} durationInFrames={ACTS.act2.duration} name="Act2_Dung_Shatter_Preferred">
        <Act2DungReduction />
      </Sequence>

      <Sequence from={ACTS.act3.from} durationInFrames={ACTS.act3.duration} name="Act3_Loupe_Swanson_FactorGraph">
        <Act3DeepAudit />
      </Sequence>

      <Sequence from={ACTS.act4.from} durationInFrames={ACTS.act4.duration} name="Act4_WriteFlow_Odometer98">
        <Act4WriteOdometer />
      </Sequence>

      <Sequence from={ACTS.act5.from} durationInFrames={ACTS.act5.duration} name="Act5_SlotMorph_Corpora_Duel">
        <Act5BlueprintAndDuel />
      </Sequence>

      <Sequence from={ACTS.act6.from} durationInFrames={ACTS.act6.duration} name="Act6_MCP_SplitWipe_Finale">
        <Act6McpWipeFinale />
      </Sequence>
    </AbsoluteFill>
  );
};
