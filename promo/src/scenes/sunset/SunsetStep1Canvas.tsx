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
import { SUNSET_ACCENT, SUNSET_STEPS } from '../../sunsetTheme';
import {
  GalleryStage,
  LightWindowFrame,
  QuietEyebrow,
  TiltStage3D,
  useCrispEnvelope,
} from '../../components/MinimalChrome';

const PROVENANCE_CHIPS = [
  {
    type: 'FACT · 客观物证',
    title: '爬山虎抓痕 / 相机碎片 / 窗帘关闭',
    desc: '硬物证与维护记录直接入账，作为推理基石',
    color: COLORS.accent,
    delay: 42,
  },
  {
    type: 'CLAIM · 不可靠证词',
    title: '林知夏「从那栋楼上面掉下来」',
    desc: '真诚但未必准确——自动挂接可被攻破的 P_honest',
    color: COLORS.ink,
    delay: 76,
  },
  {
    type: 'RED HERRING · 红鲱鱼',
    title: '赵启明案发时在五楼厕所',
    desc: '显式标为刻意误导，逻辑体检自动豁免不误报',
    color: SUNSET_ACCENT.warm,
    delay: 110,
  },
  {
    type: 'GAP · 原稿 [!todo] 缺口',
    title: '失踪长旗杆摆放与留痕细节待补',
    desc: '绝不替原文脑补圆谎，显式标出并追踪依赖链',
    color: COLORS.coral,
    delay: 144,
  },
];

/**
 * Step 1 (12–26s, 420 frames): Deconstruct onto Canvas — Provenance Stratification
 * Left 4 typed provenance chips firing clean signal beams into real sunset_1_canvas_overview.png!
 */
export const SunsetStep1Canvas: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const { opacity: actOpacity } = useCrispEnvelope(frame, SUNSET_STEPS.step1.duration, 12, 12);

  const headS = spring({ frame: frame - 4, fps, config: SPRING_CRISP });
  const winS = spring({ frame: frame - 14, fps, config: SPRING_CRISP });

  return (
    <AbsoluteFill style={{ opacity: actOpacity }}>
      <GalleryStage tone="alabaster" showPaperDots />

      <div
        style={{
          position: 'absolute',
          top: 42,
          left: 92,
          right: 92,
          display: 'flex',
          alignItems: 'flex-end',
          justifyContent: 'space-between',
        }}
      >
        <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          <QuietEyebrow text="STEP 1 · 拆解上画布 · 出身分级" opacity={headS} />
          <div style={{ fontFamily: FONTS.sans, fontSize: 48, fontWeight: 800, color: COLORS.ink }}>
            事实、证词、红鲱鱼与缺口，<span style={{ color: COLORS.accent }}>分门别类绝不混同</span>。
          </div>
        </div>
        <div style={{ fontFamily: FONTS.mono, fontSize: 15, color: COLORS.inkMuted, paddingBottom: 6 }}>
          example_beyond_sunset.json · 4 轮搜证画布
        </div>
      </div>

      {/* Animated Dashed Connector Beams -> Live Canvas */}
      <svg width={1920} height={1080} style={{ position: 'absolute', inset: 0, pointerEvents: 'none' }}>
        {PROVENANCE_CHIPS.map((c, idx) => {
          const y = 278 + idx * 194;
          const p = interpolate(frame, [c.delay, c.delay + 24], [0, 1], {
            extrapolateLeft: 'clamp',
            extrapolateRight: 'clamp',
            easing: Easing.out(Easing.cubic),
          });
          const pulseT = ((frame - c.delay + 120) % 48) / 48;
          return (
            <g key={idx}>
              <line
                x1={568}
                y1={y}
                x2={568 + 114 * p}
                y2={y}
                stroke={c.color}
                strokeWidth={2.8}
                strokeDasharray="6 5"
                opacity={0.7}
              />
              {p > 0.9 && (
                <>
                  <polygon points="684,0 672,-6 672,6" transform={`translate(0 ${y})`} fill={c.color} />
                  <circle cx={568 + 112 * pulseT} cy={y} r={5.5} fill={c.color} />
                </>
              )}
            </g>
          );
        })}
      </svg>

      {/* Left Column: 4 Typed Provenance Cards */}
      <div
        style={{
          position: 'absolute',
          left: 92,
          top: 196,
          width: 476,
          height: 786,
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
        }}
      >
        {PROVENANCE_CHIPS.map((c, idx) => {
          const s = spring({ frame: frame - c.delay, fps, config: SPRING_PUNCH });
          return (
            <div
              key={idx}
              style={{
                height: 174,
                padding: '22px 26px',
                borderRadius: 20,
                backgroundColor: idx === 3 ? COLORS.coralTint : COLORS.surfaceWhite,
                border: `1.5px solid ${idx === 3 ? COLORS.coral : COLORS.borderHairline}`,
                boxShadow: COLORS.shadowSoft,
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'space-between',
                opacity: s,
                transform: `translateX(${interpolate(s, [0, 1], [-34, 0])}px)`,
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                <span style={{ width: 9, height: 9, borderRadius: '50%', backgroundColor: c.color }} />
                <span style={{ fontFamily: FONTS.mono, fontSize: 14, fontWeight: 800, color: c.color }}>
                  {c.type}
                </span>
              </div>
              <div style={{ fontFamily: FONTS.sans, fontSize: 23, fontWeight: 800, color: COLORS.ink }}>
                {c.title}
              </div>
              <div style={{ fontFamily: FONTS.sans, fontSize: 16, color: COLORS.inkSecondary, lineHeight: 1.45 }}>
                {c.desc}
              </div>
            </div>
          );
        })}
      </div>

      {/* Right Column: Real Gallery Light Canvas of 《落日之外》 */}
      <div
        style={{
          position: 'absolute',
          left: 684,
          top: 196,
          opacity: winS,
          transform: `translateY(${interpolate(winS, [0, 1], [30, 0])}px)`,
        }}
      >
        <TiltStage3D
          rotateY={interpolate(frame, [0, 140, 400], [-6.0, -2.2, -0.8], {
            extrapolateLeft: 'clamp',
            extrapolateRight: 'clamp',
          })}
          rotateX={1.8}
        >
          <LightWindowFrame
            title="Story Logic Studio — 《落日之外》4 轮搜证逻辑画布（Gallery Light）"
            width={1144}
            height={786}
            sheenProgress={interpolate(frame, [20, 82], [0, 1], {
              extrapolateLeft: 'clamp',
              extrapolateRight: 'clamp',
            })}
          >
            <Img
              src={staticFile('sunset_1_canvas_overview.png')}
              style={{
                width: '100%',
                height: '100%',
                objectFit: 'cover',
                objectPosition: 'center top',
                transform: `scale(${interpolate(frame, [40, 380], [1.0, 1.06], {
                  extrapolateLeft: 'clamp',
                  extrapolateRight: 'clamp',
                })})`,
                transformOrigin: '48% 45%',
              }}
            />
          </LightWindowFrame>
        </TiltStage3D>
      </div>
    </AbsoluteFill>
  );
};
