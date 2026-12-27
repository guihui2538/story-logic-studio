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
 * Beat 5A (58–65s, 210 frames): Entity-Invariance Slot Particle Morph +
 * 3D-framed Light Blueprint Library smoothly morphing into Instantiated Light Canvas!
 */
const BlueprintMorphBeat: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const { opacity } = useCrispEnvelope(frame, 210, 12, 12);

  const headS = spring({ frame: frame - 4, fps, config: SPRING_CRISP });
  const winS = spring({ frame: frame - 14, fps, config: SPRING_CRISP });

  // Crossfade Blueprint Library -> Instantiated Canvas across frames 112..142
  const appliedT = interpolate(frame, [112, 142], [0, 1], {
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
          top: 46,
          left: 100,
          right: 100,
          display: 'flex',
          alignItems: 'flex-end',
          justifyContent: 'space-between',
        }}
      >
        <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          <QuietEyebrow text="04 · 杀手锏二 · 实体脱敏拆模版" opacity={headS} />
          <div style={{ fontFamily: FONTS.sans, fontSize: 48, fontWeight: 800, color: COLORS.ink }}>
            抽离人名与背景，好作品骨架 <span style={{ color: COLORS.accent }}>一键套入新题材</span>。
          </div>
        </div>
        <div style={{ fontFamily: FONTS.mono, fontSize: 15, color: COLORS.inkMuted, paddingBottom: 6 }}>
          Entity Invariance · Single-Pass Slot Instantiation
        </div>
      </div>

      {/* Left Column: Kinetic Entity -> {{SLOT}} Particle Morph Rail */}
      <div
        style={{
          position: 'absolute',
          left: 100,
          top: 204,
          width: 520,
          height: 786,
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
        }}
      >
        {MORPH_ITEMS.map((item, idx) => {
          const enterS = spring({ frame: frame - item.delay, fps, config: SPRING_PUNCH });
          const morphT = interpolate(frame, [item.delay + 12, item.delay + 34], [0, 1], {
            extrapolateLeft: 'clamp',
            extrapolateRight: 'clamp',
            easing: Easing.inOut(Easing.cubic),
          });
          // Spark scatter burst right at morph midpoint
          const sparkOp = morphT > 0.25 && morphT < 0.85 ? Math.sin(((morphT - 0.25) / 0.6) * Math.PI) : 0;

          return (
            <div
              key={idx}
              style={{
                padding: '28px 30px',
                borderRadius: 22,
                backgroundColor: COLORS.surfaceWhite,
                border: `1.5px solid ${morphT > 0.8 ? COLORS.accentBorder : COLORS.borderHairline}`,
                boxShadow: COLORS.shadowSoft,
                display: 'flex',
                flexDirection: 'column',
                gap: 16,
                position: 'relative',
                opacity: enterS,
                transform: `translateX(${interpolate(enterS, [0, 1], [-36, 0])}px)`,
              }}
            >
              {/* Top Row: Raw noun -> Wireframe Slot Capsule */}
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                <span
                  style={{
                    fontFamily: FONTS.sans,
                    fontSize: 23,
                    fontWeight: 600,
                    color: morphT > 0.6 ? COLORS.inkWhisper : COLORS.ink,
                    textDecoration: morphT > 0.6 ? 'line-through' : 'none',
                  }}
                >
                  {item.raw}
                </span>
                <span style={{ color: COLORS.accent, fontWeight: 800, fontSize: 20 }}>→</span>
                <span
                  style={{
                    fontFamily: FONTS.mono,
                    fontSize: 21,
                    fontWeight: 800,
                    color: COLORS.accent,
                    backgroundColor: COLORS.accentTint,
                    border: `1.5px dashed ${COLORS.accent}`,
                    padding: '6px 16px',
                    borderRadius: 12,
                    transform: `scale(${interpolate(morphT, [0, 0.7, 1], [0.86, 1.06, 1])})`,
                  }}
                >
                  {item.slot}
                </span>
              </div>

              {/* Subtle dissolve particle dots right during morph */}
              {sparkOp > 0.02 && (
                <svg
                  width={120}
                  height={40}
                  style={{ position: 'absolute', left: 200, top: 24, pointerEvents: 'none' }}
                >
                  {[0, 1, 2, 3, 4].map((p) => (
                    <circle
                      key={p}
                      cx={20 + p * 20 + morphT * 18}
                      cy={20 + (p % 2 === 0 ? -1 : 1) * morphT * 14}
                      r={3.5}
                      fill={COLORS.accent}
                      opacity={sparkOp}
                    />
                  ))}
                </svg>
              )}

              {/* Bottom Row: Instant New Story Re-binding */}
              <div
                style={{
                  paddingTop: 12,
                  borderTop: `1px solid ${COLORS.borderHairline}`,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                }}
              >
                <span style={{ fontFamily: FONTS.sans, fontSize: 16, color: COLORS.inkMuted }}>
                  套入新故事《迷雾灯塔》
                </span>
                <span
                  style={{
                    fontFamily: FONTS.sans,
                    fontSize: 21,
                    fontWeight: 800,
                    color: appliedT > 0.35 ? COLORS.emerald : COLORS.inkSecondary,
                  }}
                >
                  ✦ {item.bound}
                </span>
              </div>
            </div>
          );
        })}

        <div
          style={{
            padding: '18px 24px',
            borderRadius: 18,
            backgroundColor: COLORS.emeraldTint,
            border: `1px solid ${COLORS.emeraldBorder}`,
            fontFamily: FONTS.sans,
            fontSize: 18,
            fontWeight: 700,
            color: COLORS.emerald,
          }}
        >
          ✓ 100% 保留因果拓扑与信息差防线 · 零 Key 离线可用
        </div>
      </div>

      {/* Right Column: 3D Framed Real Light Blueprint Library -> Freshly Instantiated Canvas */}
      <div
        style={{
          position: 'absolute',
          left: 656,
          top: 204,
          opacity: winS,
          transform: `translateY(${interpolate(winS, [0, 1], [34, 0])}px)`,
        }}
      >
        <TiltStage3D
          rotateY={interpolate(frame, [0, 110, 200], [-6, -2.5, -1.2], {
            extrapolateLeft: 'clamp',
            extrapolateRight: 'clamp',
          })}
          rotateX={2.0}
        >
          <LightWindowFrame
            title={
              appliedT < 0.5
                ? 'Story Logic Studio — 故事架构模版库 · 槽位填空'
                : 'Story Logic Studio — 《迷雾灯塔》4 场 13 节点瞬间落图'
            }
            width={1164}
            height={786}
            sheenProgress={interpolate(frame, [106, 152], [0, 1], {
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
  const { opacity } = useCrispEnvelope(frame, 210, 12, 12);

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
 * Act 5 (58–72s, 420 frames): Blueprint Slot Morph (5A) -> 4 Corpora & Adversarial Duel (5B)
 */
export const Act5BlueprintAndDuel: React.FC = () => (
  <AbsoluteFill>
    <Sequence from={0} durationInFrames={210} name="Act5A_SlotMorph_Blueprints">
      <BlueprintMorphBeat />
    </Sequence>
    <Sequence from={210} durationInFrames={210} name="Act5B_Corpora_AdversarialDuel">
      <CorporaAndDuelBeat />
    </Sequence>
  </AbsoluteFill>
);
