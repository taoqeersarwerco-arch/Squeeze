'use client';

import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { useMotionPhysics } from './SmoothScrollProvider';
import { useTheme } from '../ThemeProvider';
import {
  computeMedianFps,
  markShaderAutoDegraded,
  MIN_ACCEPTABLE_SHADER_FPS,
  shouldEnableShader,
  subscribeWorkerJobs,
} from '@/lib/perf/motion-budget';

const VERTEX_SHADER = `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = vec4(position, 1.0);
  }
`;

const FRAGMENT_SHADER = `
  precision mediump float;
  varying vec2 vUv;

  uniform float uTime;
  uniform vec2 uResolution;
  uniform vec2 uPointer;
  uniform float uVelocity;
  uniform float uDrag;
  uniform float uTheme; // 1.0 = dark Graphite, 0.0 = light Paper

  float hash(vec2 p) {
    return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
  }

  void main() {
    vec2 uv = vUv;
    vec2 aspect = vec2(uResolution.x / max(1.0, uResolution.y), 1.0);

    float velWarp = clamp(uVelocity * 0.0022, -0.025, 0.025);
    vec2 p = uv;
    p.y += sin(uv.x * 5.0 + uTime * 0.35) * (0.004 + abs(velWarp) * 0.6);
    p.x += cos(uv.y * 4.0 - uTime * 0.28) * (0.003 + abs(velWarp) * 0.4);

    vec2 toPointer = (p - uPointer) * aspect;
    float dist = length(toPointer);
    float lens = smoothstep(0.42, 0.0, dist);
    vec2 distortedUv = p - normalize(toPointer + 0.0001) * lens * (0.014 + uDrag * 0.018);

    float amberGlow = exp(-dot((distortedUv - mix(vec2(0.72, 0.72), uPointer, 0.35)) * aspect,
                               (distortedUv - mix(vec2(0.72, 0.72), uPointer, 0.35)) * aspect) * 4.2);
    float oliveGlow = exp(-dot((distortedUv - vec2(0.16, 0.22)) * aspect,
                               (distortedUv - vec2(0.16, 0.22)) * aspect) * 3.8);

    vec3 darkBase = vec3(0.047, 0.051, 0.063);
    vec3 lightBase = vec3(0.969, 0.953, 0.918);
    vec3 base = mix(lightBase, darkBase, uTheme);

    vec3 amber = vec3(0.910, 0.608, 0.235);
    vec3 olive = vec3(0.592, 0.722, 0.431);

    float bloomStrength = mix(0.08, 0.17, uTheme) + uDrag * 0.07;
    vec3 color = base;
    color = mix(color, amber, amberGlow * bloomStrength);
    color = mix(color, olive, oliveGlow * (bloomStrength * 0.68));

    vec2 gridPx = distortedUv * uResolution;
    float spacing = 34.0;
    vec2 cell = mod(gridPx, spacing) - spacing * 0.5;
    float dotDist = length(cell);
    float dotMask = 1.0 - smoothstep(0.75, 1.45, dotDist);

    float edgeFade = smoothstep(0.95, 0.25, length((uv - 0.5) * vec2(1.15, 1.3)));
    float dotAlpha = mix(0.09, 0.11, uTheme) * edgeFade + lens * 0.09;
    vec3 dotColor = mix(vec3(0.09, 0.10, 0.12), vec3(0.97, 0.96, 0.93), uTheme);
    color = mix(color, dotColor, dotMask * dotAlpha);

    float grain = (hash(gl_FragCoord.xy + fract(uTime) * 10.0) - 0.5) * 0.022;
    color += grain;

    gl_FragColor = vec4(color, 1.0);
  }
`;

export default function AmbientShaderCanvas() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const motion = useMotionPhysics();
  const { theme } = useTheme();
  const themeTargetRef = useRef(theme === 'dark' ? 1.0 : 0.0);
  const [degraded, setDegraded] = useState(false);

  useEffect(() => {
    themeTargetRef.current = theme === 'dark' ? 1.0 : 0.0;
  }, [theme]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || !shouldEnableShader() || motion?.reducedMotion) return;

    let renderer: THREE.WebGLRenderer | null = null;
    try {
      renderer = new THREE.WebGLRenderer({
        canvas,
        alpha: false,
        antialias: false,
        powerPreference: 'low-power',
      });
    } catch {
      return;
    }

    const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    renderer.setPixelRatio(dpr);
    renderer.setSize(window.innerWidth, window.innerHeight, false);

    const scene = new THREE.Scene();
    const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
    const geometry = new THREE.PlaneGeometry(2, 2);
    const uniforms = {
      uTime: { value: 0 },
      uResolution: { value: new THREE.Vector2(window.innerWidth * dpr, window.innerHeight * dpr) },
      uPointer: { value: new THREE.Vector2(0.65, 0.65) },
      uVelocity: { value: 0 },
      uDrag: { value: 0 },
      uTheme: { value: themeTargetRef.current },
    };

    const material = new THREE.ShaderMaterial({
      vertexShader: VERTEX_SHADER,
      fragmentShader: FRAGMENT_SHADER,
      uniforms,
      depthWrite: false,
      depthTest: false,
    });

    const mesh = new THREE.Mesh(geometry, material);
    scene.add(mesh);

    let isVisible = true;
    let workerBusy = false;

    const io =
      typeof IntersectionObserver !== 'undefined'
        ? new IntersectionObserver(
            (entries) => {
              isVisible = entries[0]?.isIntersecting ?? true;
            },
            { threshold: 0.01 }
          )
        : null;
    io?.observe(canvas);

    const unsubJobs = subscribeWorkerJobs((count) => {
      workerBusy = count > 0;
    });

    const handleResize = () => {
      if (!renderer) return;
      const nextDpr = Math.min(window.devicePixelRatio || 1, 1.5);
      renderer.setPixelRatio(nextDpr);
      renderer.setSize(window.innerWidth, window.innerHeight, false);
      uniforms.uResolution.value.set(window.innerWidth * nextDpr, window.innerHeight * nextDpr);
    };

    window.addEventListener('resize', handleResize);

    let rafId = 0;
    let lastTime = performance.now();
    const startTime = lastTime;
    const sampleDeltas: number[] = [];
    let fpsEvaluated = false;

    const teardownLoop = () => {
      if (rafId) cancelAnimationFrame(rafId);
      rafId = 0;
    };

    const renderFrame = (now: number) => {
      const rawDelta = now - lastTime;
      const dt = Math.min(0.05, rawDelta / 1000);
      lastTime = now;

      if (!document.hidden && isVisible && !workerBusy && renderer) {
        if (!fpsEvaluated && rawDelta > 0 && rawDelta < 500) {
          sampleDeltas.push(rawDelta);
          if (now - startTime >= 2000 && sampleDeltas.length >= 12) {
            fpsEvaluated = true;
            const medianFps = computeMedianFps(sampleDeltas);
            if (medianFps < MIN_ACCEPTABLE_SHADER_FPS) {
              markShaderAutoDegraded();
              teardownLoop();
              setDegraded(true);
              return;
            }
          }
        }

        const phys = motion?.physicsRef.current;
        if (phys) {
          phys.pointerX += (phys.targetPointerX - phys.pointerX) * 0.08;
          phys.pointerY += (phys.targetPointerY - phys.pointerY) * 0.08;
          uniforms.uPointer.value.set(phys.pointerX, phys.pointerY);
          uniforms.uVelocity.value += (phys.velocity - uniforms.uVelocity.value) * 0.14;
          const targetDrag = phys.isDraggingFile ? 1.0 : 0.0;
          uniforms.uDrag.value += (targetDrag - uniforms.uDrag.value) * 0.12;
        }
        uniforms.uTheme.value += (themeTargetRef.current - uniforms.uTheme.value) * 0.12;
        uniforms.uTime.value += dt;
        renderer.render(scene, camera);
      }

      rafId = requestAnimationFrame(renderFrame);
    };

    rafId = requestAnimationFrame(renderFrame);

    return () => {
      teardownLoop();
      unsubJobs();
      io?.disconnect();
      window.removeEventListener('resize', handleResize);
      geometry.dispose();
      material.dispose();
      renderer?.dispose();
    };
  }, [motion, motion?.reducedMotion]);

  if (degraded || motion?.reducedMotion) {
    return null;
  }

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="fixed inset-0 w-full h-full pointer-events-none -z-10"
    />
  );
}
