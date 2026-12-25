'use client';

import React, { useMemo, useRef, useState } from 'react';
import { inner, orthonormal, project, type Basis } from '@/lib/measure-theory/norms';
import { Board, axes, box, curve, type Pen } from '../shared/Board';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoStat, INK, Key, Legend, LabeledSlider, OptionGroup, clamp, fmt, percent } from '../shared/kit';

const N = 256;
const MOST = 16;
const NAMES: { value: Basis; label: string }[] = [{ value: 'polynomials', label: 'Polynomials' }, { value: 'waves', label: 'Waves' }, { value: 'steps', label: 'Steps' }];
const START = Float64Array.from({ length: N }, (_, i) => { const x = i / N; return x < 0.3 ? 1.6 * x : x < 0.55 ? 0.75 : 0.35 * Math.sin(14 * x) - 0.15; });

export function DropAShadow() {
  const [f, setF] = useState(START);
  const [kind, setKind] = useState<Basis>('waves');
  const [count, setCount] = useState(5);
  const brush = useRef<[number, number] | null>(null);
  const basis = useMemo(() => orthonormal(kind, MOST, N), [kind]);
  const used = useMemo(() => basis.slice(0, count), [basis, count]);
  const { shadow } = useMemo(() => project(f, used), [f, used]);
  const parts = useMemo(() => project(f, basis).parts, [f, basis]);
  const rest = useMemo(() => f.map((v, i) => v - shadow[i]), [f, shadow]);
  const [whole, caught, left] = [inner(f, f), inner(shadow, shadow), inner(rest, rest)];
  const paint = (x: number, y: number, first: boolean) => {
    const [i, h] = [clamp(Math.floor(x * N), 0, N - 1), clamp(y, -1, 1)];
    const [i0, h0] = first || !brush.current ? [i, h] : brush.current;
    brush.current = [i, h];
    setF((old) => old.map((v, k) => (k < Math.min(i, i0) - 2 || k > Math.max(i, i0) + 2 ? v : i === i0 ? h : h0 + (h - h0) * clamp((k - i0) / (i - i0), 0, 1))));
  };
  const pts = (v: ArrayLike<number>) => Array.from({ length: N }, (_, i): [number, number] => [(i + 0.5) / N, v[i]]);
  const draw = (pen: Pen) => {
    axes(pen, [0, 0.25, 0.5, 0.75, 1], [-1, 0, 1], { yName: 'height', fy: (v) => String(v).replace('-', '−') });
    for (let i = 0; i < N; i++) box(pen, i / N, f[i], (i + 1) / N, shadow[i], INK.outerSoft);
    curve(pen, pts(f), INK.set, { width: 2.5 });
    curve(pen, pts(shadow), INK.mass, { width: 2.5 });
  };
  const bars = (pen: Pen) => {
    parts.forEach((c, k) => box(pen, k + 0.12, 0, k + 0.88, whole > 1e-12 ? (c * c) / whole : 0, k < count ? INK.mass : INK.muted));
    pen.ctx.fillStyle = INK.dim;
    pen.ctx.font = '11px ui-sans-serif, system-ui, sans-serif';
    pen.ctx.fillText('share of the square caught by each function', pen.x(0), pen.top - 7);
  };
  return (
    <DemoFrame>
      <Board view={[0, 1, -1.05, 1.05]} height={310} margin={{ left: 34, right: 14, top: 28, bottom: 22 }} draw={draw} onPaint={paint} cursorStep={1 / 48} label="A function that you can draw, and its shadow" />
      <Board view={[0, MOST, 0, 1]} height={110} margin={{ left: 34, right: 14, top: 24, bottom: 8 }} draw={bars} onTap={(x) => setCount(clamp(Math.ceil(x), 1, MOST))} cursorStep={1 / MOST} label="Share caught by each function. Tap to use that many." />
      <DemoControls>
        <Legend>
          <Key colour={INK.set}>your function f</Key>
          <Key colour={INK.mass}>its shadow, the nearest combination</Key>
          <Key colour={INK.outer}>the difference</Key>
        </Legend>
        <OptionGroup aria-label="Building blocks" value={kind} onValueChange={setKind} options={NAMES} />
        <LabeledSlider label="How many to use" value={count} min={1} max={MOST} onValueChange={setCount} />
        <div className="flex flex-wrap gap-2">
          <ActionButton onClick={() => setF(START)}>Reset the drawing</ActionButton>
          <ActionButton onClick={() => setF(new Float64Array(N).map((_, i) => (i < N / 2 ? 0.8 : -0.8)))}>One jump</ActionButton>
        </div>
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={fmt(whole, 4)} label="square of the size of f" />
          <DemoStat value={fmt(caught, 4)} label="of the shadow" />
          <DemoStat value={fmt(left, 4)} label="of the difference" />
        </div>
        <DemoCallout>
          {whole < 1e-9
            ? 'The zero function is its own shadow. Draw something.'
            : left / whole < 1e-9
              ? `${fmt(caught, 3)} is all of it: your function is itself a combination of these ${count}.`
              : `${fmt(caught, 3)} + ${fmt(left, 3)} = ${fmt(whole, 3)}. Shadow and difference meet at a right angle, so the squares add up as in Pythagoras’s theorem. With ${count} ${count === 1 ? 'function' : 'functions'} the shadow catches ${percent(caught / whole)}. Paint over the curve to change it.`}
        </DemoCallout>
      </DemoControls>
    </DemoFrame>
  );
}
