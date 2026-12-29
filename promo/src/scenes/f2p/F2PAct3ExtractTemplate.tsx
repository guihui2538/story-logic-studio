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
import { F2P_ACTS } from '../../f2pTheme';
import {
  GalleryStage,
  LightWindowFrame,
  QuietEyebrow,
  TiltStage3D,
  useCrispEnvelope,
} from '../../components/MinimalChrome';

const SLOTS = [
  { raw: '侦探 · 林深', slot: '{{ROLE_1}}', next: '林雾', startF: 108 },
  { raw: '地点 · 雪夜钟楼', slot: '{{LOC_1}}', next: '海崖灯塔', startF: 142 },
  { raw: '道具 · 黄铜怀表', slot: '{{PROP_1}}', next: '刻字铜钥匙', startF: 176 },
];

/**
 * F2P Act 3 (25–43s, 540 frames / 18.0s): Path B — No Idea?
 * Deconstruct a Great Article / Hit Short Drama -> Extract Reusable Template -> One-Click Instantiate New Flowchart!
 */
export const F2PAct3ExtractTemplate: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const { opacity: actOpacity } = useCrispEnvelope(frame, F2P_ACTS.act3.duration, 12, 12);

  const headS = spring({ frame: frame - 4, fps, config: SPRING_CRISP });
  const step1S = spring({ frame: frame - 18, fps, config: SPRING_PUNCH });
  const step2S = spring({ frame: frame - 82, fps, config: SPRING_PUNCH });
  const step3S = spring({ frame: frame - 292, fps, config: SPRING_PUNCH });
  const winS = spring({ frame: frame - 24, fps, config: SPRING_CRISP });

  // Crossfade from Light Blueprint Library -> Freshly Instantiated Light Canvas at frames 318..354 (global ~35.6s..36.8s)
  const appliedT = interpolate(frame, [318, 354], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.inOut(Easing.cubic),
  });

  const punchS = spring({ frame: frame - 374, fps, config: SPRING_PUNCH });

  return (
    <AbsoluteFill style={{ opacity: actOpacity }}>
      <GalleryStage tone="gallery" showPaperDots />

      {/* Top Header */}
      <div
        style={{
          position: 'absolute',
          top: 42,
          left: 96,
          right: 96,
          display: 'flex',
          alignItems: 'flex-end',
          justifyContent: 'space-between',
        }}
      >
        <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          <QuietEyebrow text="PATH B · 没想法？从优秀文章扒下脚本与模版" accent={COLORS.emerald} opacity={headS} />
          <div style={{ fontFamily: FONTS.sans, fontSize: 48, fontWeight: 800, color: COLORS.ink }}>
            好作品的黄金骨架，<span style={{ color: COLORS.accent }}>拆下来就是你的可复用模版</span>。
          </div>
        </div>
        <div style={{ fontFamily: FONTS.mono, fontSize: 15, color: COLORS.inkMuted, paddingBottom: 6 }}>
          Article → Entity-Invariant Blueprint → New Graph
        </div>
      </div>

      {/* Left Column: Unmistakable 3-Step Extraction & Recreation Flow */}
      <div
        style={{
          position: 'absolute',
          left: 96,
          top: 192,
          width: 568,
          height: 760,
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
        }}
      >
        {/* STEP 1 */}
        <div
          style={{
            padding: '22px 26px',
            borderRadius: 22,
            backgroundColor: COLORS.surfaceWhite,
            border: `1.5px solid ${COLORS.borderHairline}`,
            boxShadow: COLORS.shadowSoft,
            display: 'flex',
            flexDirection: 'column',
            gap: 8,
            opacity: step1S,
            transform: `translateX(${interpolate(step1S, [0, 1], [-36, 0])}px)`,
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <span
              style={{
                width: 28,
                height: 28,
                borderRadius: '50%',
                backgroundColor: COLORS.ink,
                color: '#FFFFFF',
                fontFamily: FONTS.mono,
                fontSize: 15,
                fontWeight: 800,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              1
            </span>
            <span style={{ fontFamily: FONTS.sans, fontSize: 23, fontWeight: 800, color: COLORS.ink }}>
              粘贴优秀文章 / 爆款短剧脚本
            </span>
          </div>
          <div style={{ fontFamily: FONTS.sans, fontSize: 17, color: COLORS.inkSecondary, paddingLeft: 38, lineHeight: 1.5 }}>
            自动识别场次、反转节点、伏笔与信息差，一键转成结构化逻辑流程图（免 Key 离线可用）。
          </div>
        </div>

        {/* STEP 2: Entity-Invariance Slot Particle Morph */}
        <div
          style={{
            padding: '22px 26px',
            borderRadius: 22,
            backgroundColor: COLORS.surfaceWhite,
            border: `1.5px solid ${COLORS.accentBorder}`,
            boxShadow: COLORS.shadowSoft,
            display: 'flex',
            flexDirection: 'column',
            gap: 12,
            opacity: step2S,
            transform: `translateX(${interpolate(step2S, [0, 1], [-36, 0])}px)`,
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <span
              style={{
                width: 28,
                height: 28,
                borderRadius: '50%',
                backgroundColor: COLORS.accent,
                color: '#FFFFFF',
                fontFamily: FONTS.mono,
                fontSize: 15,
                fontWeight: 800,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              2
            </span>
            <span style={{ fontFamily: FONTS.sans, fontSize: 23, fontWeight: 800, color: COLORS.ink }}>
              实体脱敏抽模版，永久存入模版库
            </span>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 9, paddingLeft: 38 }}>
            {SLOTS.map((item, idx) => {
              const mT = interpolate(frame, [item.startF, item.startF + 30], [0, 1], {
                extrapolateLeft: 'clamp',
                extrapolateRight: 'clamp',
                easing: Easing.inOut(Easing.cubic),
              });
              const spark = mT > 0.2 && mT < 0.85 ? Math.sin(((mT - 0.2) / 0.65) * Math.PI) : 0;

              return (
                <div
                  key={idx}
                  style={{
                    position: 'relative',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    padding: '9px 14px',
                    borderRadius: 12,
                    backgroundColor: COLORS.surfaceSubtle,
                  }}
                >
                  <span
                    style={{
                      fontFamily: FONTS.sans,
                      fontSize: 18,
                      fontWeight: 600,
                      color: mT > 0.6 ? COLORS.inkWhisper : COLORS.ink,
                      textDecoration: mT > 0.6 ? 'line-through' : 'none',
                    }}
                  >
                    {item.raw}
                  </span>
                  <span style={{ color: COLORS.accent, fontWeight: 800 }}>→</span>
                  <span
                    style={{
                      fontFamily: FONTS.mono,
                      fontSize: 18,
                      fontWeight: 800,
                      color: COLORS.accent,
                      backgroundColor: COLORS.accentTint,
                      border: `1.5px dashed ${COLORS.accent}`,
                      padding: '4px 12px',
                      borderRadius: 8,
                      transform: `scale(${interpolate(mT, [0, 0.7, 1], [0.88, 1.08, 1])})`,
                    }}
                  >
                    {item.slot}
                  </span>
                  {spark > 0.02 && (
                    <svg width={90} height={30} style={{ position: 'absolute', left: 190, top: 8, pointerEvents: 'none' }}>
                      {[0, 1, 2, 3].map((p) => (
                        <circle
                          key={p}
                          cx={14 + p * 18 + mT * 14}
                          cy={15 + (p % 2 === 0 ? -1 : 1) * mT * 10}
                          r={3}
                          fill={COLORS.accent}
                          opacity={spark}
                        />
                      ))}
                    </svg>
                  )}
                </div>
              );
            })}
          </div>
        </div>

        {/* STEP 3: Fill Your New Characters -> Generate Dedicated Flowchart */}
        <div
          style={{
            padding: '22px 26px',
            borderRadius: 22,
            backgroundColor: appliedT > 0.4 ? COLORS.emeraldTint : COLORS.surfaceWhite,
            border: `1.5px solid ${appliedT > 0.4 ? COLORS.emerald : COLORS.emeraldBorder}`,
            boxShadow: COLORS.shadowSoft,
            display: 'flex',
            flexDirection: 'column',
            gap: 10,
            opacity: step3S,
            transform: `translateX(${interpolate(step3S, [0, 1], [-36, 0])}px)`,
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <span
              style={{
                width: 28,
                height: 28,
                borderRadius: '50%',
                backgroundColor: COLORS.emerald,
                color: '#FFFFFF',
                fontFamily: FONTS.mono,
                fontSize: 15,
                fontWeight: 800,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              3
            </span>
            <span style={{ fontFamily: FONTS.sans, fontSize: 23, fontWeight: 800, color: COLORS.ink }}>
              填入你的新角色与背景，一键生成专属逻辑图
            </span>
          </div>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10, paddingLeft: 38 }}>
            {['林雾', '海崖灯塔', '刻字铜钥匙'].map((val, i) => (
              <span
                key={i}
                style={{
                  padding: '5px 14px',
                  borderRadius: 999,
                  backgroundColor: COLORS.surfaceWhite,
                  border: `1px solid ${COLORS.emeraldBorder}`,
                  fontFamily: FONTS.sans,
                  fontSize: 17,
                  fontWeight: 700,
                  color: COLORS.emerald,
                }}
              >
                ✦ {val}
              </span>
            ))}
          </div>
          <div style={{ fontFamily: FONTS.sans, fontSize: 17, color: COLORS.inkSecondary, paddingLeft: 38 }}>
            4 场 13 节点全新故事骨架瞬间落图，直接点击「✨ 生成章纲/正文」出稿！
          </div>
        </div>
      </div>

      {/* Right Column: 3D Light Blueprint Library -> Freshly Instantiated Canvas */}
      <div
        style={{
          position: 'absolute',
          left: 696,
          top: 192,
          opacity: winS,
          transform: `translateY(${interpolate(winS, [0, 1], [30, 0])}px)`,
        }}
      >
        <TiltStage3D
          rotateY={interpolate(frame, [0, 310, 520], [-6, -2.2, -1.0], {
            extrapolateLeft: 'clamp',
            extrapolateRight: 'clamp',
          })}
          rotateX={1.8}
        >
          <LightWindowFrame
            title={
              appliedT < 0.5
                ? 'Story Logic Studio — ② 故事架构模版库 · 槽位填空'
                : 'Story Logic Studio — ③ 《迷雾灯塔》专属逻辑图已就绪'
            }
            width={1128}
            height={760}
            sheenProgress={interpolate(frame, [306, 360], [0, 1], {
              extrapolateLeft: 'clamp',
              extrapolateRight: 'clamp',
            })}
          >
            <Img
              src={staticFile('light_blueprint_library.png')}
              style={{
                position: 'absolute',
                inset: 0,
                width: '100%',
                height: '100%',
                objectFit: 'cover',
                objectPosition: 'center top',
                opacity: 1 - appliedT,
              }}
            />
            <Img
              src={staticFile('light_blueprint_applied.png')}
              style={{
                position: 'absolute',
                inset: 0,
                width: '100%',
                height: '100%',
                objectFit: 'cover',
                objectPosition: 'center top',
                opacity: appliedT,
              }}
            />
          </LightWindowFrame>
        </TiltStage3D>
      </div>

      {/* Bottom Transition Bridge Bar */}
      <div
        style={{
          position: 'absolute',
          bottom: 36,
          left: 96,
          right: 96,
          padding: '15px 28px',
          borderRadius: 16,
          backgroundColor: COLORS.charcoalBg,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          opacity: punchS,
          transform: `translateY(${interpolate(punchS, [0, 1], [18, 0])}px)`,
        }}
      >
        <span style={{ fontFamily: FONTS.sans, fontSize: 21, fontWeight: 700, color: COLORS.charcoalText }}>
          无论是「路径 A 自己推演」还是「路径 B 套用模版」，画布骨架已全部就绪
        </span>
        <span style={{ fontFamily: FONTS.mono, fontSize: 17, fontWeight: 700, color: COLORS.accentLight }}>
          下一步：一键编译章纲 &amp; 生成剧情正文 →
        </span>
      </div>
    </AbsoluteFill>
  );
};
