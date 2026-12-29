import React from 'react';
import {
  AbsoluteFill,
  Easing,
  Img,
  interpolate,
  spring,
  staticFile,
  useCurrentFrame,
  useVideoConfig,
} from 'remotion';
import { COLORS, FONTS, SPRING_CRISP, SPRING_PUNCH } from '../../theme';
import { F2P_ACTS } from '../../f2pTheme';
import {
  GalleryStage,
  LightWindowFrame,
  QuietEyebrow,
  TiltStage3D,
  useCrispEnvelope,
} from '../../components/MinimalChrome';

const EXPANDED_NODES = [
  {
    type: 'SCENE · 5 槽位场景',
    title: '第 2 场 · 反锁书房密室',
    sub: 'Who / When / Where / What / Epistemic',
    x: 680,
    y: 256,
    color: COLORS.emerald,
    delay: 36,
  },
  {
    type: 'FACT · 客观事实',
    title: '走廊监控：20:32 沈砚现身',
    sub: '硬镜头时间戳铁证（IN）',
    x: 680,
    y: 500,
    color: COLORS.accent,
    delay: 64,
  },
  {
    type: 'CLAIM + P_honest',
    title: '沈砚声称 20:30 在客厅',
    sub: '监控 undermines 诚实前提 → OUT',
    x: 1260,
    y: 256,
    color: COLORS.coral,
    delay: 92,
  },
  {
    type: 'FORESHADOW · 伏笔',
    title: '刻字「1998」古董怀表',
    sub: '自动追踪回收链 · 防烂尾',
    x: 1260,
    y: 500,
    color: COLORS.amber,
    delay: 120,
  },
];

/**
 * F2P Act 2 (10–25s, 450 frames): Path A — From a 1-Sentence Idea ->
 * Phase 2A (0–225f): Animated cobalt light beams expanding a seed idea into typed nodes & bipolar edges.
 * Phase 2B (225–450f): 3D Light Focus Spotlight + Circular Magnifying Loupe catching & resolving
 *   Epistemic Leak (0.98) BEFORE writing a single word of prose!
 */
export const F2PAct2IdeaToGraph: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const { opacity: actOpacity } = useCrispEnvelope(frame, F2P_ACTS.act2.duration, 12, 12);

  const headS = spring({ frame: frame - 4, fps, config: SPRING_CRISP });
  const seedS = spring({ frame: frame - 10, fps, config: SPRING_PUNCH });

  // Transition Phase 2A (diagram) -> Phase 2B (3D Light UI + Loupe) at frames 214..236
  const phase2B = interpolate(frame, [214, 236], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.inOut(Easing.cubic),
  });

  // Phase 2B 3D rig + Circular Loupe tracking onto red 0.98 Epistemic Leak card
  const local2B = frame - 224;
  const winS = spring({ frame: local2B - 4, fps, config: SPRING_CRISP });
  const loupeEnter = spring({ frame: local2B - 28, fps, config: SPRING_PUNCH });
  const loupeTrack = interpolate(local2B, [36, 78], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.inOut(Easing.cubic),
  });
  const fixedBadgeS = spring({ frame: local2B - 108, fps, config: SPRING_PUNCH });

  const WIN_W = 1480;
  const VIEW_H = 684;
  const LOUPE_D = 286;
  const MAG = 1.82;
  const focusX = interpolate(loupeTrack, [0, 1], [520, 1245]);
  const focusY = interpolate(loupeTrack, [0, 1], [310, 282]);

  return (
    <AbsoluteFill style={{ opacity: actOpacity }}>
      <GalleryStage tone="alabaster" showPaperDots={phase2B < 0.5} />

      {/* Top Header */}
      <div
        style={{
          position: 'absolute',
          top: 46,
          left: 100,
          right: 100,
          display: 'flex',
          alignItems: 'flex-end',
          justifyContent: 'space-between',
        }}
      >
        <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          <QuietEyebrow
            text={phase2B < 0.5 ? 'PATH A · 从一个想法到逻辑图推演' : 'PATH A · 动笔前先做全图逻辑排雷'}
            opacity={headS}
          />
          <div style={{ fontFamily: FONTS.sans, fontSize: 50, fontWeight: 800, color: COLORS.ink }}>
            {phase2B < 0.5 ? (
              <>
                一句灵感，生长为 <span style={{ color: COLORS.accent }}>有出身、可验证的逻辑图</span>。
              </>
            ) : (
              <>
                先在画布揪出 <span style={{ color: COLORS.coral }}>信息差穿帮 (0.98)</span>，再写正文。
              </>
            )}
          </div>
        </div>
        <div style={{ fontFamily: FONTS.mono, fontSize: 15, color: COLORS.inkMuted, paddingBottom: 6 }}>
          {phase2B < 0.5 ? '5-Slot Scene · Fact · Claim · Bipolar Edges' : 'Focus Spotlight · Pre-Prose Guardrail'}
        </div>
      </div>

      {/* PHASE 2A: SEED EXPANSION INTO TYPED GRAPH NODES */}
      {phase2B < 0.99 && (
        <AbsoluteFill style={{ opacity: 1 - phase2B }}>
          {/* Animated Cobalt SVG Bezier Light-Beams */}
          <svg width={1920} height={1080} style={{ position: 'absolute', inset: 0, pointerEvents: 'none' }}>
            {[
              { x1: 520, y1: 475, x2: 680, y2: 346, delay: 28, color: COLORS.emerald },
              { x1: 520, y1: 475, x2: 680, y2: 590, delay: 54, color: COLORS.accent },
              { x1: 1120, y1: 346, x2: 1260, y2: 346, delay: 84, color: COLORS.coral },
              { x1: 1120, y1: 590, x2: 1260, y2: 376, delay: 98, color: COLORS.coral },
              { x1: 1120, y1: 590, x2: 1260, y2: 590, delay: 112, color: COLORS.amber },
            ].map((w, idx) => {
              const p = interpolate(frame, [w.delay, w.delay + 26], [0, 1], {
                extrapolateLeft: 'clamp',
                extrapolateRight: 'clamp',
                easing: Easing.out(Easing.cubic),
              });
              const mx = (w.x1 + w.x2) / 2;
              const d = `M ${w.x1} ${w.y1} C ${mx} ${w.y1}, ${mx} ${w.y2}, ${w.x2} ${w.y2}`;
              const pulseT = ((frame - w.delay + 120) % 48) / 48;
              const inv = 1 - pulseT;
              const px = inv * inv * inv * w.x1 + 3 * inv * inv * pulseT * mx + 3 * inv * pulseT * pulseT * mx + pulseT * pulseT * pulseT * w.x2;
              const py = inv * inv * inv * w.y1 + 3 * inv * inv * pulseT * w.y1 + 3 * inv * pulseT * pulseT * w.y2 + pulseT * pulseT * pulseT * w.y2;

              return (
                <g key={idx}>
                  <path
                    d={d}
                    fill="none"
                    stroke={w.color}
                    strokeWidth={3.2}
                    strokeDasharray="480"
                    strokeDashoffset={480 * (1 - p)}
                  />
                  {p > 0.9 && <circle cx={px} cy={py} r={5.5} fill={w.color} />}
                </g>
              );
            })}
          </svg>

          {/* Left Seed Idea Card */}
          <div
            style={{
              position: 'absolute',
              left: 100,
              top: 340,
              width: 420,
              height: 270,
              borderRadius: 26,
              backgroundColor: COLORS.charcoalBg,
              border: `2px solid ${COLORS.accent}`,
              boxShadow: COLORS.shadowElevated,
              padding: '34px 36px',
              display: 'flex',
              flexDirection: 'column',
              justifyContent: 'space-between',
              opacity: seedS,
              transform: `scale(${interpolate(seedS, [0, 1], [0.88, 1])})`,
            }}
          >
            <span style={{ fontFamily: FONTS.mono, fontSize: 14, fontWeight: 700, color: COLORS.accentLight }}>
              SEED IDEA · 初始灵感
            </span>
            <div style={{ fontFamily: FONTS.sans, fontSize: 32, fontWeight: 800, color: COLORS.charcoalText, lineHeight: 1.35 }}>
              「雪夜钟楼里的不可能密室案」
            </div>
            <div style={{ fontFamily: FONTS.sans, fontSize: 17, color: COLORS.charcoalMuted }}>
              Agent Skill / 画布交互式推演，每步由作者拍板确认
            </div>
          </div>

          {/* 4 Spawned Typed Nodes */}
          {EXPANDED_NODES.map((n, idx) => {
            const s = spring({ frame: frame - n.delay, fps, config: SPRING_PUNCH });
            return (
              <div
                key={idx}
                style={{
                  position: 'absolute',
                  left: n.x,
                  top: n.y,
                  width: 440,
                  height: 184,
                  borderRadius: 22,
                  backgroundColor: COLORS.surfaceWhite,
                  border: `2px solid ${n.color}`,
                  boxShadow: COLORS.shadowSoft,
                  padding: '24px 28px',
                  display: 'flex',
                  flexDirection: 'column',
                  justifyContent: 'space-between',
                  opacity: s,
                  transform: `translateY(${interpolate(s, [0, 1], [24, 0])}px) scale(${interpolate(s, [0, 1], [0.92, 1])})`,
                }}
              >
                <span style={{ fontFamily: FONTS.mono, fontSize: 14, fontWeight: 800, color: n.color }}>
                  {n.type}
                </span>
                <div style={{ fontFamily: FONTS.sans, fontSize: 27, fontWeight: 800, color: COLORS.ink }}>
                  {n.title}
                </div>
                <div style={{ fontFamily: FONTS.sans, fontSize: 17, color: COLORS.inkSecondary }}>
                  {n.sub}
                </div>
              </div>
            );
          })}

          {/* Bottom Bipolar Discipline Strip */}
          <div
            style={{
              position: 'absolute',
              bottom: 84,
              left: 100,
              right: 100,
              padding: '22px 34px',
              borderRadius: 20,
              backgroundColor: COLORS.surfaceWhite,
              border: `1px solid ${COLORS.borderHairline}`,
              boxShadow: COLORS.shadowSoft,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              opacity: spring({ frame: frame - 140, fps, config: SPRING_CRISP }),
            }}
          >
            <span style={{ fontFamily: FONTS.sans, fontSize: 23, fontWeight: 700, color: COLORS.ink }}>
              双极论证（supports 传递反击 / undermines 击穿 P_honest）+ 显式 Gap 锁死 AI 脑补
            </span>
            <span style={{ fontFamily: FONTS.mono, fontSize: 16, fontWeight: 700, color: COLORS.accent }}>
              → 进入全图逻辑体检
            </span>
          </div>
        </AbsoluteFill>
      )}

      {/* PHASE 2B: 3D FOCUS SPOTLIGHT + CIRCULAR MAGNIFYING LOUPE */}
      {phase2B > 0.01 && (
        <AbsoluteFill style={{ opacity: phase2B }}>
          <div
            style={{
              position: 'absolute',
              left: 220,
              top: 178,
              opacity: winS,
              transform: `translateY(${interpolate(winS, [0, 1], [28, 0])}px)`,
            }}
          >
            <TiltStage3D
              rotateY={interpolate(local2B, [0, 80, 210], [-8, -3, -1.2], {
                extrapolateLeft: 'clamp',
                extrapolateRight: 'clamp',
              })}
              rotateX={2.2}
            >
              <LightWindowFrame
                title="Story Logic Studio — Focus Spotlight 体检 · 动笔前消除信息差穿帮"
                width={WIN_W}
                height={VIEW_H + 36}
                sheenProgress={interpolate(local2B, [10, 60], [0, 1], {
                  extrapolateLeft: 'clamp',
                  extrapolateRight: 'clamp',
                })}
              >
                <Img
                  src={staticFile('light_focus_spotlight.png')}
                  style={{ width: WIN_W, height: VIEW_H, objectFit: 'cover', objectPosition: 'center top' }}
                />

                {/* Animated Circular Glassmorphic Loupe */}
                {loupeEnter > 0.02 && (
                  <div
                    style={{
                      position: 'absolute',
                      left: focusX - LOUPE_D / 2,
                      top: focusY - LOUPE_D / 2,
                      width: LOUPE_D,
                      height: LOUPE_D,
                      borderRadius: '50%',
                      overflow: 'hidden',
                      border: `3.5px solid ${loupeTrack > 0.85 ? COLORS.coral : COLORS.accent}`,
                      boxShadow: '0 22px 60px rgba(15,23,42,0.34), inset 0 0 0 2px rgba(255,255,255,0.75)',
                      transform: `scale(${interpolate(loupeEnter, [0, 1], [0.55, 1])})`,
                      opacity: loupeEnter,
                      backgroundColor: '#FFFFFF',
                    }}
                  >
                    <Img
                      src={staticFile('light_focus_spotlight.png')}
                      style={{
                        position: 'absolute',
                        width: WIN_W * MAG,
                        height: VIEW_H * MAG,
                        maxWidth: 'none',
                        objectFit: 'cover',
                        objectPosition: 'center top',
                        left: LOUPE_D / 2 - focusX * MAG,
                        top: LOUPE_D / 2 - focusY * MAG,
                      }}
                    />
                  </div>
                )}
              </LightWindowFrame>
            </TiltStage3D>
          </div>

          {/* Bottom Pre-Prose Resolution Punchline */}
          <div
            style={{
              position: 'absolute',
              bottom: 42,
              left: 220,
              right: 220,
              padding: '18px 30px',
              borderRadius: 18,
              backgroundColor: COLORS.surfaceWhite,
              border: `1.5px solid ${COLORS.emeraldBorder}`,
              boxShadow: COLORS.shadowSoft,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              opacity: fixedBadgeS,
              transform: `translateY(${interpolate(fixedBadgeS, [0, 1], [20, 0])}px)`,
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
              <span
                style={{
                  padding: '5px 14px',
                  borderRadius: 999,
                  backgroundColor: COLORS.emeraldTint,
                  color: COLORS.emerald,
                  fontFamily: FONTS.mono,
                  fontSize: 15,
                  fontWeight: 800,
                }}
              >
                PRE-PROSE CHECK
              </span>
              <span style={{ fontFamily: FONTS.sans, fontSize: 24, fontWeight: 800, color: COLORS.ink }}>
                先在画布把逻辑推演严密，再动笔。
              </span>
            </div>
            <span style={{ fontFamily: FONTS.sans, fontSize: 18, color: COLORS.inkSecondary }}>
              修完逻辑漏洞 → 零返工直接进入正文生成
            </span>
          </div>
        </AbsoluteFill>
      )}
    </AbsoluteFill>
  );
};
