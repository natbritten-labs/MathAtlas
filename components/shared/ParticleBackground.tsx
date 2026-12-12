'use client';

import { useEffect, useRef } from 'react';
import { getAtlas, type AtlasId } from '@/lib/atlases';
import { PARTICLE_SHAPES, SHAPE_STRETCH } from './particleShapes';

interface Particle {
  x: number;
  y: number;
  /** Where the particle is heading, in shape coordinates (about [-1, 1]²) */
  nx: number;
  ny: number;
  size: number;
  alpha: number;
  /** Drifting rainbow hue, and the hue actually drawn, which eases toward the atlas's colour */
  hue: number;
  shownHue: number;
  phase: number;
  speed: number;
}

interface ShapeRef {
  atlas: AtlasId;
  index: number;
}

interface Transition {
  from: Float32Array;
  to: ShapeRef;
  start: number;
  duration: number;
}

const PARTICLE_COUNT = 300;
const MOUSE_RADIUS = 150;
const MOUSE_STRENGTH = 30;
const TRANSITION_DURATION = 3000;
const CURVE_HOLD_DURATION = 4000;
/** Switching atlas re-forms the particles faster than the idle cycle does */
const ATLAS_TRANSITION_DURATION = 1500;

interface ParticleBackgroundProps {
  /** Tint particles with the surrounding [data-accent] colour instead of the rainbow */
  accent?: boolean;
  /** Trace this atlas's shapes in its colours; defaults to MathAtlas's curves */
  atlas?: AtlasId;
}

function shapePoint({ atlas, index }: ShapeRef, i: number): readonly [number, number] {
  const [x, y] = PARTICLE_SHAPES[atlas][index](i, PARTICLE_COUNT);
  return [x * SHAPE_STRETCH[atlas], y];
}

/** Shortest signed step from one hue to another, in degrees */
function hueStep(from: number, to: number): number {
  return ((((to - from) % 360) + 540) % 360) - 180;
}

export default function ParticleBackground({ accent = false, atlas = 'math' }: ParticleBackgroundProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  // The animation loop reads the atlas from a ref, so changing it re-forms
  // the particles instead of restarting the effect
  const atlasRef = useRef(atlas);
  const switchAtlasRef = useRef<(atlas: AtlasId) => void>(() => {});

  useEffect(() => {
    atlasRef.current = atlas;
    switchAtlasRef.current(atlas);
  }, [atlas]);

  useEffect(() => {
    const container = containerRef.current;
    const canvas = canvasRef.current;
    if (!canvas || !container) return;

    const ctx = canvas.getContext('2d', { alpha: true });
    if (!ctx) return;

    // The site is dark-only via a class on <html>, not the OS preference
    const isDark = document.documentElement.classList.contains('dark');
    // The accent is passed to the canvas as-is (browsers may resolve it to lab()),
    // so tinted particles carry their alpha through globalAlpha instead
    const tint = accent
      ? getComputedStyle(container).getPropertyValue('--module-accent').trim() || null
      : null;
    const colorFor = (hue: number, alpha: number) => {
      ctx.globalAlpha = tint ? alpha : 1;
      if (tint) return tint;
      return isDark ? `hsla(${hue}, 70%, 65%, ${alpha})` : `hsla(${hue}, 60%, 45%, ${alpha})`;
    };

    let size = { width: 0, height: 0 };
    let particles: Particle[] = [];
    let shape: ShapeRef = { atlas: atlasRef.current, index: 0 };
    let transition: Transition | null = null;
    let lastChange = performance.now();
    const mouse = { x: -1000, y: -1000 };

    const target = (i: number, now: number): readonly [number, number] => {
      if (!transition) return shapePoint(shape, i);
      const t = Math.min(1, (now - transition.start) / transition.duration);
      const ease = t * t * (3 - 2 * t);
      const [x, y] = shapePoint(transition.to, i);
      const fx = transition.from[2 * i];
      const fy = transition.from[2 * i + 1];
      return [fx + (x - fx) * ease, fy + (y - fy) * ease];
    };

    /** Blend from wherever the particles are heading now to another shape */
    const beginTransition = (to: ShapeRef, duration: number) => {
      const from = new Float32Array(PARTICLE_COUNT * 2);
      particles.forEach((p, i) => {
        from[2 * i] = p.nx;
        from[2 * i + 1] = p.ny;
      });
      transition = { from, to, start: performance.now(), duration };
    };

    switchAtlasRef.current = (next) => {
      if ((transition?.to.atlas ?? shape.atlas) === next) return;
      beginTransition({ atlas: next, index: 0 }, ATLAS_TRANSITION_DURATION);
    };

    const layout = () => ({
      scale: Math.min(size.width, size.height) * 0.38,
      centerX: size.width / 2,
      centerY: size.height / 2,
    });

    const resize = () => {
      const rect = container.getBoundingClientRect();
      const dpr = window.devicePixelRatio || 1;
      canvas.width = rect.width * dpr;
      canvas.height = rect.height * dpr;
      canvas.style.width = `${rect.width}px`;
      canvas.style.height = `${rect.height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      size = { width: rect.width, height: rect.height };

      if (particles.length === 0) {
        const { scale, centerX, centerY } = layout();
        particles = Array.from({ length: PARTICLE_COUNT }, (_, i) => {
          const [nx, ny] = shapePoint(shape, i);
          const hue = (i / PARTICLE_COUNT) * 360;
          return {
            x: centerX + nx * scale + (Math.random() - 0.5) * 20,
            y: centerY + ny * scale + (Math.random() - 0.5) * 20,
            nx,
            ny,
            size: Math.random() * 1.5 + 0.5,
            alpha: Math.random() * 0.5 + 0.15,
            hue,
            shownHue: hue,
            phase: Math.random() * Math.PI * 2,
            speed: Math.random() * 0.3 + 0.1,
          };
        });
      }
    };

    resize();
    window.addEventListener('resize', resize);

    const handleMouseMove = (e: MouseEvent) => {
      const rect = canvas.getBoundingClientRect();
      mouse.x = e.clientX - rect.left;
      mouse.y = e.clientY - rect.top;
    };
    const handleMouseLeave = () => {
      mouse.x = -1000;
      mouse.y = -1000;
    };
    container.addEventListener('mousemove', handleMouseMove);
    container.addEventListener('mouseleave', handleMouseLeave);

    let frame = 0;
    const animate = (now: number) => {
      const { width, height } = size;
      ctx.clearRect(0, 0, width, height);

      if (!transition && now - lastChange > CURVE_HOLD_DURATION) {
        const count = PARTICLE_SHAPES[shape.atlas].length;
        beginTransition({ atlas: shape.atlas, index: (shape.index + 1) % count }, TRANSITION_DURATION);
      }
      if (transition && now - transition.start >= transition.duration) {
        shape = transition.to;
        transition = null;
        lastChange = now;
      }

      const { scale, centerX, centerY } = layout();
      const atlasHue = getAtlas(transition?.to.atlas ?? shape.atlas).hue;

      // Update particles
      for (let i = 0; i < particles.length; i++) {
        const p = particles[i];
        [p.nx, p.ny] = target(i, now);

        let goalX = centerX + p.nx * scale + Math.sin(now * 0.001 * p.speed + p.phase) * 3;
        let goalY = centerY + p.ny * scale + Math.cos(now * 0.001 * p.speed + p.phase + 1) * 3;

        const dxm = p.x - mouse.x;
        const dym = p.y - mouse.y;
        const distMouse = Math.sqrt(dxm * dxm + dym * dym);
        if (distMouse < MOUSE_RADIUS && distMouse > 0) {
          const force = (1 - distMouse / MOUSE_RADIUS) * MOUSE_STRENGTH;
          goalX += (dxm / distMouse) * force;
          goalY += (dym / distMouse) * force;
        }

        p.x += (goalX - p.x) * 0.04;
        p.y += (goalY - p.y) * 0.04;

        p.hue = (p.hue + 0.05) % 360;
        // Sister atlases keep a narrow band of hues around their colour
        const goalHue = atlasHue === null ? p.hue : atlasHue + 22 * Math.sin((p.hue * Math.PI) / 180);
        p.shownHue = (p.shownHue + hueStep(p.shownHue, goalHue) * 0.05 + 360) % 360;
      }

      // Draw connection lines
      const connectionAlpha = isDark ? 0.08 : 0.05;
      for (let i = 0; i < particles.length; i++) {
        const p = particles[i];
        for (let j = i + 1; j < Math.min(i + 8, particles.length); j++) {
          const q = particles[j];
          const dist = Math.hypot(p.x - q.x, p.y - q.y);
          if (dist < 50) {
            ctx.beginPath();
            ctx.moveTo(p.x, p.y);
            ctx.lineTo(q.x, q.y);
            ctx.strokeStyle = colorFor(p.shownHue + hueStep(p.shownHue, q.shownHue) / 2, connectionAlpha * (1 - dist / 50));
            ctx.lineWidth = 0.5;
            ctx.stroke();
          }
        }
      }

      // Draw particles
      for (const p of particles) {
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
        ctx.fillStyle = colorFor(p.shownHue, isDark ? p.alpha : p.alpha * 0.7);
        ctx.fill();
      }

      frame = requestAnimationFrame(animate);
    };

    frame = requestAnimationFrame(animate);

    return () => {
      cancelAnimationFrame(frame);
      switchAtlasRef.current = () => {};
      window.removeEventListener('resize', resize);
      container.removeEventListener('mousemove', handleMouseMove);
      container.removeEventListener('mouseleave', handleMouseLeave);
    };
  }, [accent]);

  return (
    <div ref={containerRef} className="absolute inset-0 overflow-hidden">
      <canvas ref={canvasRef} className="absolute inset-0" aria-hidden="true" />
    </div>
  );
}
