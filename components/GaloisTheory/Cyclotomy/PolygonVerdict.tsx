'use client';

import { useMemo, useState } from 'react';
import { DemoControls, DemoFrame, DemoNote, OptionGroup } from '@/components/shared/DemoControls';
import { isFermatPolygon, primeFactors, totient } from '@/lib/galois/periods';
import { Callout, clamp, disc, fade, INK, Key, label, LabeledSlider, Legend, Pair, Panel, polyline, ring, Row, Rows, SMALL, Stage, type P2 } from '../shared/kit';

const LAST = 400;
/** As many columns as leave room for three figures in a cell. */
const colsAt = (w: number) => (w >= 600 ? 20 : w >= 420 ? 16 : 14);
const isTwo = (v: number) => (v & (v - 1)) === 0;
/** A prime that spoils the polygon, with the reason. */
export function obstacle(n: number): { q: number; twice: boolean } | null {
  const fs = primeFactors(n).filter((q) => q > 2);
  const bad = fs.find((q) => !isTwo(q - 1));
  if (bad) return { q: bad, twice: false };
  const twice = fs.find((q, i) => fs.indexOf(q) !== i);
  return twice ? { q: twice, twice: true } : null;
}
export function PolygonVerdict() {
  const [n, setN] = useState(17);
  const [page, setPage] = useState('0');
  const from = 1 + Number(page) * 200;
  const can = isFermatPolygon(n);
  const phi = totient(n);
  const bad = useMemo(() => obstacle(n), [n]);
  const fs = primeFactors(n);
  const words = [...new Set(fs)].map((q) => { const k = fs.filter((x) => x === q).length; return k > 1 ? `${q}^{${k}}` : String(q); }).join(' · ');
  const count = useMemo(() => Array.from({ length: LAST - 2 }, (_, i) => i + 3).filter(isFermatPolygon).length, []);
  const go = (v: number) => { const k = clamp(v, 3, LAST); setN(k); setPage(k > 200 ? '1' : '0'); };
  const frame = (w: number) => ({ cols: colsAt(w), c: w / colsAt(w), rows: Math.ceil(200 / colsAt(w)) });
  return (
    <DemoFrame>
      <Pair>
        <Panel title={`A regular polygon with ${n} sides`}>
          <Stage height={(w) => Math.min(360, w)} label={`A regular ${n}-gon`} draw={(ctx, w, h) => {
            const R = Math.min(w, h) / 2 - 20;
            const c: P2 = [w / 2, h / 2];
            const at = (k: number): P2 => [c[0] + R * Math.sin((2 * Math.PI * k) / n), c[1] - R * Math.cos((2 * Math.PI * k) / n)];
            const colour = can ? INK.good : INK.bad;
            ring(ctx, ...c, R, fade('#94a3b8', 0.4), 1);
            // Every corner that the polygon with one side fewer halvings already has.
            polyline(ctx, Array.from({ length: n + 1 }, (_, k) => at(k)), colour, 2.6);
            for (let k = 0; k < n; k++) disc(ctx, ...at(k), clamp(120 / n, 1.5, 5), colour);
            polyline(ctx, [at(0), c, at(1)], fade(INK.exact, 0.6), 1.4);
            label(ctx, `360°/${n}`, c[0], c[1] + 16, INK.exact, 'center');
          }} />
        </Panel>
        <Panel title={`Every polygon from ${Math.max(3, from)} to ${from + 199} sides. Tap one`}>
          <Stage height={(w) => frame(w).c * frame(w).rows + 4} label={`A table of the numbers ${from} to ${from + 199}, lit where ruler and compasses can draw the polygon`} pointer={{ start: (x, y, w) => { const pick = (px: number, py: number) => { const f = frame(w); const i = clamp(Math.floor(px / f.c), 0, f.cols - 1); const j = clamp(Math.floor(py / f.c), 0, f.rows - 1); setN(clamp(from + j * f.cols + i, 3, from + 199)); }; pick(x, y); return pick; }, move: (x, y, pick: (a: number, b: number) => void) => pick(x, y) }} draw={(ctx, w) => {
            const f = frame(w);
            for (let i = 0; i < 200; i++) {
              const v = from + i;
              const [x, y] = [(i % f.cols) * f.c, 2 + Math.floor(i / f.cols) * f.c];
              const yes = v > 2 && isFermatPolygon(v);
              ctx.fillStyle = v < 3 ? 'transparent' : yes ? fade(INK.good, 0.9) : fade('#94a3b8', 0.13);
              ctx.fillRect(x + 1, y + 1, f.c - 2, f.c - 2);
              if (yes) label(ctx, String(v), x + f.c / 2, y + f.c / 2, '#0a0a1a', 'center', f.c > 24 ? SMALL : '600 10px ui-sans-serif, system-ui, sans-serif');
              if (v === n) { ctx.strokeStyle = INK.out; ctx.lineWidth = 2.5; ctx.strokeRect(x, y, f.c, f.c); }
            }
          }} />
        </Panel>
      </Pair>
      <Legend>
        <Key colour={INK.good}>ruler and compasses can draw it</Key>
        <Key colour={INK.bad}>red polygon: they cannot</Key>
        <Key colour={INK.out}>the one shown</Key>
      </Legend>
      <DemoControls>
        <LabeledSlider label="Number of sides" value={n} min={3} max={LAST} onValueChange={go} />
        <OptionGroup aria-label="Part of the table" value={page} onValueChange={setPage} options={[{ value: '0', label: '3 to 200' }, { value: '1', label: '201 to 400' }]} />
        <Callout>
          {can ? <><strong>Yes, {n} sides can be drawn.</strong> The {n}-gon has a group of {phi} = 2<sup>{Math.log2(phi)}</sup> members. Such a group can be halved again and again, and each halving is one square root.</>
            : <><strong>No, {n} sides cannot be drawn.</strong> The prime {bad!.q} is in the way: {bad!.twice ? `it divides ${n} twice, and brings a factor ${bad!.q} into the group` : `it brings ${bad!.q - 1} into the group, and that is no power of 2`}.</>}
        </Callout>
        <Rows>
          <Row name="Sides">{n} = {words}</Row>
          <Row name="Size of the group">{phi} = {primeFactors(phi).join(' · ')}: the number of k below {n} with no common factor</Row>
          <Row name="Degree of the first corner">its horizontal place cos(360°/{n}) has degree {Math.max(1, phi / 2)} over ℚ</Row>
        </Rows>
        <DemoNote>Up to {LAST} sides, {count} polygons can be drawn. For odd n the answer is yes only when n is a product of different primes from the list 3, 5, 17, 257, 65537. Nobody knows whether this list of primes, named after Fermat, goes on.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
