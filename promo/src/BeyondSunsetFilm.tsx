import React from 'react';
import { AbsoluteFill, Audio, Sequence, staticFile } from 'remotion';
import { COLORS } from './theme';
import { SUNSET_STEPS } from './sunsetTheme';
import { FontStyles } from './styles/fonts';
import { SunsetStep0Intro } from './scenes/sunset/SunsetStep0Intro';
import { SunsetStep1Canvas } from './scenes/sunset/SunsetStep1Canvas';
import { SunsetStep2Audit } from './scenes/sunset/SunsetStep2Audit';
import { SunsetStep3BipolarFactor } from './scenes/sunset/SunsetStep3BipolarFactor';
import { SunsetStep4PlanAndProse } from './scenes/sunset/SunsetStep4PlanAndProse';
import { SunsetStep5TemplateFinale } from './scenes/sunset/SunsetStep5TemplateFinale';

export const BeyondSunsetFilm: React.FC = () => {
  return (
    <AbsoluteFill style={{ backgroundColor: COLORS.bgPrimary }}>
      <FontStyles />

      {/* Dedicated 90.0s 108-BPM Golden-Hour Editorial Mystery Soundtrack */}
      <Audio src={staticFile('sunset_audio.wav')} volume={0.96} />

      {/* 6-Step Real Case Study Walkthrough: 《落日之外》 */}
      <Sequence from={SUNSET_STEPS.step0.from} durationInFrames={SUNSET_STEPS.step0.duration} name="Sunset_Step0_OriginalNote">
        <SunsetStep0Intro />
      </Sequence>

      <Sequence from={SUNSET_STEPS.step1.from} durationInFrames={SUNSET_STEPS.step1.duration} name="Sunset_Step1_ProvenanceCanvas">
        <SunsetStep1Canvas />
      </Sequence>

      <Sequence from={SUNSET_STEPS.step2.from} durationInFrames={SUNSET_STEPS.step2.duration} name="Sunset_Step2_Audit3Flaws">
        <SunsetStep2Audit />
      </Sequence>

      <Sequence from={SUNSET_STEPS.step3.from} durationInFrames={SUNSET_STEPS.step3.duration} name="Sunset_Step3_BipolarFactor">
        <SunsetStep3BipolarFactor />
      </Sequence>

      <Sequence from={SUNSET_STEPS.step4.from} durationInFrames={SUNSET_STEPS.step4.duration} name="Sunset_Step4_PlanAndProse">
        <SunsetStep4PlanAndProse />
      </Sequence>

      <Sequence from={SUNSET_STEPS.step5.from} durationInFrames={SUNSET_STEPS.step5.duration} name="Sunset_Step5_TemplateFinale">
        <SunsetStep5TemplateFinale />
      </Sequence>
    </AbsoluteFill>
  );
};
