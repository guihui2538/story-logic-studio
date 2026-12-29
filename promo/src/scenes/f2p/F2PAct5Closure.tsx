import React from 'react';
import { AbsoluteFill, Easing, interpolate, spring, useCurrentFrame, useVideoConfig } from 'remotion';
import { COLORS, FONTS, SPRING_CRISP, SPRING_PUNCH } from '../../theme';
import { F2P_ACTS } from '../../f2pTheme';
import { GalleryStage, MinimalLogo, useCrispEnvelope } from '../../components/MinimalChrome';

const STAGES = [
  { num: '01', title: '想法 / 扒模版', sub: '零基础或拆好文章起步', color: COLORS.ink, delay: 24 },
  { num: '02', title: '逻辑图推演体检', sub: '双极论证 · 消除信息差', color: COLORS.accent, delay: 46 },
  { num: '03', title: '节点自动编章纲', sub: '强约束 · 注入防剧透锁', color: COLORS.amber, delay: 68 },
  { num: '04', title: '一键生成剧情正文', sub: '小说 / 剧本 / 短剧直出', color: COLORS.emerald, delay: 90 },
];

/**
 * F2P Act 5 (68–80s, 360 frames): Full 4-Stage Closed-Loop Pipeline -> Serene Alabaster Finale Lockup!
 */
export const F2PAct5Closure: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const { opacity: actOpacity } = useCrispEnvelope(frame, F2P_ACTS.act5.duration, 12, 0);

  // Smooth shift from top 4-stage pipeline into finale hero lockup at frame 176 (~73.9s)
  const finaleS = spring({ frame: frame - 182, fps, config: SPRING_PUNCH });
  const pillsS = spring({ frame: frame - 208, fps, config: SPRING_CRISP });

  // Traveling cobalt pulse shooting cleanly across all 4 stages (frames 36..165)
  const beamP = interpolate(frame, [34, 150], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.inOut(Easing.cubic),
  });

  const ringR = interpolate(frame, [180, 265], [50, 560], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.out(Easing.cubic),
  });
  const ringOp = interpolate(frame, [180, 198, 265], [0, 0.28, 0], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

  return (
    <AbsoluteFill style={{ opacity: actOpacity }}>
      <GalleryStage tone="alabaster" showPaperDots />

      {/* Expanding subtle resolution ring on finale bloom */}
      {ringOp > 0.005 && (
        <AbsoluteFill style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', pointerEvents: 'none' }}>
          <div
            style={{
              width: ringR * 2,
              height: ringR * 2,
              borderRadius: '50%',
              border: `2px solid ${COLORS.accent}`,
              opacity: ringOp,
            }}
          />
        </AbsoluteFill>
      )}

      {/* TOP SECTION: 4-Stage Animated Horizontal Pipeline */}
      <svg width={1920} height={1080} style={{ position: 'absolute', inset: 0, pointerEvents: 'none' }}>
        <line x1={320} y1={240} x2={1600} y2={240} stroke="#CBD5E1" strokeWidth={3} strokeDasharray="8 6" />
        <line
          x1={320}
          y1={240}
          x2={320 + 1280 * beamP}
          y2={240}
          stroke={COLORS.accent}
          strokeWidth={4}
          strokeLinecap="round"
        />
        {beamP > 0.02 && beamP < 0.99 && (
          <circle cx={320 + 1280 * beamP} cy={240} r={8} fill={COLORS.accent} />
        )}
      </svg>

      <div
        style={{
          position: 'absolute',
          top: 132,
          left: 110,
          right: 110,
          display: 'grid',
          gridTemplateColumns: 'repeat(4, 1fr)',
          gap: 28,
        }}
      >
        {STAGES.map((st, idx) => {
          const s = spring({ frame: frame - st.delay, fps, config: SPRING_PUNCH });
          return (
            <div
              key={idx}
              style={{
                padding: '28px 28px',
                borderRadius: 22,
                backgroundColor: COLORS.surfaceWhite,
                border: `1.5px solid ${COLORS.borderHairline}`,
                boxShadow: COLORS.shadowSoft,
                display: 'flex',
                flexDirection: 'column',
                gap: 10,
                opacity: s,
                transform: `translateY(${interpolate(s, [0, 1], [24, 0])}px)`,
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                <span style={{ fontFamily: FONTS.mono, fontSize: 15, fontWeight: 800, color: st.color }}>
                  STEP {st.num}
                </span>
                <span style={{ width: 10, height: 10, borderRadius: '50%', backgroundColor: st.color }} />
              </div>
              <div style={{ fontFamily: FONTS.sans, fontSize: 28, fontWeight: 800, color: COLORS.ink }}>
                {st.title}
              </div>
              <div style={{ fontFamily: FONTS.sans, fontSize: 17, color: COLORS.inkSecondary }}>
                {st.sub}
              </div>
            </div>
          );
        })}
      </div>

      {/* CENTER-BOTTOM SECTION: SERENE FINALE LOCKUP */}
      <div
        style={{
          position: 'absolute',
          top: 410,
          left: 0,
          right: 0,
          bottom: 72,
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          gap: 24,
        }}
      >
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 22,
            opacity: finaleS,
            transform: `translateY(${interpolate(finaleS, [0, 1], [26, 0])}px)`,
          }}
        >
          <MinimalLogo size={84} />
          <div style={{ display: 'flex', alignItems: 'baseline', gap: 16 }}>
            <span
              style={{
                fontFamily: FONTS.sans,
                fontSize: 88,
                fontWeight: 800,
                letterSpacing: '-0.03em',
                color: COLORS.ink,
              }}
            >
              Story Logic Studio
            </span>
            <span
              style={{
                fontFamily: FONTS.mono,
                fontSize: 24,
                fontWeight: 700,
                color: COLORS.accent,
                backgroundColor: COLORS.accentTint,
                border: `1px solid ${COLORS.accentBorder}`,
                padding: '6px 16px',
                borderRadius: 999,
                transform: 'translateY(-10px)',
              }}
            >
              v2.0
            </span>
          </div>
        </div>

        <div
          style={{
            fontFamily: FONTS.sans,
            fontSize: 46,
            fontWeight: 700,
            color: COLORS.inkSecondary,
            opacity: finaleS,
            transform: `translateY(${interpolate(finaleS, [0, 1], [18, 0])}px)`,
          }}
        >
          让灵感有骨架，<span style={{ color: COLORS.accent, fontWeight: 800 }}>让正文零穿帮</span>。
        </div>

        {/* 4 Ecosystem Badges */}
        <div
          style={{
            display: 'flex',
            gap: 14,
            marginTop: 8,
            opacity: pillsS,
            transform: `translateY(${interpolate(pillsS, [0, 1], [14, 0])}px)`,
          }}
        >
          {['WebUI 明暗画布', '14 Tools MCP Server', '跨平台 Agent Skill', '100% Python 零依赖'].map(
            (badge, i) => (
              <span
                key={i}
                style={{
                  padding: '10px 22px',
                  borderRadius: 999,
                  backgroundColor: COLORS.surfaceWhite,
                  border: `1px solid ${i === 1 ? COLORS.accentBorder : COLORS.borderMedium}`,
                  boxShadow: COLORS.shadowSoft,
                  fontFamily: FONTS.sans,
                  fontSize: 18,
                  fontWeight: 700,
                  color: i === 1 ? COLORS.accent : COLORS.ink,
                }}
              >
                {badge}
              </span>
            )
          )}
        </div>

        {/* Monospace Launch Pill */}
        <div
          style={{
            marginTop: 10,
            padding: '16px 34px',
            borderRadius: 999,
            backgroundColor: COLORS.charcoalBg,
            fontFamily: FONTS.mono,
            fontSize: 20,
            color: COLORS.charcoalText,
            opacity: pillsS,
          }}
        >
          <span style={{ color: COLORS.accentLight, fontWeight: 700 }}>$ </span>
          uv run python webui/server.py --port 8765 --open
        </div>
      </div>
    </AbsoluteFill>
  );
};
