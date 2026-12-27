'use client';

import { useMemo, useState } from 'react';
import { DemoControls, DemoFrame, DemoNote } from '@/components/shared/DemoControls';
import { Scene3, type Shape3 } from '@/components/ConvexityAndPolytopes/shared/Scene3';
import { Callout, Examples, fmt, INK, Key, LabeledSlider, Legend, Row, Rows } from '../shared/kit';

type V = [number, number, number];
const FACES = [[0, 1, 3, 2], [4, 5, 7, 6], [0, 1, 5, 4], [2, 3, 7, 6], [0, 2, 6, 4], [1, 3, 7, 5]];
const EDGES = [[0, 1], [2, 3], [4, 5], [6, 7], [0, 2], [1, 3], [4, 6], [5, 7], [0, 4], [1, 5], [2, 6], [3, 7]];
function box(lo: V, hi: V, colour: string, shape: Required<Pick<Shape3, 'faces' | 'rods'>>) {
  const c = Array.from({ length: 8 }, (_, i): V => [i & 1 ? hi[0] : lo[0], i & 2 ? hi[1] : lo[1], i & 4 ? hi[2] : lo[2]]);
  FACES.forEach((f) => shape.faces.push({ loop: f.map((i) => c[i]), colour, alpha: 0.9 }));
  EDGES.forEach(([a, b]) => shape.rods.push({ from: c[a], to: c[b], colour: '#0a0a1a', r: 0.008 }));
}
const TEN: [number, number][] = [[6, 20], [3, 14], [9, 26], [1, 10]];
export function CubePieces() {
  const [p, setP] = useState(6);
  const [q, setQ] = useState(20);
  const [open, setOpen] = useState(35);
  const { u, v, x, under } = useMemo(() => {
    const s = (q / 2) ** 2 + (p / 3) ** 3;
    const a = Math.cbrt(Math.sqrt(s) + q / 2);
    const b = p / 3 / a;
    return { u: a, v: b, x: a - b, under: s };
  }, [p, q]);
  const shape = useMemo((): Shape3 => {
    const k = 2.1 / u;
    const s = { faces: [], rods: [] } as Required<Pick<Shape3, 'faces' | 'rods'>>;
    const gap = (open / 100) * 0.85;
    // Along each axis a piece takes the x part (L), the v part (H), or all of it (*).
    const put = (kind: string, colour: string, push: V) => {
      const [lo, hi]: [V, V] = [[0, 0, 0], [0, 0, 0]];
      [...kind].forEach((c, i) => { lo[i] = (c === 'H' ? x : 0) * k - 1.05 + push[i] * gap; hi[i] = (c === 'L' ? x : u) * k - 1.05 + push[i] * gap; });
      box(lo, hi, colour, s);
      return lo.map((a, i) => (a + hi[i]) / 2);
    };
    const labels = [
      { at: put('LLL', INK.one, [-0.6, -0.6, -0.6]), text: 'x³' },
      { at: put('HHH', INK.bad, [0.6, 0.6, 0.6]), text: 'v³' },
      { at: put('HL*', INK.two, [0.8, -0.6, 0]), text: 'uvx' },
      { at: put('*HL', INK.good, [0, 0.8, -0.6]), text: 'uvx' },
      { at: put('L*H', INK.third, [-0.6, 0, 0.8]), text: 'uvx' },
    ];
    return { ...s, labels: open > 20 ? labels : [] };
  }, [u, x, open]);
  const whole = Math.abs(x - Math.round(x)) < 1e-9;
  return (
    <DemoFrame>
      <Scene3 shape={shape} reach={2.35} height={(w) => Math.min(460, w)} label="A cube with side u cut into five pieces: a cube of side x, a cube of side v and three equal blocks" />
      <Legend>
        <Key dot colour={INK.one}>cube of side x</Key>
        <Key dot colour={INK.bad}>cube of side v</Key>
        <Key dot colour={INK.two}>three blocks, each u by v by x</Key>
      </Legend>
      <DemoControls>
        <LabeledSlider label="Pull the pieces apart" value={open} displayValue={`${open}%`} min={0} max={100} onValueChange={setOpen} />
        <LabeledSlider label="p, how many x are added" value={p} min={1} max={20} onValueChange={setP} />
        <LabeledSlider label="q, the total" value={q} min={1} max={60} onValueChange={setQ} />
        <Examples items={TEN.map(([a, b]) => `x^3 + ${a === 1 ? '' : a}x = ${b}`)} onPick={(s) => { const m = TEN.find(([a, b]) => s === `x^3 + ${a === 1 ? '' : a}x = ${b}`)!; setP(m[0]); setQ(m[1]); }} />
        <Callout><strong>x<sup>3</sup> + {p === 1 ? '' : p}x = {q} has the solution x = {whole ? Math.round(x) : fmt(x, 5)}.</strong> It is u − v, the side of the big cube less the side of the small one.</Callout>
        <Rows>
          <Row name="The cube says">u<sup>3</sup> = x<sup>3</sup> + v<sup>3</sup> + 3uvx, so x<sup>3</sup> + 3uv·x = u<sup>3</sup> − v<sup>3</sup></Row>
          <Row name="So choose">3uv = {p} and u<sup>3</sup> − v<sup>3</sup> = {q}</Row>
          <Row name="A quadratic gives">u<sup>3</sup> = √{fmt(under, Number.isInteger(under) ? 0 : 3)} + {q / 2} = {fmt(u ** 3, 4)} and v<sup>3</sup> = √{fmt(under, Number.isInteger(under) ? 0 : 3)} − {q / 2} = {fmt(v ** 3, 4)}</Row>
          <Row name="Cube roots">u = {fmt(u, 5)}, v = {fmt(v, 5)}</Row>
        </Rows>
        <DemoNote>x<sup>3</sup> + 6x = 20 is the example that Cardano worked in 1545. The formula gives <sup>3</sup>√(√108 + 10) − <sup>3</sup>√(√108 − 10), and that is exactly 2.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
