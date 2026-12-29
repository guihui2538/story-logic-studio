import React from 'react';
import { AbsoluteFill, Easing, interpolate, spring, useCurrentFrame, useVideoConfig } from 'remotion';
import { COLORS, FONTS, SPRING_CRISP, SPRING_PUNCH } from '../../theme';
import { SUNSET_ACCENT, SUNSET_STEPS } from '../../sunsetTheme';
import { GalleryStage, MinimalLogo, QuietEyebrow, useCrispEnvelope } from '../../components/MinimalChrome';

const CAST = [
  { name: '林知夏', role: '普通班班干部', tag: '不可靠目击', desc: '窗帘关闭却误以为亲眼看到坠落', color: COLORS.accent, delay: 64 },
  { name: '赵启明', role: '普通班学生', tag: '五楼红鲱鱼', desc: '案发时在五楼厕所，被拍到违纪照', color: SUNSET_ACCENT.warm, delay: 90 },
  { name: '顾言', role: '普通班学生', tag: '理性复查', desc: '办公室有不在场证明，发现证词从未提五楼', color: COLORS.emerald, delay: 116 },
  { name: '江临川', role: '竞赛班班干部', tag: '隐瞒与改日期', desc: '争执致意外坠落后扔相机并伪造时间线', color: COLORS.coral, delay: 142 },
];

/**
 * Step 0 (0–12s, 360 frames): Original Note Cold Open — 《落日之外》
 * Renders the user's real campus honkaku mystery note + 4 character badges ->
 * mechanical shutter converge into Case Study Hero Title!
 */
export const SunsetStep0Intro: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const { opacity: actOpacity } = useCrispEnvelope(frame, SUNSET_STEPS.step0.duration, 10, 12);

  const noteS = spring({ frame: frame - 8, fps, config: SPRING_CRISP });

  // Mechanical shutter wipe across frames 246..270 (~8.2s..9.0s)
  const shutterClose = interpolate(frame, [244, 258], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.in(Easing.cubic),
  });
  const shutterOpen = interpolate(frame, [258, 274], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.out(Easing.cubic),
  });
  const showReveal = frame >= 258;

  const logoS = spring({ frame: frame - 264, fps, config: SPRING_PUNCH });
  const titleS = spring({ frame: frame - 272, fps, config: SPRING_PUNCH });
  const subS = spring({ frame: frame - 284, fps, config: SPRING_CRISP });

  const ringR = interpolate(frame, [262, 322], [45, 520], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.out(Easing.cubic),
  });
  const ringOp = interpolate(frame, [262, 276, 322], [0, 0.30, 0], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

  return (
    <AbsoluteFill style={{ opacity: actOpacity }}>
      <GalleryStage tone={showReveal ? 'alabaster' : 'gallery'} showPaperDots={!showReveal} />

      {/* PHASE 1: REAL MARKDOWN CASE NOTE + 4 CHARACTER BADGES */}
      {!showReveal && (
        <AbsoluteFill>
          <div
            style={{
              position: 'absolute',
              top: 56,
              left: 100,
              right: 100,
              display: 'flex',
              alignItems: 'flex-end',
              justifyContent: 'space-between',
              opacity: noteS,
            }}
          >
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              <QuietEyebrow text="真实剧本笔记实战 · STEP 0 · 原始点子入场" accent={SUNSET_ACCENT.warm} />
              <div style={{ fontFamily: FONTS.sans, fontSize: 52, fontWeight: 800, color: COLORS.ink }}>
                从一份校园本格推理笔记，走进 <span style={{ color: SUNSET_ACCENT.warm }}>《落日之外》</span>。
              </div>
            </div>
            <div style={{ fontFamily: FONTS.mono, fontSize: 15, color: COLORS.inkMuted, paddingBottom: 6 }}>
              四人本 · 空间诡计 · 真实原稿实战
            </div>
          </div>

          {/* Left: Clean Obsidian-style Markdown Note Card */}
          <div
            style={{
              position: 'absolute',
              left: 100,
              top: 220,
              width: 820,
              height: 750,
              borderRadius: 26,
              backgroundColor: COLORS.surfaceWhite,
              border: `1.5px solid ${COLORS.borderMedium}`,
              boxShadow: COLORS.shadowWindow,
              padding: '40px 44px',
              display: 'flex',
              flexDirection: 'column',
              justifyContent: 'space-between',
              opacity: noteS,
              transform: `translateY(${interpolate(noteS, [0, 1], [28, 0])}px)`,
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
              <span style={{ fontFamily: FONTS.mono, fontSize: 16, fontWeight: 700, color: SUNSET_ACCENT.warm }}>
                落日之外.md · 灵感草稿
              </span>
              <span
                style={{
                  padding: '5px 14px',
                  borderRadius: 999,
                  backgroundColor: SUNSET_ACCENT.warmTint,
                  border: `1px solid ${SUNSET_ACCENT.warmBorder}`,
                  fontFamily: FONTS.sans,
                  fontSize: 15,
                  fontWeight: 700,
                  color: SUNSET_ACCENT.warm,
                }}
              >
                校园本格 · 四人搜证
              </span>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: 22, flex: 1, paddingTop: 26 }}>
              <div style={{ fontFamily: FONTS.sans, fontSize: 44, fontWeight: 800, color: COLORS.ink }}>
                《落日之外》
              </div>
              <div style={{ fontFamily: FONTS.sans, fontSize: 23, color: COLORS.inkSecondary, lineHeight: 1.7 }}>
                晚自习期间，一名爱拍落日的学生从教学楼高处坠落。看似意外失足，但线索却层层反转：
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                {[
                  '• 关闭的教室窗帘，击穿「目击坠落」证词',
                  '• 两天未修剪的爬山虎新鲜抓痕 + 高处落下的相机碎片',
                  '• 相邻 A/B 两栋教学楼面对面的天台通道',
                  '• 改过日期的落日人像照，藏着时间与空间的致命碰撞',
                ].map((line, i) => (
                  <div
                    key={i}
                    style={{
                      fontFamily: FONTS.sans,
                      fontSize: 22,
                      fontWeight: 600,
                      color: COLORS.ink,
                      padding: '12px 18px',
                      borderRadius: 12,
                      backgroundColor: COLORS.surfaceSubtle,
                    }}
                  >
                    {line}
                  </div>
                ))}
              </div>
              <div
                style={{
                  padding: '14px 18px',
                  borderRadius: 12,
                  backgroundColor: COLORS.coralTint,
                  border: `1px dashed ${COLORS.coralBorder}`,
                  fontFamily: FONTS.mono,
                  fontSize: 17,
                  fontWeight: 700,
                  color: COLORS.coral,
                }}
              >
                [!todo] 原稿待补：失踪长旗杆如何摆放、留下哪些可验证痕迹？
              </div>
            </div>
          </div>

          {/* Right: 4 Character Badges entering crisply */}
          <div
            style={{
              position: 'absolute',
              right: 100,
              top: 220,
              width: 856,
              height: 750,
              display: 'flex',
              flexDirection: 'column',
              justifyContent: 'space-between',
            }}
          >
            {CAST.map((c, idx) => {
              const s = spring({ frame: frame - c.delay, fps, config: SPRING_PUNCH });
              return (
                <div
                  key={idx}
                  style={{
                    height: 168,
                    padding: '26px 32px',
                    borderRadius: 22,
                    backgroundColor: COLORS.surfaceWhite,
                    border: `1.5px solid ${COLORS.borderHairline}`,
                    boxShadow: COLORS.shadowSoft,
                    display: 'flex',
                    flexDirection: 'column',
                    justifyContent: 'space-between',
                    opacity: s,
                    transform: `translateX(${interpolate(s, [0, 1], [44, 0])}px)`,
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                    <div style={{ display: 'flex', alignItems: 'baseline', gap: 14 }}>
                      <span style={{ fontFamily: FONTS.sans, fontSize: 32, fontWeight: 800, color: COLORS.ink }}>
                        {c.name}
                      </span>
                      <span style={{ fontFamily: FONTS.sans, fontSize: 18, color: COLORS.inkMuted }}>
                        {c.role}
                      </span>
                    </div>
                    <span
                      style={{
                        padding: '6px 16px',
                        borderRadius: 999,
                        backgroundColor: `${c.color}16`,
                        border: `1px solid ${c.color}44`,
                        fontFamily: FONTS.sans,
                        fontSize: 16,
                        fontWeight: 800,
                        color: c.color,
                      }}
                    >
                      {c.tag}
                    </span>
                  </div>
                  <div style={{ fontFamily: FONTS.sans, fontSize: 21, color: COLORS.inkSecondary }}>
                    {c.desc}
                  </div>
                </div>
              );
            })}
          </div>
        </AbsoluteFill>
      )}

      {/* MECHANICAL SHUTTER WIPE */}
      {frame >= 243 && frame <= 276 && (
        <AbsoluteFill style={{ pointerEvents: 'none', zIndex: 20 }}>
          <div
            style={{
              position: 'absolute',
              left: 0,
              right: 0,
              top: 0,
              height: `${50 * (frame < 258 ? shutterClose : 1 - shutterOpen)}%`,
              backgroundColor: COLORS.charcoalBg,
              borderBottom: `2px solid ${SUNSET_ACCENT.warmLight}`,
            }}
          />
          <div
            style={{
              position: 'absolute',
              left: 0,
              right: 0,
              bottom: 0,
              height: `${50 * (frame < 258 ? shutterClose : 1 - shutterOpen)}%`,
              backgroundColor: COLORS.charcoalBg,
              borderTop: `2px solid ${SUNSET_ACCENT.warmLight}`,
            }}
          />
        </AbsoluteFill>
      )}

      {/* PHASE 2: CASE STUDY HERO TITLE */}
      {showReveal && (
        <AbsoluteFill
          style={{
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            gap: 26,
          }}
        >
          {ringOp > 0.005 && (
            <div
              style={{
                position: 'absolute',
                width: ringR * 2,
                height: ringR * 2,
                borderRadius: '50%',
                border: `2px solid ${SUNSET_ACCENT.warmLight}`,
                opacity: ringOp,
              }}
            />
          )}

          <div style={{ opacity: logoS, transform: `scale(${interpolate(logoS, [0, 1], [0.78, 1])})` }}>
            <MinimalLogo size={88} />
          </div>

          <div
            style={{
              fontFamily: FONTS.mono,
              fontSize: 22,
              fontWeight: 700,
              color: SUNSET_ACCENT.warm,
              letterSpacing: '0.1em',
              opacity: titleS,
            }}
          >
            HANDS-ON CASE STUDY · 实战演示
          </div>

          <div
            style={{
              fontFamily: FONTS.sans,
              fontSize: 90,
              fontWeight: 800,
              color: COLORS.ink,
              letterSpacing: '-0.03em',
              opacity: titleS,
              transform: `translateY(${interpolate(titleS, [0, 1], [22, 0])}px)`,
            }}
          >
            《落日之外》全流程搭建
          </div>

          <div
            style={{
              fontFamily: FONTS.sans,
              fontSize: 38,
              fontWeight: 600,
              color: COLORS.inkSecondary,
              opacity: subS,
              transform: `translateY(${interpolate(subS, [0, 1], [16, 0])}px)`,
            }}
          >
            把一份点子笔记，一步步打磨成 <span style={{ color: COLORS.accent, fontWeight: 800 }}>零漏洞剧本</span>。
          </div>
        </AbsoluteFill>
      )}
    </AbsoluteFill>
  );
};
