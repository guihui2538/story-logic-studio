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

/**
 * Beat 3A (26–33s, 210 frames): 3D Perspective Focus Spotlight + Animated Magnifying Loupe
 * tracking directly onto the red sc_02 Epistemic Leak (0.98) card + compact 5-slot epistemic bar.
 */
const EpistemicLoupeBeat: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const { opacity } = useCrispEnvelope(frame, 210, 12, 12);

  const headS = spring({ frame: frame - 4, fps, config: SPRING_CRISP });
  const winS = spring({ frame: frame - 10, fps, config: SPRING_CRISP });

  const rotY = interpolate(frame, [0, 75, 195], [-9, -3.5, -1.5], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.out(Easing.cubic),
  });
  const rotX = interpolate(frame, [0, 75, 195], [5.5, 2.0, 1.0], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.out(Easing.cubic),
  });

  // Animated circular glassmorphic magnifying loupe gliding cleanly from center-left -> locking onto the right Audit Radar 0.98 Epistemic Leak card!
  const loupeEnter = spring({ frame: frame - 36, fps, config: SPRING_PUNCH });
  const loupeTrack = interpolate(frame, [44, 88], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.inOut(Easing.cubic),
  });

  // Viewport dimensions inside LightWindowFrame: width=1480, height=694 (730 - 36 titlebar)
  const WIN_W = 1480;
  const VIEW_H = 694;
  const LOUPE_D = 290;
  const MAG = 1.82;

  // Target focal coordinates inside the viewport (in pixels of the 1480x694 image)
  // Start near spotlighted sc_02/F08 nodes (x=540, y=310), glide right onto the red 0.98 Epistemic Leak card (x=1240, y=285)!
  const focusX = interpolate(loupeTrack, [0, 1], [520, 1245]);
  const focusY = interpolate(loupeTrack, [0, 1], [315, 286]);

  const timelineS = spring({ frame: frame - 82, fps, config: SPRING_PUNCH });

  return (
    <AbsoluteFill style={{ opacity }}>
      <GalleryStage tone="alabaster" />

      <div
        style={{
          position: 'absolute',
          top: 44,
          left: 110,
          right: 110,
          display: 'flex',
          alignItems: 'flex-end',
          justifyContent: 'space-between',
        }}
      >
        <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          <QuietEyebrow text="02 · 5 槽位时空与信息差雷达" opacity={headS} />
          <div style={{ fontFamily: FONTS.sans, fontSize: 48, fontWeight: 800, color: COLORS.ink }}>
            一眼锁定 <span style={{ color: COLORS.coral }}>信息差穿帮 (0.98)</span>，聚光直达问题卡片。
          </div>
        </div>
        <div style={{ fontFamily: FONTS.mono, fontSize: 16, color: COLORS.inkMuted, paddingBottom: 6 }}>
          Who · When · Where · What · Epistemic
        </div>
      </div>

      {/* 3D-Tilted Real Light-Theme Focus Spotlight + Live Circular Magnifying Loupe */}
      <div
        style={{
          position: 'absolute',
          left: 220,
          top: 176,
          opacity: winS,
          transform: `translateY(${interpolate(winS, [0, 1], [30, 0])}px)`,
        }}
      >
        <TiltStage3D rotateY={rotY} rotateX={rotX}>
          <LightWindowFrame
            title="Story Logic Studio — Focus Spotlight 聚光体检 · 《雪夜钟楼密室案》"
            width={WIN_W}
            height={730}
            sheenProgress={interpolate(frame, [16, 66], [0, 1], {
              extrapolateLeft: 'clamp',
              extrapolateRight: 'clamp',
            })}
          >
            <Img
              src={staticFile('light_focus_spotlight.png')}
              style={{ width: WIN_W, height: VIEW_H, objectFit: 'cover', objectPosition: 'center top' }}
            />

            {/* LIVE CIRCULAR GLASSMORPHIC MAGNIFYING LOUPE */}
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
                  boxShadow:
                    '0 22px 60px rgba(15,23,42,0.34), inset 0 0 0 2px rgba(255,255,255,0.75)',
                  transform: `scale(${interpolate(loupeEnter, [0, 1], [0.55, 1])})`,
                  opacity: loupeEnter,
                  backgroundColor: '#FFFFFF',
                }}
              >
                {/* Exact magnified interior synchronized with loupe coordinates */}
                <Img
                  src={staticFile('light_focus_spotlight.png')}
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
                {/* Crisp optical reticle crosshair */}
                <div
                  style={{
                    position: 'absolute',
                    inset: 0,
                    borderRadius: '50%',
                    boxShadow: 'inset 0 8px 24px rgba(255,255,255,0.45)',
                    pointerEvents: 'none',
                  }}
                />
              </div>
            )}
          </LightWindowFrame>
        </TiltStage3D>
      </div>

      {/* Compact 5-Slot Epistemic Proof Bar at bottom */}
      <div
        style={{
          position: 'absolute',
          bottom: 42,
          left: 220,
          right: 220,
          padding: '18px 30px',
          borderRadius: 18,
          backgroundColor: COLORS.surfaceWhite,
          border: `1.5px solid ${COLORS.coralBorder}`,
          boxShadow: COLORS.shadowSoft,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          opacity: timelineS,
          transform: `translateY(${interpolate(timelineS, [0, 1], [24, 0])}px)`,
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
          <span
            style={{
              padding: '5px 14px',
              borderRadius: 999,
              backgroundColor: COLORS.coralTint,
              color: COLORS.coral,
              fontFamily: FONTS.mono,
              fontSize: 15,
              fontWeight: 800,
            }}
          >
            EPISTEMIC_LEAK · 0.98
          </span>
          <span style={{ fontFamily: FONTS.sans, fontSize: 21, fontWeight: 700, color: COLORS.ink }}>
            第 2 场 requires(钟楼蓝图) &nbsp;&lt;&nbsp; 第 4 场 learns(钟楼蓝图)
          </span>
        </div>
        <span style={{ fontFamily: FONTS.sans, fontSize: 19, color: COLORS.inkSecondary }}>
          自动生成 2 条免 API 参考修复方案，一键闭环
        </span>
      </div>
    </AbsoluteFill>
  );
};

/**
 * Beat 3B (33–39s, 180 frames): Swanson ABC Gold Bridge Shooting Across Chapters + Sieve 2 Routing.
 */
const SwansonBridgeBeat: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const { opacity } = useCrispEnvelope(frame, 180, 12, 12);

  const headS = spring({ frame: frame - 4, fps, config: SPRING_CRISP });
  const cardsS = spring({ frame: frame - 16, fps, config: SPRING_PUNCH });

  // Radiant burnished-amber comet shooting along quadratic Bezier from Ch.03 (x=370) -> Anchor B (x=960) -> Ch.19 (x=1550)
  const cometP = interpolate(frame, [32, 92], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.inOut(Easing.cubic),
  });
  const anchorS = spring({ frame: frame - 58, fps, config: SPRING_PUNCH });
  const tagsS = spring({ frame: frame - 96, fps, config: SPRING_PUNCH });

  // Quadratic Bezier point helper: P0=(440, 480), P1=(960, 275), P2=(1480, 480)
  const qx = (t: number) => (1 - t) * (1 - t) * 440 + 2 * (1 - t) * t * 960 + t * t * 1480;
  const qy = (t: number) => (1 - t) * (1 - t) * 480 + 2 * (1 - t) * t * 275 + t * t * 480;

  return (
    <AbsoluteFill style={{ opacity }}>
      <GalleryStage tone="gallery" showPaperDots />

      <div
        style={{
          position: 'absolute',
          top: 66,
          left: 0,
          right: 0,
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          gap: 12,
        }}
      >
        <QuietEyebrow text="02 · 第二道筛 × SWANSON ABC 伏笔金线" accent={COLORS.amber} opacity={headS} />
        <div style={{ fontFamily: FONTS.sans, fontSize: 54, fontWeight: 800, color: COLORS.ink, opacity: headS }}>
          倒排索引跨场次扫描，自动点亮 <span style={{ color: COLORS.amber }}>隐藏伏笔金线</span>。
        </div>
      </div>

      {/* Chapter Timeline Rail + Animated Gold Bezier Bridge */}
      <svg width={1920} height={1080} style={{ position: 'absolute', inset: 0, pointerEvents: 'none' }}>
        {/* Horizontal chapter rail */}
        <line x1={220} y1={590} x2={1700} y2={590} stroke="#CBD5E1" strokeWidth={2} strokeDasharray="6 6" />
        {[
          { x: 380, label: 'Ch.03' },
          { x: 670, label: 'Ch.08' },
          { x: 960, label: 'Ch.13' },
          { x: 1250, label: 'Ch.16' },
          { x: 1540, label: 'Ch.19' },
        ].map((ch, idx) => (
          <g key={idx}>
            <circle cx={ch.x} cy={590} r={6} fill={idx === 0 || idx === 4 ? COLORS.amber : '#94A3B8'} />
            <text
              x={ch.x}
              y={624}
              textAnchor="middle"
              fill={COLORS.inkMuted}
              fontFamily={FONTS.mono}
              fontSize={16}
              fontWeight={700}
            >
              {ch.label}
            </text>
          </g>
        ))}

        {/* Shooting Burnished-Amber Bridge Curve */}
        <path
          d="M 440 480 Q 960 275, 1480 480"
          fill="none"
          stroke={COLORS.amber}
          strokeWidth={4}
          strokeDasharray="1160"
          strokeDashoffset={1160 * (1 - cometP)}
          strokeLinecap="round"
        />
        {/* Trailing luminous sparks */}
        {cometP > 0.02 && cometP < 0.99 && (
          <g>
            {[0, 0.03, 0.06].map((lag, idx) => {
              const t = Math.max(0, cometP - lag);
              return (
                <circle
                  key={idx}
                  cx={qx(t)}
                  cy={qy(t)}
                  r={10 - idx * 2.8}
                  fill={COLORS.amber}
                  opacity={1 - idx * 0.3}
                />
              );
            })}
          </g>
        )}
      </svg>

      {/* Left Node (Ch.03 Foreshadow) */}
      <div
        style={{
          position: 'absolute',
          left: 140,
          top: 388,
          width: 460,
          padding: '28px 32px',
          borderRadius: 22,
          backgroundColor: COLORS.surfaceWhite,
          border: `2px solid ${COLORS.amber}`,
          boxShadow: COLORS.shadowSoft,
          opacity: cardsS,
          transform: `translateY(${interpolate(cardsS, [0, 1], [24, 0])}px)`,
        }}
      >
        <div style={{ fontFamily: FONTS.mono, fontSize: 14, fontWeight: 700, color: COLORS.amber }}>
          A · FORESHADOW (第 3 章)
        </div>
        <div style={{ fontFamily: FONTS.sans, fontSize: 30, fontWeight: 800, color: COLORS.ink, marginTop: 8 }}>
          刻字「1998」古董怀表
        </div>
        <div style={{ fontFamily: FONTS.sans, fontSize: 18, color: COLORS.inkSecondary, marginTop: 8 }}>
          早期伏笔节点，此前未与结局建立因果连边
        </div>
      </div>

      {/* Shared Anchor B Pill at apex */}
      <div
        style={{
          position: 'absolute',
          left: '50%',
          top: 318,
          transform: `translateX(-50%) scale(${interpolate(anchorS, [0, 1], [0.8, 1])})`,
          padding: '12px 26px',
          borderRadius: 999,
          backgroundColor: COLORS.amberTint,
          border: `1.5px solid ${COLORS.amber}`,
          boxShadow: COLORS.shadowSoft,
          fontFamily: FONTS.mono,
          fontSize: 18,
          fontWeight: 800,
          color: COLORS.amber,
          opacity: anchorS,
        }}
      >
        共享锚点 B：「1998」×「钟楼」
      </div>

      {/* Right Node (Ch.19 Archive) */}
      <div
        style={{
          position: 'absolute',
          right: 140,
          top: 388,
          width: 460,
          padding: '28px 32px',
          borderRadius: 22,
          backgroundColor: COLORS.surfaceWhite,
          border: `2px solid ${COLORS.accent}`,
          boxShadow: COLORS.shadowSoft,
          opacity: cardsS,
          transform: `translateY(${interpolate(cardsS, [0, 1], [24, 0])}px)`,
        }}
      >
        <div style={{ fontFamily: FONTS.mono, fontSize: 14, fontWeight: 700, color: COLORS.accent }}>
          C · FACT (第 19 章)
        </div>
        <div style={{ fontFamily: FONTS.sans, fontSize: 30, fontWeight: 800, color: COLORS.ink, marginTop: 8 }}>
          钟楼 1998 翻修旧档案
        </div>
        <div style={{ fontFamily: FONTS.sans, fontSize: 18, color: COLORS.inkSecondary, marginTop: 8 }}>
          一键采纳金线 → 立即形成完整伏笔回收闭环
        </div>
      </div>

      {/* Sieve 2 3-Way Smart Routing Row */}
      <div
        style={{
          position: 'absolute',
          bottom: 92,
          left: 160,
          right: 160,
          display: 'grid',
          gridTemplateColumns: 'repeat(3, 1fr)',
          gap: 24,
          opacity: tagsS,
          transform: `translateY(${interpolate(tagsS, [0, 1], [24, 0])}px)`,
        }}
      >
        {[
          { tag: 'UNPAID_FORESHADOW', title: '漏收伏笔精准告警', desc: '并集溯源可达性检验，不漏任何契诃夫之枪', color: COLORS.coral },
          { tag: 'red_herring · 豁免', title: '保护刻意红鲱鱼', desc: '推理烟雾弹自动分流，绝不误伤悬疑误导', color: COLORS.accent },
          { tag: 'cold_backup · 豁免', title: '保留长篇冷备份', desc: '百万字网文远期暗线妥善存档，随时盘活', color: COLORS.emerald },
        ].map((item, idx) => (
          <div
            key={idx}
            style={{
              padding: '24px 28px',
              borderRadius: 20,
              backgroundColor: COLORS.surfaceWhite,
              border: `1px solid ${COLORS.borderHairline}`,
              boxShadow: COLORS.shadowSoft,
              display: 'flex',
              flexDirection: 'column',
              gap: 8,
            }}
          >
            <span style={{ fontFamily: FONTS.mono, fontSize: 13, fontWeight: 800, color: item.color }}>
              {item.tag}
            </span>
            <span style={{ fontFamily: FONTS.sans, fontSize: 24, fontWeight: 800, color: COLORS.ink }}>
              {item.title}
            </span>
            <span style={{ fontFamily: FONTS.sans, fontSize: 17, color: COLORS.inkSecondary }}>
              {item.desc}
            </span>
          </div>
        ))}
      </div>
    </AbsoluteFill>
  );
};

/**
 * Beat 3C (39–44s, 150 frames): Live Animated FactorGraph Leave-One-Out ΔlogOdds Chart + VOC Max-Heap!
 */
const FactorGraphBeat: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const { opacity } = useCrispEnvelope(frame, 150, 12, 12);

  const headS = spring({ frame: frame - 4, fps, config: SPRING_CRISP });

  const bars = [
    { id: 'K22', name: '走廊监控时间戳（真凶铁证）', val: 2.36, pct: 94, status: '核心决定性线索', color: COLORS.accent, delay: 16 },
    { id: 'F08', name: '地下机房钟楼蓝图', val: 1.94, pct: 78, status: '强支撑证据', color: COLORS.emerald, delay: 28 },
    { id: 'F03', name: '壁炉铜栓新划痕', val: 1.12, pct: 46, status: '有效佐证', color: COLORS.inkSecondary, delay: 40 },
    { id: 'RH01', name: '窗外折断松枝（d-分离条件独立）', val: 0.00, pct: 3, status: '冗余伪线索自动识别', color: COLORS.coral, delay: 52 },
  ];

  const heapS = spring({ frame: frame - 58, fps, config: SPRING_PUNCH });

  return (
    <AbsoluteFill style={{ opacity }}>
      <GalleryStage tone="alabaster" />

      <div
        style={{
          position: 'absolute',
          top: 62,
          left: 110,
          right: 110,
          display: 'flex',
          alignItems: 'flex-end',
          justifyContent: 'space-between',
        }}
      >
        <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          <QuietEyebrow text="02 · 第三道筛 × 因子图留一法灵敏度" opacity={headS} />
          <div style={{ fontFamily: FONTS.sans, fontSize: 50, fontWeight: 800, color: COLORS.ink }}>
            精确量化每条线索含金量，揪出 <span style={{ color: COLORS.coral }}>0 贡献伪线索</span>。
          </div>
        </div>
        <div style={{ fontFamily: FONTS.mono, fontSize: 15, color: COLORS.inkMuted, paddingBottom: 6 }}>
          Poole (1993) · FactorGraph LOO ΔlogOdds · VOC Max-Heap
        </div>
      </div>

      {/* Left: Animated FactorGraph ΔlogOdds Horizontal Bar Chart */}
      <div
        style={{
          position: 'absolute',
          left: 110,
          top: 244,
          width: 1060,
          padding: '38px 42px',
          borderRadius: 26,
          backgroundColor: COLORS.surfaceWhite,
          border: `1px solid ${COLORS.borderHairline}`,
          boxShadow: COLORS.shadowWindow,
          display: 'flex',
          flexDirection: 'column',
          gap: 30,
        }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <span style={{ fontFamily: FONTS.sans, fontSize: 26, fontWeight: 800, color: COLORS.ink }}>
            FactorGraph 留一法灵敏度检验（|ΔlogOdds|）
          </span>
          <span
            style={{
              fontFamily: FONTS.mono,
              fontSize: 15,
              fontWeight: 700,
              color: COLORS.emerald,
              backgroundColor: COLORS.emeraldTint,
              padding: '6px 14px',
              borderRadius: 999,
            }}
          >
            P(真凶=沈砚 | 证据) = 97.9%
          </span>
        </div>

        {bars.map((b, idx) => {
          const prog = interpolate(frame, [b.delay, b.delay + 32], [0, 1], {
            extrapolateLeft: 'clamp',
            extrapolateRight: 'clamp',
            easing: Easing.out(Easing.cubic),
          });
          const shownVal = (b.val * prog).toFixed(2);
          const isZero = b.val === 0;

          return (
            <div key={idx} style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                  <span
                    style={{
                      fontFamily: FONTS.mono,
                      fontSize: 14,
                      fontWeight: 800,
                      color: b.color,
                      backgroundColor: isZero ? COLORS.coralTint : COLORS.surfaceSubtle,
                      padding: '3px 10px',
                      borderRadius: 6,
                    }}
                  >
                    {b.id}
                  </span>
                  <span style={{ fontFamily: FONTS.sans, fontSize: 22, fontWeight: 700, color: COLORS.ink }}>
                    {b.name}
                  </span>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
                  <span
                    style={{
                      fontFamily: FONTS.sans,
                      fontSize: 16,
                      fontWeight: 700,
                      color: b.color,
                      backgroundColor: isZero ? COLORS.coralTint : 'transparent',
                      padding: isZero ? '4px 12px' : 0,
                      borderRadius: 999,
                    }}
                  >
                    {b.status}
                  </span>
                  <span
                    style={{
                      fontFamily: FONTS.mono,
                      fontSize: 22,
                      fontWeight: 800,
                      color: b.color,
                      minWidth: 82,
                      textAlign: 'right',
                    }}
                  >
                    {isZero ? '0.00' : `+${shownVal}`}
                  </span>
                </div>
              </div>
              <div
                style={{
                  width: '100%',
                  height: 18,
                  borderRadius: 99,
                  backgroundColor: COLORS.surfaceSubtle,
                  overflow: 'hidden',
                }}
              >
                <div
                  style={{
                    width: `${Math.max(isZero ? 2 : 0, b.pct * prog)}%`,
                    height: '100%',
                    borderRadius: 99,
                    backgroundColor: b.color,
                  }}
                />
              </div>
            </div>
          );
        })}
      </div>

      {/* Right: VOC Max-Heap Top-K Focus Queue Card */}
      <div
        style={{
          position: 'absolute',
          right: 110,
          top: 244,
          width: 600,
          height: 604,
          padding: '38px 36px',
          borderRadius: 26,
          backgroundColor: COLORS.charcoalBg,
          border: `1px solid ${COLORS.charcoalBorder}`,
          boxShadow: COLORS.shadowElevated,
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
          opacity: heapS,
          transform: `translateX(${interpolate(heapS, [0, 1], [40, 0])}px)`,
        }}
      >
        <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          <span style={{ fontFamily: FONTS.mono, fontSize: 14, fontWeight: 700, color: COLORS.accentLight }}>
            VOC MAX-HEAP · 资源理性调度
          </span>
          <span style={{ fontFamily: FONTS.sans, fontSize: 32, fontWeight: 800, color: COLORS.charcoalText }}>
            每轮仅推 Top 1–3 焦点
          </span>
          <span style={{ fontFamily: FONTS.sans, fontSize: 18, color: COLORS.charcoalMuted, lineHeight: 1.5 }}>
            14 类告警按危害度从 0.98 → 0.45 入堆，彻底告别 AI 一次甩 30 条建议的认知过载。
          </span>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          {[
            { score: '0.98', label: '信息差穿帮 · 林深提前知晓暗门', color: '#F87171' },
            { score: '0.80', label: '机械降神预警 · 加密 U 盘缺铺垫', color: '#FBBF24' },
            { score: '0.58', label: '冗余伪线索 · RH01 贡献为 0.00', color: '#60A5FA' },
          ].map((row, i) => (
            <div
              key={i}
              style={{
                padding: '18px 20px',
                borderRadius: 16,
                backgroundColor: COLORS.charcoalSurface,
                border: `1px solid ${COLORS.charcoalBorder}`,
                display: 'flex',
                alignItems: 'center',
                gap: 16,
              }}
            >
              <span
                style={{
                  fontFamily: FONTS.mono,
                  fontSize: 20,
                  fontWeight: 800,
                  color: row.color,
                  minWidth: 54,
                }}
              >
                {row.score}
              </span>
              <span style={{ fontFamily: FONTS.sans, fontSize: 19, fontWeight: 600, color: COLORS.charcoalText }}>
                {row.label}
              </span>
            </div>
          ))}
        </div>

        <div style={{ fontFamily: FONTS.mono, fontSize: 14, color: COLORS.charcoalMuted }}>
          Russell &amp; Wefald (1991) · Value of Computation
        </div>
      </div>
    </AbsoluteFill>
  );
};

/**
 * Act 3 (26–44s, 540 frames): Deep Audit VFX Trilogy (3A Loupe -> 3B Swanson -> 3C FactorGraph)
 */
export const Act3DeepAudit: React.FC = () => {
  return (
    <AbsoluteFill>
      <Sequence from={0} durationInFrames={210} name="Act3A_3DLoupe_Epistemic">
        <EpistemicLoupeBeat />
      </Sequence>
      <Sequence from={210} durationInFrames={180} name="Act3B_Swanson_GoldBridge">
        <SwansonBridgeBeat />
      </Sequence>
      <Sequence from={390} durationInFrames={150} name="Act3C_FactorGraph_VOCHeap">
        <FactorGraphBeat />
      </Sequence>
    </AbsoluteFill>
  );
};
