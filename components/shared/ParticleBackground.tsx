'use client';

import { useEffect, useRef, useCallback } from 'react';

interface Particle {
  x: number;
  y: number;
  targetX: number;
  targetY: number;
  baseX: number;
  baseY: number;
  size: number;
  alpha: number;
  hue: number;
  phase: number;
  speed: number;
}

type CurveType = 'lissajous' | 'spiral' | 'rose' | 'hypotrochoid';

interface CurveParams {
  type: CurveType;
  a: number;
  b: number;
  delta: number;
  spiralRate: number;
  petalK: number;
  R: number;
  rInner: number;
  d: number;
}

const CURVE_PRESETS: CurveParams[] = [
  { type: 'lissajous', a: 3, b: 2, delta: Math.PI / 2, spiralRate: 0, petalK: 0, R: 0, rInner: 0, d: 0 },
  { type: 'lissajous', a: 5, b: 4, delta: Math.PI / 4, spiralRate: 0, petalK: 0, R: 0, rInner: 0, d: 0 },
  { type: 'lissajous', a: 3, b: 4, delta: Math.PI / 3, spiralRate: 0, petalK: 0, R: 0, rInner: 0, d: 0 },
  { type: 'spiral', a: 0, b: 0, delta: 0, spiralRate: 0.15, petalK: 0, R: 0, rInner: 0, d: 0 },
  { type: 'spiral', a: 0, b: 0, delta: 0, spiralRate: 0.08, petalK: 0, R: 0, rInner: 0, d: 0 },
  { type: 'rose', a: 0, b: 0, delta: 0, spiralRate: 0, petalK: 5, R: 0, rInner: 0, d: 0 },
  { type: 'rose', a: 0, b: 0, delta: 0, spiralRate: 0, petalK: 7, R: 0, rInner: 0, d: 0 },
  { type: 'rose', a: 0, b: 0, delta: 0, spiralRate: 0, petalK: 3, R: 0, rInner: 0, d: 0 },
  { type: 'hypotrochoid', a: 0, b: 0, delta: 0, spiralRate: 0, petalK: 0, R: 5, rInner: 3, d: 3.5 },
  { type: 'hypotrochoid', a: 0, b: 0, delta: 0, spiralRate: 0, petalK: 0, R: 7, rInner: 2, d: 2.5 },
];

function getCurvePoint(
  t: number,
  curve: CurveParams,
  scale: number,
  centerX: number,
  centerY: number
): { x: number; y: number } {
  let x = 0, y = 0;

  switch (curve.type) {
    case 'lissajous':
      x = Math.sin(curve.a * t + curve.delta);
      y = Math.sin(curve.b * t);
      break;
    case 'spiral': {
      const r = curve.spiralRate * t;
      x = r * Math.cos(t);
      y = r * Math.sin(t);
      const maxR = curve.spiralRate * Math.PI * 6;
      x /= maxR;
      y /= maxR;
      break;
    }
    case 'rose': {
      const rRose = Math.cos(curve.petalK * t);
      x = rRose * Math.cos(t);
      y = rRose * Math.sin(t);
      break;
    }
    case 'hypotrochoid': {
      const diff = curve.R - curve.rInner;
      const ratio = diff / curve.rInner;
      x = diff * Math.cos(t) + curve.d * Math.cos(ratio * t);
      y = diff * Math.sin(t) - curve.d * Math.sin(ratio * t);
      const maxVal = diff + curve.d;
      x /= maxVal;
      y /= maxVal;
      break;
    }
  }

  return {
    x: centerX + x * scale,
    y: centerY + y * scale,
  };
}

const PARTICLE_COUNT = 300;
const MOUSE_RADIUS = 150;
const MOUSE_STRENGTH = 30;
const TRANSITION_DURATION = 3000;
const CURVE_HOLD_DURATION = 4000;

interface ParticleBackgroundProps {
  /** Tint particles with the surrounding [data-accent] colour instead of the rainbow */
  accent?: boolean;
}

export default function ParticleBackground({ accent = false }: ParticleBackgroundProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const mouseRef = useRef({ x: -1000, y: -1000 });
  const particlesRef = useRef<Particle[]>([]);
  const animFrameRef = useRef<number>(0);
  const curveIndexRef = useRef(0);
  const nextCurveIndexRef = useRef(1);
  const transitionStartRef = useRef(0);
  const isTransitioningRef = useRef(false);
  const lastCurveChangeRef = useRef(0);
  const isDarkRef = useRef(false);
  const sizeRef = useRef({ width: 0, height: 0 });

  const initParticles = useCallback((width: number, height: number) => {
    const particles: Particle[] = [];
    const curve = CURVE_PRESETS[0];
    const scale = Math.min(width, height) * 0.38;
    const centerX = width / 2;
    const centerY = height / 2;

    for (let i = 0; i < PARTICLE_COUNT; i++) {
      const t = (i / PARTICLE_COUNT) * Math.PI * 2 * 3;
      const point = getCurvePoint(t, curve, scale, centerX, centerY);

      particles.push({
        x: point.x + (Math.random() - 0.5) * 20,
        y: point.y + (Math.random() - 0.5) * 20,
        targetX: point.x,
        targetY: point.y,
        baseX: point.x,
        baseY: point.y,
        size: Math.random() * 1.5 + 0.5,
        alpha: Math.random() * 0.5 + 0.15,
        hue: (i / PARTICLE_COUNT) * 360,
        phase: Math.random() * Math.PI * 2,
        speed: Math.random() * 0.3 + 0.1,
      });
    }
    return particles;
  }, []);

  const updateTargets = useCallback((width: number, height: number, curveIdx: number, blend?: { nextIdx: number; t: number }) => {
    const particles = particlesRef.current;
    const scale = Math.min(width, height) * 0.38;
    const centerX = width / 2;
    const centerY = height / 2;
    const curve = CURVE_PRESETS[curveIdx];

    for (let i = 0; i < particles.length; i++) {
      const t = (i / particles.length) * Math.PI * 2 * 3;
      const point = getCurvePoint(t, curve, scale, centerX, centerY);

      if (blend) {
        const nextCurve = CURVE_PRESETS[blend.nextIdx];
        const nextPoint = getCurvePoint(t, nextCurve, scale, centerX, centerY);
        const ease = blend.t * blend.t * (3 - 2 * blend.t);
        particles[i].targetX = point.x + (nextPoint.x - point.x) * ease;
        particles[i].targetY = point.y + (nextPoint.y - point.y) * ease;
      } else {
        particles[i].targetX = point.x;
        particles[i].targetY = point.y;
      }

      particles[i].baseX = particles[i].targetX;
      particles[i].baseY = particles[i].targetY;
    }
  }, []);

  useEffect(() => {
    const container = containerRef.current;
    const canvas = canvasRef.current;
    if (!canvas || !container) return;

    const ctx = canvas.getContext('2d', { alpha: true });
    if (!ctx) return;

    // The site is dark-only via a class on <html>, not the OS preference
    isDarkRef.current = document.documentElement.classList.contains('dark');
    // The accent is passed to the canvas as-is (browsers may resolve it to lab()),
    // so tinted particles carry their alpha through globalAlpha instead
    const tint = accent
      ? getComputedStyle(container).getPropertyValue('--module-accent').trim() || null
      : null;
    const colorFor = (hue: number, alpha: number) => {
      ctx.globalAlpha = tint ? alpha : 1;
      if (tint) return tint;
      return isDarkRef.current
        ? `hsla(${hue}, 70%, 65%, ${alpha})`
        : `hsla(${hue}, 60%, 45%, ${alpha})`;
    };

    const resize = () => {
      const rect = container.getBoundingClientRect();
      const dpr = window.devicePixelRatio || 1;
      const width = rect.width;
      const height = rect.height;

      canvas.width = width * dpr;
      canvas.height = height * dpr;
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      sizeRef.current = { width, height };

      if (particlesRef.current.length === 0) {
        particlesRef.current = initParticles(width, height);
        lastCurveChangeRef.current = performance.now();
      } else {
        updateTargets(width, height, curveIndexRef.current);
      }
    };

    resize();
    window.addEventListener('resize', resize);

    const handleMouseMove = (e: MouseEvent) => {
      const rect = canvas.getBoundingClientRect();
      mouseRef.current.x = e.clientX - rect.left;
      mouseRef.current.y = e.clientY - rect.top;
    };

    const handleMouseLeave = () => {
      mouseRef.current.x = -1000;
      mouseRef.current.y = -1000;
    };

    container.addEventListener('mousemove', handleMouseMove);
    container.addEventListener('mouseleave', handleMouseLeave);

    const animate = (now: number) => {
      const { width, height } = sizeRef.current;
      const particles = particlesRef.current;

      ctx.clearRect(0, 0, width, height);

      const timeSinceChange = now - lastCurveChangeRef.current;

      if (!isTransitioningRef.current && timeSinceChange > CURVE_HOLD_DURATION) {
        isTransitioningRef.current = true;
        transitionStartRef.current = now;
        nextCurveIndexRef.current = (curveIndexRef.current + 1) % CURVE_PRESETS.length;
      }

      if (isTransitioningRef.current) {
        const transitionProgress = Math.min(1, (now - transitionStartRef.current) / TRANSITION_DURATION);
        updateTargets(width, height, curveIndexRef.current, {
          nextIdx: nextCurveIndexRef.current,
          t: transitionProgress,
        });

        if (transitionProgress >= 1) {
          isTransitioningRef.current = false;
          curveIndexRef.current = nextCurveIndexRef.current;
          lastCurveChangeRef.current = now;
        }
      }

      const mx = mouseRef.current.x;
      const my = mouseRef.current.y;

      const isDark = isDarkRef.current;
      const connectionAlpha = isDark ? 0.08 : 0.05;

      // Draw connection lines
      for (let i = 0; i < particles.length; i++) {
        const p = particles[i];
        for (let j = i + 1; j < Math.min(i + 8, particles.length); j++) {
          const q = particles[j];
          const dx = p.x - q.x;
          const dy = p.y - q.y;
          const dist = Math.sqrt(dx * dx + dy * dy);

          if (dist < 50) {
            const lineAlpha = connectionAlpha * (1 - dist / 50);
            const avgHue = (p.hue + q.hue) / 2;
            ctx.beginPath();
            ctx.moveTo(p.x, p.y);
            ctx.lineTo(q.x, q.y);
            ctx.strokeStyle = colorFor(avgHue, lineAlpha);
            ctx.lineWidth = 0.5;
            ctx.stroke();
          }
        }
      }

      // Update and draw particles
      for (let i = 0; i < particles.length; i++) {
        const p = particles[i];

        const oscillateX = Math.sin(now * 0.001 * p.speed + p.phase) * 3;
        const oscillateY = Math.cos(now * 0.001 * p.speed + p.phase + 1) * 3;

        let goalX = p.baseX + oscillateX;
        let goalY = p.baseY + oscillateY;

        const dxm = p.x - mx;
        const dym = p.y - my;
        const distMouse = Math.sqrt(dxm * dxm + dym * dym);

        if (distMouse < MOUSE_RADIUS && distMouse > 0) {
          const force = (1 - distMouse / MOUSE_RADIUS) * MOUSE_STRENGTH;
          goalX += (dxm / distMouse) * force;
          goalY += (dym / distMouse) * force;
        }

        p.x += (goalX - p.x) * 0.04;
        p.y += (goalY - p.y) * 0.04;

        p.hue = (p.hue + 0.05) % 360;

        const alpha = isDark ? p.alpha : p.alpha * 0.7;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
        ctx.fillStyle = colorFor(p.hue, alpha);
        ctx.fill();
      }

      animFrameRef.current = requestAnimationFrame(animate);
    };

    animFrameRef.current = requestAnimationFrame(animate);

    return () => {
      cancelAnimationFrame(animFrameRef.current);
      window.removeEventListener('resize', resize);
      container.removeEventListener('mousemove', handleMouseMove);
      container.removeEventListener('mouseleave', handleMouseLeave);
    };
  }, [accent, initParticles, updateTargets]);

  return (
    <div ref={containerRef} className="absolute inset-0 overflow-hidden">
      <canvas
        ref={canvasRef}
        className="absolute inset-0"
        aria-hidden="true"
      />
    </div>
  );
}
