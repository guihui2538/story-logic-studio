import React from 'react';
import { AbsoluteFill, Img, staticFile } from 'remotion';
import { COLORS, FONTS } from '../../theme';
import { SUNSET_ACCENT } from '../../sunsetTheme';
import { GalleryStage, LightWindowFrame, MinimalLogo, QuietEyebrow } from '../../components/MinimalChrome';
import { FontStyles } from '../../styles/fonts';

/**
 * 1920x1080 Dedicated Case Study Poster for 《落日之外》 Walkthrough Video
 * (assets/showcase/beyond_sunset_demo_poster.png)
 */
export const BeyondSunsetPoster: React.FC = () => {
  return (
    <AbsoluteFill>
      <FontStyles />
      <GalleryStage tone="alabaster" />

      {/* Left Column */}
      <div
        style={{
          position: 'absolute',
          left: 92,
          top: 0,
          bottom: 0,
          width: 688,
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'center',
          gap: 26,
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 18 }}>
          <MinimalLogo size={68} />
          <QuietEyebrow text="实战案例演练 · 《落日之外》" accent={SUNSET_ACCENT.warm} />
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
          从一份推理笔记，
          <br />
          <span style={{ color: COLORS.accent }}>到零漏洞剧本正文。</span>
        </div>

        <div
          style={{
            fontFamily: FONTS.sans,
            fontSize: 23,
            color: COLORS.inkSecondary,
            lineHeight: 1.65,
          }}
        >
          以四人校园本格推理《落日之外》真实原稿为基础：拆解画布出身分级、一键揪出 3 处真隐患、因子图锁定江临川（98.2%）、自动编章纲注入 26 条严禁剧透锁并生成剧本正文。
        </div>

        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 12, marginTop: 4 }}>
          {[
            '现场抓出原稿 3 处真漏洞',
            '因子图锁真凶 98.2%',
            '🚫 26 条严禁剧透锁',
            '一键脱敏存为校园模版',
          ].map((label, idx) => (
            <div
              key={idx}
              style={{
                padding: '10px 18px',
                borderRadius: 999,
                backgroundColor: idx === 0 ? COLORS.coralTint : COLORS.surfaceWhite,
                border: `1px solid ${idx === 0 ? COLORS.coralBorder : COLORS.borderHairline}`,
                boxShadow: COLORS.shadowSoft,
                fontFamily: FONTS.sans,
                fontSize: 16,
                fontWeight: 700,
                color: idx === 0 ? COLORS.coral : COLORS.ink,
              }}
            >
              {label}
            </div>
          ))}
        </div>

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

      {/* Right Column: Real Gallery Light 《落日之外》 Audit Spotlight Showcase */}
      <div style={{ position: 'absolute', left: 822, top: 142 }}>
        <LightWindowFrame
          title="Story Logic Studio — 《落日之外》实战体检与剧本生成"
          width={1018}
          height={688}
        >
          <Img
            src={staticFile('sunset_2_audit_spotlight.png')}
            style={{ width: '100%', height: '100%', objectFit: 'cover', objectPosition: 'center top' }}
          />
        </LightWindowFrame>

        {/* Quiet Floating Case Stats Card */}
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
            gap: 20,
          }}
        >
          <div
            style={{
              fontFamily: FONTS.sans,
              fontSize: 46,
              fontWeight: 800,
              letterSpacing: '-0.03em',
              color: SUNSET_ACCENT.warm,
              lineHeight: 1,
            }}
          >
            98.2%
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
            <span style={{ fontFamily: FONTS.sans, fontSize: 18, fontWeight: 800, color: COLORS.ink }}>
              FactorGraph 锁定真凶江临川
            </span>
            <span style={{ fontFamily: FONTS.sans, fontSize: 15, color: COLORS.inkMuted }}>
              4 轮搜证 · 21 节点 · 26 条防剧透锁实战演示
            </span>
          </div>
        </div>
      </div>
    </AbsoluteFill>
  );
};
