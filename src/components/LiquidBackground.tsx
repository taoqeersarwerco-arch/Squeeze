'use client';

import React from 'react';
import dynamic from 'next/dynamic';

const AmbientShaderCanvas = dynamic(() => import('./motion/AmbientShaderCanvas'), {
  ssr: false,
});

export function LiquidBackground() {
  return (
    <div aria-hidden="true" className="fixed inset-0 pointer-events-none -z-10 overflow-hidden select-none">
      {/* Instant zero-JS CSS Studio Atmosphere Fallback */}
      <div
        className="absolute inset-0"
        style={{
          background:
            'radial-gradient(circle at 72% 24%, rgba(232, 155, 60, 0.14), transparent 52%), radial-gradient(circle at 16% 80%, rgba(151, 184, 110, 0.10), transparent 48%)',
        }}
      />
      <AmbientShaderCanvas />
    </div>
  );
}
