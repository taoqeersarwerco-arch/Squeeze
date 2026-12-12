import { ImageResponse } from 'next/og';
import { THEME_TOKENS } from '@/lib/theme';

export const alt = 'Squeeze - Zero-Upload In-Browser Student File Studio';
export const size = {
  width: 1200,
  height: 630,
};
export const contentType = 'image/png';

export default async function Image() {
  const palette = THEME_TOKENS.dark;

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
            'radial-gradient(circle at 65% 25%, rgba(232, 155, 60, 0.22), transparent 55%), radial-gradient(circle at 20% 85%, rgba(151, 184, 110, 0.16), transparent 50%)',
          color: palette.ink,
          fontFamily: 'sans-serif',
          padding: '60px',
          boxSizing: 'border-box',
          position: 'relative',
        }}
      >
        <div
          style={{
            position: 'absolute',
            inset: '24px',
            border: '1px solid rgba(232, 155, 60, 0.24)',
            borderRadius: '24px',
            display: 'flex',
          }}
        />

        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '12px',
            padding: '8px 20px',
            borderRadius: '999px',
            backgroundColor: 'rgba(151, 184, 110, 0.14)',
            border: '1px solid rgba(151, 184, 110, 0.32)',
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
            On-Device Studio • Zero-Upload Privacy
          </span>
        </div>

        <div
          style={{
            fontSize: '68px',
            fontWeight: 800,
            textAlign: 'center',
            letterSpacing: '-0.03em',
            lineHeight: 1.08,
            marginBottom: '20px',
            color: palette.ink,
          }}
        >
          Squeeze
        </div>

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
          Prep, compress, split &amp; convert student files 100% locally in your browser.
        </div>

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
                border: `1px solid ${palette.borderStrong}`,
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
