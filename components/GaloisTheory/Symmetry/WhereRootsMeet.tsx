'use client';

import { useMemo, useState } from 'react';
import { ActionButton, DemoControls, DemoFrame, DemoNote, OptionGroup } from '@/components/shared/DemoControls';
import { Scene3, type Shape3 } from '@/components/ConvexityAndPolytopes/shared/Scene3';
import { cardano, ferrari } from '@/lib/galois/lagrange';
import { bead, Callout, chart, clamp, cnum, disc, drawGrid, fade, fillArea, fmt, glow, Grip, INK, Key, label, LabeledSlider, Legend, line, makeView, Pair, Panel, polyline, ROOTS, Stage, type P2 } from '../shared/kit';

const S = 1.55;
/** The quartic x⁴ + ax² + bx + c with a double root r: b and c follow from a and r. */
const sheet = (a: number, r: number): [number, number, number] => [a, -4 * r ** 3 - 2 * a * r, 3 * r ** 4 + a * r * r];
const spot = (a: number, b: number, c: number) => [a * 0.62 + 0.6, clamp(c, -3, 3) * 0.75, clamp(b, -3.6, 3.6) * 0.52];
function swallowtail(): Shape3 {
  const faces: NonNullable<Shape3['faces']> = [];
  const [na, nr] = [22, 44];
  for (let i = 0; i < na; i++) for (let j = 0; j < nr; j++) {
    const at = (u: number, v: number) => sheet(-3 + (3.9 * u) / na, -S + (2 * S * v) / nr);
    const q = [at(i, j), at(i + 1, j), at(i + 1, j + 1), at(i, j + 1)];
    if (q.some(([, b, c]) => Math.abs(b) > 3.4 || Math.abs(c) > 2.6)) continue;
    const [a, r] = [-3 + (3.9 * (i + 0.5)) / na, -S + (2 * S * (j + 0.5)) / nr];
    // The other two roots solve x² + 2rx + (a + 3r²) = 0; the sheet is coloured by whether they are real.
    const others = r * r - (a + 3 * r * r) > 0;
    faces.push({ loop: q.map((p) => spot(...p)), colour: others ? '#a78bfa' : '#0e7490', alpha: 0.72 });
  }
  return { faces };
}
export function WhereRootsMeet() {
  const [deg, setDeg] = useState(3);
  const [[p, q], setPq] = useState<P2>([-1.6, 0.6]);
  const [[a, b, c], setAbc] = useState<[number, number, number]>([-2, 0.3, 0.45]);
  const D3 = -4 * p ** 3 - 27 * q * q;
  const D4 = 16 * a ** 4 * c - 4 * a ** 3 * b * b - 128 * a * a * c * c + 144 * a * b * b * c - 27 * b ** 4 + 256 * c ** 3;
  const D = deg === 3 ? D3 : D4;
  const roots = useMemo(() => (deg === 3 ? cardano(p, q).roots : ferrari(a, b, c).roots), [deg, p, q, a, b, c]);
  const real = deg === 3 ? (D > 0 ? 3 : 1) : D < 0 ? 2 : a < 0 && a * a - 4 * c > 0 ? 4 : 0;
  const edge = Math.abs(D) < 1e-9;
  const surface = useMemo(swallowtail, []);
  const shape = useMemo((): Shape3 => ({
    ...surface,
    balls: [{ at: spot(a, b, c), colour: '#f8fafc', r: 0.09 }],
    rods: [{ from: spot(a, b, -2.6), to: spot(a, b, 2.6), colour: '#94a3b8', r: 0.008 }],
    labels: [{ at: spot(1.15, 0, 0), text: 'a' }, { at: spot(-3, 3.4, 0), text: 'b' }, { at: spot(-3, 0, 2.9), text: 'c' }],
  }), [surface, a, b, c]);
  const f = (x: number) => (deg === 3 ? x ** 3 + p * x + q : x ** 4 + a * x * x + b * x + c);
  const zone = edge ? 'Two roots have met.' : real === 0 ? 'No real root: two mirror pairs.' : real === 1 ? 'One real root and a mirror pair.' : real === 2 ? 'Two real roots and a mirror pair.' : `All ${real} roots are real.`;
  return (
    <DemoFrame>
      <Pair>
        <Panel title={deg === 3 ? 'All cubics x³ + px + q. Drag the point' : 'All quartics x⁴ + ax² + bx + c. Turn it'}>
          {deg === 3 ? (
            <Stage
              height={(w) => Math.min(400, w)}
              label={`The plane of p and q with the curve on which two roots meet. The point is at p = ${fmt(p)}, q = ${fmt(q)}`}
              pointer={{ start: (x, y, w, h) => { const v = makeView(w, h, 3); setPq([clamp(v.x(x), -3, 3), clamp(v.y(y), -3, 3)]); return true; }, move: (x, y, _s, w, h) => { const v = makeView(w, h, 3); setPq([clamp(v.x(x), -3, 3), clamp(v.y(y), -3, 3)]); } }}
              draw={(ctx, w, h) => {
                const v = makeView(w, h, 3);
                const curve = Array.from({ length: 121 }, (_, i): P2 => { const r = -1.05 + (2.1 * i) / 120; return [v.X(-3 * r * r), v.Y(2 * r ** 3)]; });
                fillArea(ctx, [...curve, [v.X(-3.4), v.Y(2.4)], [v.X(-3.4), v.Y(-2.4)]], fade('#a78bfa', 0.3));
                drawGrid(ctx, v, { up: 'q', across: 'p' });
                polyline(ctx, curve, INK.bad, 3);
                label(ctx, 'three real roots', v.X(-2.1), v.Y(0.25), '#ddd6fe', 'center');
                label(ctx, 'one real root', v.X(1.5), v.Y(1.6), INK.dim, 'center');
                glow(ctx, v.X(p), v.Y(q), 6, INK.exact);
              }}
              overlay={(w, h) => { const v = makeView(w, h, 3); return <Grip x={v.X(p)} y={v.Y(q)} colour={INK.exact} name="The cubic" value={`p = ${fmt(p)}, q = ${fmt(q)}`} onMove={(x, y) => setPq([clamp(v.x(x), -3, 3), clamp(v.y(y), -3, 3)])} onNudge={(x, y) => setPq([clamp(p + 0.05 * x, -3, 3), clamp(q + 0.05 * y, -3, 3)])} />; }}
            />
          ) : <Scene3 shape={shape} reach={2.2} height={(w) => Math.min(400, w)} label="The surface on which two roots of a quartic meet, called the swallowtail" />}
        </Panel>
        <Panel title="Its graph, and its roots below">
          <Stage height={(w) => Math.min(400, w)} label={`The roots: ${roots.map((z) => cnum(z)).join(', ')}`} draw={(ctx, w, h) => {
            const split = h * 0.56;
            const g = chart(ctx, w, split, { x: [-2.4, 2.4], y: [-3, 3], xTicks: [-2, -1, 0, 1, 2], yTicks: [-2, 0, 2], left: 28, bottom: 22, top: 12 });
            g.level(0, INK.axis, []);
            g.curve(Array.from({ length: 193 }, (_, i) => { const x = -2.4 + i / 40; return [x, clamp(f(x), -9, 9)] as const; }), INK.exact, 2.4);
            roots.forEach((z, i) => { if (Math.abs(z.im) < 1e-6) g.dot(z.re, 0, ROOTS[i], 5); });
            ctx.save();
            ctx.translate(0, split);
            ctx.beginPath();
            ctx.rect(0, 0, w, h - split);
            ctx.clip();
            const v = makeView(w, h - split, 1.7);
            drawGrid(ctx, v);
            line(ctx, 0, 0, w, 0, INK.axis);
            roots.forEach((z, i) => bead(ctx, v.X(z.re), v.Y(z.im), i, { r: 8 }));
            ctx.restore();
            if (edge) disc(ctx, w - 14, 14, 5, INK.bad);
          }} />
        </Panel>
      </Pair>
      <Legend>
        {deg === 3 ? <Key colour={INK.bad}>the edge: two roots are equal</Key> : <><Key dot colour="#a78bfa">two roots equal, the others real</Key><Key dot colour="#0e7490">two roots equal, the others a mirror pair</Key></>}
        <Key dot colour={INK.exact}>the equation in hand</Key>
      </Legend>
      <DemoControls>
        <OptionGroup aria-label="Degree" value={deg} onValueChange={setDeg} options={[{ value: 3, label: 'Cubics: a curve' }, { value: 4, label: 'Quartics: a surface' }]} />
        {deg === 4 ? ([['a', a], ['b', b], ['c', c]] as const).map(([name, value], i) => <LabeledSlider key={name} label={name} value={value} displayValue={fmt(value)} min={[-3, -3, -2.5][i]} max={[0.9, 3, 2.5][i]} step={0.05} onValueChange={(v) => setAbc([a, b, c].map((o, k) => (k === i ? v : o)) as [number, number, number])} />) : null}
        <div className="flex flex-wrap gap-2">
          {deg === 3
            ? <><ActionButton onClick={() => setPq([-1.6, 0.6])}>Inside</ActionButton><ActionButton onClick={() => setPq([-3, 2])}>On the edge</ActionButton><ActionButton onClick={() => setPq([0, 0])}>At the tip</ActionButton><ActionButton onClick={() => setPq([1, 1])}>Outside</ActionButton></>
            : <><ActionButton onClick={() => setAbc([-2, 0.3, 0.45])}>Four real roots</ActionButton><ActionButton onClick={() => setAbc([-2, 0, 1])}>Two pairs meet</ActionButton><ActionButton onClick={() => setAbc([-2, 0.3, -1])}>Two real roots</ActionButton><ActionButton onClick={() => setAbc([0, 0, 1])}>None</ActionButton></>}
        </div>
        <Callout><strong>{zone}</strong> {deg === 3 ? <>The discriminant −4p<sup>3</sup> − 27q<sup>2</sup> is {fmt(D, 2)}. {D > 1e-9 ? 'It is positive exactly where three different real roots exist.' : edge ? 'It is zero exactly on the edge.' : 'It is negative where only one root is real.'}</> : <>The discriminant is {fmt(D, 2)}. {edge ? 'It is zero exactly on the surface.' : D < 0 ? 'It is negative exactly where two roots are real and two are not.' : 'It is positive where all four or none are real.'}</>}</Callout>
        <DemoNote>{deg === 3 ? 'The discriminant is the product of all squared differences of the roots. No shuffle changes it, so the coefficients know it without solving anything.' : 'The surface crosses itself along a line, where two pairs of roots meet at the same time. René Thom named it the swallowtail.'}</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
