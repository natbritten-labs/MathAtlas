'use client';

import { useMemo, useState } from 'react';
import { DemoControls, DemoFrame, DemoNote } from '@/components/shared/DemoControls';
import { solveQuadratic, type Home } from '@/lib/number-systems/tower';
import { BOLD, Callout, clamp, disc, drawGrid, fade, glow, Grip, INK, Key, label, LabeledSlider, Legend, line, makeView, Pair, Panel, polyline, sgn, SMALL, Stage } from '../shared/kit';

const TINT: Record<Home, string> = { N: INK.one, Z: INK.third, Q: INK.good, R: INK.two, C: INK.out, none: '#64748b', all: INK.exact };
const HOME: Record<Home, string> = { N: 'the counting numbers', Z: 'the integers', Q: 'the fractions', R: 'the real numbers', C: 'the complex numbers', none: 'nowhere', all: 'everywhere' };
const SIZE = 12;
/** "2x² − 3x + 1" */
function equation(a: number, b: number, c: number): string {
  const parts: [number, string][] = [[a, 'x²'], [b, 'x'], [c, '']];
  let out = '';
  for (const [k, x] of parts) {
    if (!k) continue;
    const m = Math.abs(k) === 1 && x ? x : `${Math.abs(k)}${x}`;
    out += out ? ` ${k < 0 ? '−' : '+'} ${m}` : `${k < 0 ? '−' : ''}${m}`;
  }
  return out || '0';
}
export function EquationMapDemo() {
  const [a, setA] = useState(1);
  const [b, setB] = useState(-2);
  const [c, setC] = useState(-1);
  const map = useMemo(() => {
    const cells: Home[] = [];
    const count: Partial<Record<Home, number>> = {};
    for (let i = -SIZE; i <= SIZE; i++) for (let j = -SIZE; j <= SIZE; j++) { const { home } = solveQuadratic(a, i, j); cells.push(home); count[home] = (count[home] ?? 0) + 1; }
    return { cells, count };
  }, [a]);
  const s = solveQuadratic(a, b, c);
  const total = (2 * SIZE + 1) ** 2;
  const roots: [number, number][] = a === 0 ? (b === 0 ? [] : [[-c / b, 0]]) : s.disc >= 0 ? [[(-b - Math.sqrt(s.disc)) / (2 * a), 0], [(-b + Math.sqrt(s.disc)) / (2 * a), 0]] : [[-b / (2 * a), -Math.sqrt(-s.disc) / (2 * a)], [-b / (2 * a), Math.sqrt(-s.disc) / (2 * a)]];
  const reach = clamp(1.35 * Math.max(2, ...roots.map(([x, y]) => Math.max(Math.abs(x), Math.abs(y)))), 2.7, 20);
  const cell = (w: number, h: number) => {
    const u = Math.min(w - 40, h - 40) / (2 * SIZE + 1);
    return { u, X: (v: number) => w / 2 + v * u, Y: (v: number) => h / 2 - v * u };
  };
  const to = (v: number) => clamp(Math.round(v), -SIZE, SIZE);
  return (
    <DemoFrame>
      <Pair>
        <Panel title="Every equation with whole numbers b and c, coloured by where it is first solved">
          <Stage
            height={(w) => Math.min(w, 420)}
            label={`A map of equations. The chosen one is ${equation(a, b, c)} = 0, first solved in ${HOME[s.home]}.`}
            pointer={{
              start: (x, y, w, h) => { const g = cell(w, h); setB(to((x - w / 2) / g.u)); setC(to((h / 2 - y) / g.u)); return true; },
              move: (x, y, _s, w, h) => { const g = cell(w, h); setB(to((x - w / 2) / g.u)); setC(to((h / 2 - y) / g.u)); },
            }}
            draw={(ctx, w, h) => {
              const { u, X, Y } = cell(w, h);
              let k = 0;
              for (let i = -SIZE; i <= SIZE; i++) for (let j = -SIZE; j <= SIZE; j++) {
                ctx.fillStyle = fade(TINT[map.cells[k++]].slice(0, 7), 0.75);
                ctx.fillRect(X(i) - u / 2 + 0.6, Y(j) - u / 2 + 0.6, Math.max(1, u - 1.2), Math.max(1, u - 1.2));
              }
              if (a) {
                const pts: [number, number][] = [];
                for (let t = -SIZE - 0.5; t <= SIZE + 0.5; t += 0.1) { const v = (t * t) / (4 * a); if (Math.abs(v) <= SIZE + 0.5) pts.push([X(t), Y(v)]); }
                polyline(ctx, pts, INK.exact, 2);
              }
              label(ctx, 'c', X(0), 10, INK.text, 'center', BOLD);
              label(ctx, 'b', w - 9, Y(0), INK.text, 'right', BOLD);
              ctx.strokeStyle = INK.exact;
              ctx.lineWidth = 3;
              ctx.strokeRect(X(b) - u / 2 - 1, Y(c) - u / 2 - 1, u + 2, u + 2);
            }}
            overlay={(w, h) => { const g = cell(w, h); return <Grip x={g.X(b)} y={g.Y(c)} clear colour={INK.exact} name="The equation" value={`b = ${b}, c = ${c}`} onMove={(x, y) => { setB(to((x - w / 2) / g.u)); setC(to((h / 2 - y) / g.u)); }} onNudge={(i, j) => { setB(to(b + i)); setC(to(c + j)); }} />; }}
          />
        </Panel>
        <Panel title={<>Where its solutions stand: {equation(a, b, c)} = 0</>} tone={TINT[s.home]}>
          <Stage
            height={(w) => Math.min(w, 420)}
            label={`Solutions: ${s.roots.join(' and ') || 'none'}`}
            draw={(ctx, w, h) => {
              const v = makeView(w, h, reach);
              const step = reach > 9 ? 5 : 1;
              drawGrid(ctx, v, { step });
              for (let k = Math.ceil(v.x(0) / step); k * step < v.x(w); k++) if (k) label(ctx, sgn(k * step), v.X(k * step), v.Y(0) + 11, INK.dim, 'center', SMALL);
              const pts: [number, number][] = [];
              for (let px = 0; px <= w; px += 2) { const x = v.x(px); const y = a * x * x + b * x + c; if (Math.abs(y) < 3 * reach) pts.push([px, v.Y(y)]); else if (pts.length) pts.push([px, v.Y(clamp(y, -3 * reach, 3 * reach))]); }
              polyline(ctx, pts, fade(INK.one, 0.55), 2);
              if (s.disc < 0) line(ctx, v.X(roots[0][0]), v.Y(roots[0][1]), v.X(roots[1][0]), v.Y(roots[1][1]), fade(INK.out, 0.6), 1.2, [4, 4]);
              for (const [x, y] of roots) glow(ctx, v.X(x), v.Y(y), 6, TINT[s.home]);
              if (!roots.length) label(ctx, c === 0 ? 'Every number is a solution' : 'No number is a solution', w / 2, h / 2 - 20, INK.text, 'center', BOLD);
              disc(ctx, v.X(0), v.Y(0), 2, INK.dim);
            }}
          />
        </Panel>
      </Pair>
      <Legend>
        {(['N', 'Z', 'Q', 'R', 'C'] as const).map((k) => <Key key={k} colour={TINT[k]}>{HOME[k].replace('the ', '')}</Key>)}
        <Key colour={INK.exact}>b<sup>2</sup> = 4ac</Key>
      </Legend>
      <DemoControls>
        <LabeledSlider label="a, the number in front of x squared" value={a} min={0} max={6} onValueChange={setA} />
        <LabeledSlider label="b" value={b} min={-SIZE} max={SIZE} displayValue={sgn(b)} onValueChange={setB} />
        <LabeledSlider label="c" value={c} min={-SIZE} max={SIZE} displayValue={sgn(c)} onValueChange={setC} />
        <Callout>
          <strong>{equation(a, b, c)} = 0.</strong>{' '}
          {s.home === 'none' ? 'This says that a number other than 0 is 0. No system can help.'
            : s.home === 'all' ? 'This says 0 = 0, so every number solves it.'
              : <>Solution{s.roots.length > 1 || s.roots[0].includes('±') ? 's' : ''}: x = {s.roots.join(' and x = ')}. The first system on the way up that holds {s.roots.length > 1 || s.roots[0].includes('±') ? 'at least one of them' : 'it'} is {HOME[s.home]}.</>}
        </Callout>
        <DemoNote>
          Of these {total} equations with a = {a}, the counting numbers solve {map.count.N ?? 0}, the integers {map.count.Z ?? 0} more, the fractions {map.count.Q ?? 0} more, the real numbers {map.count.R ?? 0} more, and the complex numbers {map.count.C ?? 0} more{map.count.none ? `, and ${map.count.none} have no solution anywhere` : ''}{map.count.all ? ' (one is true for every number)' : ''}. The faint curve in the second picture is y = ax<sup>2</sup> + bx + c, drawn over the same plane, with y read off the upright axis.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
