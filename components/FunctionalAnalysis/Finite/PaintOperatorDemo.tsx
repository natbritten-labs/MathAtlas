'use client';

import { useMemo, useState } from 'react';
import { ActionButton, DemoControls, DemoFrame, DemoNote, DemoStat } from '@/components/shared/DemoControls';
import { board, KERNELS, rebuild, takeApart, type KernelId } from '@/lib/functional-analysis/operators';
import { Callout, chart, clamp, fmt, INK, Key, label, LabeledSlider, Legend, line, Pair, Panel, paste, picture, pointsOf, SMALL, Stage } from '../shared/kit';

const n = 32;
/** Fuchsia above 0, sky below, dark at 0. */
function paint(K: Float64Array, top: number) {
  return picture(n, n, (d) => {
    for (let i = 0; i < n; i++)
      for (let j = 0; j < n; j++) {
        // Row i is x, going up; column j is y.
        const v = clamp(K[(n - 1 - i) * n + j] / top, -1, 1);
        const t = Math.sqrt(Math.abs(v));
        const c = v >= 0 ? [232, 121, 249] : [56, 189, 248];
        const o = 4 * (i * n + j);
        for (let k = 0; k < 3; k++) d[o + k] = [14, 14, 34][k] + (c[k] - [14, 14, 34][k]) * t;
        d[o + 3] = 255;
      }
  });
}
const box = (w: number, h: number) => { const s = Math.min(w - 34, h - 34); return { s, x: 24 + (w - 34 - s) / 2, y: 10 }; };
export function PaintOperatorDemo() {
  const [K, setK] = useState<Float64Array>(() => board('spots', n));
  const [keep, setKeep] = useState(1);
  const [brush, setBrush] = useState(1);
  const [cursor, setCursor] = useState<[number, number]>([16, 16]);
  const parts = useMemo(() => takeApart(K, n), [K]);
  const R = useMemo(() => rebuild(parts, n, keep), [parts, keep]);
  const top = Math.max(0.5, K.reduce((m, v) => Math.max(m, Math.abs(v)), 0));
  const [whole, copy] = useMemo(() => [paint(K, top), paint(R, top)], [K, R, top]);
  const dab = (i: number, j: number) => setK((k) => k.map((v, q) => clamp(v + brush * 0.8 * Math.exp(-(((Math.floor(q / n) - i) ** 2 + ((q % n) - j) ** 2) / 5)), -4, 4)));
  const at = (px: number, py: number, w: number, h: number): [number, number] | null => {
    const b = box(w, h);
    const [j, i] = [Math.floor(((px - b.x) / b.s) * n), n - 1 - Math.floor(((py - b.y) / b.s) * n)];
    return i >= 0 && j >= 0 && i < n && j < n ? [i, j] : null;
  };
  const total = parts.s.reduce((s, v) => s + v * v, 0);
  const caught = parts.s.slice(0, keep).reduce((s, v) => s + v * v, 0);
  const frame = (ctx: CanvasRenderingContext2D, w: number, h: number, image: HTMLCanvasElement | null) => {
    const b = box(w, h);
    paste(ctx, image, b.x, b.y, b.s, b.s, true);
    label(ctx, 'y →', b.x + b.s, b.y + b.s + 13, INK.dim, 'right', SMALL);
    label(ctx, 'x ↑', b.x - 5, b.y + 9, INK.dim, 'right', SMALL);
    return b;
  };
  const need = parts.s.findIndex((s) => s < 0.01 * parts.s[0]);
  return (
    <DemoFrame>
      <Pair>
        <Panel title="The operator’s kernel K(x, y). Paint on it" tone={INK.one}>
          <Stage<[number, number]>
            label="The kernel as a picture. Arrow keys move the brush and Enter paints."
            height={(w) => Math.min(w, 330)}
            onKeyDown={(e) => {
              const d = { ArrowUp: [1, 0], ArrowDown: [-1, 0], ArrowRight: [0, 1], ArrowLeft: [0, -1] }[e.key];
              if (d) { e.preventDefault(); setCursor(([i, j]) => [clamp(i + d[0], 0, n - 1), clamp(j + d[1], 0, n - 1)]); }
              else if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); dab(...cursor); }
            }}
            pointer={{ start: (x, y, w, h) => { const q = at(x, y, w, h); if (q) { dab(...q); setCursor(q); } return q; }, move: (x, y, _s, w, h) => { const q = at(x, y, w, h); if (q) { dab(...q); setCursor(q); } } }}
            draw={(ctx, w, h) => {
              const b = frame(ctx, w, h, whole);
              ctx.strokeStyle = INK.exact;
              ctx.strokeRect(b.x + (cursor[1] / n) * b.s, b.y + ((n - 1 - cursor[0]) / n) * b.s, b.s / n, b.s / n);
            }}
          />
        </Panel>
        <Panel title={`Rebuilt from its ${keep} strongest part${keep === 1 ? '' : 's'}`} tone={INK.out}>
          <Stage label={`The best copy of rank ${keep}`} height={(w) => Math.min(w, 330)} draw={(ctx, w, h) => void frame(ctx, w, h, copy)} />
        </Panel>
      </Pair>
      <Stage
        label="Strength of each part, and the shapes of the strongest"
        height={(w) => (w < 560 ? 330 : 190)}
        draw={(ctx, w, h) => {
          const narrow = w < 560;
          const wide = narrow ? w : w * 0.55;
          const c = chart(ctx, wide, narrow ? 180 : h, { x: [0, 16], y: [0, Math.max(0.05, parts.s[0]) * 1.1], yTicks: [0], yName: 'strength of each part (singular values)', xName: 'part', left: 24 });
          parts.s.slice(0, 16).forEach((v, k) => c.bar(k + 0.15, k + 0.85, v, k < keep ? INK.out : INK.gap));
          ctx.save();
          ctx.translate(narrow ? 0 : wide, narrow ? 180 : 0);
          const d = chart(ctx, w - (narrow ? 0 : wide), narrow ? h - 180 : h, { x: [0, 1], y: [-2.6, 2.6], yTicks: [0], yName: `part ${keep}: listens for, and answers with`, left: 24, bottom: 16 });
          line(ctx, d.left, d.Y(0), d.right, d.Y(0), INK.grid);
          d.curve(pointsOf(parts.right[keep - 1]), INK.two, 2);
          d.curve(pointsOf(parts.left[keep - 1]), INK.out, 2);
          ctx.restore();
        }}
      />
      <DemoControls>
        <Legend>
          <Key colour={INK.out}>parts used; what the part answers with</Key>
          <Key colour={INK.gap}>parts left out</Key>
          <Key colour={INK.two}>what the part listens for</Key>
        </Legend>
        <LabeledSlider label="Parts to use" value={keep} min={1} max={16} onValueChange={setKeep} />
        <div className="flex flex-wrap items-center gap-2">
          {(Object.keys(KERNELS) as KernelId[]).map((k) => <ActionButton key={k} onClick={() => setK(board(k, n))}>{KERNELS[k].name}</ActionButton>)}
          <ActionButton onClick={() => setK(new Float64Array(n * n))}>Empty</ActionButton>
          <ActionButton primary={brush < 0} onClick={() => setBrush((b) => -b)}>{brush > 0 ? 'Brush adds' : 'Brush takes away'}</ActionButton>
        </div>
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={total > 1e-9 ? `${fmt((100 * caught) / total, 1)}%` : '—'} label="of the squared strength used" />
          <DemoStat value={fmt(parts.s[keep], 3)} label="error of the copy, as an operator" />
          <DemoStat value={total < 1e-9 ? '—' : need < 0 ? `over ${n - 1}` : need} label="parts stronger than 1% of the first" />
        </div>
        <Callout>
          {total < 1e-9
            ? <>An empty board sends every function to 0. Paint something.</>
            : <>The operator turns <em>f</em> into ∫ K(x, y) <em>f</em>(y) dy. However you paint, it falls apart into simple parts, each listening for one shape and answering with another, and their strengths run down to 0. So {keep === 1 ? 'the strongest alone already comes' : `the ${keep} strongest already come`} within {fmt(parts.s[keep], 3)} of the whole. That is what it means to be compact: almost finite.</>}
        </Callout>
        <DemoNote>The board has {n} × {n} cells, so there are at most {n} parts here; a kernel on the continuous square has infinitely many, still running down to 0. The largest error of the best copy with k parts equals the strength of part k + 1. The identity operator has no kernel of this kind, and all its parts are equally strong.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
