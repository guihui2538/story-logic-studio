export const F2P_FPS = 30;
export const F2P_WIDTH = 1920;
export const F2P_HEIGHT = 1080;
export const F2P_TOTAL_FRAMES = 2400; // 80.0s @ 30fps

// Exact 5-Act Timeline synced millisecond-for-millisecond with f2p_audio.wav (80.0s)
export const F2P_ACTS = {
  act1: { from: 0, duration: 300 },      //  0.0s – 10.0s (Two Starting Points -> Shutter Reveal)
  act2: { from: 300, duration: 450 },    // 10.0s – 25.0s (Path A: Idea -> Flowchart Expansion & Loupe Audit)
  act3: { from: 750, duration: 540 },    // 25.0s – 43.0s (Path B: Deconstruct Great Article -> Template -> Apply)
  act4: { from: 1290, duration: 750 },   // 43.0s – 68.0s (Core Climax: 4A Nodes->Beat Plan + 4B 1-Click Prose)
  act5: { from: 2040, duration: 360 },   // 68.0s – 80.0s (4-Stage Loop Pipeline + Finale Lockup)
} as const;
