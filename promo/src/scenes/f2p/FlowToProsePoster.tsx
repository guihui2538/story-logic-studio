import React from 'react';
import { AbsoluteFill, Img, staticFile } from 'remotion';
import { COLORS, FONTS } from '../../theme';
import { GalleryStage, LightWindowFrame, MinimalLogo, QuietEyebrow } from '../../components/MinimalChrome';
import { FontStyles } from '../../styles/fonts';

/**
 * 1920x1080 Dedicated Cover Poster for "Flowchart -> Chapter Outline -> Prose" Film
 * (assets/showcase/flow_to_prose_poster.png)
 */
export const FlowToProsePoster: React.FC = () => {
  return (
    <AbsoluteFill>
      <FontStyles />
      <GalleryStage tone="alabaster" />

      {/* Left Editorial Column */}
      <div
        style={{
          position: 'absolute',
          left: 92,
          top: 0,
          bottom: 0,
          width: 690,
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'center',
          gap: 26,
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 18 }}>
          <MinimalLogo size={68} />
          <QuietEyebrow text="WORKFLOW SPOTLIGHT · 从逻辑图到正文" />
        </div>

        <div
          style={{
            fontFamily: FONTS.sans,
            fontSize: 70,
            fontWeight: 800,
            lineHeight: 1.12,
            letterSpacing: '-0.03em',
            color: COLORS.ink,
          }}
        >
          想法 / 扒模版，
          <br />
          <span style={{ color: COLORS.accent }}>一键直出零穿帮正文。</span>
        </div>

        <div
          style={{
            fontFamily: FONTS.sans,
            fontSize: 23,
            color: COLORS.inkSecondary,
            lineHeight: 1.65,
          }}
        >
          有灵感直接推演逻辑图，没灵感从优秀文章扒下脚本与模版——节点自动编译带「严禁剧透锁」的强约束章纲，一键生成小说、影视剧本与竖屏短剧正文。
        </div>

        {/* 4 Clean Workflow Pills */}
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 12, marginTop: 4 }}>
          {[
            '拆优秀文章提取模版',
            '节点自动编排章纲',
            '🚫 严禁剧透锁防穿帮',
            '小说 · 剧本 · 短剧直出',
          ].map((label, idx) => (
            <div
              key={idx}
              style={{
                padding: '10px 18px',
                borderRadius: 999,
                backgroundColor: idx === 2 ? COLORS.coralTint : COLORS.surfaceWhite,
                border: `1px solid ${idx === 2 ? COLORS.coralBorder : COLORS.borderHairline}`,
                boxShadow: COLORS.shadowSoft,
                fontFamily: FONTS.sans,
                fontSize: 16,
                fontWeight: 700,
                color: idx === 2 ? COLORS.coral : COLORS.ink,
              }}
            >
              {label}
            </div>
          ))}
        </div>

        {/* Launch Pill */}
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

      {/* Right Column: Elevated Dual-Frame Showcase (Chapter Plan + Generated Prose) */}
      <div style={{ position: 'absolute', left: 824, top: 142 }}>
        <LightWindowFrame
          title="Story Logic Studio — ✨ 流程图 → 章纲 → 剧情正文生成工作台"
          width={1016}
          height={688}
        >
          <Img
            src={staticFile('light_chapter_plan.png')}
            style={{
              width: '100%',
              height: '100%',
              objectFit: 'cover',
              objectPosition: 'center center',
              transform: 'scale(1.15)',
            }}
          />
        </LightWindowFrame>

        {/* Floating Anti-Spoiler + Token Saving Card */}
        <div
          style={{
            position: 'absolute',
            left: -46,
            bottom: -56,
            padding: '20px 28px',
            borderRadius: 22,
            backgroundColor: COLORS.surfaceWhite,
            border: `1px solid ${COLORS.borderHairline}`,
            boxShadow: COLORS.shadowElevated,
            display: 'flex',
            alignItems: 'center',
            gap: 22,
          }}
        >
          <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
            <span style={{ fontFamily: FONTS.mono, fontSize: 14, fontWeight: 800, color: COLORS.coral }}>
              ANTI-SPOILER LOCK
            </span>
            <span style={{ fontFamily: FONTS.sans, fontSize: 22, fontWeight: 800, color: COLORS.ink }}>
              自动注入严禁剧透锁
            </span>
            <span style={{ fontFamily: FONTS.sans, fontSize: 15, color: COLORS.inkMuted }}>
              1-hop 紧凑上下文 · 零 API Key 也可生成结构化初稿
            </span>
          </div>
        </div>
      </div>
    </AbsoluteFill>
  );
};
