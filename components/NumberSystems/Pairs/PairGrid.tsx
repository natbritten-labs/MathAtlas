'use client';

import { useState } from 'react';
import { ActionButton, DemoControls, DemoFrame, DemoNote, OptionGroup } from '@/components/shared/DemoControls';
import { alike, allowed, nameOf, ruleFor, simplestPair, type PairKind, type Two } from '@/lib/number-systems/pairs';
import { Callout, clamp, disc, fade, glow, Grip, INK, Keep, Key, label, Legend, line, Row, Rows, SMALL, Stage, tags } from '../shared/kit';

const TOP = 10;
/** The other names of a number that fit on the grid, in order along its line. */
const family = (kind: PairKind, p: Two, top: number): Two[] => {
  const out: Two[] = [];
  for (let a = 0; a <= top; a++) for (let b = 0; b <= top; b++) if (allowed(kind, [a, b]) && alike(kind, p, [a, b])) out.push([a, b]);
  return out.sort((x, y) => x[0] + x[1] - y[0] - y[1]);
};
const COPY = {
  difference: { across: 'b, taken away', up: 'a, given', pair: ([a, b]: Two) => `${a} − ${b}`, start: [[2, 5], [6, 4]] as [Two, Two] },
  quotient: { across: 'b, how many share', up: 'a, how many there are', pair: ([a, b]: Two) => `${a}/${b}`, start: [[2, 4], [2, 3]] as [Two, Two] },
};
/** Pairs of whole numbers as names of differences, or of fractions, on one grid. */
export function PairGrid({ kind }: { kind: PairKind }) {
  const copy = COPY[kind];
  const [p, setP] = useState<Two>(copy.start[0]);
  const [r, setR] = useState<Two>(copy.start[1]);
  const [op, setOp] = useState<'add' | 'mul'>('add');
  const rule = ruleFor(kind, op);
  const out = rule.f(p, r);
  const size = Math.max(TOP, Math.min(20, Math.max(...out)));
  const fits = Math.max(...out) <= size;
  // On a wide screen the grid leaves room for a second picture: the number that each line stands for.
  const roomy = (w: number) => w >= 620;
  const geo = (w: number, h: number) => { const u = Math.min(w - 46, h - 58) / (size + 0.6); return { u, X: (v: number) => 36 + v * u, Y: (v: number) => h - 34 - v * u }; };
  const least = kind === 'quotient' ? 1 : 0;
  const hold = (a: number, b: number): Two => [clamp(Math.round(a), 0, TOP), clamp(Math.round(b), least, TOP)];
  const slide = (v: Two, d: 1 | -1): Two => { const f = family(kind, v, TOP); const k = f.findIndex((t) => t[0] === v[0] && t[1] === v[1]); return f[(k + d + f.length) % f.length]; };
  const drawLine = (ctx: CanvasRenderingContext2D, w: number, h: number, v: Two, colour: string, width: number) => {
    const { X, Y } = geo(w, h);
    const far = size + 0.6;
    const [a, b] = v;
    if (kind === 'difference') { const d = a - b; const [b0, b1] = [Math.max(0, -d), Math.min(far, far - d)]; if (b1 > b0) line(ctx, X(b0), Y(b0 + d), X(b1), Y(b1 + d), colour, width); }
    else { const t = Math.min(far / Math.max(a, 1e-9), far / b); line(ctx, X(0), Y(0), X(t * b), Y(t * a), colour, width); }
  };
  const worth = ([a, b]: Two) => (kind === 'difference' ? a - b : a / b);
  const drawNumbers = (ctx: CanvasRenderingContext2D, w: number, h: number) => {
    const from = geo(w, h).X(size + 0.6) + 44;
    const axis = (from + w) / 2;
    const all = [p, r, out].map(worth);
    const [lo, hi] = [Math.min(0, ...all), Math.max(1, ...all)];
    const step = [0.5, 1, 2, 5, 10, 20, 50].find((s) => (hi - lo) / s <= 9) ?? 100;
    const [first, last] = [Math.floor(lo / step), Math.ceil(hi / step)];
    const Y = (v: number) => h - 44 - ((v / step - first) / (last - first)) * (h - 96);
    line(ctx, from - 22, 0, from - 22, h, INK.grid);
    label(ctx, 'Each line is one number', from, 12, INK.text, 'left', SMALL);
    line(ctx, axis, Y(first * step) + 14, axis, Y(last * step) - 14, INK.axis, 2);
    for (let k = first; k <= last; k++) { line(ctx, axis - 5, Y(k * step), axis + 5, Y(k * step), INK.axis); label(ctx, String(k * step).replace('-', '−'), axis - 12, Y(k * step), INK.dim, 'right', SMALL); }
    const put = tags(ctx, w);
    for (const [v, c] of [[p, INK.one], [r, INK.two], [out, INK.out]] as const) {
      const y = Y(worth(v));
      glow(ctx, axis, y, 7, c);
      for (const d of [0, -20, 20, -40, 40]) if (put(nameOf(kind, v), axis + 18, y + d, c, 'left', '600 14px ui-sans-serif, system-ui, sans-serif')) break;
    }
  };
  const says = (v: Two) => `${copy.pair(v)} = ${nameOf(kind, v)}`;
  return (
    <DemoFrame>
      <Stage
        height={(w) => Math.min(460, w + 12)}
        label={`A grid of pairs. The first pair says ${says(p)}, the second ${says(r)}. The answer is ${says(out)}.`}
        draw={(ctx, w, h) => {
          const { u, X, Y } = geo(w, h);
          for (let k = 0; k <= size; k++) {
            line(ctx, X(k), Y(0), X(k), Y(size + 0.5), INK.grid);
            line(ctx, X(0), Y(k), X(size + 0.5), Y(k), INK.grid);
            if (size <= 12 || k % 2 === 0) { label(ctx, String(k), X(k), Y(0) + 13, INK.dim, 'center', SMALL); label(ctx, String(k), X(0) - 10, Y(k), INK.dim, 'right', SMALL); }
          }
          label(ctx, copy.up, 6, 12, INK.text, 'left', SMALL);
          label(ctx, copy.across, X(size + 0.5), h - 7, INK.text, 'right', SMALL);
          for (const [v, c] of [[out, INK.out], [r, INK.two], [p, INK.one]] as const) {
            drawLine(ctx, w, h, v, fade(c, 0.7), 2.5);
            for (const [a, b] of family(kind, v, size)) disc(ctx, X(b), Y(a), Math.max(2.4, Math.min(4.5, u * 0.12)), c);
          }
          if (kind === 'quotient') { ctx.fillStyle = fade(INK.bad, 0.12); ctx.fillRect(X(0) - 6, Y(size + 0.5), 12, (size + 0.5) * u); }
          if (roomy(w)) drawNumbers(ctx, w, h);
          const put = tags(ctx, w);
          if (fits) glow(ctx, X(out[1]), Y(out[0]), 7, INK.out);
          for (const [v, c] of [[p, INK.one], [r, INK.two]] as const) glow(ctx, X(v[1]), Y(v[0]), 7, c);
          put(says(p), X(p[1]) + 13, Y(p[0]) - 12, INK.one, 'left', '600 13px ui-sans-serif, system-ui, sans-serif');
          put(says(r), X(r[1]) + 13, Y(r[0]) - 12, INK.two, 'left', '600 13px ui-sans-serif, system-ui, sans-serif');
          if (fits) {
            const beside = (side: 1 | -1) => put(says(out), X(out[1]) + 13 * side, Y(out[0]) + 14, INK.out, side > 0 ? 'left' : 'right', '600 13px ui-sans-serif, system-ui, sans-serif');
            if (!beside(1)) beside(-1);
          } else { const s = simplestPair(kind, out); if (Math.max(...s) <= size) put(`${says(out)}: far out on this line`, X(s[1]) + 12, Y(s[0]) + 14, INK.out, 'left'); }
        }}
        overlay={(w, h) => {
          const { u, X, Y } = geo(w, h);
          const move = (set: (v: Two) => void) => (x: number, y: number) => set(hold((h - 34 - y) / u, (x - 36) / u));
          return (
            <>
              <Grip x={X(r[1])} y={Y(r[0])} clear colour={INK.two} name="Second pair" value={says(r)} onMove={move(setR)} onNudge={(x, y) => setR(hold(r[0] + y, r[1] + x))} />
              <Grip x={X(p[1])} y={Y(p[0])} clear colour={INK.one} name="First pair" value={says(p)} onMove={move(setP)} onNudge={(x, y) => setP(hold(p[0] + y, p[1] + x))} />
            </>
          );
        }}
      />
      <Legend>
        <Key colour={INK.one}>first pair and its other names</Key>
        <Key colour={INK.two}>second pair and its other names</Key>
        <Key colour={INK.out}>the answer</Key>
        {kind === 'quotient' ? <Key colour={INK.bad}>nothing here: no sharing among 0</Key> : null}
      </Legend>
      <DemoControls>
        <OptionGroup aria-label="Operation" value={op} onValueChange={setOp} options={[{ value: 'add' as const, label: 'Add' }, { value: 'mul' as const, label: 'Multiply' }]} />
        <div className="flex flex-wrap gap-2">
          <ActionButton primary disabled={family(kind, p, TOP).length < 2} onClick={() => setP(slide(p, 1))}>Another name for the first</ActionButton>
          <ActionButton primary disabled={family(kind, r, TOP).length < 2} onClick={() => setR(slide(r, 1))}>Another name for the second</ActionButton>
        </div>
        <Rows>
          <Row name="with these pairs">({p[0]}, {p[1]}) {op === 'add' ? 'and' : 'times'} ({r[0]}, {r[1]}) give ({out[0]}, {out[1]})</Row>
          <Row name="by the rule">(a, b), (c, d) → ({rule.text[0]}, {rule.text[1]})</Row>
          <Row name="as numbers">{nameOf(kind, p)} {op === 'add' ? '+' : '×'} {nameOf(kind, r).startsWith('−') ? `(${nameOf(kind, r)})` : nameOf(kind, r)} = {nameOf(kind, out)}</Row>
        </Rows>
        <Callout>
          Change the names as often as you like. The pair ({out[0]}, {out[1]}) will jump about, but it never leaves its pink line, and the line is the number: {nameOf(kind, out)}.
        </Callout>
        <DemoNote>
          {kind === 'difference' ? 'Pairs on one slanting line have the same difference: a − b = c − d. That can be said without any minus sign, as a + d = c + b, so negative numbers are not needed in order to make negative numbers.' : 'Pairs on one line through the corner are the same share: a/b = c/d. That can be said with whole numbers alone, as a × d = c × b. The column b = 0 is left out, because a pair (a, 0) would have to stand for a/0, and no number times 0 gives a.'}
        </DemoNote>
        {([['p', p, setP], ['r', r, setR]] as const).map(([n, v, set]) => [0, 1].map((k) => <Keep key={`${n}${k}`} name={`${kind} ${n}${k}`} value={v[k]} min={0} max={TOP} onRestore={(x) => set((o) => (k ? hold(o[0], x) : hold(x, o[1])))} />))}
      </DemoControls>
    </DemoFrame>
  );
}
