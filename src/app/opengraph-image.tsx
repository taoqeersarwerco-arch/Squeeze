import { ImageResponse } from 'next/og';
import { THEME_TOKENS } from '@/lib/theme';

export const alt = 'Squeeze - Free In-Browser Image Converter & Compressor';
export const size = {
  width: 1200,
  height: 630,
};
export const contentType = 'image/png';

export default async function Image() {
  const palette = THEME_TOKENS.light;

  return new ImageResponse(
    (
      <div
        style={{
          width: '100%',
          height: '100%',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          backgroundColor: palette.background,
          backgroundImage:
            'radial-gradient(circle at 50% 20%, rgba(37, 78, 219, 0.12), transparent 60%), radial-gradient(circle at 80% 80%, rgba(15, 118, 110, 0.10), transparent 50%)',
          color: palette.ink,
          fontFamily: 'sans-serif',
          padding: '60px',
          boxSizing: 'border-box',
          position: 'relative',
        }}
      >
        {/* Border frame */}
        <div
          style={{
            position: 'absolute',
            inset: '24px',
            border: '1px solid rgba(20, 23, 31, 0.12)',
            borderRadius: '24px',
            display: 'flex',
          }}
        />

        {/* Brand Badge */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '12px',
            padding: '8px 20px',
            borderRadius: '999px',
            backgroundColor: 'rgba(15, 118, 110, 0.10)',
            border: '1px solid rgba(15, 118, 110, 0.24)',
            marginBottom: '28px',
          }}
        >
          <div
            style={{
              width: '10px',
              height: '10px',
              borderRadius: '50%',
              backgroundColor: palette.secondary,
            }}
          />
          <span style={{ fontSize: '18px', fontWeight: 600, color: palette.secondary }}>
            100% In-Browser • Zero-Upload Privacy
          </span>
        </div>

        {/* Main Title */}
        <div
          style={{
            fontSize: '64px',
            fontWeight: 800,
            textAlign: 'center',
            letterSpacing: '-0.03em',
            lineHeight: 1.1,
            marginBottom: '20px',
            color: palette.ink,
          }}
        >
          Squeeze
        </div>

        {/* Subtitle */}
        <div
          style={{
            fontSize: '28px',
            color: palette.inkMuted,
            textAlign: 'center',
            maxWidth: '900px',
            lineHeight: 1.4,
            marginBottom: '40px',
          }}
        >
          Convert &amp; Compress JPG, PNG, WebP, SVG, and ICO instantly on your device.
        </div>

        {/* Supported Format Pills */}
        <div
          style={{
            display: 'flex',
            gap: '14px',
          }}
        >
          {['PNG', 'JPG', 'WEBP', 'SVG', 'ICO'].map((fmt) => (
            <div
              key={fmt}
              style={{
                padding: '8px 20px',
                borderRadius: '12px',
                backgroundColor: palette.surface,
                border: '1px solid rgba(20, 23, 31, 0.12)',
                fontSize: '18px',
                fontWeight: 700,
                color: palette.primary,
              }}
            >
              {fmt}
            </div>
          ))}
        </div>
      </div>
    ),
    {
      ...size,
    }
  );
}
