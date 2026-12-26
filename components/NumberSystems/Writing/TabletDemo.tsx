'use client';

import { useState } from 'react';
import { DemoControls, DemoFrame, DemoNote, OptionGroup } from '@/components/shared/DemoControls';
import { bestSixties, sixties, textSixties } from '@/lib/number-systems/numerals';
import { BOLD, Callout, clamp, Grip, INK, Key, label, LabeledSlider, Legend, line, Row, Rows, sgn, SMALL, Stage } from '../shared/kit';
import { digitBlock, put } from './glyphs';

const CLAY = '#b98a5e';
/** 1, 1;25, 1;24,51 and the tablet's own 1;24,51,10: the best with so many places. */
const UNITS = [0, 1, 2, 3].map((k) => bestSixties(Math.SQRT2, k));
const trim = (v: number, d: number) => sgn(String(Number(v.toFixed(d))));
/** All places of a number, whole part first, with no zeros at the end. */
const digits = (units: number, k: number): number[] => { const { whole, parts } = sixties(units, k); const all = [whole, ...parts]; while (all.length > 1 && !all[all.length - 1]) all.pop(); return all; };
export function TabletDemo() {
  const [side, setSide] = useState(30);
  const [k, setK] = useState(3);
  const [shift, setShift] = useState(0);
  const root = UNITS[k] / 60 ** k;
  const units = side * UNITS[k];
  const diagonal = units / 60 ** k;
  const value = side * 60 ** shift;
  const err = side * (root - Math.SQRT2);
  const over = (100_000 * (root - Math.SQRT2));
  const diag = digits(units, k);
  const geo = (w: number, h: number) => { const r = Math.min(w, h) / 2 - 10; const s = (r * 1.32) * (0.62 + (0.38 * side) / 59); return { cx: w / 2, cy: h / 2, r, s }; };
  const pull = (x: number, w: number, h: number) => { const r = Math.min(w, h) / 2 - 10; setSide(clamp(Math.round((((Math.abs(x - w / 2) * Math.SQRT2) / (r * 1.32) - 0.62) / 0.38) * 59), 1, 59)); };
  const row = (ctx: CanvasRenderingContext2D, list: number[], x: number, y: number, wide: number, tall: number, c: string) => {
    const blocks = list.map((d) => digitBlock('babylon', d, 0));
    const total = blocks.reduce((s, b) => s + b.w, 0) + 0.8 * (list.length - 1);
    const u = Math.min(wide / total, tall / 3);
    let at = x - (u * total) / 2;
    for (const b of blocks) { put(ctx, b, at, y - (u * 3) / 2, u * b.w, u * 3, c, u); at += u * (b.w + 0.8); }
  };
  return (
    <DemoFrame>
      <Stage
        height={(w) => Math.min(430, w)}
        label={`A tablet with a square of side ${side}. On its diagonal ${textSixties(sixties(UNITS[k], k))} and ${textSixties(sixties(units, k))}.`}
        draw={(ctx, w, h) => {
          const { cx, cy, r, s } = geo(w, h);
          ctx.beginPath();
          for (let i = 0; i <= 80; i++) { const t = (2 * Math.PI * i) / 80; const q = r * (1 + 0.014 * Math.sin(3 * t + 1) + 0.01 * Math.sin(7 * t)); ctx.lineTo(cx + q * Math.cos(t), cy + q * Math.sin(t)); }
          const g = ctx.createRadialGradient(cx - r * 0.35, cy - r * 0.4, r * 0.1, cx, cy, r * 1.05);
          g.addColorStop(0, '#d7ad82');
          g.addColorStop(0.75, CLAY);
          g.addColorStop(1, '#7c5534');
          ctx.fillStyle = g;
          ctx.fill();
          // A square on its corner, as on the tablet.
          const d = s / Math.SQRT2;
          const dark = '#4a2f1a';
          const pts = [[cx - d, cy], [cx, cy - d], [cx + d, cy], [cx, cy + d]];
          pts.forEach((p, i) => line(ctx, p[0], p[1], pts[(i + 1) % 4][0], pts[(i + 1) % 4][1], dark, 3));
          line(ctx, cx - d, cy, cx + d, cy, dark, 2.5);
          line(ctx, cx, cy - d, cx, cy + d, dark, 1.5);
          const tall = r * 0.17;
          // Each number has a clean strip of clay under it, so that the lines do not run through the wedges.
          const strip = (x: number, y: number, wide: number) => { ctx.fillStyle = '#cda177'; ctx.fillRect(x - wide / 2 - 4, y - tall / 2 - 3, wide + 8, tall + 6); };
          strip(cx, cy - tall * 0.75, d * 1.18);
          row(ctx, digits(UNITS[k], k), cx, cy - tall * 0.75, d * 1.15, tall, '#7a2e00');
          strip(cx, cy + tall * 0.85, d * 1.18);
          row(ctx, diag, cx, cy + tall * 0.85, d * 1.15, tall, '#3b1d5e');
          row(ctx, [side], cx - d / 2 - r * 0.13, cy - d / 2 - r * 0.13, r * 0.5, tall * 0.95, '#20301a');
        }}
        overlay={(w, h) => { const { cx, cy, s } = geo(w, h); return <Grip x={cx + s / Math.SQRT2} y={cy} colour={INK.one} name="The size of the square" value={`side ${side}`} onMove={(x) => pull(x, w, h)} onNudge={(x, y) => setSide(clamp(side + (x || y), 1, 59))} />; }}
      />
      <Legend>
        <Key colour="#7d9a6a">on the edge: the side, {side}</Key>
        <Key colour="#c2551a">upper row: the constant, {textSixties(sixties(UNITS[k], k))}</Key>
        <Key colour="#8b5cc7">lower row: the diagonal, {textSixties(sixties(units, k))}</Key>
      </Legend>
      <Stage
        height={() => 96}
        label={`The constant is off from the root of two by ${(root - Math.SQRT2).toExponential(1)}`}
        draw={(ctx, w) => {
          // How far off, on a scale of powers of ten.
          const X = (v: number) => 24 + ((Math.log10(v) + 7) / 7) * (w - 48);
          line(ctx, 24, 58, w - 24, 58, INK.axis, 1.5);
          [1e-7, 1e-6, 1e-5, 1e-4, 1e-3, 1e-2, 1e-1, 1].forEach((v, i) => { line(ctx, X(v), 54, X(v), 62, INK.axis); if (i % 2 === 1 || w > 520) label(ctx, String(v).replace(/^1e-(\d)$/, (_, z: string) => `0.${'0'.repeat(Number(z) - 1)}1`), X(v), 78, INK.dim, 'center', SMALL); });
          UNITS.forEach((u, i) => { const e = Math.abs(u / 60 ** i - Math.SQRT2); ctx.beginPath(); ctx.arc(X(e), 58, i === k ? 8 : 5, 0, 2 * Math.PI); ctx.fillStyle = i === k ? INK.two : INK.dim; ctx.fill(); label(ctx, String(i), X(e), 38, i === k ? INK.two : INK.dim, 'center', BOLD); });
          label(ctx, 'error of the constant, with 0, 1, 2 or 3 places after the whole part', 8, 13, INK.dim, 'left', SMALL);
        }}
      />
      <DemoControls>
        <LabeledSlider label="Side of the square" value={side} min={1} max={59} displayValue={String(side)} onValueChange={setSide} />
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-sm text-muted-foreground">Places after the whole part</span>
          <OptionGroup aria-label="Places" value={k} onValueChange={setK} options={[0, 1, 2, 3].map((v) => ({ value: v, label: v === 3 ? '3, as on the tablet' : String(v) }))} />
        </div>
        <Rows>
          <Row name="the constant">{UNITS[k] === 1 ? '1' : `${textSixties(sixties(UNITS[k], k))} in base sixty is ${trim(root, 8)}`}, against √2 = 1.41421356…</Row>
          <Row name="its square">{trim(root * root, 7)}</Row>
          <Row name="side × constant">{side} × {textSixties(sixties(UNITS[k], k))} = {textSixties(sixties(units, k))}, which is {trim(diagonal, 6)}</Row>
        </Rows>
        <Callout tone={k === 3 ? 'emerald' : undefined}>
          {k === 3 ? `On a square of 100 metres, the constant from the tablet gives the diagonal to within ${trim(Math.abs(over), 2)} millimetres.` : `With so few places the diagonal of a square of 100 metres would be off by ${Math.abs(over) >= 1000 ? `${trim(Math.abs(over) / 1000, 1)} metres` : `${trim(Math.abs(over), 0)} millimetres`}.`} {Math.abs(err) > 0 ? `Here, on a side of ${side}, the diagonal comes out ${err > 0 ? 'too long' : 'too short'} by ${Math.abs(err).toPrecision(1).includes('e') ? 'less than a millionth' : Number(Math.abs(err).toPrecision(1))}.` : ''}
        </Callout>
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-sm text-muted-foreground">Nothing on the clay says what the first place is worth. Read the side as</span>
          <OptionGroup aria-label="How to read the side" value={shift} onValueChange={setShift} options={[{ value: -1, label: `${side}/60` }, { value: 0, label: String(side) }, { value: 1, label: `${side} × 60` }]} />
        </div>
        <Callout>Then the side is {trim(value, 4)} and the diagonal {trim(diagonal * 60 ** shift, 5)}. The wedges are the same for all three, and the constant fits every time. {side === 30 && shift === -1 ? 'With side 1/2, the lower row is also 1 divided by √2. Some historians think that this is the reason for the 30.' : 'A reader had to know from the context.'}</Callout>
        <DemoNote>After the tablet YBC 7289 in the Yale Babylonian Collection, from about 1900 to 1600 BCE. It shows side 30 and three places. The drawing is ours and is not a copy of the wedges. How its constant was found is not known.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
