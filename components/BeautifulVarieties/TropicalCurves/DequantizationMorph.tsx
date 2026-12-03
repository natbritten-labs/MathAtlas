'use client';

import React, { useRef, useEffect, useMemo, useState, useCallback } from 'react';
import {
  createFiberSampler,
  cornerLocus,
  type AmoebaTerm,
  type TropicalMonomial,
} from '@/lib/beautiful-varieties/tropical';
import { ActionButton, RangeInput, ToggleButton } from '@/components/shared/DemoControls';
import { fillMathText } from '@/lib/math-text';

interface Support {
  name: string;
  monomials: { i: number; j: number }[];
  /** Default Viro exponents c_k: the coefficient of x^i y^j is t^{c_k}. */
  defaults: number[];
}

const SUPPORTS: Support[] = [
  {
    name: 'Line',
    monomials: [
      { i: 0, j: 0 },
      { i: 1, j: 0 },
      { i: 0, j: 1 },
    ],
    defaults: [0, 0, 0],
  },
  {
    name: 'Conic',
    monomials: [
      { i: 0, j: 0 },
      { i: 1, j: 0 },
      { i: 0, j: 1 },
      { i: 2, j: 0 },
      { i: 1, j: 1 },
      { i: 0, j: 2 },
    ],
    defaults: [0, 0.75, 0.75, 0, 1.25, 0],
  },
];

const CANVAS_SIZE = 560;
const GRID = 170;
const RANGE = 4.5; // Log_t plane window [-RANGE, RANGE]^2
const FRAMES = 44;
const PHASE_STEPS = 12;

/** ln(t) for a frame: t sweeps from e (soft amoeba) to e^10 (near-tropical). */
function lnTForFrame(idx: number): number {
  return 1 + 9 * (idx / (FRAMES - 1));
}

function monomialLabel(i: number, j: number): string {
  if (i === 0 && j === 0) return '1';
  const sup = (n: number) => (n === 2 ? '²' : n === 3 ? '³' : '');
  return `${i === 0 ? '' : `x${sup(i)}`}${j === 0 ? '' : `y${sup(j)}`}`;
}

export function DequantizationMorph({ className = '' }: { className?: string }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const frameCache = useRef<Map<number, ImageData>>(new Map());
  const [supportIdx, setSupportIdx] = useState(1);
  const [exponents, setExponents] = useState<number[]>(SUPPORTS[1].defaults);
  const [frame, setFrame] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [showLimit, setShowLimit] = useState(true);

  const support = SUPPORTS[supportIdx];

  const selectSupport = (idx: number) => {
    setSupportIdx(idx);
    setExponents(SUPPORTS[idx].defaults);
    setPlaying(false);
  };

  // Exact tropical limit: corner locus of max(c_k + i·X + j·Y), because the
  // biggest power of t wins as t → ∞.
  const limitSegments = useMemo(() => {
    const mons: TropicalMonomial[] = support.monomials.map((m, k) => ({
      i: m.i,
      j: m.j,
      c: exponents[k] ?? 0,
    }));
    return cornerLocus(
      mons,
      { xMin: -RANGE, xMax: RANGE, yMin: -RANGE, yMax: RANGE },
      'max'
    );
  }, [support, exponents]);

  // Invalidate cached frames whenever the family itself changes.
  useEffect(() => {
    frameCache.current.clear();
  }, [support, exponents]);

  const computeFrame = useCallback(
    (idx: number): ImageData => {
      const cached = frameCache.current.get(idx);
      if (cached) return cached;

      const lnT = lnTForFrame(idx);
      const n = support.monomials.length;
      // Honest Viro family: coefficient of x^i y^j is t^{c_k}. Membership is
      // tested on the actual fiber, in natural-log coordinates u = U·ln t.
      const terms: AmoebaTerm[] = support.monomials.map((m, k) => ({
        i: m.i,
        j: m.j,
        a: Math.exp((exponents[k] ?? 0) * lnT),
      }));
      const sampler = createFiberSampler(terms, PHASE_STEPS);

      const img = new ImageData(GRID, GRID);
      const data = img.data;

      for (let gy = 0; gy < GRID; gy++) {
        const V = RANGE - ((gy + 0.5) / GRID) * (2 * RANGE);
        for (let gx = 0; gx < GRID; gx++) {
          const U = -RANGE + ((gx + 0.5) / GRID) * (2 * RANGE);

          // Term "sizes" as powers of t: L_k = (c_k + i·U + j·V)·ln t.
          let Lmax = -Infinity;
          for (let k = 0; k < n; k++) {
            const m = support.monomials[k];
            const L = ((exponents[k] ?? 0) + m.i * U + m.j * V) * lnT;
            if (L > Lmax) Lmax = L;
          }
          let others = 0;
          for (let k = 0; k < n; k++) {
            const m = support.monomials[k];
            const L = ((exponents[k] ?? 0) + m.i * U + m.j * V) * lnT;
            others += Math.exp(L - Lmax);
          }
          others -= 1; // remove the dominant term itself

          let t = 0;
          if (others >= 1) {
            // Not lopsided — refine by sampling phases on the fiber.
            const ratio = sampler(U * lnT, V * lnT);
            t = Math.max(0.12, Math.min(1, 1 - ratio / 0.4));
            t = Math.pow(t, 0.9);
          }

          const px = (gy * GRID + gx) * 4;
          data[px] = Math.round(10 + (232 - 10) * t);
          data[px + 1] = Math.round(10 + (121 - 10) * t);
          data[px + 2] = Math.round(26 + (249 - 26) * t);
          data[px + 3] = 255;
        }
      }

      frameCache.current.set(idx, img);
      return img;
    },
    [support, exponents]
  );

  const toScreen = (X: number, Y: number): [number, number] => [
    ((X + RANGE) / (2 * RANGE)) * CANVAS_SIZE,
    CANVAS_SIZE - ((Y + RANGE) / (2 * RANGE)) * CANVAS_SIZE,
  ];

  // Render the current frame plus the crisp tropical overlay.
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const img = computeFrame(frame);
    const off = document.createElement('canvas');
    off.width = GRID;
    off.height = GRID;
    off.getContext('2d')!.putImageData(img, 0, 0);
    ctx.imageSmoothingEnabled = true;
    ctx.drawImage(off, 0, 0, CANVAS_SIZE, CANVAS_SIZE);

    // Axes
    const mid = CANVAS_SIZE / 2;
    ctx.strokeStyle = '#47556955';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(0, mid);
    ctx.lineTo(CANVAS_SIZE, mid);
    ctx.moveTo(mid, 0);
    ctx.lineTo(mid, CANVAS_SIZE);
    ctx.stroke();
    ctx.font = '12px monospace';
    ctx.fillStyle = '#94a3b8';
    fillMathText(ctx, 'log_t|x|', CANVAS_SIZE - 68, mid - 8);
    fillMathText(ctx, 'log_t|y|', mid + 8, 16);

    if (showLimit) {
      ctx.strokeStyle = '#67e8f9';
      ctx.lineWidth = 1.75;
      ctx.shadowColor = '#22d3ee';
      ctx.shadowBlur = 5;
      for (const s of limitSegments) {
        const [x1, y1] = toScreen(s.x1, s.y1);
        const [x2, y2] = toScreen(s.x2, s.y2);
        ctx.beginPath();
        ctx.moveTo(x1, y1);
        ctx.lineTo(x2, y2);
        ctx.stroke();
      }
      ctx.shadowBlur = 0;
    }
  }, [frame, computeFrame, limitSegments, showLimit]);

  // Play: sweep t from small to large, then stop.
  useEffect(() => {
    if (!playing) return;
    const timer = setInterval(() => {
      setFrame((f) => {
        if (f >= FRAMES - 1) {
          setPlaying(false);
          return f;
        }
        return f + 1;
      });
    }, 90);
    return () => clearInterval(timer);
  }, [playing]);

  const tValue = Math.exp(lnTForFrame(frame));

  return (
    <div className={`space-y-4 ${className}`}>
      <div className="flex flex-wrap gap-2 items-center">
        {SUPPORTS.map((s, idx) => (
          <ToggleButton
            pressed={idx === supportIdx}
            onPressedChange={() => selectSupport(idx)}
            size="default"
            key={s.name}
          >
            {s.name}
          </ToggleButton>
        ))}
        <label className="flex items-center gap-2 text-sm text-muted-foreground ml-auto">
          <input
            type="checkbox"
            checked={showLimit}
            onChange={(e) => setShowLimit(e.target.checked)}
            className="accent-primary"
          />
          Show tropical limit
        </label>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-3 gap-x-6 gap-y-2">
        {support.monomials.map((m, k) => (
          <div key={`${m.i}-${m.j}`}>
            <label className="block text-xs font-medium text-muted-foreground mb-0.5">
              coeff of {monomialLabel(m.i, m.j)}: t<sup>{(exponents[k] ?? 0).toFixed(2)}</sup>
            </label>
            <RangeInput
              min={-2}
              max={2}
              step={0.25}
              value={exponents[k] ?? 0}
              onChange={(e) => {
                const next = [...exponents];
                next[k] = Number(e.target.value);
                setExponents(next);
              }}
              className="w-full"
            />
          </div>
        ))}
      </div>

      <div className="flex items-center gap-3">
        <ActionButton
          primary
          size="default"
          onClick={() => {
            if (!playing && frame >= FRAMES - 1) setFrame(0);
            setPlaying((p) => !p);
          }}
        >
          {playing ? 'Pause' : 'Play t → ∞'}
        </ActionButton>
        <RangeInput
          min={0}
          max={FRAMES - 1}
          step={1}
          value={frame}
          onChange={(e) => {
            setPlaying(false);
            setFrame(Number(e.target.value));
          }}
          className="flex-1"
        />
        <span className="font-mono text-sm text-module w-24 text-right">
          t ≈ {tValue >= 1000 ? tValue.toExponential(1) : tValue.toFixed(1)}
        </span>
      </div>

      <canvas
        ref={canvasRef}
        width={CANVAS_SIZE}
        height={CANVAS_SIZE}
        className="w-full max-w-[560px] mx-auto rounded-lg border border-border"
      />

      <p className="text-xs text-muted-foreground">
        The coefficient of each monomial is t raised to your chosen exponent (the Viro
        family), and the picture is the amoeba in base-t logarithm coordinates — recomputed
        honestly at every t, since the shape genuinely changes as the coefficients move.
        The cyan skeleton is the exact tropical curve: the locus where the maximum of
        c + i·X + j·Y is achieved twice. As t grows, the amoeba deflates onto it.
      </p>
    </div>
  );
}
