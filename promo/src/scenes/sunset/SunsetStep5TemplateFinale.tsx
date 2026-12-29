import React from 'react';
import { AbsoluteFill, Easing, interpolate, spring, useCurrentFrame, useVideoConfig } from 'remotion';
import { COLORS, FONTS, SPRING_CRISP, SPRING_PUNCH } from '../../theme';
import { SUNSET_ACCENT, SUNSET_STEPS } from '../../sunsetTheme';
import { GalleryStage, MinimalLogo, QuietEyebrow, useCrispEnvelope } from '../../components/MinimalChrome';

const TEMPLATE_SLOTS = [
  { raw: '林知夏 · 赵启明 · 顾言 · 江临川', slot: '{{ROLE_1..4}}', delay: 32 },
  { raw: '相邻 A / B 教学楼天台与五楼', slot: '{{LOC_1..2}}', delay: 56 },
  { raw: '失踪长旗杆 · 改日期相机', slot: '{{PROP_1..2}}', delay: 80 },
];

/**
 * Step 5 (78–90s, 360 frames / 12.0s): Practical Finale —
 * Save 《落日之外》 as a Reusable Campus Mystery Template -> Serene Finale Lockup!
 */
export const SunsetStep5TemplateFinale: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const { opacity: actOpacity } = useCrispEnvelope(frame, SUNSET_STEPS.step5.duration, 12, 0);

  const headS = spring({ frame: frame - 4, fps, config: SPRING_CRISP });
  const finaleS = spring({ frame: frame - 182, fps, config: SPRING_PUNCH });
  const cmdS = spring({ frame: frame - 208, fps, config: SPRING_CRISP });

  // Smooth transition from top slot-extraction strip -> centered finale highlight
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

      {ringOp > 0.005 && (
        <AbsoluteFill style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', pointerEvents: 'none' }}>
          <div
            style={{
              width: ringR * 2,
              height: ringR * 2,
              borderRadius: '50%',
              border: `2px solid ${SUNSET_ACCENT.warmLight}`,
              opacity: ringOp,
            }}
          />
        </AbsoluteFill>
      )}

      {/* TOP SECTION: Save 《落日之外》 as Reusable Campus Mystery Template */}
      <div
        style={{
          position: 'absolute',
          top: 56,
          left: 110,
          right: 110,
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          gap: 18,
        }}
      >
        <QuietEyebrow text="STEP 5 · 实战收尾 · 一键脱敏存为校园推理模版" accent={SUNSET_ACCENT.warm} opacity={headS} />
        <div style={{ fontFamily: FONTS.sans, fontSize: 48, fontWeight: 800, color: COLORS.ink, opacity: headS }}>
          把《落日之外》存入模版库，<span style={{ color: COLORS.accent }}>拆解一次，复用到下一部作品</span>。
        </div>

        {/* 3 Crisp Horizontal Slot-Extraction Cards */}
        <div
          style={{
            width: '100%',
            display: 'grid',
            gridTemplateColumns: 'repeat(3, 1fr)',
            gap: 24,
            marginTop: 14,
          }}
        >
          {TEMPLATE_SLOTS.map((item, idx) => {
            const s = spring({ frame: frame - item.delay, fps, config: SPRING_PUNCH });
            const mT = interpolate(frame, [item.delay + 12, item.delay + 38], [0, 1], {
              extrapolateLeft: 'clamp',
              extrapolateRight: 'clamp',
              easing: Easing.inOut(Easing.cubic),
            });
            return (
              <div
                key={idx}
                style={{
                  padding: '24px 26px',
                  borderRadius: 20,
                  backgroundColor: COLORS.surfaceWhite,
                  border: `1.5px solid ${mT > 0.7 ? COLORS.accentBorder : COLORS.borderHairline}`,
                  boxShadow: COLORS.shadowSoft,
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 14,
                  opacity: s,
                  transform: `translateY(${interpolate(s, [0, 1], [22, 0])}px)`,
                }}
              >
                <span
                  style={{
                    fontFamily: FONTS.sans,
                    fontSize: 19,
                    fontWeight: 600,
                    color: mT > 0.65 ? COLORS.inkWhisper : COLORS.ink,
                    textDecoration: mT > 0.65 ? 'line-through' : 'none',
                  }}
                >
                  {item.raw}
                </span>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                  <span style={{ fontFamily: FONTS.sans, fontSize: 16, color: COLORS.inkMuted }}>
                    自动抽离槽位 →
                  </span>
                  <span
                    style={{
                      fontFamily: FONTS.mono,
                      fontSize: 19,
                      fontWeight: 800,
                      color: COLORS.accent,
                      backgroundColor: COLORS.accentTint,
                      border: `1.5px dashed ${COLORS.accent}`,
                      padding: '5px 14px',
                      borderRadius: 10,
                    }}
                  >
                    {item.slot}
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* BOTTOM-CENTER SECTION: SERENE FINALE LOCKUP */}
      <div
        style={{
          position: 'absolute',
          top: 430,
          left: 0,
          right: 0,
          bottom: 64,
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
            transform: `translateY(${interpolate(finaleS, [0, 1], [24, 0])}px)`,
          }}
        >
          <MinimalLogo size={86} />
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
                color: SUNSET_ACCENT.warm,
                backgroundColor: SUNSET_ACCENT.warmTint,
                border: `1px solid ${SUNSET_ACCENT.warmBorder}`,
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
            fontSize: 44,
            fontWeight: 700,
            color: COLORS.inkSecondary,
            opacity: finaleS,
            transform: `translateY(${interpolate(finaleS, [0, 1], [16, 0])}px)`,
          }}
        >
          《落日之外》全流程实战 · <span style={{ color: COLORS.accent, fontWeight: 800 }}>已内置于第 5 套官方示例</span>
        </div>

        <div
          style={{
            display: 'flex',
            gap: 14,
            marginTop: 4,
            opacity: cmdS,
          }}
        >
          {['点子拆解上画布', '一键体检抓真漏洞', '自动编章纲防剧透', '脱敏存模版复用'].map((b, i) => (
            <span
              key={i}
              style={{
                padding: '10px 22px',
                borderRadius: 999,
                backgroundColor: COLORS.surfaceWhite,
                border: `1px solid ${COLORS.borderMedium}`,
                boxShadow: COLORS.shadowSoft,
                fontFamily: FONTS.sans,
                fontSize: 18,
                fontWeight: 700,
                color: COLORS.ink,
              }}
            >
              {b}
            </span>
          ))}
        </div>

        <div
          style={{
            marginTop: 12,
            padding: '16px 34px',
            borderRadius: 999,
            backgroundColor: COLORS.charcoalBg,
            fontFamily: FONTS.mono,
            fontSize: 20,
            color: COLORS.charcoalText,
            opacity: cmdS,
          }}
        >
          <span style={{ color: COLORS.accentLight, fontWeight: 700 }}>$ </span>
          uv run python webui/server.py --port 8765 --open
        </div>
      </div>
    </AbsoluteFill>
  );
};
