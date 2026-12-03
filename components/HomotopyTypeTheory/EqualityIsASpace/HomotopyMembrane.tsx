'use client';

import React, { useRef, useEffect, useState, useCallback } from 'react';
import { RangeInput, ToggleButton } from '@/components/shared/DemoControls';
import { fillMathText } from '@/lib/math-text';
import { MathText } from '@/components/shared/MathText';

const W = 640;
const H = 400;
const BLOB = { cx: 320, cy: 200, rx: 292, ry: 176 };

type Pt = { x: number; y: number };
type Preset = 'lasso' | 'hole';

// --- Lasso preset geometry: the loop p · p⁻¹ based at a, reaching out to b ---
const LASSO_A: Pt = { x: 150, y: 258 };
const LASSO_B: Pt = { x: 498, y: 142 };
const LASSO_C: Pt = { x: 336, y: 78 };

// --- Hole preset geometry: p over the top, q under the bottom, hole between ---
const HOLE_A: Pt = { x: 120, y: 200 };
const HOLE_B: Pt = { x: 520, y: 200 };
const CTRL_P: Pt = { x: 320, y: 44 };
const CTRL_Q: Pt = { x: 320, y: 356 };
const HOLE = { x: 320, y: 200, r: 32 };
const HOLE_CLEAR = HOLE.r + 10;

function quadPoint(p0: Pt, c: Pt, p1: Pt, t: number): Pt {
  const u = 1 - t;
  return {
    x: u * u * p0.x + 2 * u * t * c.x + t * t * p1.x,
    y: u * u * p0.y + 2 * u * t * c.y + t * t * p1.y,
  };
}

/** Unit normal to the quadratic curve at parameter t. */
function quadNormal(p0: Pt, c: Pt, p1: Pt, t: number): Pt {
  const dx = 2 * (1 - t) * (c.x - p0.x) + 2 * t * (p1.x - c.x);
  const dy = 2 * (1 - t) * (c.y - p0.y) + 2 * t * (p1.y - c.y);
  const len = Math.hypot(dx, dy) || 1;
  return { x: -dy / len, y: dx / len };
}

/** Control point of the intermediate path at sweep parameter s (hole preset). */
function holeCtrl(s: number): Pt {
  return { x: CTRL_P.x, y: CTRL_P.y + (CTRL_Q.y - CTRL_P.y) * s };
}

function minDistToHole(c: Pt): number {
  let min = Infinity;
  for (let i = 0; i <= 40; i++) {
    const pt = quadPoint(HOLE_A, c, HOLE_B, i / 40);
    min = Math.min(min, Math.hypot(pt.x - HOLE.x, pt.y - HOLE.y));
  }
  return min;
}

/**
 * The forbidden band of sweep values: intermediate paths that would have to
 * pass through the hole. Sweeping from p snags at `lo`; from q, at `hi`.
 */
const SNAG = (() => {
  const step = 0.004;
  let lo = 0.5;
  let hi = 0.5;
  for (let s = 0; s <= 0.5; s += step) {
    if (minDistToHole(holeCtrl(s)) < HOLE_CLEAR) {
      lo = Math.max(0, s - step);
      break;
    }
  }
  for (let s = 1; s >= 0.5; s -= step) {
    if (minDistToHole(holeCtrl(s)) < HOLE_CLEAR) {
      hi = Math.min(1, s + step);
      break;
    }
  }
  return { lo, hi };
})();

/**
 * A membrane between proofs: two paths p and q with a scrubber that sweeps
 * the intermediate paths of a 2-path. Preset A reels the lasso p · p⁻¹ in to
 * the constant path refl_a; preset B punches a hole between p and q, and the
 * sweep snags — no 2-path exists.
 */
export function HomotopyMembrane({ className = '' }: { className?: string }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const presetRef = useRef<Preset>('lasso');
  const sRef = useRef(0);

  const [preset, setPresetState] = useState<Preset>('lasso');
  const [s, setSState] = useState(0);

  const setPreset = useCallback((p: Preset) => {
    presetRef.current = p;
    sRef.current = 0;
    setPresetState(p);
    setSState(0);
  }, []);

  const setS = useCallback((v: number) => {
    sRef.current = v;
    setSState(v);
  }, []);

  const snagged = preset === 'hole' && s > SNAG.lo && s < SNAG.hi;

  // Render loop with devicePixelRatio-aware resize handling
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    let raf = 0;

    const fit = () => {
      const dpr = window.devicePixelRatio || 1;
      const cssW = canvas.clientWidth || W;
      canvas.width = Math.round(cssW * dpr);
      canvas.height = Math.round(((cssW * H) / W) * dpr);
    };
    const ro = new ResizeObserver(fit);
    ro.observe(canvas);
    fit();

    /** One lasso outline: the loop reeled in to sweep value sv. */
    const lassoOutline = (sv: number): { upper: Pt[]; lower: Pt[] } => {
      const tEnd = Math.max(0, 1 - sv);
      const upper: Pt[] = [];
      const lower: Pt[] = [];
      const N = 36;
      for (let i = 0; i <= N; i++) {
        const t = (i / N) * tEnd;
        const pt = quadPoint(LASSO_A, LASSO_C, LASSO_B, t);
        const n = quadNormal(LASSO_A, LASSO_C, LASSO_B, t);
        const w = tEnd < 1e-3 ? 0 : 8 * Math.pow(Math.sin(Math.PI * (t / tEnd)), 0.7);
        upper.push({ x: pt.x + n.x * w, y: pt.y + n.y * w });
        lower.push({ x: pt.x - n.x * w, y: pt.y - n.y * w });
      }
      return { upper, lower };
    };

    const strokeLasso = (sv: number, stroke: string, width: number, fill?: string) => {
      const { upper, lower } = lassoOutline(sv);
      ctx.beginPath();
      ctx.moveTo(upper[0].x, upper[0].y);
      for (const pt of upper) ctx.lineTo(pt.x, pt.y);
      for (let i = lower.length - 1; i >= 0; i--) ctx.lineTo(lower[i].x, lower[i].y);
      ctx.closePath();
      if (fill) {
        ctx.fillStyle = fill;
        ctx.fill();
      }
      ctx.strokeStyle = stroke;
      ctx.lineWidth = width;
      ctx.stroke();
    };

    const strokeQuad = (p0: Pt, c: Pt, p1: Pt, stroke: string, width: number, dash?: number[]) => {
      ctx.beginPath();
      ctx.moveTo(p0.x, p0.y);
      ctx.quadraticCurveTo(c.x, c.y, p1.x, p1.y);
      if (dash) ctx.setLineDash(dash);
      ctx.strokeStyle = stroke;
      ctx.lineWidth = width;
      ctx.stroke();
      ctx.setLineDash([]);
    };

    const drawPoint = (pt: Pt, label: string, above = true) => {
      ctx.beginPath();
      ctx.arc(pt.x, pt.y, 7, 0, Math.PI * 2);
      ctx.fillStyle = '#c4b5fd';
      ctx.fill();
      ctx.strokeStyle = '#0a0a1a';
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.fillStyle = '#f5f3ff';
      ctx.font = 'bold 14px monospace';
      ctx.textAlign = 'center';
      fillMathText(ctx, label, pt.x, pt.y + (above ? -13 : 22));
    };

    const draw = (now: number) => {
      const scale = canvas.width / W;
      ctx.setTransform(scale, 0, 0, scale, 0, 0);
      const sv = sRef.current;
      const pr = presetRef.current;

      // Background + blob space
      ctx.fillStyle = '#0a0a1a';
      ctx.fillRect(0, 0, W, H);
      ctx.beginPath();
      for (let i = 0; i <= 96; i++) {
        const th = (i / 96) * Math.PI * 2;
        const wob = 1 + 0.06 * Math.sin(3 * th) + 0.04 * Math.cos(5 * th + 1.2);
        const x = BLOB.cx + BLOB.rx * wob * Math.cos(th);
        const y = BLOB.cy + BLOB.ry * wob * Math.sin(th);
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.closePath();
      ctx.fillStyle = '#151538';
      ctx.fill();
      ctx.strokeStyle = '#2d2d5e';
      ctx.lineWidth = 1.5;
      ctx.stroke();

      if (pr === 'lasso') {
        // Full loop p · p⁻¹, always visible as the starting proof
        strokeLasso(0, '#4c4c85', 1.5);
        // Ghost stages already swept — the membrane, one slice at a time
        for (const gs of [0.18, 0.36, 0.54, 0.72, 0.88]) {
          if (gs < sv) strokeLasso(gs, 'rgba(167, 139, 250, 0.22)', 1);
        }
        // Current stage
        if (sv < 0.985) {
          ctx.shadowColor = '#8b5cf6';
          ctx.shadowBlur = 8;
          strokeLasso(sv, '#a78bfa', 2.5, 'rgba(139, 92, 246, 0.10)');
          ctx.shadowBlur = 0;
        } else {
          // Fully reeled in: the constant path refl_a, pulsing
          const pulse = 4.5 + 1.8 * Math.sin(now / 200);
          ctx.beginPath();
          ctx.arc(LASSO_A.x, LASSO_A.y, pulse, 0, Math.PI * 2);
          ctx.fillStyle = '#f0abfc';
          ctx.shadowColor = '#e879f9';
          ctx.shadowBlur = 12;
          ctx.fill();
          ctx.shadowBlur = 0;
          ctx.fillStyle = '#f0abfc';
          ctx.font = 'italic 13px monospace';
          ctx.textAlign = 'center';
          fillMathText(ctx, 'refl_a', LASSO_A.x, LASSO_A.y - 16);
        }
        ctx.fillStyle = '#8888bb';
        ctx.font = 'italic 14px monospace';
        ctx.textAlign = 'center';
        const mid = quadPoint(LASSO_A, LASSO_C, LASSO_B, 0.5);
        ctx.fillText('p · p⁻¹', mid.x, mid.y - 20);
        // The far point b, where the lasso reaches at s = 0
        ctx.beginPath();
        ctx.arc(LASSO_B.x, LASSO_B.y, 4.5, 0, Math.PI * 2);
        ctx.fillStyle = '#5c5c95';
        ctx.fill();
        ctx.fillStyle = '#8888bb';
        ctx.font = 'bold 13px monospace';
        ctx.fillText('b', LASSO_B.x + 14, LASSO_B.y - 6);
        drawPoint(LASSO_A, 'a');
      } else {
        // The hole
        ctx.beginPath();
        ctx.arc(HOLE.x, HOLE.y, HOLE.r, 0, Math.PI * 2);
        ctx.fillStyle = '#0a0a1a';
        ctx.fill();
        ctx.setLineDash([5, 4]);
        ctx.strokeStyle = '#f472b6';
        ctx.lineWidth = 1.5;
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.fillStyle = '#f472b6';
        ctx.font = '11px monospace';
        ctx.textAlign = 'center';
        ctx.fillText('hole', HOLE.x, HOLE.y + 4);

        const isSnagged = sv > SNAG.lo && sv < SNAG.hi;
        const sEff = isSnagged ? (sv < 0.5 ? SNAG.lo : SNAG.hi) : sv;

        // Membrane swept so far: fill from the nearer boundary path to sEff
        const fromCtrl = sEff <= SNAG.lo ? CTRL_P : CTRL_Q;
        ctx.beginPath();
        ctx.moveTo(HOLE_A.x, HOLE_A.y);
        ctx.quadraticCurveTo(fromCtrl.x, fromCtrl.y, HOLE_B.x, HOLE_B.y);
        const cEff = holeCtrl(sEff);
        // reflected control point traces the same intermediate curve backwards
        ctx.quadraticCurveTo(cEff.x, cEff.y, HOLE_A.x, HOLE_A.y);
        ctx.closePath();
        ctx.fillStyle = 'rgba(139, 92, 246, 0.08)';
        ctx.fill();

        // Ghost intermediate paths — only where a path can actually go
        for (let i = 1; i < 14; i++) {
          const gs = i / 14;
          if (gs > SNAG.lo && gs < SNAG.hi) continue;
          strokeQuad(HOLE_A, holeCtrl(gs), HOLE_B, 'rgba(167, 139, 250, 0.16)', 1);
        }

        // The two named proofs p and q
        strokeQuad(HOLE_A, CTRL_P, HOLE_B, '#a78bfa', 2);
        strokeQuad(HOLE_A, CTRL_Q, HOLE_B, '#a78bfa', 2);
        ctx.fillStyle = '#e9d5ff';
        ctx.font = 'italic 14px monospace';
        ctx.textAlign = 'center';
        ctx.fillText('p', quadPoint(HOLE_A, CTRL_P, HOLE_B, 0.5).x, quadPoint(HOLE_A, CTRL_P, HOLE_B, 0.5).y - 10);
        ctx.fillText('q', quadPoint(HOLE_A, CTRL_Q, HOLE_B, 0.5).x, quadPoint(HOLE_A, CTRL_Q, HOLE_B, 0.5).y + 20);

        // Current intermediate path — snagged paths shake against the hole
        const jitter = isSnagged ? 3 * Math.sin(now / 40) : 0;
        const cNow = { x: cEff.x, y: cEff.y + jitter };
        if (isSnagged) {
          ctx.shadowColor = '#fb7185';
          ctx.shadowBlur = 10;
          strokeQuad(HOLE_A, cNow, HOLE_B, '#fb7185', 2.5, [7, 5]);
          ctx.shadowBlur = 0;
        } else {
          ctx.shadowColor = '#e879f9';
          ctx.shadowBlur = 8;
          strokeQuad(HOLE_A, cNow, HOLE_B, '#f0abfc', 2.5);
          ctx.shadowBlur = 0;
        }

        drawPoint(HOLE_A, 'a');
        drawPoint(HOLE_B, 'b');
      }

      raf = requestAnimationFrame(draw);
    };

    raf = requestAnimationFrame(draw);
    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
    };
  }, []);

  const readout =
    preset === 'lasso'
      ? s >= 0.985
        ? 'fully reeled in — the lasso has become refl_a'
        : `sweep s = ${s.toFixed(2)} : an intermediate stage of the 2-path p · p⁻¹ ⇒ refl_a`
      : snagged
        ? `stuck at s ≈ ${(s < 0.5 ? SNAG.lo : SNAG.hi).toFixed(2)} — the sweep cannot cross the hole`
        : `sweep s = ${s.toFixed(2)} : an intermediate path between p and q`;

  return (
    <div className={`space-y-4 ${className}`}>
      <div className="flex flex-wrap gap-2 items-center">
        <div className="flex rounded-lg overflow-hidden border border-border">
          {(
            [
              { id: 'lasso', label: 'A: reel in p · p⁻¹' },
              { id: 'hole', label: 'B: a hole between p and q' },
            ] as { id: Preset; label: string }[]
          ).map((b) => (
            <ToggleButton
              pressed={b.id === preset}
              onPressedChange={() => setPreset(b.id)}
              size="default"
              key={b.id}
            >
              <MathText>{b.label}</MathText>
            </ToggleButton>
          ))}
        </div>
        <label className="flex items-center gap-3 flex-1 min-w-[200px] text-sm text-muted-foreground">
          <span className="text-xs uppercase tracking-wide">sweep</span>
          <RangeInput
            min={0}
            max={1}
            step={0.002}
            value={s}
            onChange={(e) => setS(Number(e.target.value))}
            className="flex-1"
          />
        </label>
      </div>

      <div
        className={`font-mono text-sm ${
          snagged ? 'text-rose-600 dark:text-rose-400' : 'text-module'
        }`}
      >
        <MathText>{readout}</MathText>
      </div>

      <div className="relative w-full max-w-[640px] mx-auto">
        <canvas
          ref={canvasRef}
          className="w-full rounded-lg border border-border touch-none"
          style={{ aspectRatio: `${W} / ${H}` }}
        />
        {snagged && (
          <div className="absolute top-3 left-1/2 -translate-x-1/2 px-4 py-2 rounded-md border border-rose-400 dark:border-rose-500 bg-rose-50/95 dark:bg-rose-950/90 text-rose-700 dark:text-rose-300 text-sm font-medium shadow-lg">
            no 2-path exists — the membrane would have to cross the hole
          </div>
        )}
      </div>

      <p className="text-xs text-muted-foreground">
        The scrubber sweeps out the intermediate paths of a membrane — a 2-path, a proof between
        proofs. In preset A the loop p · p⁻¹ reels in like a lasso until it becomes the constant
        path at a, so out-and-back is connected to staying put. In preset B the membrane between p
        and q would have to pass through the hole, and no intermediate path can go there: the sweep
        snags from either side. That failure is the whole point — when the space has a hole, p and
        q are genuinely different proofs of the one equality a = b.
      </p>
    </div>
  );
}
