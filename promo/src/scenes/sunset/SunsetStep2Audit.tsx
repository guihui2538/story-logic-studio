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
import { SUNSET_STEPS } from '../../sunsetTheme';
import {
  GalleryStage,
  LightWindowFrame,
  QuietEyebrow,
  TiltStage3D,
  useCrispEnvelope,
} from '../../components/MinimalChrome';

const AUDIT_HITS = [
  {
    num: '01',
    badge: 'UNDERMINES · P_honest 击穿',
    title: '戳穿不可靠目击',
    desc: '「窗帘关闭」击穿林知夏诚实/准确前提，C_lin_saw 降为 OUT，五楼意外假说自动坍塌。',
    color: COLORS.accent,
    delay: 162, // ~31.4s
  },
  {
    num: '02',
    badge: 'LOGIC_GAP (0.85) · 级联预警',
    title: '标出原稿待补机关缺口',
    desc: 'GAP_flagpole 触发 CASCADE_FAILURE，提醒扩写前先补齐失踪长旗杆的可验证操作与留痕。',
    color: COLORS.amber,
    delay: 282, // ~35.4s
  },
  {
    num: '03',
    badge: 'HARD_CONFLICT (0.95) · 真漏洞',
    title: '揪出原稿时间 × 空间矛盾',
    desc: '「照片拍于前一天」与「前一天竞赛楼未开放却要求竞赛楼天台角度」直接碰撞，当场给出修复选项！',
    color: COLORS.coral,
    delay: 402, // ~39.4s
  },
];

/**
 * Step 2 (26–44s, 540 frames / 18.0s): 1-Click Audit — Catching 3 REAL Script Flaws live!
 * Real sunset_2_audit_spotlight.png + Circular Magnifying Loupe + 3 sequential finding cards.
 */
export const SunsetStep2Audit: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const { opacity: actOpacity } = useCrispEnvelope(frame, SUNSET_STEPS.step2.duration, 12, 12);

  const headS = spring({ frame: frame - 4, fps, config: SPRING_CRISP });
  const winS = spring({ frame: frame - 12, fps, config: SPRING_CRISP });

  // Circular magnifying loupe tracking onto the right-hand Audit Radar hits!
  const loupeEnter = spring({ frame: frame - 66, fps, config: SPRING_PUNCH });
  const loupeTrack = interpolate(frame, [74, 120], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.inOut(Easing.cubic),
  });

  const WIN_W = 1168;
  const VIEW_H = 744;
  const LOUPE_D = 276;
  const MAG = 1.85;
  const focusX = interpolate(loupeTrack, [0, 1], [535, 1015]);
  const focusY = interpolate(loupeTrack, [0, 1], [415, 395]);

  return (
    <AbsoluteFill style={{ opacity: actOpacity }}>
      <GalleryStage tone="gallery" />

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
          <QuietEyebrow text="STEP 2 · 一键逻辑体检 · 现场抓真隐患" accent={COLORS.coral} opacity={headS} />
          <div style={{ fontFamily: FONTS.sans, fontSize: 48, fontWeight: 800, color: COLORS.ink }}>
            点击运行审计，现场揪出原稿 <span style={{ color: COLORS.coral }}>3 处真实逻辑隐患</span>。
          </div>
        </div>
        <div style={{ fontFamily: FONTS.mono, fontSize: 15, color: COLORS.inkMuted, paddingBottom: 6 }}>
          Focus Spotlight · 实时诊断与修复选项
        </div>
      </div>

      {/* Left: 3D-Tilted Real Audit Spotlight Screenshot + Circular Loupe */}
      <div
        style={{
          position: 'absolute',
          left: 92,
          top: 196,
          opacity: winS,
          transform: `translateY(${interpolate(winS, [0, 1], [28, 0])}px)`,
        }}
      >
        <TiltStage3D
          rotateY={interpolate(frame, [0, 110, 500], [5.5, 2.0, 0.8], {
            extrapolateLeft: 'clamp',
            extrapolateRight: 'clamp',
          })}
          rotateX={1.6}
        >
          <LightWindowFrame
            title="Story Logic Studio — 《落日之外》一键逻辑体检 · 聚光定位真冲突"
            width={WIN_W}
            height={VIEW_H + 36}
            sheenProgress={interpolate(frame, [18, 76], [0, 1], {
              extrapolateLeft: 'clamp',
              extrapolateRight: 'clamp',
            })}
          >
            <Img
              src={staticFile('sunset_2_audit_spotlight.png')}
              style={{ width: WIN_W, height: VIEW_H, objectFit: 'cover', objectPosition: 'center top' }}
            />

            {/* Animated Circular Magnifying Loupe */}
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
                  boxShadow: '0 22px 58px rgba(15,23,42,0.34), inset 0 0 0 2px rgba(255,255,255,0.75)',
                  transform: `scale(${interpolate(loupeEnter, [0, 1], [0.55, 1])})`,
                  opacity: loupeEnter,
                  backgroundColor: '#FFFFFF',
                }}
              >
                <Img
                  src={staticFile('sunset_2_audit_spotlight.png')}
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

      {/* Right Column: 3 Sequential Real Audit Finding Cards */}
      <div
        style={{
          position: 'absolute',
          right: 92,
          top: 196,
          width: 536,
          height: 780,
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
        }}
      >
        {AUDIT_HITS.map((hit, idx) => {
          const s = spring({ frame: frame - hit.delay, fps, config: SPRING_PUNCH });
          const isHard = idx === 2;
          return (
            <div
              key={idx}
              style={{
                height: 242,
                padding: '26px 28px',
                borderRadius: 22,
                backgroundColor: isHard ? COLORS.coralTint : COLORS.surfaceWhite,
                border: `1.5px solid ${isHard ? COLORS.coral : COLORS.borderHairline}`,
                boxShadow: COLORS.shadowSoft,
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'space-between',
                opacity: s,
                transform: `translateX(${interpolate(s, [0, 1], [40, 0])}px)`,
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                <span
                  style={{
                    fontFamily: FONTS.mono,
                    fontSize: 13,
                    fontWeight: 800,
                    color: hit.color,
                    backgroundColor: isHard ? '#FFFFFF' : `${hit.color}16`,
                    padding: '5px 12px',
                    borderRadius: 999,
                  }}
                >
                  {hit.badge}
                </span>
                <span style={{ fontFamily: FONTS.mono, fontSize: 16, fontWeight: 800, color: COLORS.inkWhisper }}>
                  #{hit.num}
                </span>
              </div>

              <div style={{ fontFamily: FONTS.sans, fontSize: 28, fontWeight: 800, color: COLORS.ink }}>
                {hit.title}
              </div>

              <div style={{ fontFamily: FONTS.sans, fontSize: 18, color: COLORS.inkSecondary, lineHeight: 1.52 }}>
                {hit.desc}
              </div>
            </div>
          );
        })}
      </div>
    </AbsoluteFill>
  );
};
