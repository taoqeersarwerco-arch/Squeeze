'use client';

import React, {
  createContext,
  useContext,
  useEffect,
  useRef,
  useState,
  useCallback,
} from 'react';
import {
  getStoredReduceMotion,
  REDUCE_MOTION_EVENT,
  setStoredReduceMotion,
} from '@/lib/perf/motion-budget';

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
  reducedMotion: boolean;
  toggleReducedMotion: () => void;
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
  const lenisRef = useRef<{ scrollTo: (t: number, o?: { duration?: number }) => void; destroy: () => void } | null>(null);
  const [reducedMotion, setReducedMotion] = useState(false);

  useEffect(() => {
    const syncPreference = () => {
      const osReduced =
        typeof window !== 'undefined' &&
        window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      const storedReduced = getStoredReduceMotion();
      const active = osReduced || storedReduced;
      physicsRef.current.reducedMotion = active;
      setReducedMotion(active);
      document.documentElement.dataset.reduceMotion = active ? '1' : '0';
      return active;
    };

    const initialReduced = syncPreference();

    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const onMqChange = () => syncPreference();
    const onCustomChange = () => syncPreference();

    mq.addEventListener?.('change', onMqChange);
    window.addEventListener(REDUCE_MOTION_EVENT, onCustomChange);

    const hasFinePointer = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
    const handlePointerMove = (e: PointerEvent) => {
      if (!hasFinePointer) return;
      const w = Math.max(1, window.innerWidth);
      const h = Math.max(1, window.innerHeight);
      physicsRef.current.targetPointerX = e.clientX / w;
      physicsRef.current.targetPointerY = 1.0 - e.clientY / h;
    };

    if (hasFinePointer && !initialReduced) {
      window.addEventListener('pointermove', handlePointerMove, { passive: true });
    }

    let cancelled = false;
    let cleanupSmooth: (() => void) | null = null;

    if (!initialReduced) {
      const schedule =
        typeof window.requestIdleCallback === 'function'
          ? (cb: () => void) => window.requestIdleCallback(cb, { timeout: 1200 })
          : (cb: () => void) => window.setTimeout(cb, 120);

      schedule(async () => {
        if (cancelled || physicsRef.current.reducedMotion) return;
        try {
          const [{ default: Lenis }, { gsap }, { ScrollTrigger }] = await Promise.all([
            import('lenis'),
            import('gsap'),
            import('gsap/ScrollTrigger'),
          ]);
          if (cancelled || physicsRef.current.reducedMotion) return;

          gsap.registerPlugin(ScrollTrigger);
          const lenis = new Lenis({
            lerp: 0.085,
            smoothWheel: true,
            wheelMultiplier: 0.95,
          });
          lenisRef.current = lenis;

          lenis.on('scroll', (instance: { scroll: number; velocity: number; progress: number }) => {
            physicsRef.current.scrollY = instance.scroll;
            physicsRef.current.velocity = instance.velocity;
            physicsRef.current.progress = instance.progress;
            ScrollTrigger.update();
          });

          const onTick = (time: number) => {
            if (!physicsRef.current.reducedMotion) {
              lenis.raf(time * 1000);
            }
          };

          gsap.ticker.add(onTick);
          gsap.ticker.lagSmoothing(0);

          cleanupSmooth = () => {
            gsap.ticker.remove(onTick);
            lenis.destroy();
            lenisRef.current = null;
            ScrollTrigger.getAll().forEach((st) => st.kill());
          };
        } catch {
          // Graceful native scrolling fallback
        }
      });
    }

    return () => {
      cancelled = true;
      mq.removeEventListener?.('change', onMqChange);
      window.removeEventListener(REDUCE_MOTION_EVENT, onCustomChange);
      if (hasFinePointer) {
        window.removeEventListener('pointermove', handlePointerMove);
      }
      cleanupSmooth?.();
    };
  }, [reducedMotion]);

  const toggleReducedMotion = useCallback(() => {
    const next = !getStoredReduceMotion();
    setStoredReduceMotion(next);
    physicsRef.current.reducedMotion = next;
    setReducedMotion(next);
  }, []);

  const setDraggingFile = useCallback((dragging: boolean) => {
    physicsRef.current.isDraggingFile = dragging;
  }, []);

  const scrollToTop = useCallback(() => {
    if (lenisRef.current && !physicsRef.current.reducedMotion) {
      lenisRef.current.scrollTo(0, { duration: 0.9 });
    } else if (typeof window !== 'undefined') {
      window.scrollTo({
        top: 0,
        behavior: physicsRef.current.reducedMotion ? 'auto' : 'smooth',
      });
    }
  }, []);

  return (
    <MotionPhysicsContext.Provider
      value={{
        physicsRef,
        reducedMotion,
        toggleReducedMotion,
        setDraggingFile,
        scrollToTop,
      }}
    >
      {children}
    </MotionPhysicsContext.Provider>
  );
}

export function useMotionPhysics() {
  return useContext(MotionPhysicsContext);
}
