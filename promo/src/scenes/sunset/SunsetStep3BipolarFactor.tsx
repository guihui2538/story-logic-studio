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

const POSTERIOR_BARS = [
  { label: 'P(真凶 = 江临川 | 全部证据)', pct: 98.2, display: '98.2%', color: COLORS.coral, delay: 112 },
  { label: 'P(利用两栋天台诡计)', pct: 99.9, display: '99.9%', color: COLORS.accent, delay: 132 },
  { label: 'P(林知夏目击准确)', pct: 3.8, display: '3.8%', color: COLORS.inkMuted, delay: 152 },
  { label: 'P(真凶 = 赵启明 · 五楼红鲱鱼)', pct: 0.7, display: '0.7%', color: SUNSET_ACCENT.warm, delay: 172 },
];

/**
 * Step 3 (44–58s, 420 frames / 14.0s): Bipolar Support Tie-Breaking (Cayrol 2005) ×
 * Exact FactorGraph LOO + Group Leave-Out Verification + Swanson Bridge on FS_two_sounds!
 */
export const SunsetStep3BipolarFactor: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const { opacity: actOpacity } = useCrispEnvelope(frame, SUNSET_STEPS.step3.duration, 12, 12);

  const headS = spring({ frame: frame - 4, fps, config: SPRING_CRISP });
  const bipolarS = spring({ frame: frame - 18, fps, config: SPRING_PUNCH });
  const factorS = spring({ frame: frame - 96, fps, config: SPRING_PUNCH });
  const bridgeS = spring({ frame: frame - 220, fps, config: SPRING_PUNCH });
  const winS = spring({ frame: frame - 16, fps, config: SPRING_CRISP });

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
          <QuietEyebrow text="STEP 3 · 双极支持破局 × 因子图线索验真" opacity={headS} />
          <div style={{ fontFamily: FONTS.sans, fontSize: 48, fontWeight: 800, color: COLORS.ink }}>
            硬物证打破互斥平局，因子图稳稳锁定 <span style={{ color: COLORS.coral }}>江临川 (98.2%)</span>。
          </div>
        </div>
        <div style={{ fontFamily: FONTS.mono, fontSize: 15, color: COLORS.inkMuted, paddingBottom: 6 }}>
          Cayrol (2005) Bipolar Support · FactorGraph LOO + 成组检验
        </div>
      </div>

      {/* Left Column: Bipolar Support + FactorGraph Posterior Bars + Swanson Bridge */}
      <div
        style={{
          position: 'absolute',
          left: 92,
          top: 192,
          width: 724,
          height: 794,
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
        }}
      >
        {/* Card 1: Bipolar Support Tie-Breaking */}
        <div
          style={{
            padding: '24px 28px',
            borderRadius: 22,
            backgroundColor: COLORS.surfaceWhite,
            border: `1.5px solid ${COLORS.accentBorder}`,
            boxShadow: COLORS.shadowSoft,
            display: 'flex',
            flexDirection: 'column',
            gap: 14,
            opacity: bipolarS,
            transform: `translateY(${interpolate(bipolarS, [0, 1], [24, 0])}px)`,
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <span style={{ fontFamily: FONTS.mono, fontSize: 14, fontWeight: 800, color: COLORS.accent }}>
              BIPOLAR SUPPORT · 传递反击破局
            </span>
            <span
              style={{
                padding: '4px 12px',
                borderRadius: 999,
                backgroundColor: COLORS.emeraldTint,
                color: COLORS.emerald,
                fontFamily: FONTS.mono,
                fontSize: 13,
                fontWeight: 800,
              }}
            >
              平局已打破
            </span>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            <div
              style={{
                padding: '12px 16px',
                borderRadius: 12,
                backgroundColor: COLORS.surfaceSubtle,
                fontFamily: FONTS.sans,
                fontSize: 19,
                color: COLORS.ink,
              }}
            >
              <strong style={{ color: COLORS.accent }}>爬山虎新鲜抓痕</strong> supports{' '}
              <strong style={{ color: COLORS.emerald }}>抓墙翻转 (IN)</strong> → 击败「意外失足 (OUT)」
            </div>
            <div
              style={{
                padding: '12px 16px',
                borderRadius: 12,
                backgroundColor: COLORS.surfaceSubtle,
                fontFamily: FONTS.sans,
                fontSize: 19,
                color: COLORS.ink,
              }}
            >
              <strong style={{ color: COLORS.accent }}>相机碎片位于上方</strong> supports{' '}
              <strong style={{ color: COLORS.emerald }}>坠落后补扔 (IN)</strong> → 击败「一同掉落 (OUT)」
            </div>
          </div>
        </div>

        {/* Card 2: Animated FactorGraph Exact Posteriors */}
        <div
          style={{
            padding: '26px 28px',
            borderRadius: 22,
            backgroundColor: COLORS.surfaceWhite,
            border: `1.5px solid ${COLORS.borderHairline}`,
            boxShadow: COLORS.shadowSoft,
            display: 'flex',
            flexDirection: 'column',
            gap: 16,
            opacity: factorS,
            transform: `translateY(${interpolate(factorS, [0, 1], [24, 0])}px)`,
          }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span style={{ fontFamily: FONTS.sans, fontSize: 22, fontWeight: 800, color: COLORS.ink }}>
              FactorGraph 4 嫌疑人精确后验与红鲱鱼检验
            </span>
            <span style={{ fontFamily: FONTS.mono, fontSize: 13, color: COLORS.inkMuted }}>
              LOO + 成组检验
            </span>
          </div>

          {POSTERIOR_BARS.map((b, idx) => {
            const p = interpolate(frame, [b.delay, b.delay + 34], [0, 1], {
              extrapolateLeft: 'clamp',
              extrapolateRight: 'clamp',
              easing: Easing.out(Easing.cubic),
            });
            return (
              <div key={idx} style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline' }}>
                  <span style={{ fontFamily: FONTS.sans, fontSize: 18, fontWeight: 700, color: COLORS.ink }}>
                    {b.label}
                  </span>
                  <span style={{ fontFamily: FONTS.mono, fontSize: 19, fontWeight: 800, color: b.color }}>
                    {(b.pct * p).toFixed(1)}%
                  </span>
                </div>
                <div
                  style={{
                    width: '100%',
                    height: 14,
                    borderRadius: 99,
                    backgroundColor: COLORS.surfaceSubtle,
                    overflow: 'hidden',
                  }}
                >
                  <div
                    style={{
                      width: `${Math.max(2, b.pct * p)}%`,
                      height: '100%',
                      borderRadius: 99,
                      backgroundColor: b.color,
                    }}
                  />
                </div>
              </div>
            );
          })}
        </div>

        {/* Card 3: Top-1 Swanson Bridge on Unpaid Foreshadow FS_two_sounds */}
        <div
          style={{
            padding: '20px 26px',
            borderRadius: 20,
            backgroundColor: SUNSET_ACCENT.warmTint,
            border: `1.5px solid ${SUNSET_ACCENT.warmBorder}`,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            opacity: bridgeS,
            transform: `translateY(${interpolate(bridgeS, [0, 1], [18, 0])}px)`,
          }}
        >
          <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
            <span style={{ fontFamily: FONTS.mono, fontSize: 13, fontWeight: 800, color: SUNSET_ACCENT.warm }}>
              SWANSON 伏笔金线 · TOP-1 [0.99]
            </span>
            <span style={{ fontFamily: FONTS.sans, fontSize: 20, fontWeight: 800, color: COLORS.ink }}>
              未收伏笔「两次异常声响」 → 精准桥接「坠落后补扔相机」
            </span>
          </div>
          <span style={{ fontFamily: FONTS.sans, fontSize: 15, fontWeight: 700, color: SUNSET_ACCENT.warm }}>
            一键采纳回收
          </span>
        </div>
      </div>

      {/* Right Column: Real Light UI FactorGraph & Preferred Branch Screenshot */}
      <div
        style={{
          position: 'absolute',
          right: 92,
          top: 192,
          opacity: winS,
          transform: `translateY(${interpolate(winS, [0, 1], [28, 0])}px)`,
        }}
      >
        <TiltStage3D
          rotateY={interpolate(frame, [0, 140, 400], [-6.0, -2.2, -0.8], {
            extrapolateLeft: 'clamp',
            extrapolateRight: 'clamp',
          })}
          rotateX={1.6}
        >
          <LightWindowFrame
            title="Story Logic Studio — 多不动点分支切换 × FactorGraph 含金量条形图"
            width={974}
            height={794}
            sheenProgress={interpolate(frame, [24, 86], [0, 1], {
              extrapolateLeft: 'clamp',
              extrapolateRight: 'clamp',
            })}
          >
            <Img
              src={staticFile('sunset_3_bipolar_factor.png')}
              style={{
                width: '100%',
                height: '100%',
                objectFit: 'cover',
                objectPosition: 'right top',
                transform: `scale(${interpolate(frame, [30, 380], [1.02, 1.09], {
                  extrapolateLeft: 'clamp',
                  extrapolateRight: 'clamp',
                })})`,
                transformOrigin: '86% 46%',
              }}
            />
          </LightWindowFrame>
        </TiltStage3D>
      </div>
    </AbsoluteFill>
  );
};
