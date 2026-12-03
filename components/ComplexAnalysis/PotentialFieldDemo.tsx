'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { Complex } from '@/lib/complex/arithmetic';
import {
  contourLevels,
  electricField,
  fieldLineSegments,
  sampleRealPotential,
  type Charge,
  type Grid,
} from '@/lib/complex/electrostatics';
import {
  ActionButton,
  DemoControls,
  DemoFrame,
  DemoNote,
  DemoStat,
  OptionGroup,
  ToggleButton,
} from '@/components/shared/DemoControls';

const VIEW = 3; // the plane shows [−3, 3]²
const BOX = 600;
const LINES_PER_UNIT = 12;
const EQUIPOTENTIAL_STEP = 0.5;
const MAX_CHARGES = 10;
const toX = (re: number) => ((re + VIEW) / (2 * VIEW)) * BOX;
const toY = (im: number) => ((VIEW - im) / (2 * VIEW)) * BOX;

interface PlacedCharge extends Charge {
  id: number;
}

let nextId = 1;
const charge = (re: number, im: number, q: number): PlacedCharge => ({ id: nextId++, re, im, q });

const PRESETS: { label: string; make: () => PlacedCharge[] }[] = [
  { label: 'Single charge', make: () => [charge(0, 0, 1)] },
  { label: 'Dipole', make: () => [charge(-0.8, 0, 1), charge(0.8, 0, -1)] },
  { label: 'Like charges', make: () => [charge(-0.9, 0, 1), charge(0.9, 0, 1)] },
  {
    label: 'Quadrupole',
    make: () => [charge(-0.8, 0.8, 1), charge(0.8, 0.8, -1), charge(0.8, -0.8, 1), charge(-0.8, -0.8, -1)],
  },
  { label: '+2 and −1', make: () => [charge(-0.7, 0, 2), charge(0.9, 0.3, -1)] },
  {
    label: 'Parallel plates',
    make: () => [
      ...[-1.5, -0.5, 0.5, 1.5].map((x) => charge(x, 1, 1)),
      ...[-1.5, -0.5, 0.5, 1.5].map((x) => charge(x, -1, -1)),
    ],
  },
];

const GRID: Grid = { x0: -VIEW, y0: -VIEW, h: (2 * VIEW) / 240, nx: 241, ny: 241 };
const SHADE_N = 150;
const SHADE_GRID: Grid = { x0: -VIEW, y0: -VIEW, h: (2 * VIEW) / (SHADE_N - 1), nx: SHADE_N, ny: SHADE_N };

const fmt = (x: number, d = 2) => {
  const s = x.toFixed(d);
  return (/^-0\.?0*$/.test(s) ? s.slice(1) : s).replace('-', '−');
};
const signed = (q: number) => (q > 0 ? `+${q}` : `−${-q}`);

interface Particle {
  x: number;
  y: number;
  age: number;
}

/**
 * Electrostatics with draggable line charges. Equipotentials are level sets
 * of Re Ω and field lines are level sets of Im Ω, for Ω(z) = Σ qₖ log(z − zₖ).
 */
export function PotentialFieldDemo() {
  const [charges, setCharges] = useState<PlacedCharge[]>(() => PRESETS[1].make());
  const [selected, setSelected] = useState<number | null>(null);
  const [showEquipotentials, setShowEquipotentials] = useState(true);
  const [showFieldLines, setShowFieldLines] = useState(true);
  const [showShading, setShowShading] = useState(true);
  const [showParticles, setShowParticles] = useState(true);
  const [hover, setHover] = useState<{ V: number; E: number } | null>(null);
  const baseRef = useRef<HTMLCanvasElement>(null);
  const particleRef = useRef<HTMLCanvasElement>(null);
  const svgRef = useRef<SVGSVGElement>(null);
  const dragRef = useRef<{ id: number; dx: number; dy: number } | null>(null);
  const chargesRef = useRef(charges);
  useEffect(() => {
    chargesRef.current = charges;
  }, [charges]);

  /* ----- contours and shading (recomputed when the charges move) ----- */
  const fields = useMemo(() => {
    const plain = charges.map(({ re, im, q }) => ({ re, im, q }));
    const phi = sampleRealPotential(plain, GRID);
    // Skip cells right at a charge, where φ → ±∞ and every level piles up
    const near = (x: number, y: number) => plain.some((c) => Math.hypot(x - c.re, y - c.im) < 2 * GRID.h);
    const masked = phi.map((v, k) =>
      near(GRID.x0 + (k % GRID.nx) * GRID.h, GRID.y0 + Math.floor(k / GRID.nx) * GRID.h) ? NaN : v,
    );
    return {
      equipotentials: contourLevels(masked, GRID, EQUIPOTENTIAL_STEP),
      fieldLines: fieldLineSegments(plain, GRID, LINES_PER_UNIT),
      shade: sampleRealPotential(plain, SHADE_GRID),
    };
  }, [charges]);

  const drawBase = useCallback(() => {
    const canvas = baseRef.current;
    if (!canvas) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const size = Math.round(canvas.clientWidth * dpr);
    if (!size) return;
    if (canvas.width !== size || canvas.height !== size) {
      canvas.width = size;
      canvas.height = size;
    }
    const ctx = canvas.getContext('2d')!;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.fillStyle = '#0a0a1a';
    ctx.fillRect(0, 0, size, size);
    const s = size / BOX;
    ctx.setTransform(s, 0, 0, s, 0, 0);

    if (showShading) {
      const off = document.createElement('canvas');
      off.width = SHADE_N;
      off.height = SHADE_N;
      const octx = off.getContext('2d')!;
      const img = octx.createImageData(SHADE_N, SHADE_N);
      for (let j = 0; j < SHADE_N; j++) {
        for (let i = 0; i < SHADE_N; i++) {
          const V = -fields.shade[j * SHADE_N + i]; // V = −φ
          const t = Math.tanh(V / 2.5);
          const k = 4 * ((SHADE_N - 1 - j) * SHADE_N + i);
          const [r, g, b] = t > 0 ? [244, 63, 94] : [59, 130, 246];
          img.data[k] = r;
          img.data[k + 1] = g;
          img.data[k + 2] = b;
          img.data[k + 3] = Number.isFinite(t) ? Math.round(Math.abs(t) * 120) : 120;
        }
      }
      octx.putImageData(img, 0, 0);
      ctx.imageSmoothingEnabled = true;
      ctx.drawImage(off, 0, 0, BOX, BOX);
    }

    // axes
    ctx.strokeStyle = 'rgba(255,255,255,0.18)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(0, toY(0));
    ctx.lineTo(BOX, toY(0));
    ctx.moveTo(toX(0), 0);
    ctx.lineTo(toX(0), BOX);
    ctx.stroke();

    const strokeSegments = (segs: number[], color: string, width: number) => {
      ctx.strokeStyle = color;
      ctx.lineWidth = width;
      ctx.lineCap = 'round';
      ctx.beginPath();
      for (let k = 0; k < segs.length; k += 4) {
        ctx.moveTo(toX(segs[k]), toY(segs[k + 1]));
        ctx.lineTo(toX(segs[k + 2]), toY(segs[k + 3]));
      }
      ctx.stroke();
    };
    if (showEquipotentials) strokeSegments(fields.equipotentials, 'rgba(216, 180, 254, 0.75)', 1.2);
    if (showFieldLines) strokeSegments(fields.fieldLines, 'rgba(52, 211, 153, 0.95)', 1.6);
  }, [fields, showShading, showEquipotentials, showFieldLines]);

  useEffect(() => {
    drawBase();
    const canvas = baseRef.current;
    if (!canvas) return;
    const observer = new ResizeObserver(() => drawBase());
    observer.observe(canvas);
    return () => observer.disconnect();
  }, [drawBase]);

  /* ----- test particles drifting along E ----- */
  useEffect(() => {
    const canvas = particleRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d')!;
    if (!showParticles) {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      return;
    }
    const particles: Particle[] = [];
    const spawn = (): Particle => {
      const cs = chargesRef.current;
      const positives = cs.filter((c) => c.q > 0);
      const total = positives.reduce((s, c) => s + c.q, 0);
      if (positives.length && Math.random() < 0.8) {
        let pick = Math.random() * total;
        const c = positives.find((p) => (pick -= p.q) <= 0) ?? positives[0];
        const a = Math.random() * 2 * Math.PI;
        return { x: c.re + 0.12 * Math.cos(a), y: c.im + 0.12 * Math.sin(a), age: 0 };
      }
      // Field lines can also arrive from far away; seed some anywhere on screen
      return { x: (Math.random() * 2 - 1) * VIEW, y: (Math.random() * 2 - 1) * VIEW, age: 0 };
    };
    for (let k = 0; k < 140; k++) {
      const p = spawn();
      p.age = Math.random() * 6;
      particles.push(p);
    }
    const velocity = (x: number, y: number) => {
      const e = electricField(chargesRef.current, { re: x, im: y });
      const m = Math.hypot(e.re, e.im);
      if (!(m > 0)) return { vx: 0, vy: 0 };
      const speed = 0.2 + 1.6 * Math.tanh(m / 2);
      return { vx: (e.re / m) * speed, vy: (e.im / m) * speed };
    };
    let raf = 0;
    let last = performance.now();
    const tick = (now: number) => {
      const dt = Math.min(now - last, 50) / 1000;
      last = now;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const size = Math.round(canvas.clientWidth * dpr);
      if (canvas.width !== size) {
        canvas.width = size;
        canvas.height = size;
      }
      const s = size / BOX;
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.globalCompositeOperation = 'destination-out';
      ctx.fillStyle = 'rgba(0,0,0,0.16)';
      ctx.fillRect(0, 0, size, size);
      ctx.globalCompositeOperation = 'source-over';
      ctx.setTransform(s, 0, 0, s, 0, 0);
      ctx.fillStyle = '#fef3c7';
      const cs = chargesRef.current;
      for (let k = 0; k < particles.length; k++) {
        const p = particles[k];
        // midpoint (RK2) step along the field direction
        const v1 = velocity(p.x, p.y);
        const v2 = velocity(p.x + 0.5 * dt * v1.vx, p.y + 0.5 * dt * v1.vy);
        p.x += dt * v2.vx;
        p.y += dt * v2.vy;
        p.age += dt;
        const absorbed = cs.some((c) => c.q < 0 && Math.hypot(p.x - c.re, p.y - c.im) < 0.1);
        if (absorbed || Math.abs(p.x) > VIEW + 0.2 || Math.abs(p.y) > VIEW + 0.2 || p.age > 7) {
          particles[k] = spawn();
          continue;
        }
        ctx.beginPath();
        ctx.arc(toX(p.x), toY(p.y), 2.2, 0, 2 * Math.PI);
        ctx.fill();
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(raf);
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.clearRect(0, 0, canvas.width, canvas.height);
    };
  }, [showParticles]);

  /* ----- pointer interaction ----- */
  const toWorld = (e: React.PointerEvent) => {
    const r = svgRef.current!.getBoundingClientRect();
    return {
      p: {
        re: -VIEW + ((e.clientX - r.left) / r.width) * 2 * VIEW,
        im: VIEW - ((e.clientY - r.top) / r.height) * 2 * VIEW,
      },
      unitsPerPx: (2 * VIEW) / r.width,
    };
  };

  const onDown = (e: React.PointerEvent<SVGSVGElement>) => {
    const { p, unitsPerPx } = toWorld(e);
    const hit = (e.pointerType === 'touch' ? 28 : 18) * unitsPerPx;
    let best: PlacedCharge | null = null;
    let bestD = hit;
    for (const c of charges) {
      const d = Math.hypot(c.re - p.re, c.im - p.im);
      if (d < bestD) {
        best = c;
        bestD = d;
      }
    }
    if (!best) {
      setSelected(null);
      return;
    }
    svgRef.current?.setPointerCapture(e.pointerId);
    dragRef.current = { id: best.id, dx: best.re - p.re, dy: best.im - p.im };
    setSelected(best.id);
  };

  const onMove = (e: React.PointerEvent<SVGSVGElement>) => {
    const { p } = toWorld(e);
    const drag = dragRef.current;
    if (drag) {
      const lim = VIEW - 0.1;
      setCharges((cs) =>
        cs.map((c) =>
          c.id === drag.id
            ? {
                ...c,
                re: Math.max(-lim, Math.min(lim, p.re + drag.dx)),
                im: Math.max(-lim, Math.min(lim, p.im + drag.dy)),
              }
            : c,
        ),
      );
    }
    const E = electricField(charges, p);
    const phi = charges.reduce((s, c) => s + 0.5 * c.q * Math.log((p.re - c.re) ** 2 + (p.im - c.im) ** 2), 0);
    setHover(Number.isFinite(phi) ? { V: -phi, E: Math.hypot(E.re, E.im) } : null);
  };

  const onUp = (e: React.PointerEvent<SVGSVGElement>) => {
    dragRef.current = null;
    if (svgRef.current?.hasPointerCapture(e.pointerId)) svgRef.current.releasePointerCapture(e.pointerId);
  };

  const addCharge = (q: number) => {
    if (charges.length >= MAX_CHARGES) return;
    // Find a free spot on a spiral around the origin
    let spot: Complex = { re: 0, im: 0 };
    for (let k = 0; k < 200; k++) {
      const r = 0.35 * Math.sqrt(k);
      const a = k * 2.39996;
      const cand = { re: r * Math.cos(a), im: r * Math.sin(a) };
      if (charges.every((c) => Math.hypot(c.re - cand.re, c.im - cand.im) > 0.7)) {
        spot = cand;
        break;
      }
    }
    const c = charge(spot.re, spot.im, q);
    setCharges([...charges, c]);
    setSelected(c.id);
  };

  const selectedCharge = charges.find((c) => c.id === selected) ?? null;
  const total = charges.reduce((s, c) => s + c.q, 0);

  return (
    <DemoFrame>
      <div className="p-4">
        <div className="relative mx-auto aspect-square w-full max-w-[600px] overflow-hidden rounded-lg bg-[#0a0a1a]">
          <canvas ref={baseRef} className="absolute inset-0 h-full w-full" aria-hidden="true" />
          <canvas ref={particleRef} className="pointer-events-none absolute inset-0 h-full w-full" aria-hidden="true" />
          <svg
            ref={svgRef}
            viewBox={`0 0 ${BOX} ${BOX}`}
            className="absolute inset-0 h-full w-full touch-none select-none"
            onPointerDown={onDown}
            onPointerMove={onMove}
            onPointerUp={onUp}
            onPointerCancel={onUp}
            onPointerLeave={() => setHover(null)}
            role="application"
            aria-label="Electric field of line charges: drag a charge to move it"
          >
            {charges.map((c) => {
              const r = 11 + 3 * Math.abs(c.q);
              return (
                <g key={c.id} transform={`translate(${toX(c.re)},${toY(c.im)})`} className="cursor-grab">
                  {selected === c.id && (
                    <circle r={r + 7} fill="none" stroke="white" strokeWidth={2} strokeDasharray="4 3" />
                  )}
                  <circle
                    r={r}
                    fill={c.q > 0 ? '#e11d48' : '#2563eb'}
                    stroke={c.q > 0 ? '#fecdd3' : '#bfdbfe'}
                    strokeWidth={2}
                  />
                  <text
                    y={5}
                    textAnchor="middle"
                    fontSize={Math.abs(c.q) > 1 ? 13 : 18}
                    fontWeight={700}
                    fill="white"
                    pointerEvents="none"
                  >
                    {Math.abs(c.q) > 1 ? signed(c.q) : c.q > 0 ? '+' : '−'}
                  </text>
                </g>
              );
            })}
          </svg>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3 border-t px-4 py-3 sm:grid-cols-4">
        <DemoStat value={total === 0 ? '0' : signed(total)} label="total charge Q" />
        <DemoStat
          value={LINES_PER_UNIT * Math.abs(total)}
          label={`field lines reaching infinity (${LINES_PER_UNIT} per unit of |Q|)`}
          tone="emerald"
        />
        <DemoStat value={hover ? fmt(hover.V, 2) : '—'} label="potential V at the pointer" tone="rose" />
        <DemoStat value={hover ? fmt(hover.E, 2) : '—'} label="field strength |E| at the pointer" tone="cyan" />
      </div>

      <DemoControls>
        <div className="flex flex-wrap items-center gap-2">
          <ActionButton onClick={() => addCharge(1)} disabled={charges.length >= MAX_CHARGES} tone="rose">
            Add + charge
          </ActionButton>
          <ActionButton onClick={() => addCharge(-1)} disabled={charges.length >= MAX_CHARGES} tone="blue">
            Add − charge
          </ActionButton>
          {selectedCharge ? (
            <>
              <span className="ml-2 text-xs text-muted-foreground">Selected charge</span>
              <OptionGroup
                options={[-3, -2, -1, 1, 2, 3].map((q) => ({ value: q, label: signed(q), tone: q > 0 ? 'rose' : 'blue' }))}
                value={selectedCharge.q}
                onValueChange={(q) => setCharges((cs) => cs.map((c) => (c.id === selectedCharge.id ? { ...c, q } : c)))}
                aria-label="Charge of the selected particle"
              />
              <ActionButton
                onClick={() => {
                  setCharges((cs) => cs.filter((c) => c.id !== selectedCharge.id));
                  setSelected(null);
                }}
              >
                Delete
              </ActionButton>
            </>
          ) : (
            <span className="ml-2 text-xs text-muted-foreground">Tap a charge to change its size or sign.</span>
          )}
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <ToggleButton pressed={showEquipotentials} onPressedChange={setShowEquipotentials} tone="purple">
            Equipotentials
          </ToggleButton>
          <ToggleButton pressed={showFieldLines} onPressedChange={setShowFieldLines} tone="emerald">
            Field lines
          </ToggleButton>
          <ToggleButton pressed={showShading} onPressedChange={setShowShading}>
            Potential shading
          </ToggleButton>
          <ToggleButton pressed={showParticles} onPressedChange={setShowParticles} tone="amber">
            Test charges
          </ToggleButton>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs text-muted-foreground">Start from</span>
          {PRESETS.map((p) => (
            <ActionButton
              key={p.label}
              onClick={() => {
                setCharges(p.make());
                setSelected(null);
              }}
            >
              {p.label}
            </ActionButton>
          ))}
        </div>
        <DemoNote>
          Each charge is a long straight wire seen end-on, so this is two-dimensional electrostatics: the potential
          falls off like log r rather than 1/r. Units are chosen so that V = −Σ qₖ log|z − zₖ|. Green field lines are
          level curves of ψ = Im Ω, drawn {LINES_PER_UNIT} per unit of charge; violet equipotentials are level curves
          of φ = Re Ω, spaced {EQUIPOTENTIAL_STEP} apart. Red shading marks positive V, blue negative. The yellow test
          charges drift along E, from + charges toward − charges or off to infinity.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
