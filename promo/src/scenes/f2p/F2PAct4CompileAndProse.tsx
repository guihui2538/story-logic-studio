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
import { COLORS, FONTS, SPRING_CRISP, SPRING_PUNCH } from '../../theme';
import {
  GalleryStage,
  LightWindowFrame,
  QuietEyebrow,
  TiltStage3D,
  useCrispEnvelope,
} from '../../components/MinimalChrome';

const BEAT_CONSTRAINTS = [
  { icon: '✓', label: '必写事实与铁律', desc: '锁定核心 Fact 与 Rule，杜绝漏写与吃书', color: COLORS.accent, delay: 42 },
  { icon: '💬', label: '角色台词与暗线', desc: '自动标记后文戳穿的证词，埋下潜台词', color: COLORS.ink, delay: 72 },
  { icon: '🚫', label: '严禁剧透锁（核心）', desc: '自动屏蔽后续场次秘密，零提前剧透', color: COLORS.coral, delay: 102 },
  { icon: '🎯', label: '伏笔埋设与回收', desc: '精确标注本章要埋的钩子与回收的旧伏笔', color: COLORS.amber, delay: 132 },
  { icon: '🪝', label: '章末高张力钩子', desc: '绑定主线悬念 Q_goal，驱动读者追更', color: COLORS.emerald, delay: 162 },
];

const PROSE_MODES = [
  {
    id: 'novel',
    tab: '网文 / 小说',
    header: '第 1 场 · 风雪初至海崖灯塔（约 1500 字）',
    lines: [
      '铅灰色的海浪重重拍在礁石上，林雾推开锈蚀的铁门，冷风裹着盐雾灌进灯塔底层。',
      '「昨晚十点起，我一直守在配电室里。」沈彻端着热茶走下旋梯，神色镇定。',
      '壁炉旁的铜锁泛着一道极新的划痕——林雾收起目光，没有拆穿他的时间线。',
    ],
  },
  {
    id: 'screenplay',
    tab: '影视剧本',
    header: 'INT. 海崖灯塔一层 - 夜',
    lines: [
      '△ 暴雪拍打铅框窗。林雾蹲身检视内侧反锁的门栓，指尖停在一道金属新痕上。',
      '沈彻（递上热茶，克制微笑）：昨晚十点以后，我寸步没离开过配电室。',
      '△ 特写：沈彻袖口沾着一星暗红铁锈（伏笔埋设 · 严禁提及第 4 场蓝图）。',
    ],
  },
  {
    id: 'short_drama',
    tab: '竖屏短剧',
    header: '【第 1 集 · 90 秒竖屏脚本】',
    lines: [
      '【0–3 秒黄金钩子】反锁铁门猛然撞响！门栓完好，死者却已倒在灯塔中央。',
      '沈彻（冷笑逼近）：林雾，你凭什么怀疑我？我整晚都在配电室！',
      '【85 秒卡点】林雾突然举起那枚刻字铜钥匙——镜头定格，沈彻瞳孔骤缩！',
    ],
  },
];

/**
 * Beat 4A (43–55s, 360 frames / 12.0s): Flowchart Nodes -> Cobalt Light Beams ->
 * Compiled Chapter Beat Outline (light_chapter_plan.png) + 5 Floating Constraint Badges!
 */
const CompileBeatSheet: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const { opacity } = useCrispEnvelope(frame, 360, 12, 12);

  const headS = spring({ frame: frame - 4, fps, config: SPRING_CRISP });
  const winS = spring({ frame: frame - 16, fps, config: SPRING_CRISP });

  // Animated cobalt signal beams shooting left -> right from the 5 constraint pills into the live Chapter Plan UI
  const beamPulse = (idx: number) => ((frame - idx * 14 + 120) % 44) / 44;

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
          <QuietEyebrow text="核心高潮 · STEP 1 · 节点脚本自动编章纲" opacity={headS} />
          <div style={{ fontFamily: FONTS.sans, fontSize: 48, fontWeight: 800, color: COLORS.ink }}>
            流程图节点一键编译，生成 <span style={{ color: COLORS.accent }}>带防剧透锁的强约束章纲</span>。
          </div>
        </div>
        <div style={{ fontFamily: FONTS.mono, fontSize: 15, color: COLORS.inkMuted, paddingBottom: 6 }}>
          build_chapter_outline_plan · Deterministic Compiler
        </div>
      </div>

      {/* Traveling Cobalt Signal Beams connecting Left Constraint Cards -> Right Live UI */}
      <svg width={1920} height={1080} style={{ position: 'absolute', inset: 0, pointerEvents: 'none' }}>
        {BEAT_CONSTRAINTS.map((c, idx) => {
          const y = 248 + idx * 144;
          const p = interpolate(frame, [c.delay, c.delay + 24], [0, 1], {
            extrapolateLeft: 'clamp',
            extrapolateRight: 'clamp',
            easing: Easing.out(Easing.cubic),
          });
          const t = beamPulse(idx);
          return (
            <g key={idx}>
              <line
                x1={562}
                y1={y}
                x2={562 + 122 * p}
                y2={y}
                stroke={c.color}
                strokeWidth={2.8}
                strokeDasharray="6 5"
                opacity={0.72}
              />
              {p > 0.9 && (
                <>
                  <polygon points="686,0 674,-6 674,6" transform={`translate(0 ${y})`} fill={c.color} />
                  <circle cx={562 + 120 * t} cy={y} r={5.5} fill={c.color} />
                </>
              )}
            </g>
          );
        })}
      </svg>

      {/* Left Column: 5 Staggered Constraint Cards compiled from Flowchart Nodes */}
      <div
        style={{
          position: 'absolute',
          left: 92,
          top: 192,
          width: 470,
          height: 760,
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
        }}
      >
        {BEAT_CONSTRAINTS.map((c, idx) => {
          const s = spring({ frame: frame - c.delay, fps, config: SPRING_PUNCH });
          const isLock = idx === 2;
          return (
            <div
              key={idx}
              style={{
                padding: '18px 22px',
                borderRadius: 18,
                backgroundColor: isLock ? COLORS.coralTint : COLORS.surfaceWhite,
                border: `1.5px solid ${isLock ? COLORS.coral : COLORS.borderHairline}`,
                boxShadow: COLORS.shadowSoft,
                display: 'flex',
                flexDirection: 'column',
                gap: 6,
                opacity: s,
                transform: `translateX(${interpolate(s, [0, 1], [-34, 0])}px)`,
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                <span
                  style={{
                    width: 10,
                    height: 10,
                    borderRadius: '50%',
                    backgroundColor: c.color,
                    flexShrink: 0,
                  }}
                />
                <span
                  style={{
                    fontFamily: FONTS.sans,
                    fontSize: 22,
                    fontWeight: 800,
                    color: isLock ? COLORS.coral : COLORS.ink,
                  }}
                >
                  {c.label}
                </span>
              </div>
              <div style={{ fontFamily: FONTS.sans, fontSize: 16, color: COLORS.inkSecondary, paddingLeft: 20 }}>
                {c.desc}
              </div>
            </div>
          );
        })}
      </div>

      {/* Right Column: 3D-Tilted Real Light-Theme Chapter Plan Studio Screenshot */}
      <div
        style={{
          position: 'absolute',
          left: 686,
          top: 192,
          opacity: winS,
          transform: `translateY(${interpolate(winS, [0, 1], [30, 0])}px)`,
        }}
      >
        <TiltStage3D
          rotateY={interpolate(frame, [0, 120, 340], [-6.5, -2.5, -1.0], {
            extrapolateLeft: 'clamp',
            extrapolateRight: 'clamp',
          })}
          rotateX={1.8}
        >
          <LightWindowFrame
            title="Story Logic Studio — ✨ 流程图 → 章纲 → 剧情正文工作台（Gallery Light）"
            width={1142}
            height={780}
            sheenProgress={interpolate(frame, [26, 86], [0, 1], {
              extrapolateLeft: 'clamp',
              extrapolateRight: 'clamp',
            })}
          >
            <Img
              src={staticFile('light_chapter_plan.png')}
              style={{
                width: '100%',
                height: '100%',
                objectFit: 'cover',
                objectPosition: 'center center',
                transform: `scale(${interpolate(frame, [20, 320], [1.14, 1.20], {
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
 * Beat 4B (55–68s, 390 frames / 13.0s): One-Click Constrained Prose & Script Generation!
 * Matte-charcoal studio contrast + live streaming Chinese typewriter switching across
 * 小说 · 影视剧本 · 竖屏短剧 + real light_prose_generated.png + emerald constraint checkmarks!
 */
const StreamProseBeat: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const { opacity } = useCrispEnvelope(frame, 390, 12, 12);

  const headS = spring({ frame: frame - 4, fps, config: SPRING_CRISP });
  const leftS = spring({ frame: frame - 14, fps, config: SPRING_PUNCH });
  const rightS = spring({ frame: frame - 22, fps, config: SPRING_CRISP });

  // Switch cleanly across the 3 writing formats: Novel (0..135f), Screenplay (135..260f), Short Drama (260..390f)
  const modeIdx = frame < 135 ? 0 : frame < 260 ? 1 : 2;
  const modeStart = modeIdx === 0 ? 18 : modeIdx === 1 ? 138 : 262;
  const activeMode = PROSE_MODES[modeIdx];
  const fullText = activeMode.lines.join('\n');
  const shownChars = Math.floor(
    interpolate(frame, [modeStart, modeStart + 92], [0, fullText.length], {
      extrapolateLeft: 'clamp',
      extrapolateRight: 'clamp',
    })
  );
  const shownLines = fullText.slice(0, shownChars).split('\n');
  const cursorOn = Math.floor(frame / 10) % 2 === 0;

  const checkmarks = [
    { label: '✓ 必写事实全部命中', delay: 90, color: '#34D399' },
    { label: '✓ 伏笔自然埋入正文', delay: 136, color: '#34D399' },
    { label: '🔒 0 提前剧透（严禁剧透锁生效）', delay: 184, color: '#60A5FA' },
    { label: '⚡ 仅传紧凑节点 · 省 98% Token', delay: 232, color: '#FBBF24' },
  ];

  return (
    <AbsoluteFill style={{ opacity }}>
      <GalleryStage tone="charcoal" showPaperDots />

      <div
        style={{
          position: 'absolute',
          top: 44,
          left: 92,
          right: 92,
          display: 'flex',
          alignItems: 'flex-end',
          justifyContent: 'space-between',
        }}
      >
        <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          <QuietEyebrow text="核心高潮 · STEP 2 · 按章纲一键生成剧情正文" accent={COLORS.accentLight} opacity={headS} />
          <div style={{ fontFamily: FONTS.sans, fontSize: 48, fontWeight: 800, color: COLORS.charcoalText }}>
            强约束直出成稿：<span style={{ color: COLORS.accentLight }}>小说 · 影视剧本 · 竖屏短剧</span> 一键切换。
          </div>
        </div>
        <div style={{ fontFamily: FONTS.mono, fontSize: 15, color: COLORS.charcoalMuted, paddingBottom: 6 }}>
          AI 顺序续写 / 免 Key 离线初稿 / 一键复制强约束 Prompt
        </div>
      </div>

      {/* Left Panel: Live Streaming Constrained Typewriter + Emerald Checkmarks */}
      <div
        style={{
          position: 'absolute',
          left: 92,
          top: 196,
          width: 784,
          height: 794,
          borderRadius: 26,
          backgroundColor: COLORS.charcoalSurface,
          border: `1.5px solid ${COLORS.charcoalBorder}`,
          boxShadow: '0 32px 90px rgba(0,0,0,0.55)',
          padding: '32px 36px',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
          opacity: leftS,
          transform: `translateY(${interpolate(leftS, [0, 1], [28, 0])}px)`,
        }}
      >
        {/* Top Format Segmented Switcher */}
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <div style={{ display: 'flex', gap: 10 }}>
            {PROSE_MODES.map((m, i) => {
              const active = i === modeIdx;
              return (
                <span
                  key={m.id}
                  style={{
                    padding: '8px 18px',
                    borderRadius: 999,
                    backgroundColor: active ? COLORS.accent : 'rgba(255,255,255,0.06)',
                    color: active ? '#FFFFFF' : COLORS.charcoalMuted,
                    fontFamily: FONTS.sans,
                    fontSize: 17,
                    fontWeight: 700,
                  }}
                >
                  {m.tab}
                </span>
              );
            })}
          </div>
          <span style={{ fontFamily: FONTS.mono, fontSize: 14, color: '#34D399', fontWeight: 700 }}>
            ● LIVE GENERATING
          </span>
        </div>

        {/* Streaming Chinese Prose / Script Area */}
        <div
          style={{
            flex: 1,
            marginTop: 24,
            marginBottom: 24,
            padding: '28px 30px',
            borderRadius: 18,
            backgroundColor: '#0A0C10',
            border: `1px solid ${COLORS.charcoalBorder}`,
            display: 'flex',
            flexDirection: 'column',
            gap: 18,
          }}
        >
          <div style={{ fontFamily: FONTS.mono, fontSize: 18, fontWeight: 700, color: COLORS.accentLight }}>
            {activeMode.header}
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            {shownLines.map((line, i) => {
              const isLast = i === shownLines.length - 1;
              return (
                <div
                  key={i}
                  style={{
                    fontFamily: FONTS.sans,
                    fontSize: 23,
                    fontWeight: 500,
                    color: COLORS.charcoalText,
                    lineHeight: 1.72,
                  }}
                >
                  {line}
                  {isLast && (
                    <span
                      style={{
                        display: 'inline-block',
                        width: 10,
                        height: 24,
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
        </div>

        {/* Bottom 2x2 Real-Time Constraint Verification Checkmarks */}
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
          {checkmarks.map((cm, idx) => {
            const s = spring({ frame: frame - cm.delay, fps, config: SPRING_PUNCH });
            return (
              <div
                key={idx}
                style={{
                  padding: '13px 18px',
                  borderRadius: 14,
                  backgroundColor: 'rgba(255,255,255,0.04)',
                  border: `1px solid ${cm.color}55`,
                  fontFamily: FONTS.sans,
                  fontSize: 17,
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

      {/* Right Panel: Real Light-Theme Generated Prose Screenshot in Elevated Frame */}
      <div
        style={{
          position: 'absolute',
          right: 92,
          top: 196,
          opacity: rightS,
          transform: `translateY(${interpolate(rightS, [0, 1], [32, 0])}px)`,
        }}
      >
        <TiltStage3D
          rotateY={interpolate(frame, [0, 140, 360], [-5.5, -2.0, -0.8], {
            extrapolateLeft: 'clamp',
            extrapolateRight: 'clamp',
          })}
          rotateX={1.6}
        >
          <LightWindowFrame
            title="Story Logic Studio — 已生成结构化章纲与正文 · 一键导出 Markdown"
            width={924}
            height={794}
            dark
            sheenProgress={interpolate(frame, [30, 95], [0, 1], {
              extrapolateLeft: 'clamp',
              extrapolateRight: 'clamp',
            })}
          >
            <Img
              src={staticFile('light_prose_generated.png')}
              style={{
                width: '100%',
                height: '100%',
                objectFit: 'cover',
                objectPosition: '84% 50%',
                transform: `scale(${interpolate(frame, [20, 340], [1.14, 1.20], {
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
 * F2P Act 4 (43–68s, 750 frames): 4A Nodes -> Beat Sheet (360f) + 4B Streaming Prose (390f)
 */
export const F2PAct4CompileAndProse: React.FC = () => (
  <AbsoluteFill>
    <Sequence from={0} durationInFrames={360} name="F2P_Act4A_CompileBeatPlan">
      <CompileBeatSheet />
    </Sequence>
    <Sequence from={360} durationInFrames={390} name="F2P_Act4B_StreamProse">
      <StreamProseBeat />
    </Sequence>
  </AbsoluteFill>
);
