'use client';

import React, { useMemo, useState } from 'react';
import { gcd } from '@/lib/group-theory/perm';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoStat, INK, LabeledSlider, OptionGroup, alpha, count, cssPoint, label, listed, useCanvas } from '../shared/kit';
import { drawBall } from '../shared/perspective';

type Op = 'add' | 'times';
export interface Closure {
  /** Pairs of chosen numbers whose result was not chosen. */
  escapes: [number, number, number][];
  hasIdentity: boolean;
  /** Chosen numbers with no chosen inverse. */
  stranded: number[];
  group: boolean;
}
export function inspect(n: number, op: Op, chosen: readonly number[]): Closure {
  const has = new Set(chosen);
  const f = (a: number, b: number) => (op === 'add' ? (a + b) % n : (a * b) % n);
  const escapes: [number, number, number][] = [];
  for (const a of chosen) for (const b of chosen) if (a <= b && !has.has(f(a, b))) escapes.push([a, b, f(a, b)]);
  // Which chosen element, if any, does nothing to all the chosen ones? It need not be the usual one.
  const home = chosen.find((e) => chosen.every((a) => f(a, e) === a));
  const stranded = home === undefined ? [...chosen] : chosen.filter((a) => !chosen.some((b) => f(a, b) === home));
  return { escapes, hasIdentity: home !== undefined, stranded, group: chosen.length > 0 && !escapes.length && home !== undefined && !stranded.length };
}
export function identityOf(n: number, op: Op, chosen: readonly number[]): number | undefined {
  return chosen.find((e) => chosen.every((a) => (op === 'add' ? (a + e) % n : (a * e) % n) === a));
}

/** Pick some numbers on a clock and see whether combining them ever leads outside the set. */
export function ClosureVisualizer() {
  const [n, setN] = useState(12);
  const [op, setOp] = useState<Op>('add');
  const [chosen, setChosen] = useState<number[]>([0, 3, 6]);
  const r = useMemo(() => inspect(n, op, chosen), [n, op, chosen]);
  const home = identityOf(n, op, chosen);
  const toggle = (v: number) => setChosen((c) => (c.includes(v) ? c.filter((x) => x !== v) : [...c, v].sort((a, b) => a - b)));
  const place = (v: number, w: number, h: number): [number, number] => {
    const R = Math.min(w, h) * 0.41;
    const t = -Math.PI / 2 + (2 * Math.PI * v) / n;
    return [w / 2 + R * Math.cos(t), h / 2 + R * Math.sin(t)];
  };
  const radius = (w: number, h: number) => Math.min(17, (Math.min(w, h) * 0.41 * Math.PI) / n * 0.86);

  const ref = useCanvas((ctx, w, h) => {
    const g = ctx.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, h * 0.7);
    g.addColorStop(0, alpha(r.group ? INK.chosen : r.escapes.length ? INK.bad : INK.idle, 0.2));
    g.addColorStop(1, alpha(INK.chosen, 0));
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
    const [cx, cy] = [w / 2, h / 2];
    // For every pair, a curve from each of the two to their result.
    const has = new Set(chosen);
    const arc = (a: number, c: number, colour: string, width: number, dash: number[]) => {
      const [x0, y0] = place(a, w, h);
      const [x1, y1] = place(c, w, h);
      ctx.strokeStyle = colour;
      ctx.lineWidth = width;
      ctx.setLineDash(dash);
      ctx.beginPath();
      ctx.moveTo(x0, y0);
      ctx.quadraticCurveTo(cx + (x0 + x1 - 2 * cx) * 0.12, cy + (y0 + y1 - 2 * cy) * 0.12, x1, y1);
      ctx.stroke();
      ctx.setLineDash([]);
    };
    for (const a of chosen) for (const b of chosen) {
      const c = op === 'add' ? (a + b) % n : (a * b) % n;
      if (has.has(c) && a !== c) arc(a, c, alpha(INK.chosen, 0.28), 1.3, []);
    }
    for (const [a, b, c] of r.escapes) for (const v of new Set([a, b])) if (v !== c) arc(v, c, alpha(INK.bad, 0.75), 1.7, [6, 4]);
    const out = new Set(r.escapes.map((e) => e[2]));
    const rad = radius(w, h);
    for (let v = 0; v < n; v++) {
      const [x, y] = place(v, w, h);
      const on = has.has(v);
      drawBall(ctx, x, y, rad, v === home && on ? INK.home : on ? INK.chosen : out.has(v) ? INK.bad : '#334155', on || out.has(v) ? 1 : 0.75);
      label(ctx, String(v), x, y, on ? '#ffffff' : INK.text, 'center', `600 ${Math.max(10, Math.min(14, rad * 0.95)).toFixed(0)}px ui-sans-serif, system-ui, sans-serif`);
    }
  }, [n, op, chosen, r]);

  const missing = [...new Set(r.escapes.map((e) => e[2]))].sort((a, b) => a - b);
  const sign = op === 'add' ? '+' : '×';
  const usual = op === 'add' ? 0 : 1 % n;
  const units = Array.from({ length: n }, (_, i) => i).filter((v) => gcd(v, n) === 1);
  return (
    <DemoFrame>
      <canvas
        ref={ref}
        role="img"
        aria-label={`The numbers 0 to ${n - 1} round a circle, with ${chosen.length ? listed(chosen) : 'none'} chosen`}
        className="block w-full cursor-pointer"
        style={{ height: 400, background: INK.background }}
        onClick={(e) => {
          const [x, y] = cssPoint(e);
          const [w, h] = [e.currentTarget.clientWidth, e.currentTarget.clientHeight];
          for (let v = 0; v < n; v++) {
            const [px, py] = place(v, w, h);
            if (Math.hypot(px - x, py - y) < Math.max(18, radius(w, h) + 5)) return toggle(v);
          }
        }}
      />
      <DemoControls>
        <div className="flex flex-wrap gap-1" role="group" aria-label="Chosen numbers">
          {Array.from({ length: n }, (_, v) => (
            <button key={v} type="button" aria-pressed={chosen.includes(v)} onClick={() => toggle(v)} className={`h-8 min-w-8 rounded-md border px-1.5 text-xs font-medium ${chosen.includes(v) ? 'border-primary bg-primary text-primary-foreground' : 'bg-background hover:bg-muted'}`}>{v}</button>
          ))}
        </div>
        <div className="grid gap-3 sm:grid-cols-2">
          <OptionGroup aria-label="Rule" options={[{ value: 'add' as Op, label: `Add, keep the remainder mod ${n}` }, { value: 'times' as Op, label: `Multiply mod ${n}` }]} value={op} onValueChange={setOp} />
          <LabeledSlider label="Numbers on the clock" value={n} min={2} max={24} onValueChange={(v) => {
            setN(v);
            setChosen((c) => c.filter((x) => x < v));
          }} />
        </div>
        <DemoCallout>
          {!chosen.length ? (
            <>Choose some numbers. An empty set has no identity, so it is never a group.</>
          ) : r.group ? (
            <><strong>{chosen.length === 1 ? 'This one number is' : `These ${chosen.length} numbers are`} a group.</strong> Nothing leads outside, {home} does nothing, and every number has a partner that brings it back to {home}.{home !== usual && <> The number doing nothing is not the usual {usual}! Inside this set {home} plays its part perfectly well.</>}</>
          ) : r.escapes.length ? (
            <>Not closed: {r.escapes[0][0]} {sign} {r.escapes[0][1]} gives {r.escapes[0][2]}, which is outside. {missing.length > 1 ? <>In all, {count(missing.length)} missing numbers can be reached: {listed(missing.slice(0, 8))}{missing.length > 8 ? ' and more' : ''}.</> : <>That is the only number missing so far.</>}</>
          ) : r.hasIdentity ? (
            <>Closed, and {home} does nothing, but {listed(r.stranded.slice(0, 6))} {r.stranded.length === 1 ? 'has' : 'have'} no partner in the set that leads back to {home}. Once there, you cannot undo it.</>
          ) : (
            <>Closed, but no number in the set leaves all the others alone, so there is no identity.</>
          )}
        </DemoCallout>
        <div className="flex flex-wrap items-center gap-2">
          <ActionButton primary onClick={() => setChosen((c) => [...new Set([...c, ...missing])].sort((a, b) => a - b))} disabled={!missing.length}>Add what is missing</ActionButton>
          <ActionButton onClick={() => setChosen(op === 'add' ? Array.from({ length: n }, (_, i) => i) : units)}>{op === 'add' ? 'All of them' : 'All that can be undone'}</ActionButton>
          <ActionButton onClick={() => setChosen([])} disabled={!chosen.length}>Clear</ActionButton>
        </div>
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={r.escapes.length ? 'no' : 'yes'} label="closed" alarming={!!r.escapes.length} />
          <DemoStat value={r.hasIdentity ? String(home) : 'none'} label="identity" alarming={!r.hasIdentity} />
          <DemoStat value={r.stranded.length || !chosen.length ? 'no' : 'yes'} label="everything can be undone" alarming={r.stranded.length > 0 || !chosen.length} />
        </div>
      </DemoControls>
    </DemoFrame>
  );
}
