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
  MinimalLogo,
  QuietEyebrow,
  useCrispEnvelope,
} from '../components/MinimalChrome';

const MCP_PLATFORMS = [
  { name: 'Antigravity', sub: 'mcp_config.json', x: 250, y: 310, side: 'left', delay: 24 },
  { name: 'Claude Code', sub: 'claude mcp add', x: 200, y: 545, side: 'left', delay: 32 },
  { name: 'Claude Desktop', sub: 'Stdio Native', x: 250, y: 780, side: 'left', delay: 40 },
  { name: 'Cursor', sub: '.cursor/mcp.json', x: 1670, y: 310, side: 'right', delay: 48 },
  { name: 'Codex', sub: 'MCP + Skill', x: 1720, y: 545, side: 'right', delay: 56 },
  { name: 'OpenClaw', sub: 'Open Agent Platform', x: 1670, y: 780, side: 'right', delay: 64 },
];

/**
 * Beat 6A (72–78s, 180 frames): Animated Standard MCP Ecosystem Hub
 * radiating crisp cobalt signal pulses outward to 6 flagship AI Agent platforms!
 */
const McpHubBeat: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const { opacity } = useCrispEnvelope(frame, 180, 12, 12);

  const headS = spring({ frame: frame - 4, fps, config: SPRING_CRISP });
  const hubS = spring({ frame: frame - 10, fps, config: SPRING_PUNCH });

  const hubX = 960;
  const hubY = 550;

  return (
    <AbsoluteFill style={{ opacity }}>
      <GalleryStage tone="alabaster" showPaperDots />

      <div
        style={{
          position: 'absolute',
          top: 56,
          left: 0,
          right: 0,
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          gap: 12,
        }}
      >
        <QuietEyebrow text="05 · 标准 MCP SERVER · 全平台无缝接入" opacity={headS} />
        <div style={{ fontFamily: FONTS.sans, fontSize: 52, fontWeight: 800, color: COLORS.ink, opacity: headS }}>
          零依赖 stdio 协议，一行接入 <span style={{ color: COLORS.accent }}>所有主流 Agent 平台</span>。
        </div>
      </div>

      {/* Animated SVG Bezier Spokes & Radiating Cobalt Signal Orbs */}
      <svg width={1920} height={1080} style={{ position: 'absolute', inset: 0, pointerEvents: 'none' }}>
        {MCP_PLATFORMS.map((p, i) => {
          const sx = p.side === 'left' ? hubX - 200 : hubX + 200;
          const sy = hubY;
          const ex = p.side === 'left' ? p.x + 150 : p.x - 150;
          const ey = p.y;
          const mx = (sx + ex) / 2;
          const d = `M ${sx} ${sy} C ${mx} ${sy}, ${mx} ${ey}, ${ex} ${ey}`;
          const drawP = interpolate(frame, [p.delay - 10, p.delay + 16], [0, 1], {
            extrapolateLeft: 'clamp',
            extrapolateRight: 'clamp',
            easing: Easing.out(Easing.cubic),
          });
          // Looping traveling pulse orb radiating outward from MCP Hub -> Platform
          const pulseT = ((frame - p.delay + 60) % 44) / 44;
          const t = Math.max(0, Math.min(1, pulseT));
          // Cubic Bezier evaluation for P0=(sx,sy), P1=(mx,sy), P2=(mx,ey), P3=(ex,ey)
          const inv = 1 - t;
          const px = inv * inv * inv * sx + 3 * inv * inv * t * mx + 3 * inv * t * t * mx + t * t * t * ex;
          const py = inv * inv * inv * sy + 3 * inv * inv * t * sy + 3 * inv * t * t * ey + t * t * t * ey;

          return (
            <g key={i}>
              <path
                d={d}
                fill="none"
                stroke={COLORS.accent}
                strokeWidth={2.8}
                strokeDasharray="620"
                strokeDashoffset={620 * (1 - drawP)}
                opacity={0.72}
              />
              {drawP > 0.9 && <circle cx={px} cy={py} r={6} fill={COLORS.accent} />}
            </g>
          );
        })}
      </svg>

      {/* Centered Titanium MCP Server Hub */}
      <div
        style={{
          position: 'absolute',
          left: hubX - 200,
          top: hubY - 135,
          width: 400,
          height: 270,
          borderRadius: 28,
          backgroundColor: COLORS.charcoalBg,
          border: `2px solid ${COLORS.accent}`,
          boxShadow: COLORS.shadowElevated,
          padding: '30px 32px',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'space-between',
          opacity: hubS,
          transform: `scale(${interpolate(hubS, [0, 1], [0.85, 1])})`,
        }}
      >
        <MinimalLogo size={64} dark />
        <div style={{ textAlign: 'center' }}>
          <div style={{ fontFamily: FONTS.sans, fontSize: 28, fontWeight: 800, color: COLORS.charcoalText }}>
            Story Logic MCP
          </div>
          <div style={{ fontFamily: FONTS.mono, fontSize: 15, color: COLORS.accentLight, marginTop: 6 }}>
            12 Tools · Resources · Prompts
          </div>
        </div>
        <div
          style={{
            padding: '6px 16px',
            borderRadius: 999,
            backgroundColor: COLORS.charcoalSurface,
            border: `1px solid ${COLORS.charcoalBorder}`,
            fontFamily: FONTS.mono,
            fontSize: 13,
            color: COLORS.charcoalMuted,
          }}
        >
          100% Python stdlib · stdio JSON-RPC 2.0
        </div>
      </div>

      {/* 6 Connected Agent Platform Cards */}
      {MCP_PLATFORMS.map((p, i) => {
        const s = spring({ frame: frame - p.delay, fps, config: SPRING_PUNCH });
        return (
          <div
            key={i}
            style={{
              position: 'absolute',
              left: p.x - 150,
              top: p.y - 54,
              width: 300,
              height: 108,
              borderRadius: 20,
              backgroundColor: COLORS.surfaceWhite,
              border: `1.5px solid ${COLORS.borderHairline}`,
              boxShadow: COLORS.shadowSoft,
              padding: '20px 26px',
              display: 'flex',
              flexDirection: 'column',
              justifyContent: 'center',
              gap: 6,
              opacity: s,
              transform: `scale(${interpolate(s, [0, 1], [0.88, 1])})`,
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <span style={{ width: 9, height: 9, borderRadius: '50%', backgroundColor: COLORS.emerald }} />
              <span style={{ fontFamily: FONTS.sans, fontSize: 24, fontWeight: 800, color: COLORS.ink }}>
                {p.name}
              </span>
            </div>
            <span style={{ fontFamily: FONTS.mono, fontSize: 14, color: COLORS.inkMuted, paddingLeft: 19 }}>
              {p.sub}
            </span>
          </div>
        );
      })}
    </AbsoluteFill>
  );
};

/**
 * Beat 6B (78–82s, 120 frames): Show-Stopping Apple Diagonal Split-Wipe (Gallery Light ↔ Obsidian Dark!)
 */
const DiagonalThemeWipeBeat: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const { opacity } = useCrispEnvelope(frame, 120, 10, 12);

  const headS = spring({ frame: frame - 2, fps, config: SPRING_PUNCH });

  // Diagonal wipe sweep: starts at -15% (pure Light), sweeps dramatically across to 78%, then eases gracefully back to 52% split!
  const wipePct = interpolate(frame, [14, 62, 104], [-18, 82, 52], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.inOut(Easing.cubic),
  });
  const slant = 12; // 12% crisp diagonal slant
  const topX = Math.max(0, Math.min(100, wipePct + slant));
  const botX = Math.max(0, Math.min(100, wipePct - slant));

  // Pixel coords of the diagonal gleaming divider line inside the 1540x744 viewport
  const WIN_W = 1540;
  const VIEW_H = 744;
  const lineX1 = ((wipePct + slant) / 100) * WIN_W;
  const lineX2 = ((wipePct - slant) / 100) * WIN_W;

  return (
    <AbsoluteFill style={{ opacity }}>
      <GalleryStage tone="gallery" />

      <div
        style={{
          position: 'absolute',
          top: 44,
          left: 190,
          right: 190,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          opacity: headS,
        }}
      >
        <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          <QuietEyebrow text="05 · 明暗双主题工作台" />
          <div style={{ fontFamily: FONTS.sans, fontSize: 48, fontWeight: 800, color: COLORS.ink }}>
            Gallery Light <span style={{ color: COLORS.accent }}>⇄</span> Obsidian Dark，一键无缝切换。
          </div>
        </div>
        <div
          style={{
            padding: '10px 22px',
            borderRadius: 999,
            backgroundColor: COLORS.surfaceWhite,
            border: `1px solid ${COLORS.borderMedium}`,
            boxShadow: COLORS.shadowSoft,
            fontFamily: FONTS.sans,
            fontSize: 18,
            fontWeight: 700,
            color: COLORS.ink,
          }}
        >
          零闪烁持久化 · 画布与连线实时重绘
        </div>
      </div>

      {/* Main Split-Wipe Real WebUI Window */}
      <div style={{ position: 'absolute', left: 190, top: 186 }}>
        <LightWindowFrame
          title="Story Logic Studio v2.0 — Gallery Light ↔ Obsidian Dark Split Preview"
          width={WIN_W}
          height={VIEW_H + 36}
        >
          {/* Base Layer: Crisp Gallery Light Theme */}
          <Img
            src={staticFile('light_3pane_write.png')}
            style={{
              position: 'absolute',
              inset: 0,
              width: '100%',
              height: '100%',
              objectFit: 'cover',
              objectPosition: 'center top',
            }}
          />

          {/* Clipped Overlay Layer: Obsidian Dark Theme revealed by diagonal polygon! */}
          <div
            style={{
              position: 'absolute',
              inset: 0,
              clipPath: `polygon(0% 0%, ${topX}% 0%, ${botX}% 100%, 0% 100%)`,
              WebkitClipPath: `polygon(0% 0%, ${topX}% 0%, ${botX}% 100%, 0% 100%)`,
            }}
          >
            <Img
              src={staticFile('dark_3pane_write.png')}
              style={{
                width: '100%',
                height: '100%',
                objectFit: 'cover',
                objectPosition: 'center top',
              }}
            />
          </div>

          {/* Razor-Sharp Luminous Diagonal Divider Blade */}
          <svg
            width={WIN_W}
            height={VIEW_H}
            style={{ position: 'absolute', inset: 0, pointerEvents: 'none' }}
          >
            <line
              x1={lineX1}
              y1={0}
              x2={lineX2}
              y2={VIEW_H}
              stroke={COLORS.accent}
              strokeWidth={10}
              opacity={0.35}
            />
            <line
              x1={lineX1}
              y1={0}
              x2={lineX2}
              y2={VIEW_H}
              stroke="#FFFFFF"
              strokeWidth={3.5}
            />
          </svg>

          {/* Left Dark Badge / Right Light Badge */}
          {wipePct > 24 && (
            <div
              style={{
                position: 'absolute',
                left: 26,
                bottom: 24,
                padding: '10px 20px',
                borderRadius: 999,
                backgroundColor: 'rgba(13, 15, 20, 0.90)',
                border: '1px solid rgba(255,255,255,0.22)',
                fontFamily: FONTS.sans,
                fontSize: 18,
                fontWeight: 700,
                color: '#F5F5F7',
              }}
            >
              🌙 Obsidian Dark · 沉浸深色
            </div>
          )}
          {wipePct < 78 && (
            <div
              style={{
                position: 'absolute',
                right: 26,
                bottom: 24,
                padding: '10px 20px',
                borderRadius: 999,
                backgroundColor: 'rgba(255, 255, 255, 0.94)',
                border: `1px solid ${COLORS.borderMedium}`,
                boxShadow: COLORS.shadowSoft,
                fontFamily: FONTS.sans,
                fontSize: 18,
                fontWeight: 700,
                color: COLORS.ink,
              }}
            >
              ☀️ Gallery Light · 纸感明色
            </div>
          )}
        </LightWindowFrame>
      </div>
    </AbsoluteFill>
  );
};

/**
 * Beat 6C (82–86s, 120 frames): Clean Alabaster Apple Finale Lockup.
 */
const FinaleLockupBeat: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const { opacity } = useCrispEnvelope(frame, 120, 12, 0);

  const logoS = spring({ frame: frame - 8, fps, config: SPRING_PUNCH });
  const titleS = spring({ frame: frame - 16, fps, config: SPRING_PUNCH });
  const subS = spring({ frame: frame - 28, fps, config: SPRING_CRISP });
  const pillsS = spring({ frame: frame - 40, fps, config: SPRING_CRISP });

  const ringR = interpolate(frame, [6, 76], [60, 560], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.out(Easing.cubic),
  });
  const ringOp = interpolate(frame, [6, 22, 76], [0, 0.28, 0], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

  return (
    <AbsoluteFill style={{ opacity }}>
      <GalleryStage tone="alabaster" />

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
              border: `2px solid ${COLORS.accent}`,
              opacity: ringOp,
              pointerEvents: 'none',
            }}
          />
        )}

        <div style={{ opacity: logoS, transform: `scale(${interpolate(logoS, [0, 1], [0.76, 1])})` }}>
          <MinimalLogo size={96} />
        </div>

        <div
          style={{
            display: 'flex',
            alignItems: 'baseline',
            gap: 18,
            opacity: titleS,
            transform: `translateY(${interpolate(titleS, [0, 1], [24, 0])}px)`,
          }}
        >
          <span
            style={{
              fontFamily: FONTS.sans,
              fontSize: 98,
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
            fontSize: 44,
            fontWeight: 700,
            color: COLORS.inkSecondary,
            opacity: subS,
            transform: `translateY(${interpolate(subS, [0, 1], [18, 0])}px)`,
          }}
        >
          让故事逻辑，像 <span style={{ color: COLORS.accent }}>代码一样可验证</span>。
        </div>

        {/* Ecosystem 4-Badge Row */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 14,
            marginTop: 8,
            opacity: pillsS,
            transform: `translateY(${interpolate(pillsS, [0, 1], [14, 0])}px)`,
          }}
        >
          {['GitHub Open Source', 'MCP Ready (12 Tools)', 'Light & Dark WebUI', 'Cross-Platform Skill'].map(
            (badge, i) => (
              <span
                key={i}
                style={{
                  padding: '10px 22px',
                  borderRadius: 999,
                  backgroundColor: COLORS.surfaceWhite,
                  border: `1px solid ${COLORS.borderMedium}`,
                  boxShadow: COLORS.shadowSoft,
                  fontFamily: FONTS.mono,
                  fontSize: 16,
                  fontWeight: 700,
                  color: i === 1 ? COLORS.accent : COLORS.ink,
                }}
              >
                {badge}
              </span>
            )
          )}
        </div>

        {/* One-line launch command */}
        <div
          style={{
            marginTop: 14,
            padding: '16px 34px',
            borderRadius: 999,
            backgroundColor: COLORS.charcoalBg,
            fontFamily: FONTS.mono,
            fontSize: 20,
            color: COLORS.charcoalText,
            opacity: pillsS,
          }}
        >
          <span style={{ color: COLORS.accentLight, fontWeight: 700 }}>$ </span>
          uv run python webui/server.py --port 8765 --open
        </div>
      </AbsoluteFill>
    </AbsoluteFill>
  );
};

/**
 * Act 6 (72–86s, 420 frames): MCP Hub (6A) -> Light↔Dark Diagonal Split-Wipe (6B) -> Finale (6C)
 */
export const Act6McpWipeFinale: React.FC = () => (
  <AbsoluteFill>
    <Sequence from={0} durationInFrames={180} name="Act6A_MCP_Ecosystem_Hub">
      <McpHubBeat />
    </Sequence>
    <Sequence from={180} durationInFrames={120} name="Act6B_Diagonal_Theme_Wipe">
      <DiagonalThemeWipeBeat />
    </Sequence>
    <Sequence from={300} durationInFrames={120} name="Act6C_Finale_Lockup">
      <FinaleLockupBeat />
    </Sequence>
  </AbsoluteFill>
);
