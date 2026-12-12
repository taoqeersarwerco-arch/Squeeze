'use client';

import React, { createContext, useContext, useEffect, useRef, useCallback } from 'react';
import Lenis from 'lenis';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

gsap.registerPlugin(ScrollTrigger);

export interface MotionPhysicsState {
  scrollY: number;
  velocity: number;
  progress: number;
  pointerX: number;
  pointerY: number;
  targetPointerX: number;
  targetPointerY: number;
  isDraggingFile: boolean;
  reducedMotion: boolean;
}

interface MotionPhysicsContextValue {
  physicsRef: React.MutableRefObject<MotionPhysicsState>;
  setDraggingFile: (dragging: boolean) => void;
  scrollToTop: () => void;
}

const DEFAULT_PHYSICS: MotionPhysicsState = {
  scrollY: 0,
  velocity: 0,
  progress: 0,
  pointerX: 0.65,
  pointerY: 0.35,
  targetPointerX: 0.65,
  targetPointerY: 0.35,
  isDraggingFile: false,
  reducedMotion: false,
};

const MotionPhysicsContext = createContext<MotionPhysicsContextValue | null>(null);

export function SmoothScrollProvider({ children }: { children: React.ReactNode }) {
  const physicsRef = useRef<MotionPhysicsState>({ ...DEFAULT_PHYSICS });
  const lenisRef = useRef<Lenis | null>(null);

  useEffect(() => {
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    physicsRef.current.reducedMotion = prefersReduced;

    const hasFinePointer =
      typeof window !== 'undefined' &&
      window.matchMedia('(hover: hover) and (pointer: fine)').matches;

    const handlePointerMove = (e: PointerEvent) => {
      if (!hasFinePointer) return;
      const w = Math.max(1, window.innerWidth);
      const h = Math.max(1, window.innerHeight);
      physicsRef.current.targetPointerX = e.clientX / w;
      physicsRef.current.targetPointerY = 1.0 - e.clientY / h;
    };

    if (hasFinePointer) {
      window.addEventListener('pointermove', handlePointerMove, { passive: true });
    }

    if (prefersReduced) {
      return () => {
        if (hasFinePointer) {
          window.removeEventListener('pointermove', handlePointerMove);
        }
      };
    }

    const lenis = new Lenis({
      lerp: 0.085,
      smoothWheel: true,
      wheelMultiplier: 0.95,
    });
    lenisRef.current = lenis;

    lenis.on('scroll', (instance: Lenis) => {
      physicsRef.current.scrollY = instance.scroll;
      physicsRef.current.velocity = instance.velocity;
      physicsRef.current.progress = instance.progress;
      ScrollTrigger.update();
    });

    const onTick = (time: number) => {
      lenis.raf(time * 1000);
    };

    gsap.ticker.add(onTick);
    gsap.ticker.lagSmoothing(0);

    return () => {
      if (hasFinePointer) {
        window.removeEventListener('pointermove', handlePointerMove);
      }
      gsap.ticker.remove(onTick);
      lenis.destroy();
      lenisRef.current = null;
      ScrollTrigger.getAll().forEach((st) => st.kill());
    };
  }, []);

  const setDraggingFile = useCallback((dragging: boolean) => {
    physicsRef.current.isDraggingFile = dragging;
  }, []);

  const scrollToTop = useCallback(() => {
    if (lenisRef.current) {
      lenisRef.current.scrollTo(0, { duration: 0.9 });
    } else if (typeof window !== 'undefined') {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }, []);

  return (
    <MotionPhysicsContext.Provider value={{ physicsRef, setDraggingFile, scrollToTop }}>
      {children}
    </MotionPhysicsContext.Provider>
  );
}

export function useMotionPhysics() {
  return useContext(MotionPhysicsContext);
}
