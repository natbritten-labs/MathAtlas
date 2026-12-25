'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { DemoControls, DemoFrame, DemoStat, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { useCanvas } from '@/components/WavesAndOptics/shared/kit';
import { primesTo, trace } from '@/lib/algebraic-geometry/counting';
import { jInvariant } from '@/lib/algebraic-geometry/cubicGroup';
import { DemoCallout, fmt, INK, Key, label, Legend } from '../shared/kit';

const CURVES = [
  { id: 'a', name: 'y² = x³ − x + 1', a: -1, b: 1 },
  { id: 'b', name: 'y² = x³ − x', a: -1, b: 0 },
  { id: 'c', name: 'y² = x³ + 1', a: 0, b: 1 },
  { id: 'own', name: 'Your own', a: 2, b: 3 },
] as const;
type Id = (typeof CURVES)[number]['id'];
/** The thirteen fractions, all of them whole numbers, that are the j of a curve with complex multiplication. */
const CM = [0, 1728, -3375, 8000, -32768, 54000, 287496, -12288000, 16581375, -884736, -884736000, -147197952000, -262537412640768000];
const PRIMES = primesTo(6000).filter((p) => p > 3);
const BATCH = 60;
const FONT = '11px ui-sans-serif, system-ui, sans-serif';

/** The errors a_p/(2√p), a few primes at a time so that the page never stalls. */
function useErrors(a: number, b: number) {
  const [state, setState] = useState<{ key: string; v: { p: number; t: number }[]; done: number }>({ key: '', v: [], done: 0 });
  const key = `${a},${b}`;
  useEffect(() => {
    let [stop, i, timer] = [false, 0, 0];
    const v: { p: number; t: number }[] = [];
    const step = () => {
      if (stop) return;
      for (const end = Math.min(PRIMES.length, i + BATCH); i < end; i++) {
        const t = trace(a, b, PRIMES[i]);
        if (t !== null) v.push({ p: PRIMES[i], t: t / (2 * Math.sqrt(PRIMES[i])) });
      }
      setState({ key: `${a},${b}`, v: [...v], done: i });
      if (i < PRIMES.length) timer = window.setTimeout(step, 24);
    };
    step();
    return () => {
      stop = true;
      window.clearTimeout(timer);
    };
  }, [a, b]);
  return state.key === key ? state : { key, v: [], done: 0 };
}

export function TheShapeOfTheErrors() {
  const [id, setId] = useState<Id>('a');
  const [own, setOwn] = useState({ a: 2, b: 3 });
  const [upTo, setUpTo] = useState(PRIMES.length);
  const C = CURVES.find((c) => c.id === id)!;
  const { a, b } = id === 'own' ? own : C;
  const singular = 4 * a ** 3 + 27 * b * b === 0;
  const { v, done } = useErrors(a, b);
  const limit = PRIMES[Math.max(0, upTo - 1)];
  const shown = useMemo(() => v.filter((e) => e.p <= limit), [v, limit]);
  const zero = shown.filter((e) => e.t === 0).length;
  const j = jInvariant(a, b);
  const cm = j !== null && CM.some((k) => Math.abs(j - k) <= 1e-9 * Math.max(1, Math.abs(k)));
  const last = shown[shown.length - 1];
  const canvas = useCanvas((ctx, w, h) => {
    ctx.fillStyle = INK.background;
    ctx.fillRect(0, 0, w, h);
    const wide = w >= 560;
    const box = (x0: number, x1: number, y0: number, y1: number) => ({ x0, x1, y0, y1 });
    const [A, B] = wide ? [box(44, w * 0.55, h - 34, 34), box(w * 0.55 + 46, w - 16, h - 34, 34)] : [box(40, w - 14, h * 0.5 - 30, 30), box(40, w - 14, h - 32, h * 0.5 + 32)];
    // every prime
    const X = (p: number) => A.x0 + ((A.x1 - A.x0) * p) / 6000;
    const Y = (t: number) => (A.y0 + A.y1) / 2 - ((A.y0 - A.y1) / 2) * (t / 1.08);
    for (const t of [-1, 0, 1]) {
      ctx.strokeStyle = t ? INK.singular : INK.axis;
      ctx.setLineDash(t ? [5, 4] : []);
      ctx.beginPath();
      ctx.moveTo(A.x0, Y(t));
      ctx.lineTo(A.x1, Y(t));
      ctx.stroke();
      label(ctx, `${t}`.replace('-', '−'), A.x0 - 9, Y(t), INK.dim, 'right', FONT);
    }
    ctx.setLineDash([]);
    ctx.fillStyle = INK.curve;
    ctx.globalAlpha = 0.8;
    for (const e of shown) ctx.fillRect(X(e.p) - 1, Y(e.t) - 1, 2, 2);
    ctx.globalAlpha = 1;
    label(ctx, 'error ÷ 2√p, one dot for each prime p', A.x0, A.y1 - 18, INK.text, 'left', '12px ui-sans-serif, system-ui, sans-serif');
    for (const p of [2000, 4000, 6000]) label(ctx, `${p}`, X(p), A.y0 + 14, INK.dim, p === 6000 ? 'right' : 'center', FONT);
    // how often each size of error occurs
    const N = 24;
    const bins = new Array<number>(N).fill(0);
    for (const e of shown) bins[Math.min(N - 1, Math.floor(((e.t + 1) / 2) * N))]++;
    const top = Math.max(1.0, ...bins.map((n) => (n / Math.max(1, shown.length)) * (N / 2))) * 1.12;
    const bx = (t: number) => B.x0 + ((B.x1 - B.x0) * (t + 1)) / 2;
    const by = (d: number) => B.y0 - ((B.y0 - B.y1) * d) / top;
    bins.forEach((n, i) => {
      const d = (n / Math.max(1, shown.length)) * (N / 2);
      ctx.fillStyle = 'rgba(167, 139, 250, 0.6)';
      ctx.fillRect(bx(-1 + (2 * i) / N) + 1, by(d), (B.x1 - B.x0) / N - 2, B.y0 - by(d));
    });
    ctx.strokeStyle = INK.other;
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    for (let i = 0; i <= 100; i++) {
      const t = -1 + (2 * i) / 100;
      ctx.lineTo(bx(t), by((2 / Math.PI) * Math.sqrt(Math.max(0, 1 - t * t))));
    }
    ctx.stroke();
    ctx.lineWidth = 1;
    ctx.strokeStyle = INK.axis;
    ctx.beginPath();
    ctx.moveTo(B.x0, B.y0);
    ctx.lineTo(B.x1, B.y0);
    ctx.stroke();
    for (const t of [-1, 0, 1]) label(ctx, `${t}`.replace('-', '−'), bx(t), B.y0 + 14, INK.dim, 'center', FONT);
    label(ctx, 'how often each size of error occurs', B.x0, B.y1 - 18, INK.text, 'left', '12px ui-sans-serif, system-ui, sans-serif');
  }, [shown]);
  return (
    <DemoFrame>
      <div className="relative h-[460px] w-full sm:h-[320px]" style={{ background: INK.background }}>
        <canvas ref={canvas} role="img" aria-label={`Errors for ${shown.length} primes, and their histogram`} className="absolute inset-0 h-full w-full" />
      </div>
      <DemoControls>
        <OptionGroup aria-label="Curve" options={CURVES.map((c) => ({ value: c.id, label: c.name }))} value={id} onValueChange={setId} />
        {id === 'own' && (
          <div className="grid gap-3 sm:grid-cols-2">
            <LabeledSlider label="a in y² = x³ + ax + b" value={own.a} min={-20} max={20} displayValue={`${own.a}`.replace('-', '−')} onValueChange={(x) => setOwn({ ...own, a: x })} />
            <LabeledSlider label="b in y² = x³ + ax + b" value={own.b} min={-20} max={20} displayValue={`${own.b}`.replace('-', '−')} onValueChange={(x) => setOwn({ ...own, b: x })} />
          </div>
        )}
        <LabeledSlider label="Use primes up to" value={upTo} min={10} max={PRIMES.length} displayValue={`${limit}`} onValueChange={setUpTo} />
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={shown.length} label={done < PRIMES.length ? 'primes so far, still counting' : 'primes'} />
          <DemoStat value={shown.length ? fmt(Math.max(...shown.map((e) => Math.abs(e.t))), 3) : '—'} label="largest error ÷ 2√p" />
          <DemoStat value={shown.length ? `${Math.round((100 * zero) / shown.length)}%` : '—'} label="primes with no error at all" />
        </div>
        <Legend>
          <Key colour={INK.curve}>errors that were counted</Key>
          <Key colour={INK.singular} dashed>Hasse’s limits</Key>
          <Key colour={INK.other}>a half circle, stretched to have area 1</Key>
        </Legend>
        <DemoCallout>
          {singular ? (
            <p><strong>This cubic is singular.</strong> There is no doughnut here, and at every good clock the error is too small to be of interest. Change a or b.</p>
          ) : cm ? (
            <p>
              <strong>A curve with extra symmetry.</strong> About half of all primes give no error at all, and the rest do not follow the half circle. Over the complex numbers this curve’s parallelogram can be multiplied into itself by a number that is not real. That is called complex multiplication, and it is rare: only 13 values of j among the fractions have it.
            </p>
          ) : (
            <p>
              <strong>No dot ever crosses the dashed lines.</strong> That is Hasse’s theorem of 1933: the number of points, with the one at infinity, differs from p + 1 by at most 2√p. Within those limits the errors look random but follow a law, the gold half circle. {last && `At p = ${last.p} the error is ${fmt(last.t * 2 * Math.sqrt(last.p), 0)}.`}
            </p>
          )}
        </DemoCallout>
      </DemoControls>
    </DemoFrame>
  );
}
