'use client';

import React, { useEffect, useRef, useState } from 'react';
import { ActionButton, RangeInput, ToggleButton } from '@/components/shared/DemoControls';

type Mode = 'approximate' | 'merge';
type TargetId = 'sqrt2' | 'pi' | 'twothirds';
type PairId = 'one' | 'sqrt2';

const W = 720;
const H = 380;
const AXIS_Y = H - 52;
const PLOT_TOP = 34;
const MAX_REQUESTS = 10;
const LIM_AT = 6;
const MERGE_MAX = 10;

const TARGETS: { id: TargetId; label: string; value: number }[] = [
  { id: 'sqrt2', label: '√2', value: Math.SQRT2 },
  { id: 'pi', label: 'π', value: Math.PI },
  { id: 'twothirds', label: '2/3', value: 2 / 3 },
];

const PAIRS: {
  id: PairId;
  label: string;
  value: number;
  uName: string;
  vName: string;
  u: (k: number) => number;
  v: (k: number) => number;
}[] = [
  {
    id: 'sqrt2',
    label: '√2 from above vs below',
    value: Math.SQRT2,
    uName: 'x(ε) = ⌈√2·2ⁿ⌉/2ⁿ',
    vName: 'y(ε) = ⌊√2·2ⁿ⌋/2ⁿ',
    u: (k) => Math.ceil(Math.SQRT2 * 2 ** k) / 2 ** k,
    v: (k) => Math.floor(Math.SQRT2 * 2 ** k) / 2 ** k,
  },
  {
    id: 'one',
    label: '1 vs 0.111…₂',
    value: 1,
    uName: 'x(ε) = 1 (constant)',
    vName: 'y(ε) = 1 − 1/2ⁿ⁺¹',
    u: () => 1,
    v: (k) => 1 - 1 / 2 ** (k + 1),
  },
];

const CTORS = [
  { id: 'rat', sig: 'rat : ℚ → ℝ', text: 'every rational is a real' },
  { id: 'lim', sig: 'lim : Cauchy → ℝ', text: 'every Cauchy approximation has a limit' },
  { id: 'eq', sig: 'eq : (∀ε. x ∼ε y) → x = y', text: 'closer than every ε means equal' },
];

/** Best dyadic approximation at denominator 2^k, alternating below/above so the funnel is visible. */
function approxAt(x: number, k: number): { q: number; label: string } {
  const denom = 2 ** k;
  const num = k % 2 === 0 ? Math.floor(x * denom) : Math.ceil(x * denom);
  return { q: num / denom, label: fmtDyadic(num, k) };
}

function fmtDyadic(num: number, k: number): string {
  let n = num;
  let e = k;
  while (e > 0 && n % 2 === 0) {
    n /= 2;
    e -= 1;
  }
  return e === 0 ? `${n}` : `${n}/${2 ** e}`;
}

function fmtTick(v: number, step: number): string {
  if (step >= 1) return v.toFixed(0);
  const digits = Math.min(9, Math.max(1, Math.ceil(-Math.log10(step))));
  return v.toFixed(digits);
}

/**
 * The number line as a data type: request precisions and watch a Cauchy
 * approximation funnel in (rat/lim), or tighten ε until two different
 * approximations of the same value fuse via the path constructor (eq).
 */
export function CauchyRealsBuilder({ className = '' }: { className?: string }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [mode, setMode] = useState<Mode>('approximate');
  const [targetId, setTargetId] = useState<TargetId>('sqrt2');
  const [requests, setRequests] = useState(0);
  const [zoomExp, setZoomExp] = useState(0);
  const [autoZoom, setAutoZoom] = useState(true);
  const [pairId, setPairId] = useState<PairId>('sqrt2');
  const [mergeN, setMergeN] = useState(0);

  const target = TARGETS.find((t) => t.id === targetId) ?? TARGETS[0];
  const pair = PAIRS.find((p) => p.id === pairId) ?? PAIRS[0];
  const welded = mode === 'approximate' && requests >= LIM_AT;
  const fused = mode === 'merge' && mergeN >= MERGE_MAX;

  const activeCtor =
    mode === 'merge' ? (fused ? 'eq' : 'rat') : welded ? 'lim' : 'rat';

  const request = () => {
    const n = Math.min(requests + 1, MAX_REQUESTS);
    setRequests(n);
    if (autoZoom) setZoomExp(Math.max(0, Math.min(9, n - 3)));
  };

  const reset = () => {
    setRequests(0);
    setZoomExp(0);
  };

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const dpr = window.devicePixelRatio || 1;
    canvas.width = W * dpr;
    canvas.height = H * dpr;
    canvas.style.width = `${W}px`;
    canvas.style.height = `${H}px`;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    // View window
    const center = mode === 'approximate' ? target.value : pair.value;
    const hw =
      mode === 'approximate'
        ? 2.4 / 2 ** zoomExp
        : fused
          ? 0.75
          : Math.max(3 / 2 ** mergeN, 0.004);
    const sx = (v: number) => ((v - (center - hw)) / (2 * hw)) * W;

    // Background
    ctx.fillStyle = '#030712';
    ctx.fillRect(0, 0, W, H);

    // Axis + ticks
    const step = 2 ** Math.round(Math.log2(hw / 2.5));
    ctx.strokeStyle = '#374151';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(0, AXIS_Y);
    ctx.lineTo(W, AXIS_Y);
    ctx.stroke();
    ctx.font = '10px ui-monospace, monospace';
    ctx.textAlign = 'center';
    const first = Math.ceil((center - hw) / step) * step;
    for (let v = first; v <= center + hw; v += step) {
      const x = sx(v);
      ctx.strokeStyle = '#1f2937';
      ctx.beginPath();
      ctx.moveTo(x, PLOT_TOP);
      ctx.lineTo(x, AXIS_Y + 5);
      ctx.stroke();
      ctx.fillStyle = '#6b7280';
      ctx.fillText(fmtTick(v, step), x, AXIS_Y + 18);
    }

    ctx.save();
    ctx.beginPath();
    ctx.rect(0, 0, W, AXIS_Y - 2);
    ctx.clip();

    if (mode === 'approximate') {
      // Faint marker for the value being built
      const tx = sx(target.value);
      ctx.strokeStyle = '#4c1d95';
      ctx.setLineDash([3, 5]);
      ctx.beginPath();
      ctx.moveTo(tx, PLOT_TOP);
      ctx.lineTo(tx, AXIS_Y);
      ctx.stroke();
      ctx.setLineDash([]);

      const rowH = (AXIS_Y - PLOT_TOP - 26) / MAX_REQUESTS;
      for (let k = 0; k < requests; k++) {
        const eps = 1 / 2 ** k;
        const { q, label } = approxAt(target.value, k);
        const y = PLOT_TOP + 12 + k * rowH;
        const x = sx(q);
        // ε error bar
        ctx.strokeStyle = 'rgba(139, 92, 246, 0.55)';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(Math.max(-4, sx(q - eps)), y);
        ctx.lineTo(Math.min(W + 4, sx(q + eps)), y);
        ctx.stroke();
        for (const end of [q - eps, q + eps]) {
          const ex = sx(end);
          if (ex > -4 && ex < W + 4) {
            ctx.beginPath();
            ctx.moveTo(ex, y - 4);
            ctx.lineTo(ex, y + 4);
            ctx.stroke();
          }
        }
        // the rational point
        ctx.fillStyle = '#a78bfa';
        ctx.beginPath();
        ctx.arc(x, y, 3.5, 0, Math.PI * 2);
        ctx.fill();
        // request label, screen-anchored on the left
        ctx.fillStyle = k === requests - 1 ? '#c4b5fd' : '#4b5563';
        ctx.textAlign = 'left';
        ctx.fillText(`ε=1/${2 ** k} → rat(${label})`, 8, y + 3);
        ctx.textAlign = 'center';
      }
    } else {
      // Merge mode: two funnels for the same real
      const rowH = (AXIS_Y - PLOT_TOP - 26) / MERGE_MAX;
      for (let k = 0; k <= mergeN && !fused; k++) {
        const eps = 1 / 2 ** k;
        const y = PLOT_TOP + 12 + k * rowH;
        const pts = [
          { q: pair.u(k), color: '#fbbf24' },
          { q: pair.v(k), color: '#22d3ee' },
        ];
        for (const { q, color } of pts) {
          ctx.strokeStyle = color + (k === mergeN ? 'aa' : '44');
          ctx.lineWidth = 1.2;
          ctx.beginPath();
          ctx.moveTo(Math.max(-4, sx(q - eps)), y);
          ctx.lineTo(Math.min(W + 4, sx(q + eps)), y);
          ctx.stroke();
          ctx.fillStyle = color;
          ctx.globalAlpha = k === mergeN ? 1 : 0.35;
          ctx.beginPath();
          ctx.arc(sx(q), y, k === mergeN ? 4.5 : 3, 0, Math.PI * 2);
          ctx.fill();
          ctx.globalAlpha = 1;
        }
        if (k === mergeN) {
          // bracket showing the 2ε closeness requirement
          const gap = Math.abs(pair.u(k) - pair.v(k));
          ctx.fillStyle = '#9ca3af';
          ctx.textAlign = 'left';
          ctx.fillText(
            `|x(ε) − y(ε)| = ${gap.toPrecision(3)}  ≤  ε + ε = ${(2 * eps).toPrecision(3)} ✓`,
            8,
            y + 18
          );
          ctx.textAlign = 'center';
        }
      }
    }
    ctx.restore();

    // Welded limit point / fused point on the axis
    if (welded || fused) {
      const x = sx(mode === 'approximate' ? target.value : pair.value);
      ctx.fillStyle = 'rgba(167, 139, 250, 0.25)';
      ctx.beginPath();
      ctx.arc(x, AXIS_Y, 13, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#a78bfa';
      ctx.beginPath();
      ctx.arc(x, AXIS_Y, 6, 0, Math.PI * 2);
      ctx.fill();
      const badge = welded ? 'lim f' : 'eq: one point';
      ctx.font = '11px ui-monospace, monospace';
      const bw = ctx.measureText(badge).width + 14;
      const bx = Math.min(Math.max(x - bw / 2, 4), W - bw - 4);
      ctx.fillStyle = '#4c1d95';
      ctx.beginPath();
      ctx.roundRect(bx, AXIS_Y - 34, bw, 20, 5);
      ctx.fill();
      ctx.fillStyle = '#ddd6fe';
      ctx.fillText(badge, bx + bw / 2, AXIS_Y - 20);
    }
  }, [mode, target, requests, zoomExp, pair, mergeN, welded, fused]);

  return (
    <div className={`space-y-4 ${className}`}>
      {/* The three constructors */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
        {CTORS.map((c) => (
          <div
            key={c.id}
            className={`rounded-md border px-3 py-2 transition-colors ${
              activeCtor === c.id
                ? 'border-violet-400 dark:border-violet-500 bg-primary/10'
                : 'border-border bg-muted/50'
            }`}
          >
            <div
              className={`font-mono text-xs ${
                activeCtor === c.id
                  ? 'text-module font-semibold'
                  : 'text-muted-foreground'
              }`}
            >
              {c.sig}
            </div>
            <div className="text-[11px] text-muted-foreground mt-0.5">{c.text}</div>
          </div>
        ))}
      </div>

      {/* Mode + controls */}
      <div className="flex flex-wrap gap-2 items-center">
        {(['approximate', 'merge'] as Mode[]).map((m) => (
          <ToggleButton
            pressed={mode === m}
            onPressedChange={() => setMode(m)}
            size="default"
            key={m}
          >
            {m === 'approximate' ? 'Approximate' : 'Merge'}
          </ToggleButton>
        ))}
        <span className="w-px h-6 bg-gray-300 dark:bg-gray-600 mx-1" />
        {mode === 'approximate' ? (
          <>
            {TARGETS.map((t) => (
              <ToggleButton
                pressed={targetId === t.id}
                onPressedChange={() => {
                  setTargetId(t.id);
                  reset();
                }}
                size="default"
                key={t.id}
                className="font-mono"
              >
                {t.label}
              </ToggleButton>
            ))}
          </>
        ) : (
          <>
            {PAIRS.map((p) => (
              <ToggleButton
                pressed={pairId === p.id}
                onPressedChange={() => {
                  setPairId(p.id);
                  setMergeN(0);
                }}
                size="default"
                key={p.id}
                className="font-mono"
              >
                {p.label}
              </ToggleButton>
            ))}
          </>
        )}
      </div>

      {mode === 'approximate' ? (
        <div className="flex flex-wrap gap-3 items-center">
          <ActionButton
            primary
            size="default"
            onClick={request}
            disabled={requests >= MAX_REQUESTS}
          >
            Request ε = 1/{2 ** requests}
          </ActionButton>
          <ActionButton onClick={reset} size="default" disabled={requests === 0}>
            Reset
          </ActionButton>
          <label className="flex items-center gap-2 text-sm text-foreground/80">
            <input
              type="checkbox"
              checked={autoZoom}
              onChange={(e) => setAutoZoom(e.target.checked)}
              className="rounded border-gray-300 text-violet-600 focus:ring-violet-500"
            />
            Auto-zoom
          </label>
          <label className="flex items-center gap-2 text-sm text-foreground/80">
            Zoom
            <RangeInput
              min={0}
              max={9}
              value={zoomExp}
              onChange={(e) => {
                setZoomExp(Number(e.target.value));
                setAutoZoom(false);
              }}
              className="w-36"
            />
            <span className="font-mono text-xs text-muted-foreground">
              {2 ** zoomExp}×
            </span>
          </label>
        </div>
      ) : (
        <div className="flex flex-wrap gap-3 items-center">
          <label className="flex items-center gap-2 text-sm text-foreground/80">
            Tighten ε
            <RangeInput
              min={0}
              max={MERGE_MAX}
              value={mergeN}
              onChange={(e) => setMergeN(Number(e.target.value))}
              className="w-48"
            />
            <span className="font-mono text-xs text-muted-foreground">
              {mergeN < MERGE_MAX ? `ε = 1/${2 ** mergeN}` : 'every ε'}
            </span>
          </label>
          <div className="flex flex-wrap gap-3 text-xs">
            <span className="flex items-center gap-1.5 text-foreground/80">
              <span className="inline-block w-3 h-3 rounded-full bg-amber-400" />
              <span className="font-mono">{pair.uName}</span>
            </span>
            <span className="flex items-center gap-1.5 text-foreground/80">
              <span className="inline-block w-3 h-3 rounded-full bg-cyan-400" />
              <span className="font-mono">{pair.vName}</span>
            </span>
          </div>
        </div>
      )}

      <div className="rounded-lg border border-border bg-gray-950 p-2 overflow-x-auto">
        <canvas ref={canvasRef} className="min-w-[680px]" />
      </div>

      <div
        className={`rounded-md border px-4 py-3 text-sm ${
          welded || fused
            ? 'border-primary/30 bg-primary/10 text-violet-800 dark:text-violet-300'
            : 'border-border bg-muted/50 text-foreground/80'
        }`}
      >
        {mode === 'approximate' ? (
          welded ? (
            <>
              <span className="font-semibold">lim applied.</span> The funnel of rationals is a
              Cauchy approximation — a function that hands back a rational within ε of the answer
              for every requested ε — and the second constructor welds its limit into the line as
              a genuine point. Every real that is not rational enters this way.
            </>
          ) : (
            <>
              Each request drops a <span className="font-mono">rat</span> point with its ε error
              bar. Keep tightening: once the funnel is converging, the{' '}
              <span className="font-mono">lim</span> constructor will claim the point it is
              squeezing down onto.
            </>
          )
        ) : fused ? (
          <>
            <span className="font-semibold">eq applied: the two candidates are one point.</span>{' '}
            The path constructor{' '}
            <span className="font-mono">eq : (∀ε. |x(ε) − y(ε)| ≤ ε + ε) → x = y</span> declares
            them equal by construction — no quotient taken afterwards, no proof obligation left
            over. We do not discover the reals; we declare them, and the continuum follows.
          </>
        ) : (
          <>
            Two different approximation processes closing in on the same value. Slide ε all the
            way down: at every stage the pair stays within ε + ε, and the path constructor turns
            that closeness into equality itself.
          </>
        )}
      </div>
    </div>
  );
}
