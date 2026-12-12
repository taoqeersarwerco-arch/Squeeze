'use client';

import React, { useEffect, useRef } from 'react';

export function LiquidBackground() {
  const containerRef = useRef<HTMLDivElement>(null);
  const spotlightRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let animationFrameId: number;
    let targetX = window.innerWidth / 2;
    let targetY = window.innerHeight / 3;
    let currentX = targetX;
    let currentY = targetY;

    // Track scroll with passive listener and direct style update (0 react re-renders)
    const handleScroll = () => {
      if (!containerRef.current) return;
      const scrollY = window.scrollY || window.pageYOffset;
      containerRef.current.style.setProperty('--scroll-y', `${scrollY}px`);
    };

    window.addEventListener('scroll', handleScroll, { passive: true });
    handleScroll();

    // On mobile touchscreens, skip continuous rAF pointer loop to conserve CPU/GPU and battery
    const hasFinePointer =
      typeof window !== 'undefined' &&
      window.matchMedia('(hover: hover) and (pointer: fine)').matches;

    if (hasFinePointer) {
      const handlePointerMove = (e: PointerEvent) => {
        targetX = e.clientX;
        targetY = e.clientY;
      };

      const animatePointer = () => {
        currentX += (targetX - currentX) * 0.08;
        currentY += (targetY - currentY) * 0.08;

        if (spotlightRef.current) {
          spotlightRef.current.style.transform = `translate3d(${currentX - 300}px, ${currentY - 300}px, 0)`;
        }

        animationFrameId = requestAnimationFrame(animatePointer);
      };

      window.addEventListener('pointermove', handlePointerMove, { passive: true });
      animationFrameId = requestAnimationFrame(animatePointer);

      return () => {
        window.removeEventListener('scroll', handleScroll);
        window.removeEventListener('pointermove', handlePointerMove);
        cancelAnimationFrame(animationFrameId);
      };
    }

    return () => {
      window.removeEventListener('scroll', handleScroll);
    };
  }, []);

  return (
    <div
      ref={containerRef}
      aria-hidden="true"
      className="fixed inset-0 pointer-events-none -z-10 overflow-hidden select-none"
      style={{
        ['--scroll-y' as string]: '0px',
      }}
    >
      {/* ─── Layer 1: Ambient Studio Atmosphere Blooms (Slow Parallax: 0.12x) ─── */}
      <div
        className="absolute inset-0 will-change-transform"
        style={{
          transform: 'translate3d(0, calc(var(--scroll-y) * -0.12), 0)',
        }}
      >
        {/* Primary Academic Cobalt Bloom */}
        <div
          className="absolute -top-[10%] left-[15%] w-[650px] h-[650px] rounded-full blur-[140px] opacity-80 animate-liquid-drift-1"
          style={{
            background: 'var(--bloom-primary)',
          }}
        />

        {/* Secondary Pine Teal Bloom */}
        <div
          className="absolute top-[20%] -right-[5%] w-[550px] h-[550px] rounded-full blur-[130px] opacity-75 animate-liquid-drift-2"
          style={{
            background: 'var(--bloom-secondary)',
          }}
        />

        {/* Subtle Warm/Arctic Tertiary Bloom */}
        <div
          className="absolute top-[60%] left-[5%] w-[600px] h-[600px] rounded-full blur-[150px] opacity-65 animate-liquid-drift-3"
          style={{
            background: 'var(--bloom-tertiary)',
          }}
        />
      </div>

      {/* ─── Layer 2: Precision Drafting Grid & Orbital Rings (Parallax: 0.28x) ─── */}
      <div
        className="absolute inset-0 will-change-transform"
        style={{
          transform: 'translate3d(0, calc(var(--scroll-y) * -0.28), 0)',
        }}
      >
        {/* Optical Drafting Grid with Vignette Mask */}
        <div
          className="absolute inset-0 opacity-50"
          style={{
            backgroundImage: 'radial-gradient(var(--grid-dot) 1px, transparent 1px)',
            backgroundSize: '32px 32px',
            maskImage: 'radial-gradient(ellipse 72% 62% at 50% 35%, #000 30%, transparent 90%)',
            WebkitMaskImage:
              'radial-gradient(ellipse 72% 62% at 50% 35%, #000 30%, transparent 90%)',
          }}
        />

        {/* Floating Geometric Ring (Top Right) */}
        <div
          className="absolute top-[12%] right-[10%] w-[480px] h-[480px] rounded-full opacity-70 animate-orbit-slow"
          style={{
            border: '1px solid var(--ring-border)',
            boxShadow: '0 0 60px var(--ring-glow)',
          }}
        >
          <div
            className="absolute inset-8 rounded-full border border-dashed"
            style={{ borderColor: 'var(--ring-border-inner)' }}
          />
        </div>

        {/* Floating Geometric Ring (Bottom Left) */}
        <div
          className="absolute top-[55%] -left-[5%] w-[580px] h-[580px] rounded-full opacity-60 animate-orbit-reverse"
          style={{
            border: '1px solid var(--ring-border)',
            boxShadow: '0 0 70px var(--ring-glow)',
          }}
        >
          <div
            className="absolute inset-12 rounded-full border border-dashed"
            style={{ borderColor: 'var(--ring-border-inner)' }}
          />
        </div>
      </div>

      {/* ─── Layer 3: Interactive Pointer Spotlight ─── */}
      <div
        ref={spotlightRef}
        className="absolute top-0 left-0 w-[600px] h-[600px] rounded-full pointer-events-none will-change-transform opacity-80 transition-opacity duration-500"
        style={{
          background: 'var(--spotlight-gradient)',
          filter: 'blur(30px)',
        }}
      />

      {/* ─── Layer 4: Subtle Paper / Frosted Grain Texture ─── */}
      <div
        className="absolute inset-0 opacity-[0.025] mix-blend-multiply dark:mix-blend-overlay"
        style={{
          backgroundImage: `url("data:image/svg+xml,%3Csvg viewBox='0 0 200 200' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='noiseFilter'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.8' numOctaves='3' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23noiseFilter)'/%3E%3C/svg%3E")`,
        }}
      />

      {/* Vignette floor falloff */}
      <div className="absolute inset-0 bg-gradient-to-b from-transparent via-transparent to-background/80 pointer-events-none" />
    </div>
  );
}
