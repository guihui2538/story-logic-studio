import React from 'react';
import {
  AbsoluteFill,
  Img,
  Sequence,
  interpolate,
  spring,
  staticFile,
  useCurrentFrame,
  useVideoConfig,
} from 'remotion';
import { COLORS, FONTS, SPRING_CRISP, SPRING_PUNCH } from '../../theme';
import { SUNSET_ACCENT } from '../../sunsetTheme';
import {
  GalleryStage,
  LightWindowFrame,
  QuietEyebrow,
  TiltStage3D,
  useCrispEnvelope,
} from '../../components/MinimalChrome';

const SCRIPT_LINES = [
  '【第一幕 · 晚自习后的教学楼空地（20:10）】',
  '△ 暮色彻底沉入教学楼阴影。死者面朝楼体伏卧在空地，上方水泥台阶散落着碎裂的相机外壳。',
  '林知夏（扶住栏杆，声音发紧）：刚才听到两声沉闷异响……我透过教室窗看到他从上面掉下来！',
  '顾言（蹲身细看落地朝向，若有所思）：奇怪，你的证词里，从头到尾没提过「五楼」。',
  '△ 镜头掠过普通教学楼五楼走廊——赵启明刚从洗手间推门而出，神色慌张（红鲱鱼保留）。',
];

/**
 * Step 4A (58–68s, 300 frames / 10.0s): 4-Round Investigation Auto-Compiled into Beat Sheet
 * with 26 Anti-Spoiler Locks (13 on Round 1 sc_01!) — showcasing real sunset_4_chapter_plan.png!
 */
const SunsetChapterPlanBeat: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const { opacity } = useCrispEnvelope(frame, 300, 12, 12);

  const headS = spring({ frame: frame - 4, fps, config: SPRING_CRISP });
  const winS = spring({ frame: frame - 14, fps, config: SPRING_CRISP });

  const lockCards = [
    {
      title: '4 轮搜证自动编排章纲',
      desc: '一键读取 21 个画布节点，生成 19 条逐场硬约束清单。',
      color: COLORS.accent,
      delay: 34,
    },
    {
      title: '🚫 第 1 轮注入 13 条严禁剧透锁',
      desc: '自动屏蔽第 3 轮 A/B 两栋天台通道与第 4 轮改日期真相，确保本格推理 100% 公平！',
      color: COLORS.coral,
      delay: 76,
    },
    {
      title: '🎯 精准保留红鲱鱼与伏笔特写',
      desc: '保留赵启明五楼误导与「两次异常声响」伏笔，不提前戳穿林知夏窗帘盲区。',
      color: SUNSET_ACCENT.warm,
      delay: 118,
    },
    {
      title: '⚡ 1-hop 紧凑上下文 · 省 97.1% Token',
      desc: '无需喂入万字草稿，AI 精准遵循本轮搜证边界。',
      color: COLORS.emerald,
      delay: 160,
    },
  ];

  return (
    <AbsoluteFill style={{ opacity }}>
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
          <QuietEyebrow text="STEP 4A · 节点自动编章纲 · 注入严禁剧透锁" opacity={headS} />
          <div style={{ fontFamily: FONTS.sans, fontSize: 48, fontWeight: 800, color: COLORS.ink }}>
            4 轮搜证一键编排章纲，第 1 轮自动锁死 <span style={{ color: COLORS.coral }}>13 条后续剧透</span>。
          </div>
        </div>
        <div style={{ fontFamily: FONTS.mono, fontSize: 15, color: COLORS.inkMuted, paddingBottom: 6 }}>
          4 Chapters · 26 Do-Not-Leak Locks · 公平推理护栏
        </div>
      </div>

      {/* Left Column: 4 Constraint Highlights */}
      <div
        style={{
          position: 'absolute',
          left: 92,
          top: 194,
          width: 492,
          height: 786,
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
        }}
      >
        {lockCards.map((c, idx) => {
          const s = spring({ frame: frame - c.delay, fps, config: SPRING_PUNCH });
          const isLock = idx === 1;
          return (
            <div
              key={idx}
              style={{
                height: 176,
                padding: '22px 26px',
                borderRadius: 20,
                backgroundColor: isLock ? COLORS.coralTint : COLORS.surfaceWhite,
                border: `1.5px solid ${isLock ? COLORS.coral : COLORS.borderHairline}`,
                boxShadow: COLORS.shadowSoft,
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'space-between',
                opacity: s,
                transform: `translateX(${interpolate(s, [0, 1], [-34, 0])}px)`,
              }}
            >
              <div style={{ fontFamily: FONTS.sans, fontSize: 23, fontWeight: 800, color: isLock ? COLORS.coral : COLORS.ink }}>
                {c.title}
              </div>
              <div style={{ fontFamily: FONTS.sans, fontSize: 17, color: COLORS.inkSecondary, lineHeight: 1.52 }}>
                {c.desc}
              </div>
            </div>
          );
        })}
      </div>

      {/* Right Column: Real Light-Theme Chapter Plan Screenshot (edge-to-edge modal crop) */}
      <div
        style={{
          position: 'absolute',
          left: 616,
          top: 194,
          opacity: winS,
          transform: `translateY(${interpolate(winS, [0, 1], [28, 0])}px)`,
        }}
      >
        <TiltStage3D
          rotateY={interpolate(frame, [0, 120, 280], [-5.5, -2.0, -0.8], {
            extrapolateLeft: 'clamp',
            extrapolateRight: 'clamp',
          })}
          rotateX={1.6}
        >
          <LightWindowFrame
            title="Story Logic Studio — 《落日之外》4 轮搜证章纲 · 第 1 轮严禁剧透锁"
            width={1212}
            height={786}
            sheenProgress={interpolate(frame, [20, 78], [0, 1], {
              extrapolateLeft: 'clamp',
              extrapolateRight: 'clamp',
            })}
          >
            <Img
              src={staticFile('sunset_4_chapter_plan.png')}
              style={{
                width: '100%',
                height: '100%',
                objectFit: 'cover',
                objectPosition: 'center center',
                transform: `scale(${interpolate(frame, [20, 270], [1.14, 1.20], {
                  extrapolateLeft: 'clamp',
                  extrapolateRight: 'clamp',
                })})`,
                transformOrigin: '42% 48%',
              }}
            />
          </LightWindowFrame>
        </TiltStage3D>
      </div>
    </AbsoluteFill>
  );
};

/**
 * Step 4B (68–78s, 300 frames / 10.0s): Matte-Charcoal Precision Prose Generation Stage!
 * Streaming Chinese screenplay draft of 《落日之外》 Act 1 + emerald constraint checkmarks + real sunset_5_prose_draft.png!
 */
const SunsetProseDraftBeat: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const { opacity } = useCrispEnvelope(frame, 300, 12, 12);

  const headS = spring({ frame: frame - 4, fps, config: SPRING_CRISP });
  const leftS = spring({ frame: frame - 12, fps, config: SPRING_PUNCH });
  const rightS = spring({ frame: frame - 20, fps, config: SPRING_CRISP });

  const fullText = SCRIPT_LINES.join('\n');
  const shownChars = Math.floor(
    interpolate(frame, [20, 200], [0, fullText.length], {
      extrapolateLeft: 'clamp',
      extrapolateRight: 'clamp',
    })
  );
  const shownLines = fullText.slice(0, shownChars).split('\n');
  const cursorOn = Math.floor(frame / 10) % 2 === 0;

  const checks = [
    { label: '✓ 事实与物证 100% 命中', delay: 78, color: '#34D399' },
    { label: '✓ 赵启明五楼红鲱鱼完整保留', delay: 120, color: '#FBBF24' },
    { label: '🔒 13 条后续剧透零泄露', delay: 162, color: '#60A5FA' },
    { label: '⚡ 紧凑节点上下文 · 省 97.1% Token', delay: 204, color: '#34D399' },
  ];

  return (
    <AbsoluteFill style={{ opacity }}>
      <GalleryStage tone="charcoal" showPaperDots />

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
          <QuietEyebrow text="STEP 4B · 一键生成受约束推理剧本正文" accent={COLORS.accentLight} opacity={headS} />
          <div style={{ fontFamily: FONTS.sans, fontSize: 48, fontWeight: 800, color: COLORS.charcoalText }}>
            《落日之外》第 1 幕 <span style={{ color: COLORS.accentLight }}>零剧透成稿直出</span>，一键导出 Markdown。
          </div>
        </div>
        <div style={{ fontFamily: FONTS.mono, fontSize: 15, color: COLORS.charcoalMuted, paddingBottom: 6 }}>
          离线免 Key 初稿 / AI 扩写 / 无缝衔接第 2 轮搜证
        </div>
      </div>

      {/* Left: Streaming 《落日之外》 Act 1 Script Typewriter */}
      <div
        style={{
          position: 'absolute',
          left: 92,
          top: 194,
          width: 786,
          height: 794,
          borderRadius: 26,
          backgroundColor: COLORS.charcoalSurface,
          border: `1.5px solid ${COLORS.charcoalBorder}`,
          boxShadow: '0 32px 90px rgba(0,0,0,0.55)',
          padding: '30px 34px',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
          opacity: leftS,
          transform: `translateY(${interpolate(leftS, [0, 1], [26, 0])}px)`,
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <span
            style={{
              padding: '7px 16px',
              borderRadius: 999,
              backgroundColor: 'rgba(217, 119, 6, 0.18)',
              border: '1px solid rgba(251, 191, 36, 0.4)',
              fontFamily: FONTS.sans,
              fontSize: 16,
              fontWeight: 700,
              color: '#FBBF24',
            }}
          >
            《落日之外》· 推理剧本第 1 幕
          </span>
          <span style={{ fontFamily: FONTS.mono, fontSize: 14, color: '#34D399', fontWeight: 700 }}>
            ● GUARDRAILS ACTIVE
          </span>
        </div>

        <div
          style={{
            flex: 1,
            marginTop: 20,
            marginBottom: 20,
            padding: '26px 28px',
            borderRadius: 18,
            backgroundColor: '#0A0C10',
            border: `1px solid ${COLORS.charcoalBorder}`,
            display: 'flex',
            flexDirection: 'column',
            gap: 15,
          }}
        >
          {shownLines.map((line, i) => {
            const isFirst = i === 0;
            const isLast = i === shownLines.length - 1;
            return (
              <div
                key={i}
                style={{
                  fontFamily: isFirst ? FONTS.mono : FONTS.sans,
                  fontSize: isFirst ? 19 : 21,
                  fontWeight: isFirst ? 700 : 500,
                  color: isFirst ? COLORS.accentLight : COLORS.charcoalText,
                  lineHeight: 1.68,
                }}
              >
                {line}
                {isLast && (
                  <span
                    style={{
                      display: 'inline-block',
                      width: 9,
                      height: 22,
                      borderRadius: 2,
                      backgroundColor: COLORS.accentLight,
                      marginLeft: 6,
                      verticalAlign: 'middle',
                      opacity: cursorOn ? 1 : 0.15,
                    }}
                  />
                )}
              </div>
            );
          })}
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
          {checks.map((cm, idx) => {
            const s = spring({ frame: frame - cm.delay, fps, config: SPRING_PUNCH });
            return (
              <div
                key={idx}
                style={{
                  padding: '13px 16px',
                  borderRadius: 14,
                  backgroundColor: 'rgba(255,255,255,0.04)',
                  border: `1px solid ${cm.color}55`,
                  fontFamily: FONTS.sans,
                  fontSize: 16,
                  fontWeight: 700,
                  color: cm.color,
                  opacity: s,
                  transform: `scale(${interpolate(s, [0, 1], [0.92, 1])})`,
                }}
              >
                {cm.label}
              </div>
            );
          })}
        </div>
      </div>

      {/* Right: Real Generated Prose Draft UI Screenshot (sunset_5_prose_draft.png) */}
      <div
        style={{
          position: 'absolute',
          right: 92,
          top: 194,
          opacity: rightS,
          transform: `translateY(${interpolate(rightS, [0, 1], [30, 0])}px)`,
        }}
      >
        <TiltStage3D
          rotateY={interpolate(frame, [0, 120, 280], [-5.5, -2.0, -0.8], {
            extrapolateLeft: 'clamp',
            extrapolateRight: 'clamp',
          })}
          rotateX={1.6}
        >
          <LightWindowFrame
            title="Story Logic Studio — 《落日之外》第 1 轮受约束正文草稿"
            width={922}
            height={794}
            dark
            sheenProgress={interpolate(frame, [24, 86], [0, 1], {
              extrapolateLeft: 'clamp',
              extrapolateRight: 'clamp',
            })}
          >
            <Img
              src={staticFile('sunset_5_prose_draft.png')}
              style={{
                width: '100%',
                height: '100%',
                objectFit: 'cover',
                objectPosition: '84% 50%',
                transform: `scale(${interpolate(frame, [20, 270], [1.14, 1.20], {
                  extrapolateLeft: 'clamp',
                  extrapolateRight: 'clamp',
                })})`,
                transformOrigin: '80% 48%',
              }}
            />
          </LightWindowFrame>
        </TiltStage3D>
      </div>
    </AbsoluteFill>
  );
};

/**
 * Step 4 (58–78s, 600 frames): 4A Chapter Plan (300f) + 4B Prose Draft (300f)
 */
export const SunsetStep4PlanAndProse: React.FC = () => (
  <AbsoluteFill>
    <Sequence from={0} durationInFrames={300} name="Sunset_Step4A_ChapterPlan">
      <SunsetChapterPlanBeat />
    </Sequence>
    <Sequence from={300} durationInFrames={300} name="Sunset_Step4B_ProseDraft">
      <SunsetProseDraftBeat />
    </Sequence>
  </AbsoluteFill>
);
