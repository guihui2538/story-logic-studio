import React from 'react';
import { AbsoluteFill, Easing, interpolate, spring, useCurrentFrame, useVideoConfig } from 'remotion';
import { ACTS, COLORS, FONTS, SPRING_CRISP, SPRING_PUNCH } from '../theme';
import { GalleryStage, MinimalLogo, useCrispEnvelope } from '../components/MinimalChrome';

const TYPED_LINE = '林深环视反锁书房，冷笑指向壁炉后通往机房的旋转暗门……';

const PAIN_TAGS = [
  {
    code: 'EPISTEMIC LEAK',
    title: '信息差穿帮',
    sub: '第 6 章未见蓝图，第 18 章脱口而出',
    enterFrame: 126, // 4.2s
    top: 230,
  },
  {
    code: 'UNPAID FORESHADOW',
    title: '伏笔烂尾',
    sub: '第 3 章银纽扣与怀表，写至终章仍未回收',
    enterFrame: 156, // 5.2s
    top: 448,
  },
  {
    code: 'HALLUCINATION & TOKEN',
    title: 'AI 脑补 & Token 爆炸',
    sub: '12 万字全文喂给大模型，越聊越贵还擅自改设定',
    enterFrame: 186, // 6.2s
    top: 666,
  },
];

/**
 * Act 1 (0–12s, 360 frames): Snappy atmospheric late-night writing desk ->
 * rapid scroll Ch.18 -> Ch.42 (120,000字) -> 3 crisp glitch/fracture pain tags ->
 * geometric shutter-wipe converge into Story Logic Studio v2.0 Hero Reveal!
 */
export const Act1IntroV3: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const { opacity: actOpacity } = useCrispEnvelope(frame, ACTS.act1.duration, 10, 12);

  // Typing frames 12..82, rapid odometer glide Ch.18 -> Ch.42 (120,000字) frames 70..135
  const chars = Math.floor(
    interpolate(frame, [12, 82], [0, TYPED_LINE.length], {
      extrapolateLeft: 'clamp',
      extrapolateRight: 'clamp',
    })
  );
  const scrollT = interpolate(frame, [66, 138], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.inOut(Easing.cubic),
  });
  const chNum = Math.round(18 + scrollT * 24);
  const words = Math.round(32400 + scrollT * 87600);
  const deskShiftX = interpolate(frame, [108, 134], [0, -295], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.out(Easing.cubic),
  });

  // Crisp mechanical shutter wipe at frames 228..252 (~7.6s..8.4s)
  const shutterClose = interpolate(frame, [226, 242], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.in(Easing.cubic),
  });
  const shutterOpen = interpolate(frame, [242, 260], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.out(Easing.cubic),
  });
  const showReveal = frame >= 242;

  // Hero Reveal springs at frame 246 (8.2s — locked to hero bell + impact!)
  const logoS = spring({ frame: frame - 246, fps, config: SPRING_PUNCH });
  const titleS = spring({ frame: frame - 254, fps, config: SPRING_PUNCH });
  const subS = spring({ frame: frame - 268, fps, config: SPRING_CRISP });
  const ringR = interpolate(frame, [244, 298], [40, 520], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.out(Easing.cubic),
  });
  const ringOp = interpolate(frame, [244, 258, 298], [0, 0.35, 0], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

  return (
    <AbsoluteFill style={{ opacity: actOpacity }}>
      <GalleryStage tone={showReveal ? 'alabaster' : 'gallery'} showPaperDots={!showReveal} />

      {/* PHASE 1: FAST WRITING DESK + GLITCH FRACTURE PAIN TAGS */}
      {!showReveal && (
        <AbsoluteFill style={{ display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          {/* Crisp paper manuscript */}
          <div
            style={{
              width: 840,
              height: 600,
              borderRadius: 24,
              backgroundColor: COLORS.surfaceWhite,
              border: `1px solid ${COLORS.borderHairline}`,
              boxShadow: COLORS.shadowWindow,
              padding: '48px 56px',
              display: 'flex',
              flexDirection: 'column',
              justifyContent: 'space-between',
              transform: `translateX(${deskShiftX}px)`,
            }}
          >
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                paddingBottom: 20,
                borderBottom: `1px solid ${COLORS.borderHairline}`,
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
                <span style={{ fontFamily: FONTS.sans, fontSize: 24, fontWeight: 800, color: COLORS.ink }}>
                  第 {chNum} 章 · 雪夜钟楼
                </span>
                <span style={{ fontFamily: FONTS.mono, fontSize: 14, color: COLORS.inkWhisper }}>
                  DRAFT.MD
                </span>
              </div>
              <span
                style={{
                  fontFamily: FONTS.mono,
                  fontSize: 18,
                  fontWeight: 700,
                  color: scrollT > 0.5 ? COLORS.coral : COLORS.accent,
                  backgroundColor: scrollT > 0.5 ? COLORS.coralTint : COLORS.accentTint,
                  padding: '6px 16px',
                  borderRadius: 999,
                }}
              >
                {words.toLocaleString()} 字
              </span>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: 22, flex: 1, paddingTop: 28 }}>
              <div style={{ fontFamily: FONTS.sans, fontSize: 21, color: COLORS.inkWhisper, lineHeight: 1.75 }}>
                暴雪拍打铅框玻璃，反锁书房的炭火早已熄透。所有人都以为这是一场密室死局。
              </div>
              <div
                style={{
                  fontFamily: FONTS.sans,
                  fontSize: 30,
                  fontWeight: 700,
                  color: COLORS.ink,
                  lineHeight: 1.65,
                  minHeight: 102,
                }}
              >
                {TYPED_LINE.slice(0, chars)}
                <span
                  style={{
                    display: 'inline-block',
                    width: 3,
                    height: 30,
                    backgroundColor: COLORS.accent,
                    marginLeft: 4,
                    verticalAlign: 'middle',
                    opacity: Math.floor(frame / 10) % 2 === 0 ? 1 : 0,
                  }}
                />
              </div>
              {/* Rapid scrolling manuscript lines */}
              <div style={{ display: 'flex', flexDirection: 'column', gap: 11, opacity: 0.25 + scrollT * 0.55 }}>
                {[94, 82, 97, 70, 88].map((w, i) => (
                  <div
                    key={i}
                    style={{
                      width: `${w}%`,
                      height: 9,
                      borderRadius: 99,
                      backgroundColor: '#CBD5E1',
                    }}
                  />
                ))}
              </div>
            </div>

            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                fontFamily: FONTS.mono,
                fontSize: 15,
                color: COLORS.inkWhisper,
              }}
            >
              <span>CONTEXT: ~78,000 TOKENS</span>
              <span>AUDIT: NONE</span>
            </div>
          </div>

          {/* 3 Crisp Glitch / Fracture Red-Accent Pain Tags */}
          {PAIN_TAGS.map((tag, i) => {
            const localF = frame - tag.enterFrame;
            const s = spring({ frame: localF, fps, config: SPRING_PUNCH });
            // Crisp 4-frame micro-glitch horizontal jitter right on strike!
            const glitchX =
              localF >= 0 && localF < 6
                ? (localF % 2 === 0 ? 1 : -1) * (10 - localF * 1.5)
                : 0;
            const splitOffset = localF >= 0 && localF < 7 ? 5 - localF * 0.7 : 0;

            return (
              <div
                key={i}
                style={{
                  position: 'absolute',
                  right: 118,
                  top: tag.top,
                  width: 580,
                  padding: '28px 32px',
                  borderRadius: 20,
                  backgroundColor: COLORS.surfaceWhite,
                  border: `1.5px solid ${COLORS.coralBorder}`,
                  boxShadow:
                    splitOffset > 0.3
                      ? `${-splitOffset}px 0 0 rgba(220,38,38,0.28), ${splitOffset}px 0 0 rgba(0,113,227,0.22), ${COLORS.shadowSoft}`
                      : COLORS.shadowSoft,
                  opacity: s,
                  transform: `translateX(${interpolate(s, [0, 1], [68, 0]) + glitchX}px) scale(${interpolate(s, [0, 1], [0.92, 1])})`,
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 10,
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                    <span
                      style={{
                        width: 10,
                        height: 10,
                        borderRadius: '50%',
                        backgroundColor: COLORS.coral,
                      }}
                    />
                    <span
                      style={{
                        fontFamily: FONTS.mono,
                        fontSize: 13,
                        fontWeight: 700,
                        color: COLORS.coral,
                        letterSpacing: '0.09em',
                      }}
                    >
                      {tag.code}
                    </span>
                  </div>
                  <span
                    style={{
                      fontFamily: FONTS.mono,
                      fontSize: 13,
                      color: COLORS.coral,
                      backgroundColor: COLORS.coralTint,
                      padding: '3px 10px',
                      borderRadius: 6,
                      fontWeight: 700,
                    }}
                  >
                    ALERT
                  </span>
                </div>
                <div style={{ fontFamily: FONTS.sans, fontSize: 32, fontWeight: 800, color: COLORS.ink }}>
                  {tag.title}
                </div>
                <div style={{ fontFamily: FONTS.sans, fontSize: 19, color: COLORS.inkSecondary }}>
                  {tag.sub}
                </div>
              </div>
            );
          })}
        </AbsoluteFill>
      )}

      {/* MECHANICAL APPLE SHUTTER WIPE (2 crisp titanium/cobalt aperture blades closing & opening) */}
      {frame >= 225 && frame <= 262 && (
        <AbsoluteFill style={{ pointerEvents: 'none', zIndex: 20 }}>
          <div
            style={{
              position: 'absolute',
              left: 0,
              right: 0,
              top: 0,
              height: `${50 * (frame < 242 ? shutterClose : 1 - shutterOpen)}%`,
              backgroundColor: COLORS.charcoalBg,
              borderBottom: `2px solid ${COLORS.accent}`,
            }}
          />
          <div
            style={{
              position: 'absolute',
              left: 0,
              right: 0,
              bottom: 0,
              height: `${50 * (frame < 242 ? shutterClose : 1 - shutterOpen)}%`,
              backgroundColor: COLORS.charcoalBg,
              borderTop: `2px solid ${COLORS.accent}`,
            }}
          />
        </AbsoluteFill>
      )}

      {/* PHASE 2: KINETIC HERO REVEAL */}
      {showReveal && (
        <AbsoluteFill
          style={{
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            gap: 28,
          }}
        >
          {/* Precision concentric convergence pulse ring */}
          {ringOp > 0.005 && (
            <div
              style={{
                position: 'absolute',
                width: ringR * 2,
                height: ringR * 2,
                borderRadius: '50%',
                border: `2px solid ${COLORS.accent}`,
                opacity: ringOp,
                pointerEvents: 'none',
              }}
            />
          )}

          <div
            style={{
              opacity: logoS,
              transform: `scale(${interpolate(logoS, [0, 1], [0.76, 1])})`,
            }}
          >
            <MinimalLogo size={94} />
          </div>

          <div
            style={{
              display: 'flex',
              alignItems: 'baseline',
              gap: 18,
              opacity: titleS,
              transform: `translateY(${interpolate(titleS, [0, 1], [28, 0])}px)`,
            }}
          >
            <span
              style={{
                fontFamily: FONTS.sans,
                fontSize: 102,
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
                fontSize: 26,
                fontWeight: 700,
                color: COLORS.accent,
                backgroundColor: COLORS.accentTint,
                border: `1px solid ${COLORS.accentBorder}`,
                padding: '6px 16px',
                borderRadius: 999,
                transform: 'translateY(-12px)',
              }}
            >
              v2.0
            </span>
          </div>

          <div
            style={{
              fontFamily: FONTS.sans,
              fontSize: 48,
              fontWeight: 700,
              color: COLORS.inkSecondary,
              letterSpacing: '0.02em',
              opacity: subS,
              transform: `translateY(${interpolate(subS, [0, 1], [20, 0])}px)`,
            }}
          >
            让故事逻辑，像
            <span style={{ color: COLORS.accent, fontWeight: 800, padding: '0 4px' }}>
              代码一样可验证
            </span>
            。
          </div>

          <div
            style={{
              display: 'flex',
              gap: 14,
              marginTop: 8,
              opacity: subS,
            }}
          >
            {['认知计算审计引擎', '标准零依赖 MCP Server', '明暗双主题 ComfyUI 画布'].map((pill, idx) => (
              <span
                key={idx}
                style={{
                  padding: '9px 20px',
                  borderRadius: 999,
                  backgroundColor: COLORS.surfaceWhite,
                  border: `1px solid ${COLORS.borderHairline}`,
                  boxShadow: COLORS.shadowSoft,
                  fontFamily: FONTS.sans,
                  fontSize: 18,
                  fontWeight: 600,
                  color: COLORS.ink,
                }}
              >
                {pill}
              </span>
            ))}
          </div>
        </AbsoluteFill>
      )}
    </AbsoluteFill>
  );
};
