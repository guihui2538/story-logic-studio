import React from 'react';
import { AbsoluteFill, Easing, interpolate, spring, useCurrentFrame, useVideoConfig } from 'remotion';
import { ACTS, COLORS, FONTS, SPRING_CRISP, SPRING_PUNCH } from '../theme';
import { GalleryStage, QuietEyebrow, useCrispEnvelope } from '../components/MinimalChrome';

// 14 deterministic geometric shards for the P_honest shield fracture VFX
const SHARDS = Array.from({ length: 14 }, (_, i) => {
  const angle = (i / 14) * Math.PI * 2 + 0.25;
  const speed = 90 + (i % 4) * 42;
  return {
    dx: Math.cos(angle) * speed,
    dy: Math.sin(angle) * speed - 24,
    rot: ((i % 2 === 0 ? 1 : -1) * (120 + i * 28)),
    size: 7 + (i % 3) * 4,
    isCoral: i % 2 === 0,
  };
});

/**
 * Act 2 (12–26s, 420 frames): Hardcore Core 1 —
 * Phase 2A (0–230f): Provenance stratification + Dung (1995) Pure-Attack Reduction +
 *   Animated traveling energy pulse shattering P_honest shield (particle burst -> Claim flips OUT, Candidate flips IN!).
 * Phase 2B (230–420f): Live Dung Preferred Multi-Fixed-Point Branch Switcher
 *   (分支 #1 冰锥凶器 ⇄ 分支 #2 黄铜烛台) with mutual-attack Bezier wires & live IN/OUT ring flips!
 */
export const Act2DungReduction: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const { opacity: actOpacity } = useCrispEnvelope(frame, ACTS.act2.duration, 12, 12);

  const headS = spring({ frame: frame - 4, fps, config: SPRING_CRISP });

  // Phase 2A -> 2B smooth transition at frames 220..242
  const phase2B = interpolate(frame, [218, 240], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.inOut(Easing.cubic),
  });

  // --- PHASE 2A ANIMATION TIMING ---
  // 4 provenance nodes enter rapidly (frames 14..56)
  const nFactS = spring({ frame: frame - 14, fps, config: SPRING_PUNCH });
  const nClaimS = spring({ frame: frame - 28, fps, config: SPRING_PUNCH });
  const nCandS = spring({ frame: frame - 42, fps, config: SPRING_PUNCH });
  const nGapS = spring({ frame: frame - 56, fps, config: SPRING_PUNCH });

  // Intuitive edge -> Dung pure-attack arrow morph (frames 72..106)
  const dungMorph = interpolate(frame, [76, 104], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.inOut(Easing.cubic),
  });

  // Energy pulse firing from Fact(监控录像) -> P_honest shield across frames 104..135 (global 15.5s..16.5s)
  const pulseT = interpolate(frame, [102, 135], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.in(Easing.cubic),
  });

  // SHATTER IMPACT at frame 135 (global 16.5s — exact match to glass shatter SFX!)
  const shatterT = interpolate(frame, [135, 178], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.out(Easing.cubic),
  });
  const isShattered = frame >= 135;

  // Candidate flips IN right after Claim flips OUT (frame 146)
  const candFlipS = spring({ frame: frame - 146, fps, config: SPRING_PUNCH });

  // --- PHASE 2B ANIMATION TIMING (Dung Preferred Branch Flip) ---
  // Active branch switches cleanly: Branch #1 (frames 240..314), then Branch #2 (frames 314..382 -> global 22.5s / 24.7s)
  // Actually let's flip twice crisply: Branch #1 at 255 -> Branch #2 at 285 (21.5s!) -> back/compare at 348 (23.6s!)
  const branchIdx = frame < 285 ? 1 : frame < 348 ? 2 : 1;
  const flipPulse1 = spring({ frame: frame - 285, fps, config: SPRING_PUNCH });
  const flipPulse2 = spring({ frame: frame - 348, fps, config: SPRING_PUNCH });
  const activeScale =
    frame >= 348
      ? 1 + 0.04 * (1 - flipPulse2)
      : frame >= 285
        ? 1 + 0.04 * (1 - flipPulse1)
        : 1;

  // Traveling mutual-attack pulse dot along the two curved arcs in Phase 2B
  const arcDotT = ((frame - 230) % 45) / 45;

  return (
    <AbsoluteFill style={{ opacity: actOpacity }}>
      <GalleryStage tone="alabaster" showPaperDots />

      {/* Top Header */}
      <div
        style={{
          position: 'absolute',
          top: 56,
          left: 100,
          right: 100,
          display: 'flex',
          alignItems: 'flex-end',
          justifyContent: 'space-between',
        }}
      >
        <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          <QuietEyebrow
            text={phase2B < 0.5 ? '01 · 出身分层 × DUNG 纯攻击图自动归约' : '01 · DUNG PREFERRED 多自洽不动点切换'}
            opacity={headS}
          />
          <div
            style={{
              fontFamily: FONTS.sans,
              fontSize: 52,
              fontWeight: 800,
              color: COLORS.ink,
              letterSpacing: '-0.02em',
              opacity: headS,
            }}
          >
            {phase2B < 0.5 ? (
              <>
                直观标出关系，底层自动归约进 <span style={{ color: COLORS.accent }}>纯攻击不动点</span>。
              </>
            ) : (
              <>
                多套自洽解释并存，一键切换 <span style={{ color: COLORS.accent }}>Preferred 分支</span>。
              </>
            )}
          </div>
        </div>

        <div
          style={{
            padding: '8px 18px',
            borderRadius: 999,
            backgroundColor: COLORS.surfaceWhite,
            border: `1px solid ${COLORS.borderHairline}`,
            fontFamily: FONTS.mono,
            fontSize: 15,
            color: COLORS.inkMuted,
            opacity: headS,
          }}
        >
          Dung (1995) · Kintsch (1988) · Johnson-Laird (2010)
        </div>
      </div>

      {/* ================================================================ */}
      {/* PHASE 2A: PROVENANCE + UNDERMINES PULSE -> P_HONEST SHATTER VFX  */}
      {/* ================================================================ */}
      {phase2B < 0.99 && (
        <AbsoluteFill style={{ opacity: 1 - phase2B }}>
          {/* SVG Wires & Traveling Pulse & Shatter Particles */}
          <svg width={1920} height={1080} style={{ position: 'absolute', inset: 0, pointerEvents: 'none' }}>
            {/* Wire 1: Fact(监控录像) [x=520, y=475] -> P_honest shield [x=780, y=475] */}
            <path
              d="M 520 475 L 780 475"
              stroke={dungMorph > 0.5 ? COLORS.coral : COLORS.accent}
              strokeWidth={3.5}
              strokeDasharray={dungMorph > 0.5 ? '0' : '8 6'}
            />
            <polygon points="784,475 768,467 768,483" fill={dungMorph > 0.5 ? COLORS.coral : COLORS.accent} />

            {/* Traveling high-energy impact pulse */}
            {frame >= 102 && frame <= 136 && (
              <g>
                <circle cx={520 + 260 * pulseT} cy={475} r={14} fill={COLORS.coral} opacity={0.25} />
                <circle cx={520 + 260 * pulseT} cy={475} r={7} fill={COLORS.coral} />
              </g>
            )}

            {/* Wire 2: P_honest/Claim [x=1170, y=475] -> Candidate [x=1360, y=475] */}
            <path
              d="M 1170 475 L 1360 475"
              stroke={isShattered ? '#CBD5E1' : COLORS.coral}
              strokeWidth={3}
              strokeDasharray={isShattered ? '6 6' : '0'}
            />
            <polygon points="1364,475 1350,468 1350,482" fill={isShattered ? '#CBD5E1' : COLORS.coral} />

            {/* Geometric Shield Fracture Shards bursting from P_honest [x=835, y=475] */}
            {isShattered && shatterT < 0.98 && (
              <g>
                {SHARDS.map((sh, idx) => {
                  const sx = 835 + sh.dx * shatterT;
                  const sy = 475 + sh.dy * shatterT + 75 * shatterT * shatterT;
                  const op = 1 - shatterT;
                  return (
                    <rect
                      key={idx}
                      x={sx - sh.size / 2}
                      y={sy - sh.size / 2}
                      width={sh.size}
                      height={sh.size}
                      rx={2}
                      fill={sh.isCoral ? COLORS.coral : COLORS.ink}
                      opacity={op}
                      transform={`rotate(${sh.rot * shatterT} ${sx} ${sy})`}
                    />
                  );
                })}
                {/* Impact shock ring */}
                <circle
                  cx={835}
                  cy={475}
                  r={18 + shatterT * 95}
                  fill="none"
                  stroke={COLORS.coral}
                  strokeWidth={2.5}
                  opacity={(1 - shatterT) * 0.7}
                />
              </g>
            )}
          </svg>

          {/* Edge Label pill dynamically morphing: undermines -> Dung attack */}
          <div
            style={{
              position: 'absolute',
              left: 562,
              top: 422,
              padding: '6px 14px',
              borderRadius: 999,
              backgroundColor: dungMorph > 0.5 ? COLORS.coralTint : COLORS.accentTint,
              border: `1px solid ${dungMorph > 0.5 ? COLORS.coralBorder : COLORS.accentBorder}`,
              fontFamily: FONTS.mono,
              fontSize: 15,
              fontWeight: 700,
              color: dungMorph > 0.5 ? COLORS.coral : COLORS.accent,
            }}
          >
            {dungMorph > 0.5 ? 'Dung attacks (→)' : 'undermines (削弱证词)'}
          </div>

          {/* Node 1: FACT (监控录像) */}
          <div
            style={{
              position: 'absolute',
              left: 110,
              top: 345,
              width: 410,
              height: 260,
              borderRadius: 24,
              backgroundColor: COLORS.surfaceWhite,
              border: `2px solid ${COLORS.emerald}`,
              boxShadow: COLORS.shadowSoft,
              padding: '28px 30px',
              display: 'flex',
              flexDirection: 'column',
              justifyContent: 'space-between',
              opacity: nFactS,
              transform: `translateY(${interpolate(nFactS, [0, 1], [30, 0])}px)`,
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span style={{ fontFamily: FONTS.mono, fontSize: 15, fontWeight: 700, color: COLORS.accent }}>
                FACT · 客观事实
              </span>
              <span
                style={{
                  fontFamily: FONTS.mono,
                  fontSize: 14,
                  fontWeight: 800,
                  color: COLORS.emerald,
                  backgroundColor: COLORS.emeraldTint,
                  padding: '4px 12px',
                  borderRadius: 999,
                }}
              >
                IN · 成立
              </span>
            </div>
            <div style={{ fontFamily: FONTS.sans, fontSize: 30, fontWeight: 800, color: COLORS.ink }}>
              走廊监控：20:32 沈砚现身
            </div>
            <div style={{ fontFamily: FONTS.sans, fontSize: 18, color: COLORS.inkSecondary }}>
              硬镜头时间戳铁证，无攻击者，默认稳固成立。
            </div>
          </div>

          {/* Node 2: CLAIM + P_honest SHIELD */}
          <div
            style={{
              position: 'absolute',
              left: 785,
              top: 325,
              width: 385,
              height: 300,
              borderRadius: 24,
              backgroundColor: isShattered ? '#FFFBFB' : COLORS.surfaceWhite,
              border: `2px solid ${isShattered ? COLORS.coral : COLORS.borderMedium}`,
              boxShadow: COLORS.shadowSoft,
              padding: '26px 28px',
              display: 'flex',
              flexDirection: 'column',
              justifyContent: 'space-between',
              opacity: nClaimS,
              transform: `translateY(${interpolate(nClaimS, [0, 1], [30, 0])}px)`,
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span style={{ fontFamily: FONTS.mono, fontSize: 15, fontWeight: 700, color: COLORS.inkMuted }}>
                CLAIM · 角色口供
              </span>
              <span
                style={{
                  fontFamily: FONTS.mono,
                  fontSize: 14,
                  fontWeight: 800,
                  color: isShattered ? COLORS.coral : COLORS.amber,
                  backgroundColor: isShattered ? COLORS.coralTint : COLORS.amberTint,
                  padding: '4px 12px',
                  borderRadius: 999,
                }}
              >
                {isShattered ? 'OUT · 被推翻' : '待校验'}
              </span>
            </div>

            {/* Auxiliary P_honest Shield Capsule */}
            <div
              style={{
                padding: '10px 14px',
                borderRadius: 12,
                backgroundColor: isShattered ? COLORS.coralTint : COLORS.accentTint,
                border: `1.5px dashed ${isShattered ? COLORS.coral : COLORS.accent}`,
                fontFamily: FONTS.mono,
                fontSize: 15,
                fontWeight: 700,
                color: isShattered ? COLORS.coral : COLORS.accent,
                display: 'flex',
                justifyContent: 'space-between',
              }}
            >
              <span>P_honest_C01 诚实前提</span>
              <span>{isShattered ? '✕ 已击碎' : '🛡 自动挂载'}</span>
            </div>

            <div
              style={{
                fontFamily: FONTS.sans,
                fontSize: 27,
                fontWeight: 800,
                color: isShattered ? COLORS.inkMuted : COLORS.ink,
                textDecoration: isShattered ? 'line-through' : 'none',
              }}
            >
              沈砚声称 20:30 在客厅
            </div>
            <div style={{ fontFamily: FONTS.sans, fontSize: 17, color: COLORS.inkSecondary }}>
              {isShattered
                ? '监控攻破诚实前提 → 不在场证词自动降为 OUT！'
                : '台词绝不等于事实，自动拆出可攻击前提节点。'}
            </div>
          </div>

          {/* Node 3: CANDIDATE (Flips to IN once Claim is OUT!) */}
          <div
            style={{
              position: 'absolute',
              left: 1365,
              top: 345,
              width: 445,
              height: 260,
              borderRadius: 24,
              backgroundColor: COLORS.surfaceWhite,
              border: `2px ${isShattered ? 'solid' : 'dashed'} ${isShattered ? COLORS.emerald : COLORS.accent}`,
              boxShadow: COLORS.shadowSoft,
              padding: '28px 30px',
              display: 'flex',
              flexDirection: 'column',
              justifyContent: 'space-between',
              opacity: nCandS,
              transform: `translateY(${interpolate(nCandS, [0, 1], [30, 0])}px) scale(${isShattered ? interpolate(candFlipS, [0, 0.5, 1], [1, 1.04, 1]) : 1})`,
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span style={{ fontFamily: FONTS.mono, fontSize: 15, fontWeight: 700, color: COLORS.accent }}>
                CANDIDATE · 推论待拍板
              </span>
              <span
                style={{
                  fontFamily: FONTS.mono,
                  fontSize: 14,
                  fontWeight: 800,
                  color: isShattered ? COLORS.emerald : COLORS.inkMuted,
                  backgroundColor: isShattered ? COLORS.emeraldTint : COLORS.surfaceSubtle,
                  padding: '4px 12px',
                  borderRadius: 999,
                }}
              >
                {isShattered ? 'IN · 逻辑成立' : 'BLOCKED'}
              </span>
            </div>
            <div style={{ fontFamily: FONTS.sans, fontSize: 29, fontWeight: 800, color: COLORS.ink }}>
              沈砚 20:35 经暗门潜入书房
            </div>
            <div style={{ fontFamily: FONTS.sans, fontSize: 18, color: COLORS.inkSecondary }}>
              {isShattered
                ? '口供出局后自动复活为 IN，仍等待作者一键「拍板转正」。'
                : '原本被沈砚不在场证词压制，等待证词被击破。'}
            </div>
          </div>

          {/* Bottom Strip: Rule & Explicit Gap Discipline */}
          <div
            style={{
              position: 'absolute',
              bottom: 78,
              left: 110,
              right: 110,
              display: 'flex',
              gap: 24,
              opacity: nGapS,
              transform: `translateY(${interpolate(nGapS, [0, 1], [24, 0])}px)`,
            }}
          >
            <div
              style={{
                flex: 1,
                padding: '22px 28px',
                borderRadius: 18,
                backgroundColor: COLORS.surfaceWhite,
                border: `1px solid ${COLORS.borderHairline}`,
                boxShadow: COLORS.shadowSoft,
                display: 'flex',
                alignItems: 'center',
                gap: 16,
              }}
            >
              <span
                style={{
                  fontFamily: FONTS.mono,
                  fontSize: 14,
                  fontWeight: 700,
                  color: COLORS.amber,
                  backgroundColor: COLORS.amberTint,
                  padding: '6px 14px',
                  borderRadius: 999,
                }}
              >
                RULE 铁律
              </span>
              <span style={{ fontFamily: FONTS.sans, fontSize: 19, color: COLORS.ink }}>
                世界观硬规则（如战力上限/密室物理），后文违背即刻触发 <strong>HARD_CONFLICT</strong>
              </span>
            </div>
            <div
              style={{
                flex: 1,
                padding: '22px 28px',
                borderRadius: 18,
                backgroundColor: COLORS.surfaceWhite,
                border: `1px solid ${COLORS.coralBorder}`,
                boxShadow: COLORS.shadowSoft,
                display: 'flex',
                alignItems: 'center',
                gap: 16,
              }}
            >
              <span
                style={{
                  fontFamily: FONTS.mono,
                  fontSize: 14,
                  fontWeight: 700,
                  color: COLORS.coral,
                  backgroundColor: COLORS.coralTint,
                  padding: '6px 14px',
                  borderRadius: 999,
                }}
              >
                GAP 显式缺口
              </span>
              <span style={{ fontFamily: FONTS.sans, fontSize: 19, color: COLORS.ink }}>
                原文漏交代的因果跳步强制记为 Gap，<strong>绝不允许 AI 替原文脑补圆谎</strong>
              </span>
            </div>
          </div>
        </AbsoluteFill>
      )}

      {/* ================================================================ */}
      {/* PHASE 2B: LIVE DUNG PREFERRED EXTENSION BRANCH FLIP              */}
      {/* ================================================================ */}
      {phase2B > 0.01 && (
        <AbsoluteFill style={{ opacity: phase2B }}>
          {/* Interactive-style Segmented Branch Switcher Pill */}
          <div
            style={{
              position: 'absolute',
              top: 230,
              left: '50%',
              transform: 'translateX(-50%)',
              padding: 8,
              borderRadius: 999,
              backgroundColor: COLORS.surfaceWhite,
              border: `1px solid ${COLORS.borderMedium}`,
              boxShadow: COLORS.shadowSoft,
              display: 'flex',
              gap: 8,
            }}
          >
            {[
              { id: 1, label: 'Preferred 分支 #1 · 冰锥密室解' },
              { id: 2, label: 'Preferred 分支 #2 · 黄铜烛台解' },
            ].map((tab) => {
              const active = branchIdx === tab.id;
              return (
                <div
                  key={tab.id}
                  style={{
                    padding: '12px 28px',
                    borderRadius: 999,
                    backgroundColor: active ? COLORS.accent : 'transparent',
                    color: active ? '#FFFFFF' : COLORS.inkSecondary,
                    fontFamily: FONTS.sans,
                    fontSize: 20,
                    fontWeight: 700,
                  }}
                >
                  {tab.label}
                </div>
              );
            })}
          </div>

          {/* Mutual-Attack Bidirectional Curved Arcs */}
          <svg width={1920} height={1080} style={{ position: 'absolute', inset: 0, pointerEvents: 'none' }}>
            {/* Top arc: Left -> Right */}
            <path
              d="M 790 500 C 900 410, 1020 410, 1130 500"
              fill="none"
              stroke={branchIdx === 1 ? COLORS.coral : '#CBD5E1'}
              strokeWidth={branchIdx === 1 ? 3.5 : 2.5}
              strokeDasharray={branchIdx === 1 ? '0' : '8 6'}
            />
            <polygon points="1132,502 1117,494 1126,484" fill={branchIdx === 1 ? COLORS.coral : '#CBD5E1'} />

            {/* Bottom arc: Right -> Left */}
            <path
              d="M 1130 610 C 1020 700, 900 700, 790 610"
              fill="none"
              stroke={branchIdx === 2 ? COLORS.coral : '#CBD5E1'}
              strokeWidth={branchIdx === 2 ? 3.5 : 2.5}
              strokeDasharray={branchIdx === 2 ? '0' : '8 6'}
            />
            <polygon points="788,608 803,616 794,626" fill={branchIdx === 2 ? COLORS.coral : '#CBD5E1'} />

            {/* Traveling pulse dot on currently dominant attack direction */}
            {branchIdx === 1 ? (
              <circle
                cx={790 + 340 * arcDotT}
                cy={500 - Math.sin(arcDotT * Math.PI) * 68}
                r={7}
                fill={COLORS.coral}
              />
            ) : (
              <circle
                cx={1130 - 340 * arcDotT}
                cy={610 + Math.sin(arcDotT * Math.PI) * 68}
                r={7}
                fill={COLORS.coral}
              />
            )}
          </svg>

          {/* Center label */}
          <div
            style={{
              position: 'absolute',
              left: '50%',
              top: 536,
              transform: 'translateX(-50%)',
              padding: '8px 18px',
              borderRadius: 999,
              backgroundColor: COLORS.surfaceWhite,
              border: `1px solid ${COLORS.borderHairline}`,
              fontFamily: FONTS.mono,
              fontSize: 15,
              fontWeight: 700,
              color: COLORS.inkMuted,
            }}
          >
            contradicts (互斥双攻)
          </div>

          {/* Left Competing Hypothesis: H_wpn_ice */}
          <div
            style={{
              position: 'absolute',
              left: 200,
              top: 382,
              width: 590,
              height: 346,
              borderRadius: 28,
              backgroundColor: COLORS.surfaceWhite,
              border: `2.5px solid ${branchIdx === 1 ? COLORS.emerald : COLORS.coral}`,
              boxShadow: COLORS.shadowElevated,
              padding: '38px 42px',
              display: 'flex',
              flexDirection: 'column',
              justifyContent: 'space-between',
              opacity: branchIdx === 1 ? 1 : 0.74,
              transform: `scale(${branchIdx === 1 ? activeScale : 0.97})`,
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span style={{ fontFamily: FONTS.mono, fontSize: 16, fontWeight: 700, color: COLORS.inkMuted }}>
                HYP · H_wpn_ice
              </span>
              <span
                style={{
                  fontFamily: FONTS.mono,
                  fontSize: 16,
                  fontWeight: 800,
                  color: branchIdx === 1 ? COLORS.emerald : COLORS.coral,
                  backgroundColor: branchIdx === 1 ? COLORS.emeraldTint : COLORS.coralTint,
                  padding: '6px 16px',
                  borderRadius: 999,
                }}
              >
                {branchIdx === 1 ? 'IN · 当前分支成立' : 'OUT · 被另一分支排斥'}
              </span>
            </div>
            <div style={{ fontFamily: FONTS.sans, fontSize: 38, fontWeight: 800, color: COLORS.ink }}>
              假说 A：冰锥融化凶器
            </div>
            <div style={{ fontFamily: FONTS.sans, fontSize: 21, color: COLORS.inkSecondary, lineHeight: 1.55 }}>
              完全吻合地面微湿水渍与无凶器遗留，Grounded 基态下为 UNDEC，需补铁证破局。
            </div>
          </div>

          {/* Right Competing Hypothesis: H_wpn_brass */}
          <div
            style={{
              position: 'absolute',
              right: 200,
              top: 382,
              width: 590,
              height: 346,
              borderRadius: 28,
              backgroundColor: COLORS.surfaceWhite,
              border: `2.5px solid ${branchIdx === 2 ? COLORS.emerald : COLORS.coral}`,
              boxShadow: COLORS.shadowElevated,
              padding: '38px 42px',
              display: 'flex',
              flexDirection: 'column',
              justifyContent: 'space-between',
              opacity: branchIdx === 2 ? 1 : 0.74,
              transform: `scale(${branchIdx === 2 ? activeScale : 0.97})`,
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span style={{ fontFamily: FONTS.mono, fontSize: 16, fontWeight: 700, color: COLORS.inkMuted }}>
                HYP · H_wpn_brass
              </span>
              <span
                style={{
                  fontFamily: FONTS.mono,
                  fontSize: 16,
                  fontWeight: 800,
                  color: branchIdx === 2 ? COLORS.emerald : COLORS.coral,
                  backgroundColor: branchIdx === 2 ? COLORS.emeraldTint : COLORS.coralTint,
                  padding: '6px 16px',
                  borderRadius: 999,
                }}
              >
                {branchIdx === 2 ? 'IN · 当前分支成立' : 'OUT · 被另一分支排斥'}
              </span>
            </div>
            <div style={{ fontFamily: FONTS.sans, fontSize: 38, fontWeight: 800, color: COLORS.ink }}>
              假说 B：带走黄铜烛台
            </div>
            <div style={{ fontFamily: FONTS.sans, fontSize: 21, color: COLORS.inkSecondary, lineHeight: 1.55 }}>
              同样自洽解释创口形态与暗门逃逸路线；引擎自动捕获 <strong>MULTI_INTERPRETATION_TIEBREAK</strong>。
            </div>
          </div>

          {/* Bottom Summary Bar */}
          <div
            style={{
              position: 'absolute',
              bottom: 84,
              left: 0,
              right: 0,
              textAlign: 'center',
              fontFamily: FONTS.sans,
              fontSize: 28,
              fontWeight: 700,
              color: COLORS.ink,
            }}
          >
            自动识别推理平局与多重反转——支持画布内实时切换，检验每一套解法是否严密自洽。
          </div>
        </AbsoluteFill>
      )}
    </AbsoluteFill>
  );
};
