'use client';

import { useState } from 'react';
import { DemoControls, DemoFrame, DemoNote, OptionGroup } from '@/components/shared/DemoControls';
import { lineThrough, mod, pointsOf, type Cell } from '@/lib/number-systems/finite';
import { Callout, clamp, disc, fade, Grip, INK, Key, label, LabeledSlider, Legend, Row, Rows, SMALL, Stage } from '../shared/kit';

const PRIMES = [3, 5, 7, 11, 13];
type Mode = 'lines' | 'circle' | 'curve';
export function FiniteGeometryDemo() {
  const [p, setP] = useState(7);
  const [mode, setMode] = useState<Mode>('lines');
  const [pts, setPts] = useState<Cell[]>([[1, 2], [3, 3], [0, 5], [2, 1]]);
  const [r, setR] = useState(1);
  const A = pts.map(([x, y]): Cell => [Math.min(x, p - 1), Math.min(y, p - 1)]);
  const [one, two] = [lineThrough(p, A[0], A[1]), lineThrough(p, A[2], A[3])];
  const on = (l: typeof one) => (x: number, y: number) => !!l && mod(l.alpha * x + l.beta * y - l.gamma, p) === 0;
  const rad = Math.min(r, p - 1);
  const sets: { cells: Cell[]; hue: string }[] = mode === 'lines'
    ? [{ cells: pointsOf(p, on(one)), hue: INK.one }, { cells: pointsOf(p, on(two)), hue: INK.two }]
    : mode === 'circle' ? [{ cells: pointsOf(p, (x, y) => mod(x * x + y * y, p) === rad), hue: INK.good }, { cells: pointsOf(p, on(one)), hue: INK.one }]
      : [{ cells: pointsOf(p, (x, y) => mod(y - x * x - rad, p) === 0), hue: INK.good }, { cells: pointsOf(p, on(one)), hue: INK.one }];
  const both = sets[0].cells.filter(([x, y]) => sets[1].cells.some(([u, v]) => u === x && v === y));
  const same = !!one && !!two && both.length === p;
  const geo = (w: number, h: number) => { const s = Math.min((w - 30) / p, (h - 30) / p); return { s, X: (x: number) => 24 + s * (x + 0.5) + (w - 30 - s * p) / 2, Y: (y: number) => h - 24 - s * (y + 0.5) }; };
  const move = (k: number, x: number, y: number) => setPts((o) => o.map((c, i): Cell => (i === k ? [clamp(Math.round(x), 0, p - 1), clamp(Math.round(y), 0, p - 1)] : [Math.min(c[0], p - 1), Math.min(c[1], p - 1)])));
  const shape = mode === 'circle' ? 'circle' : 'parabola';
  const minus = p % 4 === 1;
  return (
    <DemoFrame>
      <Stage
        height={(w) => Math.min(440, w)}
        label={`A plane of ${p * p} points. ${both.length} points in common.`}
        draw={(ctx, w, h) => {
          const { s, X, Y } = geo(w, h);
          for (let x = 0; x < p; x++) { label(ctx, String(x), X(x), h - 10, INK.dim, 'center', SMALL); label(ctx, String(x), 11, Y(x), INK.dim, 'center', SMALL); for (let y = 0; y < p; y++) disc(ctx, X(x), Y(y), clamp(s * 0.1, 2, 4), fade(INK.exact, 0.35)); }
          sets.forEach(({ cells, hue }, k) => cells.forEach(([x, y]) => { disc(ctx, X(x), Y(y), s * (k ? 0.24 : 0.38), k ? hue : fade(hue, 0.55)); }));
          both.forEach(([x, y]) => { ctx.beginPath(); ctx.arc(X(x), Y(y), s * 0.44, 0, 2 * Math.PI); ctx.strokeStyle = INK.out; ctx.lineWidth = 3; ctx.stroke(); });
        }}
        overlay={(w, h) => {
          const { s, X, Y } = geo(w, h);
          return A.slice(0, mode === 'lines' ? 4 : 2).map(([x, y], k) => <Grip key={k} x={X(x)} y={Y(y)} size={Math.min(14, s * 0.36)} colour={mode === 'lines' && k > 1 ? INK.two : INK.exact} name={`Point ${k + 1}`} value={`${x}, ${y}`} onMove={(px, py) => move(k, (px - X(0)) / s, (Y(0) - py) / s)} onNudge={(dx, dy) => move(k, x + dx, y + dy)} />);
        }}
      />
      <Legend>
        {mode === 'lines' ? <Key colour={INK.one}>line through two points</Key> : <Key colour={INK.good}>{shape}</Key>}
        {mode === 'lines' ? <Key colour={INK.two}>second line</Key> : <Key colour={INK.one}>line through two points</Key>}
        <Key colour={INK.out}>points in common</Key>
      </Legend>
      <DemoControls>
        <div className="flex flex-wrap items-center gap-2"><span className="text-sm text-muted-foreground">Points along each side</span><OptionGroup aria-label="Points along each side" value={p} onValueChange={setP} options={PRIMES.map((v) => ({ value: v, label: String(v) }))} /></div>
        <OptionGroup aria-label="What to draw" value={mode} onValueChange={setMode} options={[{ value: 'lines', label: 'Two lines' }, { value: 'circle', label: 'A circle and a line' }, { value: 'curve', label: 'A parabola and a line' }]} />
        {mode === 'lines' ? null : <LabeledSlider label={mode === 'circle' ? 'x² + y² =' : 'y = x² +'} value={rad} min={0} max={p - 1} onValueChange={setR} />}
        <Callout tone={!one || (mode === 'lines' && !two) ? 'rose' : 'emerald'}>
          {!one || (mode === 'lines' && !two) ? 'The two points of a line have to be different. Move one of them.'
            : mode === 'lines' ? same ? `Both pairs of points give the same line, with ${p} points.` : both.length ? <><strong>The two lines meet in exactly one point, ({both[0].join(', ')}).</strong> That is how it is for any two lines that are not parallel, in this plane as on paper.</> : <><strong>These two lines are parallel.</strong> They have no point in common, however scattered they look.</>
              : <>The {shape} has {sets[0].cells.length} {sets[0].cells.length === 1 ? 'point' : 'points'}, and the line meets it in {both.length || 'none'}. {mode === 'circle' && rad === 0 ? 'With 0 it is no real circle.' : `A line never meets a ${shape} in more than two points, here as on paper.`}</>}
        </Callout>
        <Rows>
          <Row name="points on every line">{p}</Row>
          <Row name="lines in this plane">{p * p + p}</Row>
          {mode === 'circle' ? <Row name="points on a circle">{p === 3 || !minus ? `${p + 1}, for every value but 0` : `${p - 1}, for every value but 0`}</Row> : null}
        </Rows>
        <DemoNote>A line is the set of points with αx + βy = γ, worked out on a clock with {p} hours. So it leaves the picture at one edge and comes back at the opposite one. Drag the rings to other points.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
