import React from 'react';
import { AbsoluteFill, Easing, interpolate } from 'remotion';
import { COLORS, FONTS } from '../theme';

interface StageProps {
  tone?: 'alabaster' | 'gallery' | 'charcoal';
  showPaperDots?: boolean;
}

export const GalleryStage: React.FC<StageProps> = ({
  tone = 'alabaster',
  showPaperDots = false,
}) => {
  const bg =
    tone === 'charcoal'
      ? COLORS.charcoalBg
      : tone === 'gallery'
        ? COLORS.bgSecondary
        : COLORS.bgPrimary;

  return (
    <AbsoluteFill style={{ backgroundColor: bg, overflow: 'hidden' }}>
      {showPaperDots && (
        <div
          style={{
            position: 'absolute',
            inset: 0,
            backgroundImage:
              tone === 'charcoal'
                ? 'radial-gradient(rgba(255, 255, 255, 0.08) 1px, transparent 1px)'
                : 'radial-gradient(rgba(15, 23, 42, 0.09) 1px, transparent 1px)',
            backgroundSize: '38px 38px',
            opacity: 0.72,
          }}
        />
      )}
    </AbsoluteFill>
  );
};

export const MinimalLogo: React.FC<{ size?: number; dark?: boolean }> = ({
  size = 68,
  dark = false,
}) => {
  const bg = dark ? '#161922' : '#FFFFFF';
  const strokeMain = dark ? '#F5F5F7' : '#111216';
  const border = dark ? 'rgba(255,255,255,0.14)' : 'rgba(15,23,42,0.10)';

  return (
    <div
      style={{
        width: size,
        height: size,
        borderRadius: size * 0.24,
        backgroundColor: bg,
        border: `1.5px solid ${border}`,
        boxShadow: dark
          ? '0 16px 40px rgba(0,0,0,0.42)'
          : '0 14px 36px rgba(15,23,42,0.08), 0 2px 6px rgba(15,23,42,0.04)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        flexShrink: 0,
      }}
    >
      <svg width={size * 0.62} height={size * 0.62} viewBox="0 0 64 64" fill="none">
        <path
          d="M16 19 C 31 19, 31 32, 46 32"
          stroke={strokeMain}
          strokeWidth="3.5"
          strokeLinecap="round"
        />
        <path
          d="M16 45 C 31 45, 31 32, 46 32"
          stroke={COLORS.accent}
          strokeWidth="3.5"
          strokeLinecap="round"
        />
        <path
          d="M16 19 L 16 45"
          stroke={dark ? 'rgba(255,255,255,0.22)' : 'rgba(15,23,42,0.18)'}
          strokeWidth="2.2"
          strokeDasharray="4 4"
        />
        <circle cx="16" cy="19" r="5.5" fill={strokeMain} />
        <circle cx="16" cy="45" r="5.5" fill={COLORS.accent} />
        <circle cx="48" cy="32" r="7.0" fill={bg} stroke={strokeMain} strokeWidth="3.5" />
        <circle cx="48" cy="32" r="2.6" fill={COLORS.accent} />
      </svg>
    </div>
  );
};

export const QuietEyebrow: React.FC<{
  text: string;
  accent?: string;
  opacity?: number;
  translateY?: number;
}> = ({ text, accent = COLORS.accent, opacity = 1, translateY = 0 }) => (
  <div
    style={{
      display: 'inline-flex',
      alignItems: 'center',
      gap: 10,
      fontFamily: FONTS.sans,
      fontSize: 19,
      fontWeight: 700,
      letterSpacing: '0.09em',
      color: accent,
      opacity,
      transform: `translateY(${translateY}px)`,
    }}
  >
    <span
      style={{
        width: 8,
        height: 8,
        borderRadius: '50%',
        backgroundColor: accent,
        display: 'inline-block',
      }}
    />
    {text}
  </div>
);

export const LightWindowFrame: React.FC<{
  title: string;
  width: number;
  height: number;
  dark?: boolean;
  sheenProgress?: number;
  children: React.ReactNode;
}> = ({ title, width, height, dark = false, sheenProgress = -1, children }) => {
  const sheenX = interpolate(sheenProgress, [0, 1], [-width * 0.4, width * 1.3], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });
  const sheenOp =
    sheenProgress >= 0 && sheenProgress <= 1 ? Math.sin(sheenProgress * Math.PI) * 0.16 : 0;

  return (
    <div
      style={{
        width,
        height,
        borderRadius: 20,
        backgroundColor: dark ? '#11141C' : '#FFFFFF',
        border: `1px solid ${dark ? 'rgba(255,255,255,0.14)' : COLORS.borderMedium}`,
        boxShadow: dark
          ? '0 34px 96px rgba(0,0,0,0.52), 0 6px 20px rgba(0,0,0,0.3)'
          : COLORS.shadowElevated,
        overflow: 'hidden',
        display: 'flex',
        flexDirection: 'column',
        position: 'relative',
      }}
    >
      <div
        style={{
          height: 36,
          flexShrink: 0,
          backgroundColor: dark ? '#181C26' : '#F4F5F7',
          borderBottom: `1px solid ${dark ? 'rgba(255,255,255,0.08)' : COLORS.borderHairline}`,
          display: 'flex',
          alignItems: 'center',
          padding: '0 16px',
          gap: 8,
        }}
      >
        <span style={{ width: 11, height: 11, borderRadius: '50%', backgroundColor: '#FF5F57' }} />
        <span style={{ width: 11, height: 11, borderRadius: '50%', backgroundColor: '#FEBC2E' }} />
        <span style={{ width: 11, height: 11, borderRadius: '50%', backgroundColor: '#28C840' }} />
        <div
          style={{
            flex: 1,
            textAlign: 'center',
            fontFamily: FONTS.mono,
            fontSize: 13,
            color: dark ? '#94A3B8' : COLORS.inkMuted,
            paddingRight: 44,
          }}
        >
          {title}
        </div>
      </div>
      <div
        style={{
          flex: 1,
          position: 'relative',
          overflow: 'hidden',
          backgroundColor: dark ? '#0F1117' : '#F5F6F8',
        }}
      >
        {children}
        {sheenOp > 0.002 && (
          <div
            style={{
              position: 'absolute',
              top: -height * 0.25,
              left: sheenX,
              width: width * 0.22,
              height: height * 1.5,
              background:
                'linear-gradient(90deg, transparent 0%, rgba(255,255,255,0.85) 50%, transparent 100%)',
              transform: 'rotate(18deg)',
              opacity: sheenOp,
              pointerEvents: 'none',
            }}
          />
        )}
      </div>
    </div>
  );
};

/**
 * Crisp 3D perspective camera rig wrapping showcases with silky depth tilt.
 */
export const TiltStage3D: React.FC<{
  rotateY: number;
  rotateX: number;
  scale?: number;
  children: React.ReactNode;
}> = ({ rotateY, rotateX, scale = 1, children }) => (
  <div style={{ perspective: 1600 }}>
    <div
      style={{
        transform: `rotateY(${rotateY}deg) rotateX(${rotateX}deg) scale(${scale})`,
        transformStyle: 'preserve-3d',
      }}
    >
      {children}
    </div>
  </div>
);

/**
 * Snappy, disciplined crossfade envelope for Keynote 3.0 acts and sub-beats.
 */
export const useCrispEnvelope = (
  frame: number,
  duration: number,
  fadeInFrames = 12,
  fadeOutFrames = 12
) => {
  const fadeIn =
    fadeInFrames > 0
      ? interpolate(frame, [0, fadeInFrames], [0, 1], {
          extrapolateLeft: 'clamp',
          extrapolateRight: 'clamp',
          easing: Easing.out(Easing.cubic),
        })
      : 1;
  const fadeOut =
    fadeOutFrames > 0
      ? interpolate(frame, [duration - fadeOutFrames, duration], [1, 0], {
          extrapolateLeft: 'clamp',
          extrapolateRight: 'clamp',
          easing: Easing.in(Easing.cubic),
        })
      : 1;
  return { opacity: fadeIn * fadeOut };
};
