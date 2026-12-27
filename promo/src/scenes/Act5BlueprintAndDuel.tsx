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

const MORPH_ITEMS = [
  { raw: '侦探 · 林深', slot: '{{ROLE_1}}', bound: '林雾', delay: 32 },
  { raw: '地点 · 雪夜钟楼', slot: '{{LOC_1}}', bound: '海崖灯塔', delay: 56 },
  { raw: '道具 · 黄铜怀表', slot: '{{PROP_1}}', bound: '刻字铜钥匙', delay: 80 },
];

/**
 * Beat 5A (58–67s, 270 frames / 9.0s): Unmistakable 3-Step Story Beat:
 * ① 粘贴优秀文章 / 爆款剧本 -> ② 自动脱敏抽离为 {{ROLE_1}} {{LOC_1}} {{PROP_1}} 存入模版库 ->
 * ③ 下次创作填入你的新角色与新背景，一键套入骨架再创作！
 */
const BlueprintMorphBeat: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const { opacity } = useCrispEnvelope(frame, 270, 12, 12);

  const headS = spring({ frame: frame - 4, fps, config: SPRING_CRISP });
  const step1S = spring({ frame: frame - 14, fps, config: SPRING_PUNCH });
  const step2S = spring({ frame: frame - 42, fps, config: SPRING_PUNCH });
  const step3S = spring({ frame: frame - 122, fps, config: SPRING_PUNCH });
  const winS = spring({ frame: frame - 16, fps, config: SPRING_CRISP });

  // Crossfade Blueprint Library (slot form) -> Freshly Instantiated Canvas across frames 140..172
  const appliedT = interpolate(frame, [140, 172], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.inOut(Easing.cubic),
  });

  return (
    <AbsoluteFill style={{ opacity }}>
      <GalleryStage tone="alabaster" showPaperDots />

      <div
        style={{
          position: 'absolute',
          top: 44,
          left: 96,
          right: 96,
          display: 'flex',
          alignItems: 'flex-end',
          justifyContent: 'space-between',
        }}
      >
        <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          <QuietEyebrow text="04 · 杀手锏二 · 拆书提模版再创作" opacity={headS} />
          <div style={{ fontFamily: FONTS.sans, fontSize: 48, fontWeight: 800, color: COLORS.ink }}>
            拆解优秀文章 → <span style={{ color: COLORS.accent }}>提取模版</span> → 按模版<span style={{ color: COLORS.accent }}>再创作</span>
          </div>
        </div>
        <div style={{ fontFamily: FONTS.mono, fontSize: 15, color: COLORS.inkMuted, paddingBottom: 6 }}>
          Deconstruct → Parameterize → Recreate
        </div>
      </div>

      {/* Left Column: Crystal-Clear 3-Step Story Flow */}
      <div
        style={{
          position: 'absolute',
          left: 96,
          top: 196,
          width: 564,
          height: 804,
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
        }}
      >
        {/* STEP 1: Paste Great Article / Hit Script */}
        <div
          style={{
            padding: '24px 28px',
            borderRadius: 22,
            backgroundColor: COLORS.surfaceWhite,
            border: `1.5px solid ${COLORS.borderHairline}`,
            boxShadow: COLORS.shadowSoft,
            display: 'flex',
            flexDirection: 'column',
            gap: 8,
            opacity: step1S,
            transform: `translateX(${interpolate(step1S, [0, 1], [-32, 0])}px)`,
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
            <span style={{ fontFamily: FONTS.sans, fontSize: 24, fontWeight: 800, color: COLORS.ink }}>
              粘贴优秀文章 / 爆款剧本
            </span>
          </div>
          <div style={{ fontFamily: FONTS.sans, fontSize: 18, color: COLORS.inkSecondary, paddingLeft: 38, lineHeight: 1.5 }}>
            放入任意精彩小说章节、爆款短剧或经典密室案，离线免 Key 一键拆解叙事结构。
          </div>
        </div>

        {/* STEP 2: Auto Entity-Invariance Slot Extraction -> Saved to Library */}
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
            opacity: step2S,
            transform: `translateX(${interpolate(step2S, [0, 1], [-32, 0])}px)`,
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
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
              <span style={{ fontFamily: FONTS.sans, fontSize: 24, fontWeight: 800, color: COLORS.ink }}>
                自动脱敏抽离槽位，存入模版库
              </span>
            </div>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 10, paddingLeft: 38 }}>
            {MORPH_ITEMS.map((item, idx) => {
              const morphT = interpolate(frame, [52 + idx * 18, 76 + idx * 18], [0, 1], {
                extrapolateLeft: 'clamp',
                extrapolateRight: 'clamp',
                easing: Easing.inOut(Easing.cubic),
              });
              return (
                <div
                  key={idx}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    padding: '10px 14px',
                    borderRadius: 12,
                    backgroundColor: COLORS.surfaceSubtle,
                  }}
                >
                  <span
                    style={{
                      fontFamily: FONTS.sans,
                      fontSize: 19,
                      fontWeight: 600,
                      color: morphT > 0.6 ? COLORS.inkWhisper : COLORS.ink,
                      textDecoration: morphT > 0.6 ? 'line-through' : 'none',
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
                      transform: `scale(${interpolate(morphT, [0, 0.7, 1], [0.88, 1.06, 1])})`,
                    }}
                  >
                    {item.slot}
                  </span>
                </div>
              );
            })}
          </div>
          <div style={{ fontFamily: FONTS.sans, fontSize: 16, color: COLORS.inkMuted, paddingLeft: 38 }}>
            100% 保留因果拓扑、反转节奏与信息差防线，永久存入自有模版库。
          </div>
        </div>

        {/* STEP 3: Fill New Characters & Setting -> One-Click Recreate */}
        <div
          style={{
            padding: '24px 28px',
            borderRadius: 22,
            backgroundColor: appliedT > 0.4 ? COLORS.emeraldTint : COLORS.surfaceWhite,
            border: `1.5px solid ${appliedT > 0.4 ? COLORS.emerald : COLORS.emeraldBorder}`,
            boxShadow: COLORS.shadowSoft,
            display: 'flex',
            flexDirection: 'column',
            gap: 12,
            opacity: step3S,
            transform: `translateX(${interpolate(step3S, [0, 1], [-32, 0])}px)`,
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
            <span style={{ fontFamily: FONTS.sans, fontSize: 24, fontWeight: 800, color: COLORS.ink }}>
              填入新角色与新背景，一键套入再创作
            </span>
          </div>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10, paddingLeft: 38 }}>
            {['林雾', '海崖灯塔', '刻字铜钥匙'].map((val, i) => (
              <span
                key={i}
                style={{
                  padding: '6px 14px',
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
            瞬间生成完整 4 场 13 节点全新故事骨架，直接衔接「边写边画」开写！
          </div>
        </div>
      </div>

      {/* Right Column: 3D Framed Real Light Blueprint Library -> Freshly Instantiated Canvas */}
      <div
        style={{
          position: 'absolute',
          left: 694,
          top: 196,
          opacity: winS,
          transform: `translateY(${interpolate(winS, [0, 1], [34, 0])}px)`,
        }}
      >
        <TiltStage3D
          rotateY={interpolate(frame, [0, 140, 260], [-5.5, -2.2, -1.0], {
            extrapolateLeft: 'clamp',
            extrapolateRight: 'clamp',
          })}
          rotateX={1.8}
        >
          <LightWindowFrame
            title={
              appliedT < 0.5
                ? 'Story Logic Studio — ② 故事架构模版库 · 槽位填空'
                : 'Story Logic Studio — ③ 《迷雾灯塔》全新故事骨架已生成'
            }
            width={1130}
            height={804}
            sheenProgress={interpolate(frame, [132, 182], [0, 1], {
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
    </AbsoluteFill>
  );
};

/**
 * Beat 5B (65–72s, 210 frames): 4 Genre实战 Corpora + Animated Designer vs Detective Adversarial Loop!
 */
const CorporaAndDuelBeat: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const { opacity } = useCrispEnvelope(frame, 150, 12, 12);

  const headS = spring({ frame: frame - 4, fps, config: SPRING_CRISP });
  const duelS = spring({ frame: frame - 32, fps, config: SPRING_PUNCH });

  const corpora = [
    { tag: 'WEBNOVEL', title: '网文连载', desc: '黄金三章钩子 · 5 步爽点循环 · 防战力吃书与远期伏笔回收', delay: 14 },
    { tag: 'SHORT DRAMA', title: '爆款竖屏短剧', desc: '60–100 集工业节拍 · 3 秒开篇钩子 · 第 10–15 集付费卡点', delay: 26 },
    { tag: 'SCREENPLAY', title: '影视剧本', desc: '三幕与《救猫咪》15 节拍 · INT./EXT. 动作=Fact / 台词=Claim', delay: 38 },
    { tag: 'MYSTERY', title: '本格推理与反转', desc: '6 大不可能分类 · 卡尔 7 大密室 · 21 部核验经典参考库', delay: 50 },
  ];

  // Smooth continuous orbit angle for the adversarial duel pulse orbs
  const orbitAngle = (frame - 32) * 0.065;
  const cx = 1445;
  const cy = 545;
  const rx = 250;
  const ry = 175;
  const orb1X = cx + Math.cos(orbitAngle) * rx;
  const orb1Y = cy + Math.sin(orbitAngle) * ry;
  const orb2X = cx + Math.cos(orbitAngle + Math.PI) * rx;
  const orb2Y = cy + Math.sin(orbitAngle + Math.PI) * ry;

  return (
    <AbsoluteFill style={{ opacity }}>
      <GalleryStage tone="gallery" />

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
          <QuietEyebrow text="04 · 四大行业实战语料 × 双智能体对抗压测" opacity={headS} />
          <div style={{ fontFamily: FONTS.sans, fontSize: 50, fontWeight: 800, color: COLORS.ink }}>
            按体裁按需加载语料，用 <span style={{ color: COLORS.coral }}>侦探盲推</span> 压测你的诡计。
          </div>
        </div>
      </div>

      {/* Left Side: Staggered 2x2 Industry Corpora Grid */}
      <div
        style={{
          position: 'absolute',
          left: 100,
          top: 234,
          width: 910,
          height: 730,
          display: 'grid',
          gridTemplateColumns: 'repeat(2, 1fr)',
          gridTemplateRows: 'repeat(2, 1fr)',
          gap: 24,
        }}
      >
        {corpora.map((c, idx) => {
          const s = spring({ frame: frame - c.delay, fps, config: SPRING_PUNCH });
          return (
            <div
              key={idx}
              style={{
                borderRadius: 24,
                backgroundColor: COLORS.surfaceWhite,
                border: `1px solid ${COLORS.borderHairline}`,
                boxShadow: COLORS.shadowSoft,
                padding: '34px 32px',
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'space-between',
                opacity: s,
                transform: `translateY(${interpolate(s, [0, 1], [28, 0])}px)`,
              }}
            >
              <span style={{ fontFamily: FONTS.mono, fontSize: 14, fontWeight: 700, color: COLORS.accent }}>
                {c.tag}
              </span>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                <div style={{ fontFamily: FONTS.sans, fontSize: 32, fontWeight: 800, color: COLORS.ink }}>
                  {c.title}
                </div>
                <div style={{ fontFamily: FONTS.sans, fontSize: 20, color: COLORS.inkSecondary, lineHeight: 1.55 }}>
                  {c.desc}
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Right Side: Animated Adversarial Duel Loop Card */}
      <div
        style={{
          position: 'absolute',
          right: 100,
          top: 234,
          width: 770,
          height: 730,
          borderRadius: 28,
          backgroundColor: COLORS.charcoalBg,
          border: `1px solid ${COLORS.charcoalBorder}`,
          boxShadow: COLORS.shadowElevated,
          padding: '38px 40px',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
          opacity: duelS,
          transform: `translateX(${interpolate(duelS, [0, 1], [38, 0])}px)`,
        }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <span style={{ fontFamily: FONTS.mono, fontSize: 15, fontWeight: 700, color: COLORS.accentLight }}>
            MODE 4 · ADVERSARIAL REVIEW
          </span>
          <span
            style={{
              fontFamily: FONTS.mono,
              fontSize: 15,
              fontWeight: 700,
              color: '#34D399',
              backgroundColor: 'rgba(16, 185, 129, 0.14)',
              padding: '6px 14px',
              borderRadius: 999,
            }}
          >
            严格信息隔离
          </span>
        </div>

        {/* Center Orbiting Adversarial Loop Diagram */}
        <div style={{ position: 'relative', height: 420, display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          {/* Designer Node */}
          <div
            style={{
              width: 240,
              padding: '26px 24px',
              borderRadius: 20,
              backgroundColor: COLORS.charcoalSurface,
              border: `2px solid ${COLORS.accent}`,
              zIndex: 2,
              display: 'flex',
              flexDirection: 'column',
              gap: 8,
            }}
          >
            <span style={{ fontFamily: FONTS.mono, fontSize: 13, fontWeight: 700, color: COLORS.accentLight }}>
              AGENT A
            </span>
            <span style={{ fontFamily: FONTS.sans, fontSize: 28, fontWeight: 800, color: COLORS.charcoalText }}>
              设计者
            </span>
            <span style={{ fontFamily: FONTS.sans, fontSize: 16, color: COLORS.charcoalMuted }}>
              持有完整底牌与机关设定，不断打磨补漏
            </span>
          </div>

          {/* Center Mode A / Mode B pills */}
          <div
            style={{
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              gap: 24,
              zIndex: 2,
            }}
          >
            <div
              style={{
                padding: '10px 18px',
                borderRadius: 999,
                backgroundColor: 'rgba(220, 38, 38, 0.18)',
                border: '1px solid rgba(248, 113, 113, 0.45)',
                fontFamily: FONTS.sans,
                fontSize: 16,
                fontWeight: 700,
                color: '#FCA5A5',
              }}
            >
              Mode A · 6 维找茬拷问
            </div>
            <div
              style={{
                padding: '10px 18px',
                borderRadius: 999,
                backgroundColor: 'rgba(0, 113, 227, 0.22)',
                border: '1px solid rgba(96, 165, 250, 0.45)',
                fontFamily: FONTS.sans,
                fontSize: 16,
                fontWeight: 700,
                color: '#93C5FD',
              }}
            >
              Mode B · 不看底牌盲推
            </div>
          </div>

          {/* Detective Node */}
          <div
            style={{
              width: 240,
              padding: '26px 24px',
              borderRadius: 20,
              backgroundColor: COLORS.charcoalSurface,
              border: '2px solid #F87171',
              zIndex: 2,
              display: 'flex',
              flexDirection: 'column',
              gap: 8,
            }}
          >
            <span style={{ fontFamily: FONTS.mono, fontSize: 13, fontWeight: 700, color: '#FCA5A5' }}>
              AGENT B
            </span>
            <span style={{ fontFamily: FONTS.sans, fontSize: 28, fontWeight: 800, color: COLORS.charcoalText }}>
              侦探
            </span>
            <span style={{ fontFamily: FONTS.sans, fontSize: 16, color: COLORS.charcoalMuted }}>
              只读公开线索，独立推导 2–3 套竞争解法
            </span>
          </div>
        </div>

        {/* Bottom 5-Dim 50-Point Scorecard */}
        <div
          style={{
            padding: '20px 24px',
            borderRadius: 18,
            backgroundColor: COLORS.charcoalSurface,
            border: `1px solid ${COLORS.charcoalBorder}`,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
          }}
        >
          <span style={{ fontFamily: FONTS.sans, fontSize: 20, fontWeight: 700, color: COLORS.charcoalText }}>
            5 维 50 分量化评分卡
          </span>
          <span style={{ fontFamily: FONTS.sans, fontSize: 17, color: COLORS.charcoalMuted }}>
            创新性 · 逻辑性 · 公平性 · 可行性 · 反转度
          </span>
        </div>
      </div>

      {/* Global SVG Orbit Ring & Pulses aligned over the right card's duel diagram */}
      <svg
        width={1920}
        height={1080}
        style={{ position: 'absolute', inset: 0, pointerEvents: 'none', opacity: duelS }}
      >
        <ellipse
          cx={cx}
          cy={cy}
          rx={rx}
          ry={ry}
          fill="none"
          stroke="rgba(255,255,255,0.16)"
          strokeWidth={2}
          strokeDasharray="6 6"
        />
        <circle cx={orb1X} cy={orb1Y} r={7} fill={COLORS.accentLight} />
        <circle cx={orb2X} cy={orb2Y} r={7} fill="#F87171" />
      </svg>
    </AbsoluteFill>
  );
};

/**
 * Act 5 (58–72s, 420 frames): 3-Step Article-to-Template Recreation (5A: 9.0s) -> 4 Corpora & Duel (5B: 5.0s)
 */
export const Act5BlueprintAndDuel: React.FC = () => (
  <AbsoluteFill>
    <Sequence from={0} durationInFrames={270} name="Act5A_ArticleToTemplate_Recreate">
      <BlueprintMorphBeat />
    </Sequence>
    <Sequence from={270} durationInFrames={150} name="Act5B_Corpora_AdversarialDuel">
      <CorporaAndDuelBeat />
    </Sequence>
  </AbsoluteFill>
);
