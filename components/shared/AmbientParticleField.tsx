'use client';

import { useEffect, useRef } from 'react';

/**
 * A sparse field of drifting dots behind the whole page. Density and
 * brightness fall off with distance from the element marked
 * [data-particle-origin] (the homepage title), so the field is busiest around
 * the hero and thins to a few faint dots further down.
 *
 * Particles live in page coordinates; one viewport-sized canvas draws only the
 * ones currently on screen.
 */

interface Dot {
  x: number;
  y: number;
  baseX: number;
  baseY: number;
  size: number;
  alpha: number;
  hue: number;
  phase: number;
  speed: number;
  wander: number;
}

/** Distance (px) at which the halo around the title has faded to ~37%. */
const FALLOFF = 800;
/** Acceptance probability far from the title, so a few dots remain everywhere. */
const FLOOR = 0.25;
/** One dot per this many square pixels of page, before the falloff. */
const AREA_PER_DOT = 700;
const MAX_DOTS = 4000;
const MOUSE_RADIUS = 120;
const MOUSE_STRENGTH = 18;

function weightAt(x: number, y: number, ox: number, oy: number) {
  const d = Math.hypot(x - ox, (y - oy) * 0.8);
  return FLOOR + (1 - FLOOR) * Math.exp(-((d / FALLOFF) ** 2));
}

function scatter(width: number, height: number, ox: number, oy: number): Dot[] {
  const candidates = Math.min(MAX_DOTS * 8, Math.round((width * height) / AREA_PER_DOT));
  const dots: Dot[] = [];
  for (let i = 0; i < candidates && dots.length < MAX_DOTS; i++) {
    const x = Math.random() * width;
    const y = Math.random() * height;
    const w = weightAt(x, y, ox, oy);
    if (Math.random() > w) continue;
    dots.push({
      x,
      y,
      baseX: x,
      baseY: y,
      size: Math.random() * 1.3 + 0.6,
      // Dots far from the title are dimmer as well as rarer.
      alpha: (Math.random() * 0.45 + 0.25) * (0.55 + 0.45 * w),
      hue: Math.random() * 360,
      phase: Math.random() * Math.PI * 2,
      speed: Math.random() * 0.25 + 0.08,
      wander: Math.random() * 10 + 6,
    });
  }
  return dots;
}

export function AmbientParticleField() {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d', { alpha: true });
    if (!canvas || !ctx) return;

    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let dots: Dot[] = [];
    let viewW = 0;
    let viewH = 0;
    let frame = 0;
    const mouse = { x: -1e4, y: -1e4 };

    const layout = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      viewW = window.innerWidth;
      viewH = window.innerHeight;
      canvas.width = viewW * dpr;
      canvas.height = viewH * dpr;
      canvas.style.width = `${viewW}px`;
      canvas.style.height = `${viewH}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      const origin = document.querySelector('[data-particle-origin]')?.getBoundingClientRect();
      const ox = origin ? origin.left + origin.width / 2 + window.scrollX : viewW / 2;
      const oy = origin ? origin.top + origin.height / 2 + window.scrollY : viewH / 3;
      dots = scatter(document.documentElement.scrollWidth, document.documentElement.scrollHeight, ox, oy);
    };

    const draw = (now: number) => {
      const top = window.scrollY;
      ctx.clearRect(0, 0, viewW, viewH);
      for (const p of dots) {
        if (!reduceMotion) {
          let goalX = p.baseX + Math.sin(now * 0.0004 * p.speed * 4 + p.phase) * p.wander;
          let goalY = p.baseY + Math.cos(now * 0.0003 * p.speed * 4 + p.phase * 1.3) * p.wander;
          const dx = p.x - mouse.x;
          const dy = p.y - (mouse.y + top);
          const dist = Math.hypot(dx, dy);
          if (dist < MOUSE_RADIUS && dist > 0) {
            const force = (1 - dist / MOUSE_RADIUS) * MOUSE_STRENGTH;
            goalX += (dx / dist) * force;
            goalY += (dy / dist) * force;
          }
          p.x += (goalX - p.x) * 0.03;
          p.y += (goalY - p.y) * 0.03;
          p.hue = (p.hue + 0.04) % 360;
        }

        const y = p.y - top;
        if (y < -4 || y > viewH + 4) continue;
        const twinkle = reduceMotion ? 1 : 0.65 + 0.35 * Math.sin(now * 0.001 * p.speed * 3 + p.phase);
        ctx.beginPath();
        ctx.arc(p.x - window.scrollX, y, p.size, 0, Math.PI * 2);
        ctx.fillStyle = `hsla(${p.hue}, 70%, 65%, ${p.alpha * twinkle})`;
        ctx.fill();
      }
      if (!reduceMotion) frame = requestAnimationFrame(draw);
    };

    let resizeTimer = 0;
    const onResize = () => {
      window.clearTimeout(resizeTimer);
      resizeTimer = window.setTimeout(() => {
        layout();
        if (reduceMotion) draw(0);
      }, 150);
    };
    const onScroll = () => {
      if (reduceMotion) draw(0);
    };
    const onMouseMove = (e: MouseEvent) => {
      mouse.x = e.clientX + window.scrollX;
      mouse.y = e.clientY;
    };
    const onMouseLeave = () => {
      mouse.x = -1e4;
      mouse.y = -1e4;
    };

    layout();
    if (reduceMotion) draw(0);
    else frame = requestAnimationFrame(draw);

    // The page grows as fonts and the grid settle; re-scatter when it does.
    const observer = new ResizeObserver(onResize);
    observer.observe(document.body);
    window.addEventListener('resize', onResize);
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('mousemove', onMouseMove, { passive: true });
    document.addEventListener('mouseleave', onMouseLeave);

    return () => {
      cancelAnimationFrame(frame);
      window.clearTimeout(resizeTimer);
      observer.disconnect();
      window.removeEventListener('resize', onResize);
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('mousemove', onMouseMove);
      document.removeEventListener('mouseleave', onMouseLeave);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-0"
    />
  );
}
