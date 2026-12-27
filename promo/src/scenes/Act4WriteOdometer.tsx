import React from 'react';
import {
  AbsoluteFill,
  Easing,
  Img,
  Sequence,
  interpolate,
  spring,
  staticFile,
  useCurrentFrame,
  useVideoConfig,
} from 'remotion';
import { COLORS, FONTS, SPRING_CRISP, SPRING_PUNCH } from '../theme';
import {
  GalleryStage,
  LightWindowFrame,
  QuietEyebrow,
  TiltStage3D,
  useCrispEnvelope,
} from '../components/MinimalChrome';

/**
 * Beat 4A (44–51s, 210 frames): 3D-Tilted 3-Pane Write-to-Graph + Animated Left->Center->Right Cobalt Data Pulses!
 */
const WriteFlowBeat: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const { opacity } = useCrispEnvelope(frame, 210, 12, 12);

  const headS = spring({ frame: frame - 4, fps, config: SPRING_CRISP });
  const winS = spring({ frame: frame - 10, fps, config: SPRING_CRISP });

  const rotY = interpolate(frame, [0, 80, 195], [7, 2.5, -1.5], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.out(Easing.cubic),
  });
  const rotX = interpolate(frame, [0, 80, 195], [4.5, 1.8, 0.8], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.out(Easing.cubic),
  });

  // Looping left -> center -> right data pulse across the 3 workflow step pills
  const flowT1 = interpolate((frame - 24) % 90, [0, 38], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });
  const flowT2 = interpolate((frame - 24) % 90, [42, 82], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

  const pillsS = spring({ frame: frame - 24, fps, config: SPRING_PUNCH });

  return (
    <AbsoluteFill style={{ opacity }}>
      <GalleryStage tone="alabaster" />

      <div
        style={{
          position: 'absolute',
          top: 42,
          left: 110,
          right: 110,
          display: 'flex',
          alignItems: 'flex-end',
          justifyContent: 'space-between',
        }}
      >
        <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          <QuietEyebrow text="03 · 杀手锏一 · 边写边长图" opacity={headS} />
          <div style={{ fontFamily: FONTS.sans, fontSize: 48, fontWeight: 800, color: COLORS.ink }}>
            以图代文：左写正文，中长节点，右侧 <span style={{ color: COLORS.accent }}>AI 只读紧凑图谱</span>。
          </div>
        </div>
        <div
          style={{
            padding: '8px 18px',
            borderRadius: 999,
            backgroundColor: COLORS.emeraldTint,
            border: `1px solid ${COLORS.emeraldBorder}`,
            fontFamily: FONTS.mono,
            fontSize: 15,
            fontWeight: 700,
            color: COLORS.emerald,
          }}
        >
          实测节约 98.8% 上下文
        </div>
      </div>

      {/* 3D-Tilted Real Light 3-Pane Workspace */}
      <div
        style={{
          position: 'absolute',
          left: 200,
          top: 168,
          opacity: winS,
          transform: `translateY(${interpolate(winS, [0, 1], [30, 0])}px)`,
        }}
      >
        <TiltStage3D rotateY={rotY} rotateX={rotX}>
          <LightWindowFrame
            title="Story Logic Studio — 边写边画 · 仅传 5 节点 (~392 tokens)"
            width={1520}
            height={726}
            sheenProgress={interpolate(frame, [16, 70], [0, 1], {
              extrapolateLeft: 'clamp',
              extrapolateRight: 'clamp',
            })}
          >
            <Img
              src={staticFile('light_3pane_write.png')}
              style={{
                width: '100%',
                height: '100%',
                objectFit: 'cover',
                objectPosition: 'center top',
                transform: `scale(${interpolate(frame, [20, 190], [1.0, 1.05], {
                  extrapolateLeft: 'clamp',
                  extrapolateRight: 'clamp',
                })})`,
                transformOrigin: '46% 35%',
              }}
            />
          </LightWindowFrame>
        </TiltStage3D>
      </div>

      {/* Animated Left -> Center -> Right Data-Flow Pipeline Strip */}
      <svg
        width={1920}
        height={1080}
        style={{ position: 'absolute', inset: 0, pointerEvents: 'none', opacity: pillsS }}
      >
        {/* Arrow 1: Left pill -> Center pill */}
        <line x1={650} y1={968} x2={750} y2={968} stroke={COLORS.accent} strokeWidth={3} />
        <polygon points="754,968 742,961 742,975" fill={COLORS.accent} />
        {frame >= 24 && flowT1 > 0.02 && flowT1 < 0.98 && (
          <circle cx={650 + 100 * flowT1} cy={968} r={6} fill={COLORS.accent} />
        )}

        {/* Arrow 2: Center pill -> Right pill */}
        <line x1={1170} y1={968} x2={1270} y2={968} stroke={COLORS.emerald} strokeWidth={3} />
        <polygon points="1274,968 1262,961 1262,975" fill={COLORS.emerald} />
        {frame >= 24 && flowT2 > 0.02 && flowT2 < 0.98 && (
          <circle cx={1170 + 100 * flowT2} cy={968} r={6} fill={COLORS.emerald} />
        )}
      </svg>

      <div
        style={{
          position: 'absolute',
          bottom: 42,
          left: 200,
          right: 200,
          display: 'flex',
          justifyContent: 'space-between',
          opacity: pillsS,
          transform: `translateY(${interpolate(pillsS, [0, 1], [24, 0])}px)`,
        }}
      >
        {[
          { step: '01 左栏写作', text: '写完本段 · 零 Key 即时快抽', color: COLORS.accent },
          { step: '02 中栏长图', text: '增量向右生长 · 保留已有布局', color: COLORS.ink },
          { step: '03 右栏 AI', text: '仅读紧凑骨架 · 一键待审落图', color: COLORS.emerald },
        ].map((box, idx) => (
          <div
            key={idx}
            style={{
              width: 440,
              padding: '16px 24px',
              borderRadius: 16,
              backgroundColor: COLORS.surfaceWhite,
              border: `1.5px solid ${COLORS.borderHairline}`,
              boxShadow: COLORS.shadowSoft,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
            }}
          >
            <span style={{ fontFamily: FONTS.sans, fontSize: 18, fontWeight: 800, color: box.color }}>
              {box.step}
            </span>
            <span style={{ fontFamily: FONTS.sans, fontSize: 17, color: COLORS.inkSecondary }}>
              {box.text}
            </span>
          </div>
        ))}
      </div>
    </AbsoluteFill>
  );
};

/**
 * Beat 4B (51–58s, 210 frames): Matte-Charcoal Precision Dashboard + Rolling Mechanical Odometer
 * collapsing 33,000 Tokens -> 587 Tokens -> Punchy Spring Reveal 98.2% + 1-hop focus pill!
 */
const OdometerSavingsBeat: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const { opacity } = useCrispEnvelope(frame, 210, 12, 12);

  const dashS = spring({ frame: frame - 8, fps, config: SPRING_CRISP });

  // Odometer roll collapsing 33,000 -> 587 across frames 18..86 (global 51.6s..53.86s!)
  const collapseT = interpolate(frame, [18, 86], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.inOut(Easing.cubic),
  });
  const liveTokens = Math.round(33000 - (33000 - 587) * collapseT);
  const barWidthPct = interpolate(collapseT, [0, 1], [100, 2.2]);

  // Hero 98.2% spring impact at frame 90 (global 54.0s — exact match to impact bloom + bell chord!)
  const heroS = spring({ frame: frame - 90, fps, config: SPRING_PUNCH });
  const pctVal =
    frame >= 122
      ? 98.2
      : interpolate(frame, [90, 122], [0, 98.2], {
          extrapolateLeft: 'clamp',
          extrapolateRight: 'clamp',
          easing: Easing.out(Easing.cubic),
        });
  const badgeS = spring({ frame: frame - 114, fps, config: SPRING_PUNCH });

  return (
    <AbsoluteFill style={{ opacity }}>
      <GalleryStage tone="charcoal" showPaperDots />

      <AbsoluteFill
        style={{
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          gap: 44,
          padding: '0 180px',
        }}
      >
        <div
          style={{
            fontFamily: FONTS.mono,
            fontSize: 18,
            fontWeight: 700,
            letterSpacing: '0.12em',
            color: COLORS.accentLight,
            opacity: dashS,
          }}
        >
          CONTEXT COMPRESSION · 以图代文实测
        </div>

        {/* Rolling Mechanical Odometer Panel */}
        <div
          style={{
            width: 1380,
            padding: '40px 52px',
            borderRadius: 26,
            backgroundColor: COLORS.charcoalSurface,
            border: `1px solid ${COLORS.charcoalBorder}`,
            display: 'flex',
            flexDirection: 'column',
            gap: 28,
            opacity: dashS,
            transform: `translateY(${interpolate(dashS, [0, 1], [24, 0])}px)`,
          }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
              <span style={{ fontFamily: FONTS.sans, fontSize: 22, color: COLORS.charcoalMuted }}>
                {collapseT < 0.85
                  ? '正在将 50,000 字长篇上文压缩为紧凑逻辑节点骨架……'
                  : '10 个紧凑节点逻辑骨架（已保留全部事实、伏笔与信息差）'}
              </span>
              <span style={{ fontFamily: FONTS.mono, fontSize: 16, color: '#64748B' }}>
                50,000 字原文 (≈ 33,000 Tokens) → Compact Graph Digest
              </span>
            </div>

            {/* Tactile Odometer Digit Readout */}
            <div
              style={{
                display: 'flex',
                alignItems: 'baseline',
                gap: 12,
                padding: '14px 28px',
                borderRadius: 16,
                backgroundColor: '#0A0C10',
                border: `1.5px solid ${collapseT > 0.92 ? COLORS.accent : 'rgba(255,255,255,0.12)'}`,
              }}
            >
              <span
                style={{
                  fontFamily: FONTS.mono,
                  fontSize: 54,
                  fontWeight: 800,
                  letterSpacing: '0.03em',
                  color: collapseT > 0.92 ? COLORS.accentLight : COLORS.charcoalText,
                }}
              >
                {liveTokens.toLocaleString().padStart(6, ' ')}
              </span>
              <span style={{ fontFamily: FONTS.mono, fontSize: 20, color: COLORS.charcoalMuted }}>
                Tokens
              </span>
            </div>
          </div>

          {/* Dynamically Collapsing Bar */}
          <div
            style={{
              width: '100%',
              height: 24,
              borderRadius: 99,
              backgroundColor: 'rgba(255,255,255,0.06)',
              overflow: 'hidden',
              position: 'relative',
            }}
          >
            {/* Ghost reference track of original 33,000 tokens */}
            <div
              style={{
                position: 'absolute',
                inset: 0,
                backgroundColor: 'rgba(255,255,255,0.08)',
              }}
            />
            <div
              style={{
                position: 'relative',
                width: `${barWidthPct}%`,
                height: '100%',
                borderRadius: 99,
                backgroundColor: collapseT > 0.85 ? COLORS.accent : '#64748B',
              }}
            />
          </div>
        </div>

        {/* Hero 98.2% Typography Lockup */}
        <div
          style={{
            display: 'flex',
            alignItems: 'baseline',
            gap: 24,
            opacity: heroS,
            transform: `scale(${interpolate(heroS, [0, 1], [0.82, 1])})`,
          }}
        >
          <span style={{ fontFamily: FONTS.sans, fontSize: 52, fontWeight: 600, color: COLORS.charcoalMuted }}>
            最高节省
          </span>
          <span
            style={{
              fontFamily: FONTS.sans,
              fontSize: 162,
              fontWeight: 800,
              letterSpacing: '-0.04em',
              lineHeight: 1.0,
              color: COLORS.charcoalText,
            }}
          >
            {pctVal.toFixed(1)}%
          </span>
          <span style={{ fontFamily: FONTS.sans, fontSize: 40, fontWeight: 700, color: COLORS.accentLight }}>
            上下文 Token
          </span>
        </div>

        {/* Bottom 1-Hop Focus Mode Callout */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 20,
            opacity: badgeS,
            transform: `translateY(${interpolate(badgeS, [0, 1], [18, 0])}px)`,
          }}
        >
          <span
            style={{
              padding: '10px 22px',
              borderRadius: 999,
              backgroundColor: 'rgba(0, 113, 227, 0.16)',
              border: '1px solid rgba(59, 158, 255, 0.42)',
              fontFamily: FONTS.mono,
              fontSize: 18,
              fontWeight: 700,
              color: COLORS.accentLight,
            }}
          >
            --focus 1-hop 极省聚焦模式
          </span>
          <span style={{ fontFamily: FONTS.sans, fontSize: 30, fontWeight: 500, color: COLORS.charcoalMuted }}>
            不重读万字前文，却记得每一条伏笔。
          </span>
        </div>
      </AbsoluteFill>
    </AbsoluteFill>
  );
};

/**
 * Act 4 (44–58s, 420 frames): 3-Pane Write-to-Graph Flow -> Charcoal Odometer 98.2%
 */
export const Act4WriteOdometer: React.FC = () => (
  <AbsoluteFill>
    <Sequence from={0} durationInFrames={210} name="Act4A_3Pane_Flow">
      <WriteFlowBeat />
    </Sequence>
    <Sequence from={210} durationInFrames={210} name="Act4B_Charcoal_Odometer">
      <OdometerSavingsBeat />
    </Sequence>
  </AbsoluteFill>
);
