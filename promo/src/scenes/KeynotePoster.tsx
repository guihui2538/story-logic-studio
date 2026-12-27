import React from 'react';
import { AbsoluteFill, Img, staticFile } from 'remotion';
import { COLORS, FONTS } from '../theme';
import { GalleryStage, LightWindowFrame, MinimalLogo, QuietEyebrow } from '../components/MinimalChrome';
import { FontStyles } from '../styles/fonts';

/**
 * 1920x1080 Minimalist Apple Editorial Hero Poster for Keynote 3.0 & GitHub Release
 * Showcases crisp Gallery Light + diagonal peek of Obsidian Dark + MCP Ready + 98.2% Token stat.
 */
export const KeynotePoster: React.FC = () => {
  return (
    <AbsoluteFill>
      <FontStyles />
      <GalleryStage tone="alabaster" />

      {/* Left Column: Crisp Editorial Lockup */}
      <div
        style={{
          position: 'absolute',
          left: 96,
          top: 0,
          bottom: 0,
          width: 684,
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'center',
          gap: 26,
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 18 }}>
          <MinimalLogo size={68} />
          <QuietEyebrow text="STORY LOGIC STUDIO · v2.0" />
        </div>

        <div
          style={{
            fontFamily: FONTS.sans,
            fontSize: 76,
            fontWeight: 800,
            lineHeight: 1.08,
            letterSpacing: '-0.03em',
            color: COLORS.ink,
          }}
        >
          让故事逻辑，像
          <br />
          <span style={{ color: COLORS.accent }}>代码一样可验证。</span>
        </div>

        <div
          style={{
            fontFamily: FONTS.sans,
            fontSize: 23,
            color: COLORS.inkSecondary,
            lineHeight: 1.65,
          }}
        >
          融合双极论证不动点、因子图留一法与成组检验、拆书提模版再创作与零依赖标准 MCP Server——把「AI 不脑补」做成硬工程机制。
        </div>

        {/* Four Ultra-Clean Minimalist Hairline Pills */}
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 12, marginTop: 4 }}>
          {[
            '标准 MCP Server · 12 Tools',
            '以图代文 · 最高省 98.2% Token',
            '明暗双主题 ComfyUI 画布',
            '100% Python 零依赖离线',
          ].map((label, idx) => (
            <div
              key={idx}
              style={{
                padding: '10px 18px',
                borderRadius: 999,
                backgroundColor: COLORS.surfaceWhite,
                border: `1px solid ${idx === 0 ? COLORS.accentBorder : COLORS.borderHairline}`,
                boxShadow: COLORS.shadowSoft,
                fontFamily: FONTS.sans,
                fontSize: 16,
                fontWeight: 700,
                color: idx === 0 ? COLORS.accent : COLORS.ink,
              }}
            >
              {label}
            </div>
          ))}
        </div>

        {/* Clean Monospace Launch Pill */}
        <div
          style={{
            marginTop: 10,
            alignSelf: 'flex-start',
            padding: '14px 24px',
            borderRadius: 14,
            backgroundColor: COLORS.charcoalBg,
            boxShadow: COLORS.shadowSoft,
            fontFamily: FONTS.mono,
            fontSize: 17,
            color: COLORS.charcoalText,
          }}
        >
          <span style={{ color: COLORS.accentLight, fontWeight: 700 }}>$ </span>
          uv run python webui/server.py --port 8765 --open
        </div>
      </div>

      {/* Right Column: Elevated Dual-Theme Split-Wipe Showcase */}
      <div
        style={{
          position: 'absolute',
          left: 822,
          top: 148,
        }}
      >
        <LightWindowFrame
          title="Story Logic Studio v2.0 — Gallery Light ↔ Obsidian Dark · 逻辑体检"
          width={1018}
          height={684}
        >
          {/* Base: Gallery Light Focus Spotlight */}
          <Img
            src={staticFile('light_focus_spotlight.png')}
            style={{
              position: 'absolute',
              inset: 0,
              width: '100%',
              height: '100%',
              objectFit: 'cover',
              objectPosition: 'center top',
            }}
          />
          {/* Crisp subtle diagonal corner peek of Obsidian Dark 3-Pane */}
          <div
            style={{
              position: 'absolute',
              inset: 0,
              clipPath: 'polygon(0% 0%, 34% 0%, 16% 100%, 0% 100%)',
              WebkitClipPath: 'polygon(0% 0%, 34% 0%, 16% 100%, 0% 100%)',
            }}
          >
            <Img
              src={staticFile('dark_3pane_write.png')}
              style={{
                width: '100%',
                height: '100%',
                objectFit: 'cover',
                objectPosition: 'left top',
              }}
            />
          </div>
          {/* Crisp white/cobalt hairline diagonal blade */}
          <svg width={1018} height={648} style={{ position: 'absolute', inset: 0, pointerEvents: 'none' }}>
            <line x1={346} y1={0} x2={163} y2={648} stroke={COLORS.accent} strokeWidth={6} opacity={0.35} />
            <line x1={346} y1={0} x2={163} y2={648} stroke="#FFFFFF" strokeWidth={2.5} />
          </svg>
        </LightWindowFrame>

        {/* Quiet Floating Stat Card */}
        <div
          style={{
            position: 'absolute',
            left: -48,
            bottom: -56,
            padding: '22px 30px',
            borderRadius: 22,
            backgroundColor: COLORS.surfaceWhite,
            border: `1px solid ${COLORS.borderHairline}`,
            boxShadow: COLORS.shadowElevated,
            display: 'flex',
            alignItems: 'center',
            gap: 20,
          }}
        >
          <div
            style={{
              fontFamily: FONTS.sans,
              fontSize: 48,
              fontWeight: 800,
              letterSpacing: '-0.03em',
              color: COLORS.ink,
              lineHeight: 1,
            }}
          >
            98.2%
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
            <span style={{ fontFamily: FONTS.sans, fontSize: 18, fontWeight: 700, color: COLORS.ink }}>
              上下文 Token 节省率
            </span>
            <span style={{ fontFamily: FONTS.sans, fontSize: 15, color: COLORS.inkMuted }}>
              10 节点骨架替代 50,000 字前文
            </span>
          </div>
        </div>
      </div>
    </AbsoluteFill>
  );
};
