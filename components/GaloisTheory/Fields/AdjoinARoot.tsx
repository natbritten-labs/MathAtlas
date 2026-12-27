'use client';

import { useMemo, useState } from 'react';
import { DemoControls, DemoFrame, DemoNote, OptionGroup } from '@/components/shared/DemoControls';
import { rat, showR, type Rat } from '@/lib/galois/exact';
import { bead, Callout, clamp, comma, cross, disc, drawGrid, fade, fmt, Grip, INK, Key, LabeledSlider, label, Legend, line, makeView, MIST, polyline, ring, ROOTS, Row, Rows, Stage, tags, type P2 } from '../shared/kit';

type Num = [number, number];
/** A number u + v√d whose multiples by itself move every whole combination onto another one. */
const UNIT: Record<string, Num> = { '2': [3, 2], '3': [2, 1], '5': [9, 4], '6': [5, 2], '-1': [0, 1] };
const FIRST: Record<string, [Num, Num]> = { '2': [[1, 1], [3, -1]], '3': [[2, 1], [1, -1]], '5': [[1, 1], [3, -1]], '6': [[1, 1], [3, -1]], '-1': [[2, 1], [1, 2]] };
const REACH = 8.5;
const name = (d: string) => (d === '-1' ? 'i' : `√${d}`);
export function showNum(a: Rat | number, b: Rat | number, root: string): string {
  const [x, y] = [typeof a === 'number' ? rat(a) : a, typeof b === 'number' ? rat(b) : b];
  const minus = y.n < BigInt(0);
  const size = showR(minus ? { n: -y.n, d: y.d } : y);
  const tail = size === '0' ? '' : `${size === '1' ? '' : size.includes('/') ? `(${size})` : size}${root}`;
  if (!tail) return showR(x);
  return x.n === BigInt(0) ? `${minus ? '−' : ''}${tail}` : `${showR(x)} ${minus ? '−' : '+'} ${tail}`;
}
export function AdjoinARoot() {
  const [id, setId] = useState('2');
  const [[A, B], setPair] = useState(FIRST['2']);
  const [op, setOp] = useState<'+' | '×' | '÷'>('×');
  const [turn, setTurn] = useState(0);
  const d = Number(id);
  const s = Math.sqrt(Math.abs(d));
  const root = name(id);
  // Real d: a number and its twin a − b√d. Negative d: real and imaginary part.
  const spot = ([a, b]: Num): P2 => (d > 0 ? [a + b * s, a - b * s] : [a, b * s]);
  const back = (x: number, y: number): Num => (d > 0 ? [Math.round((x + y) / 2), Math.round((x - y) / (2 * s))] : [Math.round(x), Math.round(y / s)]);
  const keep = ([a, b]: Num): Num => [clamp(a, -8, 8), clamp(b, -Math.floor(8 / s), Math.floor(8 / s))];
  const norm = (n: Num) => n[0] ** 2 - d * n[1] ** 2;
  const nB = norm(B);
  const result: [Rat, Rat] | null = op === '+' ? [rat(A[0] + B[0]), rat(A[1] + B[1])] : op === '×' ? [rat(A[0] * B[0] + d * A[1] * B[1]), rat(A[0] * B[1] + A[1] * B[0])] : nB ? [rat(A[0] * B[0] - d * A[1] * B[1], nB), rat(A[1] * B[0] - A[0] * B[1], nB)] : null;
  const C = result ? spot([Number(result[0].n) / Number(result[0].d), Number(result[1].n) / Number(result[1].d)]) : null;
  const t = turn / 100;
  const unit = UNIT[id];
  const lambda = d > 0 ? unit[0] + unit[1] * s : 1;
  const flow = ([x, y]: P2): P2 => { if (d > 0) return [x * lambda ** t, y * lambda ** -t]; const c = (Math.PI / 2) * t; return [x * Math.cos(c) - y * Math.sin(c), x * Math.sin(c) + y * Math.cos(c)]; };
  const dots = useMemo(() => {
    const out: P2[] = [];
    const far = REACH * 1.6;
    const [X, Y] = d > 0 ? [far / lambda ** t, far * lambda ** t] : [far * 1.5, far * 1.5];
    const top = d > 0 ? (X + Y) / 2 : X;
    const side = d > 0 ? (X + Y) / (2 * s) : Y / s;
    for (let b = -Math.ceil(side); b <= side; b++) for (let a = -Math.ceil(top); a <= top; a++) { const p: P2 = d > 0 ? [a + b * s, a - b * s] : [a, b * s]; if (Math.abs(p[0]) <= X && Math.abs(p[1]) <= Y) out.push(p); }
    return out;
  }, [d, s, lambda, t]);
  const set = (i: 0 | 1, n: Num) => setPair(i ? [A, keep(n)] : [keep(n), B]);
  const pick = (v: string) => { setId(v); setPair(FIRST[v]); setTurn(0); };
  const product = norm(A);
  const inside = C && Math.abs(C[0]) < REACH && Math.abs(C[1]) < REACH;
  return (
    <DemoFrame>
      <Stage height={(w) => Math.min(520, w)} label={`Numbers a + b${root}. A is ${showNum(...A, root)}, B is ${showNum(...B, root)}`} draw={(ctx, w, h) => {
        const v = makeView(w, h, REACH);
        drawGrid(ctx, v, { step: 2, across: d > 0 ? `a + b${root}` : 'real', up: d > 0 ? `its twin a − b${root}` : 'imaginary' });
        if (d > 0) for (const sign of [1, -1]) if (product) polyline(ctx, Array.from({ length: 160 }, (_, i): P2 => { const x = sign * Math.exp(-3 + (i / 159) * 6); return [v.X(x), v.Y(product / x)]; }).filter(([x, y]) => x > -50 && x < w + 50 && y > -50 && y < h + 50), fade(ROOTS[0], 0.45), 1.5);
        if (d < 0 && product) ring(ctx, v.X(0), v.Y(0), Math.sqrt(product) * v.unit, fade(ROOTS[0], 0.45), 1.5);
        if (t) for (const p of dots) { const q = flow(p); disc(ctx, v.X(p[0]), v.Y(p[1]), 1.4, fade(MIST, 0.7)); disc(ctx, v.X(q[0]), v.Y(q[1]), 2.8, INK.two); }
        else for (const p of dots) disc(ctx, v.X(p[0]), v.Y(p[1]), 2.6, fade(INK.exact, 0.7));
        const at = [spot(A), spot(B)];
        at.forEach(([x, y], i) => { if (d > 0) { line(ctx, v.X(x), v.Y(y), v.X(x), v.Y(0), fade(ROOTS[i], 0.7), 1.5, [4, 4]); disc(ctx, v.X(x), v.Y(0), 3.5, ROOTS[i]); } });
        if (C) {
          const [x, y] = [clamp(v.X(C[0]), 14, w - 14), clamp(v.Y(C[1]), 14, h - 14)];
          if (d > 0 && inside) { line(ctx, x, y, x, v.Y(0), fade(INK.out, 0.7), 1.5, [4, 4]); disc(ctx, x, v.Y(0), 3.5, INK.out); }
          if (inside) disc(ctx, x, y, 8, INK.out); else cross(ctx, x, y, INK.out, 6);
          tags(ctx, w)(inside ? `A ${op} B` : `A ${op} B is out here`, x, y + (y > h - 40 ? -18 : 18), INK.out, 'center');
        }
        at.forEach(([x, y], i) => bead(ctx, v.X(x), v.Y(y), i, { r: 11 }));
        if (t > 0 && t < 1) label(ctx, 'on the way', w - 8, h - 12, INK.two, 'right');
      }} overlay={(w, h) => { const v = makeView(w, h, REACH); return ([A, B] as const).map((n, i) => { const [x, y] = spot(n); return <Grip key={i} clear x={v.X(x)} y={v.Y(y)} colour={ROOTS[i]} name={`Number ${'AB'[i]}`} value={showNum(...n, root)} onMove={(px, py) => set(i as 0 | 1, back(v.x(px), v.y(py)))} onNudge={(dx, dy) => set(i as 0 | 1, [n[0] + dx, n[1] + dy])} />; }); }} />
      <Legend>
        <Key dot colour={INK.exact}>whole combinations a + b{root}</Key>
        <Key dot colour={ROOTS[0]}>A</Key>
        <Key dot colour={ROOTS[1]}>B</Key>
        <Key dot colour={INK.out}>the answer</Key>
        {t ? <Key dot colour={INK.two}>all of them, on their way to {showNum(...unit, root)} times themselves</Key> : null}
      </Legend>
      <DemoControls>
        <OptionGroup aria-label="Number to adjoin" value={id} onValueChange={pick} options={Object.keys(UNIT).map((v) => ({ value: v, label: name(v) }))} />
        <OptionGroup aria-label="Operation" value={op} onValueChange={setOp} options={[{ value: '+', label: 'A + B' }, { value: '×', label: 'A × B' }, { value: '÷', label: 'A ÷ B' }]} />
        <LabeledSlider label={`Multiply every number by ${showNum(...unit, root)}`} value={turn} displayValue={turn === 0 ? 'not yet' : turn === 100 ? 'done' : `${turn}% there`} min={0} max={100} onValueChange={setTurn} />
        <Callout>
          <strong>({showNum(...A, root)}) {op} ({showNum(...B, root)}) {result ? `= ${showNum(...result, root)}` : 'has no value'}.</strong> {result ? (result[0].d === BigInt(1) && result[1].d === BigInt(1) ? 'The answer is again of the form a + b' : 'The answer needs fractions, and is still of the form a + b') : 'B is zero, and no field divides by zero'}{result ? `${root}.` : '.'}
        </Callout>
        <Rows>
          <Row name="A in decimals">{d > 0 ? <>{fmt(spot(A)[0], 5)}, and its twin {showNum(A[0], -A[1], root)} is {fmt(spot(A)[1], 5)}</> : <>the point ({A[0]}, {A[1]}) of the plane</>}</Row>
          <Row name="A times its twin">{A[0] < 0 ? `(${comma(A[0])})` : A[0]}<sup>2</sup> {d > 0 ? '−' : '+'} {Math.abs(d) === 1 ? '' : `${Math.abs(d)} · `}{A[1] < 0 ? `(${comma(A[1])})` : A[1]}<sup>2</sup> = {comma(product)}. {d > 0 ? 'A stays on this curve while the slider moves it' : 'It is the square of the distance from 0'}</Row>
          {t === 1 ? <Row name="Where it lands" tone="good">every dot lands on a dot, since {showNum(...unit, root)} and one over it are both whole combinations</Row> : null}
        </Rows>
        <DemoNote>{d > 0 ? <>On the line alone the numbers a + b{root} are crowded: in any gap, however small, there are infinitely many. Drawn with its twin as height, each gets a place of its own.</> : <>Adjoining i turns the line of real numbers into the plane. Here you see the whole numbers a + bi inside it.</>} The field itself also holds all fractions of these.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
