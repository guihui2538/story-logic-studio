export const SUNSET_FPS = 30;
export const SUNSET_WIDTH = 1920;
export const SUNSET_HEIGHT = 1080;
export const SUNSET_TOTAL_FRAMES = 2700; // 90.0s @ 30fps

// Exact 6-Step Real Case Study Timeline synced with sunset_audio.wav (90.0s)
export const SUNSET_STEPS = {
  step0: { from: 0, duration: 360 },      //  0.0s – 12.0s (Original Note: 《落日之外》 + 4 Characters)
  step1: { from: 360, duration: 420 },    // 12.0s – 26.0s (Provenance on Canvas: sunset_1_canvas_overview)
  step2: { from: 780, duration: 540 },    // 26.0s – 44.0s (1-Click Audit catches 3 Real Script Flaws: sunset_2)
  step3: { from: 1320, duration: 420 },   // 44.0s – 58.0s (Bipolar Support + FactorGraph: sunset_3)
  step4: { from: 1740, duration: 600 },   // 58.0s – 78.0s (4A Chapter Plan sunset_4 + 4B Prose Draft sunset_5)
  step5: { from: 2340, duration: 360 },   // 78.0s – 90.0s (Save as Campus Mystery Template + Finale)
} as const;

// Restrained sunset-amber secondary accent echoing 《落日之外》 golden hour (never neon!)
export const SUNSET_ACCENT = {
  warm: '#C26D13',
  warmLight: '#D97706',
  warmTint: '#FEF7EC',
  warmBorder: 'rgba(194, 109, 19, 0.28)',
} as const;
