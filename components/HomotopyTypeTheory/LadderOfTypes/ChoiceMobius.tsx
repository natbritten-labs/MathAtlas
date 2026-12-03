'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
import { ActionButton, ToggleButton } from '@/components/shared/DemoControls';

const N = 12; // number of marked fibers around the base
const HEIGHT = 460;
const T0 = -Math.PI / 2; // the seam / starting fiber sits at the top
const TWO_PI = Math.PI * 2;
const FAIL_HOLD_MS = 1300;
const UNWIND_MS = 750;

type Phase = 'building' | 'failhold' | 'unwind' | 'closed';

interface Banner {
  tone: 'fail' | 'ok' | 'info';
  text: string;
}

interface Geom {
  cx: number;
  cy: number;
  mid: number;
  amp: number;
}

interface Palette {
  bg: string;
  band: string;
  strandA: string;
  strandB: string;
  fiber: string;
  section: string;
  fail: string;
  ok: string;
  label: string;
  faint: string;
  dotBg: string;
}

const DARK: Palette = {
  bg: '#030712',
  band: 'rgba(139, 92, 246, 0.07)',
  strandA: '#8b5cf6',
  strandB: '#22d3ee',
  fiber: '#374151',
  section: '#fbbf24',
  fail: '#f87171',
  ok: '#34d399',
  label: '#9ca3af',
  faint: '#6b7280',
  dotBg: '#111827',
};

const LIGHT: Palette = {
  bg: '#f9fafb',
  band: 'rgba(124, 58, 237, 0.08)',
  strandA: '#7c3aed',
  strandB: '#0e7490',
  fiber: '#d1d5db',
  section: '#d97706',
  fail: '#dc2626',
  ok: '#059669',
  label: '#4b5563',
  faint: '#9ca3af',
  dotBg: '#ffffff',
};

/** Radius of strand k over base parameter t ∈ [0, 2π]. Twisted: half-twist, the strands swap after one loop. */
function strandRadius(g: Geom, k: number, t: number, twisted: boolean): number {
  if (twisted) return g.mid + g.amp * Math.cos(t / 2 + k * Math.PI);
  return g.mid + g.amp * (k === 0 ? 1 : -1);
}

function strandPoint(g: Geom, k: number, t: number, twisted: boolean): { x: number; y: number } {
  const r = strandRadius(g, k, t, twisted);
  const a = T0 + t;
  return { x: g.cx + r * Math.cos(a), y: g.cy + r * Math.sin(a) };
}

function stationT(i: number): number {
  return (i / N) * TWO_PI;
}

interface MutableState {
  phase: Phase;
  phaseStart: number;
  choices: number[];
  twisted: boolean;
  dark: boolean;
}

/**
 * The twisted double cover as a choice machine: a circular base (the space of
 * all two-element types) with a two-strand fiber bundle drawn as an annulus,
 * strands crossing once (a half-twist). Every fiber has two points; click one
 * point in each fiber, sweeping around, to build a section. On the twisted
 * bundle the strand comes back swapped, so the section can never close — the
 * axiom of choice fails over this base. Untwist and it closes fine.
 */
export function ChoiceMobius({ className = '' }: { className?: string }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const wrapRef = useRef<HTMLDivElement>(null);
  const stateRef = useRef<MutableState>({
    phase: 'building',
    phaseStart: 0,
    choices: [],
    twisted: true,
    dark: true,
  });
  const [twisted, setTwistedState] = useState(true);
  const [banner, setBanner] = useState<Banner | null>(null);

  const geom = (w: number, h: number): Geom => {
    const cx = w / 2;
    const cy = h / 2;
    const mid = Math.min(w, h) / 2 - 56;
    const amp = Math.min(32, mid * 0.24);
    return { cx, cy, mid, amp };
  };

  const draw = useCallback((now: number) => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) return;
    const s = stateRef.current;
    const p = s.dark ? DARK : LIGHT;
    const dpr = window.devicePixelRatio || 1;
    const w = canvas.width / dpr;
    const h = canvas.height / dpr;
    const g = geom(w, h);

    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.fillStyle = p.bg;
    ctx.fillRect(0, 0, w, h);

    // The annulus band containing the bundle
    ctx.beginPath();
    ctx.arc(g.cx, g.cy, g.mid + g.amp + 16, 0, TWO_PI);
    ctx.arc(g.cx, g.cy, g.mid - g.amp - 16, 0, TWO_PI, true);
    ctx.fillStyle = p.band;
    ctx.fill();

    // The base circle label, in the middle
    ctx.textAlign = 'center';
    ctx.fillStyle = p.label;
    ctx.font = '12px ui-sans-serif, system-ui, sans-serif';
    ctx.fillText('the base circle:', g.cx, g.cy - 10);
    ctx.fillText('the space of all', g.cx, g.cy + 8);
    ctx.fillText('two-element types', g.cx, g.cy + 24);

    // Seam tick at the starting fiber
    const seamIn = { x: g.cx, y: g.cy - (g.mid - g.amp - 22) };
    const seamOut = { x: g.cx, y: g.cy - (g.mid + g.amp + 22) };
    ctx.beginPath();
    ctx.moveTo(seamIn.x, seamIn.y);
    ctx.lineTo(seamOut.x, seamOut.y);
    ctx.strokeStyle = p.faint;
    ctx.lineWidth = 1;
    ctx.setLineDash([3, 4]);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = p.faint;
    ctx.font = '10px ui-sans-serif, system-ui, sans-serif';
    ctx.fillText('start', g.cx, seamOut.y - 6);

    // The two strands
    for (const k of [0, 1]) {
      ctx.beginPath();
      for (let t = 0; t <= TWO_PI + 0.001; t += 0.03) {
        const pt = strandPoint(g, k, Math.min(t, TWO_PI), s.twisted);
        if (t === 0) ctx.moveTo(pt.x, pt.y);
        else ctx.lineTo(pt.x, pt.y);
      }
      ctx.strokeStyle = k === 0 ? p.strandA : p.strandB;
      ctx.lineWidth = 2;
      ctx.globalAlpha = 0.85;
      ctx.stroke();
      ctx.globalAlpha = 1;
    }

    // Crossing marker where the strands swap places
    if (s.twisted) {
      const cross = { x: g.cx + g.mid * Math.cos(T0 + Math.PI), y: g.cy + g.mid * Math.sin(T0 + Math.PI) };
      ctx.beginPath();
      ctx.arc(cross.x, cross.y, 6, 0, TWO_PI);
      ctx.strokeStyle = p.faint;
      ctx.lineWidth = 1;
      ctx.stroke();
      ctx.fillStyle = p.faint;
      ctx.fillText('the half-twist', cross.x, cross.y + 22);
    }

    // Fibers: a faint radial segment plus two clickable points
    const nextIndex = s.phase === 'building' ? s.choices.length : -1;
    for (let i = 0; i < N; i++) {
      const t = stationT(i);
      const p0 = strandPoint(g, 0, t, s.twisted);
      const p1 = strandPoint(g, 1, t, s.twisted);
      ctx.beginPath();
      ctx.moveTo(p0.x, p0.y);
      ctx.lineTo(p1.x, p1.y);
      ctx.strokeStyle = p.fiber;
      ctx.lineWidth = 1;
      ctx.stroke();

      for (const k of [0, 1]) {
        const pt = strandPoint(g, k, t, s.twisted);
        const chosen = s.choices[i] === k;
        const eligible =
          i === nextIndex && nextIndex < N && (i === 0 || k === s.choices[i - 1]);
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, 6, 0, TWO_PI);
        ctx.fillStyle = chosen ? p.section : p.dotBg;
        ctx.fill();
        ctx.strokeStyle = chosen ? p.section : k === 0 ? p.strandA : p.strandB;
        ctx.lineWidth = 1.5;
        ctx.stroke();
        if (eligible) {
          const pulse = 0.35 + 0.3 * Math.sin(now / 220);
          ctx.beginPath();
          ctx.arc(pt.x, pt.y, 11, 0, TWO_PI);
          ctx.strokeStyle = p.section;
          ctx.globalAlpha = pulse;
          ctx.lineWidth = 2;
          ctx.stroke();
          ctx.globalAlpha = 1;
        }
      }
    }

    // The section built so far, drawn along the followed strand
    const k0 = s.choices[0];
    let extent = Math.max(0, s.choices.length - 1); // in station units
    if (s.phase === 'closed') extent = N;
    if (s.phase === 'unwind') {
      const prog = Math.min(1, (now - s.phaseStart) / UNWIND_MS);
      extent = (N - 1) * (1 - prog);
    }
    if (s.choices.length > 0 && extent > 0) {
      const tEnd = extent * (TWO_PI / N);
      ctx.beginPath();
      for (let t = 0; t <= tEnd + 0.0001; t += 0.02) {
        const pt = strandPoint(g, k0, Math.min(t, tEnd), s.twisted);
        if (t === 0) ctx.moveTo(pt.x, pt.y);
        else ctx.lineTo(pt.x, pt.y);
      }
      ctx.strokeStyle = p.section;
      ctx.lineWidth = 3.5;
      ctx.lineCap = 'round';
      ctx.stroke();
    }

    // Failure: the phantom continuation arrives at the wrong point of the start fiber
    if (s.phase === 'failhold' && s.choices.length === N) {
      const tStart = stationT(N - 1);
      ctx.beginPath();
      for (let t = tStart; t <= TWO_PI + 0.0001; t += 0.02) {
        const pt = strandPoint(g, k0, Math.min(t, TWO_PI), s.twisted);
        if (t === tStart) ctx.moveTo(pt.x, pt.y);
        else ctx.lineTo(pt.x, pt.y);
      }
      ctx.strokeStyle = p.fail;
      ctx.lineWidth = 3.5;
      ctx.setLineDash([7, 5]);
      ctx.stroke();
      ctx.setLineDash([]);

      // The gap: the strand returns at the OTHER point of the fiber
      const arrive = strandPoint(g, k0, TWO_PI, s.twisted);
      const wanted = strandPoint(g, k0, 0, s.twisted);
      ctx.beginPath();
      const mx = (arrive.x + wanted.x) / 2;
      ctx.moveTo(arrive.x, arrive.y);
      ctx.lineTo(mx - 6, (arrive.y + wanted.y) / 2);
      ctx.lineTo(mx + 6, (arrive.y + wanted.y) / 2);
      ctx.lineTo(wanted.x, wanted.y);
      ctx.strokeStyle = p.fail;
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.fillStyle = p.fail;
      ctx.font = 'bold 14px ui-sans-serif, system-ui, sans-serif';
      ctx.fillText('✕ swapped', g.cx + g.mid + g.amp - 4, g.cy - g.mid + 4);
    }

    if (s.phase === 'closed') {
      ctx.fillStyle = p.ok;
      ctx.font = 'bold 12px ui-sans-serif, system-ui, sans-serif';
      ctx.fillText('section closed', g.cx, g.cy + 46);
    }
  }, []);

  // Animation / render loop, with cleanup
  useEffect(() => {
    let raf = 0;
    const tick = (now: number) => {
      const s = stateRef.current;
      if (s.phase === 'failhold' && now - s.phaseStart > FAIL_HOLD_MS) {
        s.phase = 'unwind';
        s.phaseStart = now;
      } else if (s.phase === 'unwind' && now - s.phaseStart > UNWIND_MS) {
        s.phase = 'building';
        s.choices = [];
      }
      draw(now);
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [draw]);

  // Resize handling
  useEffect(() => {
    const wrap = wrapRef.current;
    const canvas = canvasRef.current;
    if (!wrap || !canvas) return;
    const resize = () => {
      const dpr = window.devicePixelRatio || 1;
      const w = Math.max(320, wrap.clientWidth);
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(HEIGHT * dpr);
      canvas.style.width = `${w}px`;
      canvas.style.height = `${HEIGHT}px`;
    };
    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(wrap);
    return () => ro.disconnect();
  }, []);

  // Dark-mode awareness: Tailwind's dark class, with a media-query fallback
  useEffect(() => {
    const root = document.documentElement;
    const mq = window.matchMedia('(prefers-color-scheme: dark)');
    const update = () => {
      stateRef.current.dark = root.classList.contains('dark') || mq.matches;
    };
    update();
    const mo = new MutationObserver(update);
    mo.observe(root, { attributes: true, attributeFilter: ['class'] });
    mq.addEventListener('change', update);
    return () => {
      mo.disconnect();
      mq.removeEventListener('change', update);
    };
  }, []);

  const handleClick = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const s = stateRef.current;
    const canvas = canvasRef.current;
    if (!canvas || s.phase !== 'building' || s.choices.length >= N) return;
    const rect = canvas.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    const g = geom(rect.width, rect.height);

    // Which fiber point was clicked?
    let hit: { i: number; k: number } | null = null;
    for (let i = 0; i < N; i++) {
      for (const k of [0, 1]) {
        const pt = strandPoint(g, k, stationT(i), s.twisted);
        if (Math.hypot(x - pt.x, y - pt.y) < 15) hit = { i, k };
      }
    }
    if (!hit) return;
    const next = s.choices.length;
    if (hit.i !== next) {
      setBanner({
        tone: 'info',
        text: 'One fiber at a time — sweep around in order. The highlighted fiber is next.',
      });
      return;
    }
    if (next > 0 && hit.k !== s.choices[next - 1]) {
      setBanner({
        tone: 'info',
        text: 'That jump is discontinuous — a section has to follow the strand it is on.',
      });
      return;
    }
    s.choices = [...s.choices, hit.k];
    setBanner(null);
    if (s.choices.length === N) {
      if (s.twisted) {
        s.phase = 'failhold';
        s.phaseStart = performance.now();
        setBanner({
          tone: 'fail',
          text: 'No continuous choice. Following the strand all the way around, you arrive at the OTHER point of the starting fiber — the section cannot close.',
        });
      } else {
        s.phase = 'closed';
        setBanner({
          tone: 'ok',
          text: 'The section closes: with the twist removed, the bundle is trivial and picking the same strand everywhere is a perfectly continuous choice function.',
        });
      }
    }
  };

  const setTwisted = (value: boolean) => {
    const s = stateRef.current;
    s.twisted = value;
    s.phase = 'building';
    s.choices = [];
    setTwistedState(value);
    setBanner(null);
  };

  const reset = () => {
    const s = stateRef.current;
    s.phase = 'building';
    s.choices = [];
    setBanner(null);
  };

  return (
    <div className={`space-y-3 ${className}`}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-sm text-muted-foreground">Bundle:</span>
          <ToggleButton pressed={twisted} onPressedChange={() => setTwisted(true)}>
            twisted — the Möbius double cover
          </ToggleButton>
          <ToggleButton pressed={!twisted} onPressedChange={() => setTwisted(false)}>
            untwist — a trivial cover
          </ToggleButton>
        </div>
        <ActionButton onClick={reset}>
          Reset
        </ActionButton>
      </div>

      <div
        ref={wrapRef}
        className="relative rounded-lg border border-border bg-gray-50 dark:bg-gray-950 overflow-hidden"
      >
        {banner && banner.tone === 'fail' && (
          <div className="absolute top-2 left-1/2 -translate-x-1/2 z-10 px-4 py-1.5 rounded-md bg-rose-600/90 text-white text-xs font-semibold shadow">
            no continuous choice
          </div>
        )}
        {banner && banner.tone === 'ok' && (
          <div className="absolute top-2 left-1/2 -translate-x-1/2 z-10 px-4 py-1.5 rounded-md bg-emerald-600/90 text-white text-xs font-semibold shadow">
            section closed — continuous choice exists
          </div>
        )}
        <canvas ref={canvasRef} onClick={handleClick} className="block cursor-pointer select-none" />
      </div>

      <div className="bg-muted/50 rounded-md p-4 min-h-[72px]">
        <p
          className={`text-sm ${
            banner?.tone === 'fail'
              ? 'text-rose-700 dark:text-rose-300'
              : banner?.tone === 'ok'
                ? 'text-emerald-700 dark:text-emerald-300'
                : 'text-muted-foreground'
          }`}
        >
          {banner?.text ??
            'Each spoke is a fiber with two points. Click one point in the highlighted fiber, then sweep around the circle picking one point per fiber — you are building a section of the bundle.'}
        </p>
      </div>

      <p className="text-xs text-muted-foreground">
        Every fiber is inhabited — two candidates over every point of the base — yet there is no
        choice function: no continuous way to pick one point per fiber, because following any
        strand around the loop brings you back swapped. The axiom of choice fails over this base.
      </p>
      <p className="text-xs text-muted-foreground">
        The same twist is why untruncated excluded middle contradicts univalence: a uniform chooser,
        transported around the swap loop of Bool that univalence puts in the universe, would have to
        be a fixed point of the swap — and the swap has none.
      </p>
    </div>
  );
}
