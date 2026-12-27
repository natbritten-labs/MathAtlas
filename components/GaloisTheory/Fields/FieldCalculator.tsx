'use client';

import { useMemo, useState } from 'react';
import { DemoControls, DemoFrame, DemoNote, OptionGroup } from '@/components/shared/DemoControls';
import { abs, cx, powInt, type Complex } from '@/lib/complex/arithmetic';
import { polyRoots } from '@/lib/complex/polynomial';
import { readElt } from '@/lib/galois/elements';
import { deg, num, plain, showP, showR } from '@/lib/galois/exact';
import type { Elt } from '@/lib/galois/tower';
import { Callout, indexed, cnum, disc, drawGrid, Examples, fade, glow, gridStep, INK, Key, label, Legend, line, makeView, Pair, Panel, ring, rooted, Row, Rows, SMALL, Stage, TextField } from '../shared/kit';
import { WORLDS } from './worlds';

export function FieldCalculator() {
  const [id, setId] = useState('c');
  const W = WORLDS[id];
  const [text, setText] = useState(W.tries[1]);
  const read = useMemo(() => readElt(text, W.tower, W.letters), [text, W]);
  const [good, setGood] = useState(W.tries[1]);
  const x = useMemo((): Elt => { const r = readElt(good, W.tower, W.letters); return 'e' in r ? r.e : W.tower.one(); }, [good, W]);
  const change = (v: string, w = W) => { setText(v); if ('e' in readElt(v, w.tower, w.letters)) setGood(v); };
  const t = W.tower;
  const work = useMemo(() => {
    const minimal = t.minimal(x);
    return { minimal, matrix: t.matrix(x), inverse: t.inv(x), at: t.value(x), twins: deg(minimal) ? polyRoots(minimal.map((c) => cx(num(c)))) : [t.value(x)] };
  }, [t, x]);
  const n = t.dim;
  const d = deg(work.minimal);
  const reach = 1.35 * Math.max(0.8, ...work.twins.map(abs));
  const trail: Complex[] = Array.from({ length: 9 }, (_, k) => powInt(work.at, k)).filter((z) => abs(z) < reach * 1.5);
  const basis = Array.from({ length: n }, (_, i) => plain(t.monomial(i)) || '1');
  const big = Math.max(1e-9, ...work.matrix.flat().map((c) => Math.abs(num(c))));
  return (
    <DemoFrame>
      <Pair>
        <Panel title="Your number, and the other solutions of its lowest equation">
          <Stage height={(w) => Math.min(390, w)} label={`The number ${cnum(work.at)} in the plane, with ${work.twins.length - 1} others`} draw={(ctx, w, h) => {
            const v = makeView(w, h, reach);
            drawGrid(ctx, v, { step: gridStep(reach) });
            trail.forEach((z, k) => { if (k) { const p = trail[k - 1]; line(ctx, v.X(p.re), v.Y(p.im), v.X(z.re), v.Y(z.im), fade(INK.exact, 0.22), 1.2); } disc(ctx, v.X(z.re), v.Y(z.im), 2.6, fade(INK.exact, 0.6)); });
            work.twins.forEach((z) => ring(ctx, v.X(z.re), v.Y(z.im), 9, INK.two, 2.5));
            glow(ctx, v.X(work.at.re), v.Y(work.at.im), 6, INK.one);
          }} />
        </Panel>
        <Panel title="Multiplying by it, as a table">
          <Stage height={(w) => Math.min(390, w)} label={`A ${n} by ${n} table of fractions`} draw={(ctx, w, h) => {
            const left = 46;
            const top = 46;
            const cell = Math.min((w - left - 10) / n, (h - top - 10) / n);
            label(ctx, 'times', 8, top - 12, INK.dim, 'left', SMALL);
            basis.forEach((b, i) => { label(ctx, b, left + cell * (i + 0.5), top - 14, INK.one, 'center', cell < 44 ? SMALL : undefined); label(ctx, b, left - 8, top + cell * (i + 0.5), INK.two, 'right', SMALL); });
            work.matrix.forEach((row, i) => row.forEach((c, j) => {
              const v = num(c);
              const s = Math.sqrt(Math.abs(v) / big);
              ctx.fillStyle = v === 0 ? 'rgba(148, 163, 184, 0.08)' : fade(v > 0 ? INK.one : INK.bad, 0.12 + 0.4 * s);
              ctx.fillRect(left + cell * j + 1.5, top + cell * i + 1.5, cell - 3, cell - 3);
              const exact = showR(c);
              const room = Math.floor((cell - 6) / 6.6);
              label(ctx, exact.length <= room ? exact : Math.abs(v) < 1e4 && Math.abs(v) >= 0.01 ? v.toFixed(Math.max(0, room > 5 ? 2 : 1)).replace('-', '−') : '…', left + cell * (j + 0.5), top + cell * (i + 0.5), v === 0 ? INK.dim : INK.exact, 'center', SMALL);
            }));
          }} />
        </Panel>
      </Pair>
      <Legend>
        <Key dot colour={INK.one}>your number</Key>
        <Key colour={INK.two}>rings: all solutions of its lowest equation</Key>
        <Key dot colour={INK.exact}>its powers, from 1 on</Key>
      </Legend>
      <DemoControls>
        <OptionGroup aria-label="Field" value={id} onValueChange={(v) => { setId(v); change(WORLDS[v].tries[0], WORLDS[v]); }} options={Object.entries(WORLDS).map(([value, w]) => ({ value, label: rooted(w.label) }))} />
        <TextField label={`A number of this field. ${plain(indexed(W.means))}`} value={text} onChange={change} problem={'error' in read ? read.error : null} mono max={60} />
        <Examples items={W.tries} onPick={change} />
        <Callout><strong>{good.replace(/-/g, '−')} = {t.show(x)}.</strong> That is exact. In decimals it is {cnum(work.at, 6)}.</Callout>
        <Rows>
          <Row name="Lowest equation">{showP(work.minimal)} = 0, of degree {d}</Row>
          <Row name="One over it">{work.inverse ? t.show(work.inverse) : 'none, as the number is 0'}</Row>
          <Row name="Its degree divides"><strong>{n}</strong>, the degree of {W.name}. {d === n ? 'So this one number already gives the whole field' : d === 1 ? 'It is a fraction' : `It lives in a smaller field of degree ${d}`}</Row>
        </Rows>
        <DemoNote>In the table, the row of a basis number holds your number times that basis number. A row reads like a sum: so much of 1, so much of the next, and so on. The lowest equation of the number is hidden in this table: put the table into it and only zeros are left.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
