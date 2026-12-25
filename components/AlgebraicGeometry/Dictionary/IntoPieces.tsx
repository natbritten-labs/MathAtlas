'use client';

import React, { useMemo, useRef, useState } from 'react';
import { ActionButton, DemoControls, DemoFrame, DemoStat, LabeledSlider } from '@/components/shared/DemoControls';
import { abs, cx, sub, type Complex } from '@/lib/complex/arithmetic';
import { strands } from '@/lib/algebraic-geometry/curve';
import { follow, genusReport, lasso, permutation, type GenusReport } from '@/lib/algebraic-geometry/monodromy';
import { degree } from '@/lib/algebraic-geometry/poly';
import { capital, DemoCallout, disc, label, Examples, INK, Key, Legend, listing, PIECES, PolyInput, polyline, usePoly, useSimLoop, words } from '../shared/kit';
import { mark, Plane } from '../shared/Plane';
import { hasRepeats, REPEATED, useCurve } from '../shared/curves';

const LIST = [
  { name: 'Circle and cubic', value: '(x^2 + y^2 - 1)*(y^2 - x^3 + 2x)' },
  { name: 'In disguise', value: 'y^3 + x^2*y - x^2*y^2 - x^4 + x^2 - y' },
  { name: 'Four lines', value: 'y^4 - 5x^2*y^2 + 4x^4' },
  { name: '√2 is needed', value: 'y^2 - 2x^2' },
  { name: 'Figure eight', value: '(x^2 + y^2)^2 - 4(x^2 - y^2)' },
  { name: 'Only a point', value: 'x^2 + y^2' },
];

/** For each stretch of the real curve, the number of the complex piece it belongs to. */
function pieceOf(r: GenusReport, x: number, y: number): number {
  const s = r.sheets;
  // walk from the base to x, bending a little if the straight road is blocked
  for (const bend of [0, 0.31, -0.47]) {
    const mid = cx((s.base.re + x) / 2 + bend, s.base.im / 2 + bend / 3);
    const w = follow(s, s.start, bend ? [s.base, mid, cx(x)] : [s.base, cx(x)]);
    if (!w) continue;
    const at = w.end.reduce((m, v, i) => (Math.hypot(v.re - y, v.im) < Math.hypot(w.end[m].re - y, w.end[m].im) ? i : m), 0);
    return r.pieces.findIndex((p) => p.sheets.includes(at));
  }
  return -1;
}

export function IntoPieces() {
  const f = usePoly(LIST[0].value, 'xy', { maxDegree: 5, check: (p) => (degree(p) < 1 ? 'Type an equation with x or y in it.' : null) });
  const { c, message } = useCurve(f.poly);
  const r = useMemo(() => (c ? genusReport(c.reduced) : null), [c]);
  const [k, setK] = useState(1);
  const n = r?.sheets.branch.length ?? 0;
  const at = Math.min(k, n);
  const walk = useMemo(() => (r && at > 0 ? follow(r.sheets, r.sheets.start, lasso(r.sheets, at - 1), true) : null), [r, at]);
  // how far along the walk each recorded moment is, by the length x has covered
  const miles = useMemo(() => {
    if (!walk) return [0];
    const out = [0];
    walk.walk.x.forEach((x, i) => i && out.push(out[i - 1] + abs(sub(x, walk.walk.x[i - 1]))));
    return out.map((v) => v / (out[out.length - 1] || 1));
  }, [walk]);
  const [far, setFar] = useState(0);
  const [run, setRun] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  useSimLoop((dt) => {
    const next = Math.min(1, far + dt / 4);
    setFar(next);
    if (next === 1) setRun(false);
  }, run, box);
  const reset = () => { setFar(0); setRun(false); };
  const now = Math.max(0, miles.findIndex((v) => v >= far - 1e-12));
  const bits = useMemo(() => {
    if (!c || !r) return [];
    return strands(c, { x0: -2.6, x1: 2.6, y0: -2.6, y1: 2.6 }, 1 / 90).map((s) => {
      const m = s.points[Math.floor(s.points.length / 2)];
      return { points: s.points, piece: s.points.length > 1 && m ? pieceOf(r, m[0], m[1]) : -1 };
    });
  }, [c, r]);
  const colourOf = (i: number) => (i < 0 ? '#e2e8f0' : PIECES[i % PIECES.length]);
  const sheetPiece = (i: number) => r?.pieces.findIndex((p) => p.sheets.includes(i)) ?? -1;
  const span = r ? Math.max(1, ...r.sheets.start.map((z: Complex) => Math.hypot(z.re, z.im)), ...(walk?.walk.y.flat().map((z) => Math.hypot(z.re, z.im)) ?? [])) * 1.18 : 2;
  const moved = r && walk ? permutation(r.sheets.start, walk.end).filter((v, i) => v !== i).length : 0;
  return (
    <DemoFrame>
      <div ref={box} className="grid sm:grid-cols-2">
        <Plane
          window={{ cx: 0, cy: 0, span: 2.4 }}
          label={r ? `The real curve, coloured by its ${r.pieces.length} complex pieces` : 'The curve'}
          className="aspect-square"
          deps={[bits, c]}
          draw={(ctx, fr) => {
            for (const b of bits) polyline(ctx, b.points.map(([x, y]) => [fr.x(x), fr.y(y)] as [number, number]), colourOf(b.piece), 3, b.piece % 2 === 1 ? [11, 4] : []);
            for (const s of c?.singular ?? []) if (s.kind === 'isolated') mark(ctx, fr.x(s.x), fr.y(s.y), 'disc', '#e2e8f0', 5);
          }}
        />
        <Plane
          window={{ cx: 0, cy: 0, span }}
          label={`The values of y above one point, in the complex plane, moving as x goes round special point ${at}`}
          className="aspect-square border-t border-white/10 sm:border-l sm:border-t-0"
          deps={[walk, r, now]}
          draw={(ctx, fr) => {
            if (!r) return;
            if (walk) for (let i = 0; i < r.sheets.n; i++) polyline(ctx, walk.walk.y.map((row) => [fr.x(row[i].re), fr.y(row[i].im)] as [number, number]), colourOf(sheetPiece(i)), 2);
            r.sheets.start.forEach((z) => mark(ctx, fr.x(z.re), fr.y(z.im), 'ring', 'rgba(226, 232, 240, 0.6)', 8));
            (walk?.walk.y[now] ?? r.sheets.start).forEach((z, i) => mark(ctx, fr.x(z.re), fr.y(z.im), sheetPiece(i) % 2 ? 'square' : 'disc', colourOf(sheetPiece(i)), 7));
            if (!walk) return;
            // the walk itself, in a small picture of the x-plane, in the corner that hides least
            const S = Math.min(130, fr.width * 0.34);
            const spots = walk.walk.y.flat().concat(r.sheets.start, r.sheets.start.flatMap((z) => Array<Complex>(40).fill(z)));
            const [X0, Y0] = [[1, 1], [1, 0], [0, 1], [0, 0]]
              .map(([i, j]): [number, number] => [i ? fr.width - 8 - S : 8, j ? fr.height - 8 - S : 8])
              .map((o) => ({ o, hides: spots.filter((z) => Math.abs(fr.x(z.re) - o[0] - S / 2) < S / 2 + 10 && Math.abs(fr.y(z.im) - o[1] - S / 2) < S / 2 + 10).length }))
              .reduce((best, v) => (v.hides < best.hides ? v : best)).o;
            const reach = Math.max(...walk.walk.x.map(abs), ...r.sheets.branch.map(abs)) * 1.15;
            const at = (z: Complex): [number, number] => [X0 + S / 2 + (z.re / reach) * (S / 2), Y0 + S / 2 - (z.im / reach) * (S / 2)];
            ctx.fillStyle = 'rgba(30, 27, 75, 0.92)';
            ctx.fillRect(X0, Y0, S, S);
            ctx.strokeStyle = 'rgba(226, 232, 240, 0.4)';
            ctx.lineWidth = 1;
            ctx.strokeRect(X0, Y0, S, S);
            for (const b of r.sheets.branch) mark(ctx, ...at(b), 'cross', INK.singular, 3);
            polyline(ctx, walk.walk.x.map(at), 'rgba(226, 232, 240, 0.75)', 1.4);
            disc(ctx, ...at(walk.walk.x[now]), 5, '#ffffff');
            label(ctx, 'x', X0 + 10, Y0 + 12, INK.text, 'center', '12px ui-sans-serif, system-ui, sans-serif');
          }}
        />
      </div>
      <DemoControls>
        <PolyInput state={f} label="Equation" />
        <Examples label="Show" items={LIST} onPick={(v) => { f.setText(v); setK(1); reset(); }} />
        {n > 0 && <LabeledSlider label="Walk x round special point number" value={at} min={1} max={Math.max(1, n)} displayValue={`${at} of ${n}`} onValueChange={(v) => { setK(v); reset(); }} />}
        {walk && <ActionButton primary onClick={() => { if (far >= 1) setFar(0); setRun((v) => !v); }}>{run ? 'Pause' : far > 0 && far < 1 ? 'Walk on' : 'Walk round the point'}</ActionButton>}
        <div className="grid grid-cols-2 gap-3">
          <DemoStat value={r ? r.pieces.length + r.vertical : '—'} label="pieces over the complex numbers" />
          <DemoStat value={r ? r.sheets.n : '—'} label="values of y above a general x" />
        </div>
        <Legend>
          {(r?.pieces ?? []).slice(0, 5).map((p, i) => <Key key={i} colour={colourOf(i)} dashed={i % 2 === 1}>piece {i + 1}, {words(p.sheets.length, 'value')} of y</Key>)}
          <Key colour={INK.muted} dot>second picture: values of y in the complex plane (rings: where they start)</Key>
          <Key colour={INK.singular} dot>special points of x, in the small picture (cross)</Key>
        </Legend>
        <DemoCallout>
          {!c ? (
            <p>{message}</p>
          ) : !r ? (
            <p>The special points of this curve are too close together to walk round safely.</p>
          ) : (
            <p>
              <strong>{hasRepeats(f.poly, c) ? `${REPEATED} ` : ''}{r.pieces.length + r.vertical === 1 ? 'One piece.' : `${capital(words(r.pieces.length + r.vertical, 'piece'))}.`}</strong>{' '}
              {n > 0 ? `On this walk ${moved ? `${words(moved, 'value')} of y change${moved === 1 ? 's' : ''} places` : 'every value of y comes home to its own place'}. ` : ''}
              {!r.pieces.length
                ? 'This equation has no y in it, so its curve is made of vertical lines only, and there is no value of y to follow.'
                : r.pieces.length > 1
                ? 'Values that can be swapped by some walk belong to one piece, and no walk ever mixes two pieces. So the equation is a product, even if you cannot see the factors.'
                : `Some combination of walks takes any value of y to any other, so ${r.vertical ? 'the part with y in it' : 'the equation'} ${hasRepeats(f.poly, c) ? 'is one factor repeated, which does not split further' : 'has no factors'}, even with complex coefficients.`}
              {r.pieces.length > 0 && r.vertical ? ` There ${r.vertical === 1 ? 'is also a vertical line' : `are also ${words(r.vertical, 'vertical line')}`}, which this method finds separately.` : ''}{!r.pieces.length ? '' : r.pieces.length === 1 ? ` The piece${r.vertical ? ' with y in it' : ''} has genus ${r.pieces[0].genus}.` : ` The pieces have genus ${listing(r.pieces.map((p) => String(p.genus)))}.`}
            </p>
          )}
        </DemoCallout>
      </DemoControls>
    </DemoFrame>
  );
}
