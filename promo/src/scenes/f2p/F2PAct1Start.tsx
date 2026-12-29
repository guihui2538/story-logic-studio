import React from 'react';
import { AbsoluteFill, Easing, interpolate, spring, useCurrentFrame, useVideoConfig } from 'remotion';
import { COLORS, FONTS, SPRING_CRISP, SPRING_PUNCH } from '../../theme';
import { F2P_ACTS } from '../../f2pTheme';
import { GalleryStage, MinimalLogo, QuietEyebrow, useCrispEnvelope } from '../../components/MinimalChrome';

/**
 * F2P Act 1 (0–10s, 300 frames): Two Relatable Starting Points ->
 * Crisp Mechanical Shutter Converge -> "Story Logic Studio · 从逻辑图到剧情正文"
 */
export const F2PAct1Start: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const { opacity: actOpacity } = useCrispEnvelope(frame, F2P_ACTS.act1.duration, 10, 12);

  const headS = spring({ frame: frame - 6, fps, config: SPRING_CRISP });
  const leftCardS = spring({ frame: frame - 24, fps, config: SPRING_PUNCH });
  const rightCardS = spring({ frame: frame - 68, fps, config: SPRING_PUNCH });

  // Mechanical Apple shutter converge across frames 186..210 (~6.2s..7.0s)
  const shutterClose = interpolate(frame, [184, 198], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.in(Easing.cubic),
  });
  const shutterOpen = interpolate(frame, [198, 214], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.out(Easing.cubic),
  });
  const showReveal = frame >= 198;

  // Reveal lockup springs at frame 204 (6.8s — synced with Dmaj9 hero bell + impact!)
  const logoS = spring({ frame: frame - 204, fps, config: SPRING_PUNCH });
  const titleS = spring({ frame: frame - 212, fps, config: SPRING_PUNCH });
  const subS = spring({ frame: frame - 224, fps, config: SPRING_CRISP });

  const ringR = interpolate(frame, [202, 260], [45, 520], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.out(Easing.cubic),
  });
  const ringOp = interpolate(frame, [202, 216, 260], [0, 0.32, 0], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

  return (
    <AbsoluteFill style={{ opacity: actOpacity }}>
      <GalleryStage tone={showReveal ? 'alabaster' : 'gallery'} showPaperDots={!showReveal} />

      {/* PHASE 1: TWO STARTING POINTS SPLIT-SCREEN */}
      {!showReveal && (
        <AbsoluteFill>
          <div
            style={{
              position: 'absolute',
              top: 86,
              left: 0,
              right: 0,
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              gap: 14,
              opacity: headS,
            }}
          >
            <QuietEyebrow text="创作开始前的两种真实状态" />
            <div
              style={{
                fontFamily: FONTS.sans,
                fontSize: 58,
                fontWeight: 800,
                color: COLORS.ink,
                letterSpacing: '-0.02em',
              }}
            >
              无论你现在有没有灵感，都能直接起步。
            </div>
          </div>

          <div
            style={{
              position: 'absolute',
              top: 286,
              left: 160,
              right: 160,
              height: 580,
              display: 'grid',
              gridTemplateColumns: '1fr 1fr',
              gap: 48,
            }}
          >
            {/* Left Card: Path A — Has an Idea */}
            <div
              style={{
                borderRadius: 28,
                backgroundColor: COLORS.surfaceWhite,
                border: `2px solid ${COLORS.accentBorder}`,
                boxShadow: COLORS.shadowWindow,
                padding: '48px 50px',
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'space-between',
                opacity: leftCardS,
                transform: `translateX(${interpolate(leftCardS, [0, 1], [-48, 0])}px) scale(${interpolate(leftCardS, [0, 1], [0.94, 1])})`,
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                <span
                  style={{
                    fontFamily: FONTS.mono,
                    fontSize: 16,
                    fontWeight: 800,
                    color: COLORS.accent,
                    backgroundColor: COLORS.accentTint,
                    padding: '6px 16px',
                    borderRadius: 999,
                  }}
                >
                  PATH A · 从零构思
                </span>
                <span style={{ fontFamily: FONTS.mono, fontSize: 15, color: COLORS.inkWhisper }}>
                  IDEA → FLOWCHART
                </span>
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
                <div style={{ fontFamily: FONTS.sans, fontSize: 48, fontWeight: 800, color: COLORS.ink }}>
                  有了一个点子
                </div>
                <div
                  style={{
                    padding: '24px 28px',
                    borderRadius: 18,
                    backgroundColor: COLORS.surfaceSubtle,
                    border: `1px solid ${COLORS.borderHairline}`,
                    fontFamily: FONTS.sans,
                    fontSize: 28,
                    fontWeight: 700,
                    color: COLORS.ink,
                    lineHeight: 1.45,
                  }}
                >
                  「雪夜钟楼里的不可能密室……」
                </div>
              </div>

              <div style={{ fontFamily: FONTS.sans, fontSize: 22, color: COLORS.inkSecondary, lineHeight: 1.55 }}>
                把一句灵感推演成严密的多场次逻辑图，提前排雷，再一键生成章纲与正文。
              </div>
            </div>

            {/* Right Card: Path B — Blank Mind -> Deconstruct Hit Work */}
            <div
              style={{
                borderRadius: 28,
                backgroundColor: COLORS.surfaceWhite,
                border: `2px solid ${COLORS.emeraldBorder}`,
                boxShadow: COLORS.shadowWindow,
                padding: '48px 50px',
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'space-between',
                opacity: rightCardS,
                transform: `translateX(${interpolate(rightCardS, [0, 1], [48, 0])}px) scale(${interpolate(rightCardS, [0, 1], [0.94, 1])})`,
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                <span
                  style={{
                    fontFamily: FONTS.mono,
                    fontSize: 16,
                    fontWeight: 800,
                    color: COLORS.emerald,
                    backgroundColor: COLORS.emeraldTint,
                    padding: '6px 16px',
                    borderRadius: 999,
                  }}
                >
                  PATH B · 拆书扒模版
                </span>
                <span style={{ fontFamily: FONTS.mono, fontSize: 15, color: COLORS.inkWhisper }}>
                  ARTICLE → TEMPLATE
                </span>
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
                <div style={{ fontFamily: FONTS.sans, fontSize: 48, fontWeight: 800, color: COLORS.ink }}>
                  大脑空白，还没灵感
                </div>
                <div
                  style={{
                    padding: '24px 28px',
                    borderRadius: 18,
                    backgroundColor: COLORS.surfaceSubtle,
                    border: `1px solid ${COLORS.borderHairline}`,
                    fontFamily: FONTS.sans,
                    fontSize: 28,
                    fontWeight: 700,
                    color: COLORS.ink,
                    lineHeight: 1.45,
                  }}
                >
                  「手头有一篇神作 / 爆款短剧……」
                </div>
              </div>

              <div style={{ fontFamily: FONTS.sans, fontSize: 22, color: COLORS.inkSecondary, lineHeight: 1.55 }}>
                把优秀文章拆成脱敏脚本与黄金模版，换上你的新角色，一键套入再创作！
              </div>
            </div>
          </div>
        </AbsoluteFill>
      )}

      {/* MECHANICAL APPLE SHUTTER WIPE */}
      {frame >= 183 && frame <= 216 && (
        <AbsoluteFill style={{ pointerEvents: 'none', zIndex: 20 }}>
          <div
            style={{
              position: 'absolute',
              left: 0,
              right: 0,
              top: 0,
              height: `${50 * (frame < 198 ? shutterClose : 1 - shutterOpen)}%`,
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
              height: `${50 * (frame < 198 ? shutterClose : 1 - shutterOpen)}%`,
              backgroundColor: COLORS.charcoalBg,
              borderTop: `2px solid ${COLORS.accent}`,
            }}
          />
        </AbsoluteFill>
      )}

      {/* PHASE 2: HERO FEATURE TITLE REVEAL */}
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
          {ringOp > 0.005 && (
            <div
              style={{
                position: 'absolute',
                width: ringR * 2,
                height: ringR * 2,
                borderRadius: '50%',
                border: `2px solid ${COLORS.accent}`,
                opacity: ringOp,
              }}
            />
          )}

          <div style={{ opacity: logoS, transform: `scale(${interpolate(logoS, [0, 1], [0.78, 1])})` }}>
            <MinimalLogo size={88} />
          </div>

          <div
            style={{
              fontFamily: FONTS.sans,
              fontSize: 32,
              fontWeight: 700,
              color: COLORS.accent,
              letterSpacing: '0.06em',
              opacity: titleS,
            }}
          >
            STORY LOGIC STUDIO
          </div>

          <div
            style={{
              fontFamily: FONTS.sans,
              fontSize: 88,
              fontWeight: 800,
              color: COLORS.ink,
              letterSpacing: '-0.03em',
              opacity: titleS,
              transform: `translateY(${interpolate(titleS, [0, 1], [24, 0])}px)`,
            }}
          >
            从逻辑图，到剧情正文。
          </div>

          <div
            style={{
              fontFamily: FONTS.sans,
              fontSize: 40,
              fontWeight: 600,
              color: COLORS.inkSecondary,
              opacity: subS,
              transform: `translateY(${interpolate(subS, [0, 1], [16, 0])}px)`,
            }}
          >
            两条创作路径，<span style={{ color: COLORS.accent, fontWeight: 800 }}>一键直达零穿帮成稿</span>。
          </div>
        </AbsoluteFill>
      )}
    </AbsoluteFill>
  );
};
