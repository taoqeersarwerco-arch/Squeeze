import { ImageResponse } from 'next/og';
import { THEME_TOKENS } from '@/lib/theme';

export const size = {
  width: 180,
  height: 180,
};
export const contentType = 'image/png';

export default function AppleIcon() {
  const palette = THEME_TOKENS.dark;

  return new ImageResponse(
    (
      <div
        style={{
          width: '100%',
          height: '100%',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          backgroundColor: palette.background,
          borderRadius: '40px',
          border: '2px solid rgba(232, 155, 60, 0.35)',
          position: 'relative',
        }}
      >
        <div
          style={{
            width: '132px',
            height: '132px',
            borderRadius: '28px',
            backgroundColor: palette.primary,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <svg
            width="92"
            height="92"
            viewBox="0 0 24 24"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
          >
            <path
              d="M7 4.5H5C4.17 4.5 3.5 5.17 3.5 6V18C3.5 18.83 4.17 19.5 5 19.5H7"
              stroke={palette.primaryForeground}
              strokeWidth="2.1"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            <path
              d="M17 4.5H19C19.83 4.5 20.5 5.17 20.5 6V18C20.5 18.83 19.83 19.5 19 19.5H17"
              stroke={palette.primaryForeground}
              strokeWidth="2.1"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            <path
              d="M14.75 8.25C14.75 6.75 13.55 5.5 11.9 5.5C10.15 5.5 9 6.7 9 8.2C9 11.25 15 10.85 15 15.5C15 17.2 13.6 18.5 11.85 18.5C9.85 18.5 8.85 17.15 8.85 15.5"
              stroke={palette.primaryForeground}
              strokeWidth="2.3"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            <circle cx="12" cy="12" r="1.1" fill={palette.primaryForeground} />
          </svg>
        </div>
      </div>
    ),
    {
      ...size,
    }
  );
}
