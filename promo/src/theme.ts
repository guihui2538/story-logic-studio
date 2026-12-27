export const FPS = 30;
export const WIDTH = 1920;
export const HEIGHT = 1080;
export const TOTAL_FRAMES = 2580; // 86.0s @ 30fps — crisp, confident Apple Launch Film pacing

// Exact 6-Act Timeline (millisecond-locked to 86.0s 112 BPM launch soundtrack & SFX)
export const ACTS = {
  act1: { from: 0, duration: 360 },      //  0.0s – 12.0s (Writing desk -> glitch pain -> shutter reveal)
  act2: { from: 360, duration: 420 },    // 12.0s – 26.0s (Provenance + P_honest shatter + Dung Preferred flip)
  act3: { from: 780, duration: 540 },    // 26.0s – 44.0s (3D Loupe Epistemic + Swanson Bridge + FactorGraph)
  act4: { from: 1320, duration: 420 },   // 44.0s – 58.0s (3-Pane Data Flow + Charcoal Odometer 98.2%)
  act5: { from: 1740, duration: 420 },   // 58.0s – 72.0s (Slot Morph Blueprints + 4 Corpora & Adversarial Duel)
  act6: { from: 2160, duration: 420 },   // 72.0s – 86.0s (MCP Hub + Light↔Dark Split-Wipe + Finale)
} as const;

/**
 * Keynote 3.0 Disciplined Apple Minimalist Palette:
 * Gallery alabaster, titanium ink, quiet matte charcoal contrast,
 * ONE signature Apple Cobalt accent, and semantic logic state tones ONLY where meaning demands it.
 */
export const COLORS = {
  bgPrimary: '#FBFBFD',
  bgSecondary: '#F3F4F6',
  surfaceWhite: '#FFFFFF',
  surfaceSubtle: '#F1F3F6',

  charcoalBg: '#0D0F14',
  charcoalSurface: '#161922',
  charcoalBorder: 'rgba(255, 255, 255, 0.11)',
  charcoalText: '#F5F5F7',
  charcoalMuted: '#94A3B8',

  ink: '#111216',
  inkSecondary: '#475569',
  inkMuted: '#64748B',
  inkWhisper: '#94A3B8',

  borderHairline: 'rgba(15, 23, 42, 0.09)',
  borderMedium: 'rgba(15, 23, 42, 0.15)',
  shadowSoft: '0 18px 50px rgba(15, 23, 42, 0.07), 0 2px 8px rgba(15, 23, 42, 0.04)',
  shadowWindow: '0 32px 96px rgba(15, 23, 42, 0.13), 0 4px 18px rgba(15, 23, 42, 0.06)',
  shadowElevated: '0 40px 110px rgba(15, 23, 42, 0.18), 0 8px 24px rgba(15, 23, 42, 0.08)',

  // ONE disciplined primary accent
  accent: '#0071E3',
  accentLight: '#3B9EFF',
  accentTint: '#EDF5FE',
  accentBorder: 'rgba(0, 113, 227, 0.28)',

  // Strict semantic logic states (OUT/conflict, IN/verified, UNDEC/bridge)
  coral: '#DC2626',
  coralTint: '#FEF2F2',
  coralBorder: 'rgba(220, 38, 38, 0.30)',

  emerald: '#059669',
  emeraldTint: '#ECFDF5',
  emeraldBorder: 'rgba(5, 150, 105, 0.30)',

  amber: '#D97706',
  amberTint: '#FFFBEB',
  amberBorder: 'rgba(217, 119, 6, 0.32)',
} as const;

export const FONTS = {
  sans: '"HarmonyOS Sans SC", "Noto Sans SC", "Microsoft YaHei", "PingFang SC", sans-serif',
  mono: '"Cascadia Code", "Consolas", "SF Mono", "Courier New", monospace',
} as const;

// Snappy, kinetic Apple Launch Film springs
export const SPRING_PUNCH = {
  damping: 18,
  stiffness: 185,
  mass: 0.78,
} as const;

export const SPRING_CRISP = {
  damping: 22,
  stiffness: 150,
  mass: 0.88,
} as const;

export const SPRING_SILK = {
  damping: 26,
  stiffness: 115,
  mass: 1.0,
} as const;
