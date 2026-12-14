'use client';

import React, { useEffect, useState } from 'react';
import dynamic from 'next/dynamic';
import { shouldEnableShader, REDUCE_MOTION_EVENT } from '@/lib/perf/motion-budget';

const AmbientShaderCanvas = dynamic(() => import('./motion/AmbientShaderCanvas'), {
  ssr: false,
});

export function LiquidBackground() {
  const [mountShader, setMountShader] = useState(false);

  useEffect(() => {
    const sync = () => {
      if (!shouldEnableShader()) {
        setMountShader(false);
        return false;
      }
      return true;
    };

    let cancelled = false;
    if (sync()) {
      const schedule =
        typeof window.requestIdleCallback === 'function'
          ? (cb: () => void) => window.requestIdleCallback(cb, { timeout: 1400 })
          : (cb: () => void) => window.setTimeout(cb, 250);

      schedule(() => {
        if (!cancelled && shouldEnableShader()) {
          setMountShader(true);
        }
      });
    }

    const onReduceMotionChange = () => {
      if (!shouldEnableShader()) {
        setMountShader(false);
      } else {
        setMountShader(true);
      }
    };
    window.addEventListener(REDUCE_MOTION_EVENT, onReduceMotionChange);
    return () => {
      cancelled = true;
      window.removeEventListener(REDUCE_MOTION_EVENT, onReduceMotionChange);
    };
  }, []);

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
      {mountShader && <AmbientShaderCanvas />}
    </div>
  );
}
