'use client';

import React from 'react';
import { degree, format, numericRoots, parsePoly, squarefreeDecomposition, type Poly } from '@/lib/abc/poly';
import { INK, useCanvas } from '../shared/canvas';

/** Ready-made polynomial triples a + b = c. */
export const PRESETS = [
  { id: 'davenport', label: '(t³+3t)² + (3t²+8)', a: '(t^3+3t)^2', b: '3t^2+8' },
  { id: 'pythagoras', label: '(t²−1)² + 4t²', a: '(t^2-1)^2', b: '4t^2' },
  { id: 'power', label: 't⁵ + 1', a: 't^5', b: '1' },
  { id: 'square', label: 't² + (2t+1)', a: 't^2', b: '2t+1' },
  { id: 'loose', label: '(t²+1) + t³', a: 't^2+1', b: 't^3' },
  { id: 'shared', label: 't³ + t⁵ (not coprime)', a: 't^3', b: 't^5' },
] as const;

export type PresetId = (typeof PRESETS)[number]['id'];

export function presetPolys(id: PresetId): { a: Poly; b: Poly } {
  const p = PRESETS.find((x) => x.id === id) ?? PRESETS[0];
  const a = parsePoly(p.a);
  const b = parsePoly(p.b);
  return { a: a.ok ? a.poly : [], b: b.ok ? b.poly : [] };
}

/** A text box that reads a polynomial, with its parse error shown under it. */
export function PolyInput({
  label,
  value,
  onChange,
  error,
  colour,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  error?: string | null;
  colour: string;
}) {
  return (
    <label className="flex min-w-0 flex-1 flex-col gap-1 text-xs text-muted-foreground">
      <span className="flex items-center gap-1.5">
        <span aria-hidden className="inline-block h-2.5 w-2.5 rounded-full" style={{ background: colour }} />
        {label}
      </span>
      <input
        type="text"
        value={value}
        spellCheck={false}
        autoComplete="off"
        onChange={(e) => onChange(e.target.value)}
        className="w-full min-w-0 rounded-md border bg-background px-2 py-1 font-mono text-sm text-foreground"
        aria-label={label}
      />
      {error && <span className="text-rose-600 dark:text-rose-400">{error}</span>}
    </label>
  );
}

/** A polynomial written out, wrapping on narrow screens. */
export function PolyText({ p, colour, prefix }: { p: Poly; colour?: string; prefix?: string }) {
  return (
    <div className="break-words font-mono text-sm leading-relaxed [overflow-wrap:anywhere]">
      {prefix && <span className="mr-1 font-semibold" style={colour ? { color: colour } : undefined}>{prefix}</span>}
      <span>{format(p)}</span>
    </div>
  );
}

export interface RootSet {
  poly: Poly;
  colour: string;
}

/**
 * The complex roots of each polynomial, drawn in the plane: one disc per distinct root, larger for
 * higher multiplicity, the multiplicity written beside repeated ones. The counting is exact (Yun's
 * decomposition); only the positions are approximate.
 */
export function RootPlane({ sets, height = 260 }: { sets: RootSet[]; height?: number }) {
  const points = React.useMemo(() => {
    const out: { re: number; im: number; m: number; colour: string }[] = [];
    for (const { poly, colour } of sets) {
      if (degree(poly) < 1) continue;
      squarefreeDecomposition(poly).forEach((g, i) => {
        if (degree(g) > 80) return; // too many to draw usefully
        for (const z of numericRoots(g)) out.push({ ...z, m: i + 1, colour });
      });
    }
    return out;
  }, [sets]);

  const ref = useCanvas(
    (ctx, width, h) => {
      const extent = Math.max(1.5, ...points.map((p) => Math.max(Math.abs(p.re), Math.abs(p.im)))) * 1.25;
      const scale = Math.min(width, h) / (2 * extent);
      const cx = width / 2;
      const cy = h / 2;
      ctx.strokeStyle = INK.grid;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(0, cy);
      ctx.lineTo(width, cy);
      ctx.moveTo(cx, 0);
      ctx.lineTo(cx, h);
      ctx.stroke();
      ctx.fillStyle = INK.dim;
      ctx.font = '11px ui-sans-serif, system-ui, sans-serif';
      ctx.textAlign = 'left';
      ctx.fillText('real', width - 30, cy - 6);
      ctx.fillText('imaginary', cx + 6, 12);
      const tick = niceTick(extent);
      ctx.textAlign = 'center';
      for (let v = -Math.floor(extent / tick) * tick; v <= extent; v += tick) {
        if (Math.abs(v) < 1e-9) continue;
        const x = cx + v * scale;
        ctx.fillRect(x - 0.5, cy - 3, 1, 6);
        ctx.fillText(fmtTick(v), x, cy + 16);
      }
      for (const p of points) {
        const x = cx + p.re * scale;
        const y = cy - p.im * scale;
        const r = 4 + 2.5 * (p.m - 1);
        ctx.beginPath();
        ctx.arc(x, y, r, 0, 2 * Math.PI);
        ctx.fillStyle = p.colour;
        ctx.globalAlpha = 0.85;
        ctx.fill();
        ctx.globalAlpha = 1;
        if (p.m > 1) {
          ctx.fillStyle = INK.text;
          ctx.textAlign = 'left';
          ctx.fillText(`×${p.m}`, x + r + 2, y - r);
          ctx.textAlign = 'center';
        }
      }
      if (!points.length) {
        ctx.fillStyle = INK.dim;
        ctx.fillText('no roots to draw', cx, cy - 20);
      }
    },
    [points],
  );
  return <canvas ref={ref} className="w-full rounded-lg" style={{ height }} aria-label="Roots of a, b and c in the complex plane" />;
}

function niceTick(extent: number): number {
  const raw = extent / 3;
  const p = Math.pow(10, Math.floor(Math.log10(raw)));
  const m = raw / p;
  return (m < 1.5 ? 1 : m < 3.5 ? 2 : 5) * p;
}

function fmtTick(v: number): string {
  return Math.abs(v) >= 1 ? String(Math.round(v * 100) / 100) : v.toFixed(2);
}
