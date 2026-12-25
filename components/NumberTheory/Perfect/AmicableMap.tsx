'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, LabeledSlider } from '@/components/shared/DemoControls';
import { aliquotTable } from '@/lib/number-theory/aliquot';
import { divisors } from '@/lib/number-theory/divisibility';
import { Board, Caption, Key, Reading, Readings, Stage, ZoomButtons, clamp, count, dot, niceTicks, segment, text, tickText } from '../shared/Kit';
import { INK, alpha } from '../shared/palette';

const LIMIT = 200_000;
interface View { x: number; y: number; /** numbers across the shorter side */ span: number }
const HOME: View = { x: 1500, y: 1500, span: 3300 };

/** Every number as a point (n, sum of its smaller divisors): amicable pairs are mirror images. */
export function AmicableMap() {
  const [table, setTable] = useState<Uint32Array | null>(null);
  useEffect(() => { const id = setTimeout(() => setTable(aliquotTable(LIMIT)), 0); return () => clearTimeout(id); }, []);
  const [view, setView] = useState<View>(HOME);
  const [n, setN] = useState(1184);
  const pairs = useMemo(() => {
    const out: [number, number][] = [];
    if (table) for (let a = 2; a <= LIMIT; a++) { const b = table[a]; if (b > a && b <= LIMIT && table[b] === a) out.push([a, b]); }
    return out;
  }, [table]);
  const s = table?.[n] ?? 0;
  const back = table && s <= LIMIT ? table[s] : null;
  const scale = (w: number, h: number) => Math.min(w, h) / view.span;
  const zoom = (f: number) => { const span = clamp(view.span / f, 60, LIMIT * 2.4); if (span === view.span) return false; setView((v) => ({ ...v, span })); return true; };
  const show = (m: number) => { setN(m); const t = table?.[m] ?? m; setView((v) => ({ x: m, y: Math.min(t, 3 * m), span: v.span })); };
  const go = ([a, b]: [number, number]) => { setN(a); setView({ x: (a + b) / 2, y: (a + b) / 2, span: Math.max(80, (b - a) * 3.2) }); };
  const kind = s === n ? 'perfect' : back === n ? 'amicable' : s > n ? 'abundant' : 'deficient';
  const parts = divisors(n).slice(0, -1);
  const at = pairs.findIndex(([a, b]) => a === n || b === n);
  return (
    <DemoFrame>
      <Board>
        <Caption>Across: n. Up: the sum s(n) of its smaller divisors. The dashed line is where the two are equal.</Caption>
        <Stage
          height="clamp(320px, 60vw, 500px)"
          label={`A map of n against s(n). ${n} chosen, with s(n) = ${s}.`}
          cursor="grab"
          deps={[table, view, n, pairs]}
          onZoom={(f) => zoom(f)}
          onNudge={(r, u) => setView((v) => ({ ...v, x: clamp(v.x + r * v.span * 0.1, 0, LIMIT), y: clamp(v.y + u * v.span * 0.1, 0, LIMIT * 4) }))}
          onDrag={(p, first) => {
            const k = scale(p.w, p.h);
            if (first && table) {
              // The nearest dot to the finger, looking along the columns close by.
              const [x, y] = [view.x + (p.x - p.w / 2) / k, view.y - (p.y - p.h / 2) / k];
              let [best, d] = [n, 26 / k];
              for (let m = Math.max(2, Math.floor(x - d)); m <= Math.min(LIMIT, x + 26 / k); m++) { const e = Math.hypot(m - x, table[m] - y); if (e < d) [best, d] = [m, e]; }
              setN(best);
            } else setView((v) => ({ ...v, x: clamp(v.x - p.dx / k, 0, LIMIT), y: clamp(v.y + p.dy / k, 0, LIMIT * 4) }));
          }}
          draw={(ctx, w, h) => {
            const k = scale(w, h);
            const X = (v: number) => w / 2 + (v - view.x) * k;
            const Y = (v: number) => h / 2 - (v - view.y) * k;
            const [x0, x1, y0, y1] = [view.x - w / 2 / k, view.x + w / 2 / k, view.y - h / 2 / k, view.y + h / 2 / k];
            for (const t of niceTicks(Math.max(0, x0), x1, 5)) { segment(ctx, X(t), 0, X(t), h, INK.grid); if (t > 0 && X(t) < w - 34) text(ctx, tickText(t), X(t) + 3, h - 9, { size: 11, align: 'left', colour: INK.dim }); }
            for (const t of niceTicks(Math.max(0, y0), y1, 5)) { segment(ctx, 0, Y(t), w, Y(t), INK.grid); text(ctx, tickText(t), 4, Y(t) - 8, { size: 11, align: 'left', colour: INK.dim }); }
            segment(ctx, X(0), Y(0), X(LIMIT * 4), Y(LIMIT * 4), INK.axis, 1.5, [7, 5]);
            if (!table) return;
            const from = Math.max(2, Math.floor(x0));
            const to = Math.min(LIMIT, Math.ceil(x1));
            const r = clamp(k * 0.35, 0.8, 3.5);
            for (let m = from; m <= to; m++) {
              const v = table[m];
              if (v < y0 || v > y1) continue;
              ctx.fillStyle = v > m ? alpha(INK.other, 0.75) : v === 1 ? INK.third : alpha(INK.white, 0.55);
              ctx.fillRect(X(m) - r, Y(v) - r, 2 * r, 2 * r);
            }
            for (const [a, b] of pairs) {
              if (b < x0 || a > x1) continue;
              segment(ctx, X(a), Y(b), X(b), Y(a), alpha(INK.good, 0.8), 1.5);
              dot(ctx, X(a), Y(b), 4.5, INK.good, INK.background);
              dot(ctx, X(b), Y(a), 4.5, INK.good, INK.background);
            }
            for (const q of [6, 28, 496, 8128]) dot(ctx, X(q), Y(q), 5, INK.prime, INK.background);
            ctx.strokeStyle = INK.white;
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.arc(X(n), Y(s), 9, 0, 7);
            ctx.stroke();
          }}
        />
        <Key items={[[INK.other, 'abundant: s(n) above n'], [INK.white, 'deficient: below'], [INK.third, 'primes, along the bottom'], [INK.good, 'amicable pairs, joined'], [INK.prime, 'perfect, on the line']]} />
        <Readings>
          <Reading name="n">{count(n)}</Reading>
          <Reading name="s(n)">{count(s)}</Reading>
          <Reading name="s of that">{back === null ? 'beyond the map' : count(back)}</Reading>
          <Reading name="n is" colour={kind === 'amicable' ? INK.good : kind === 'perfect' ? INK.prime : kind === 'abundant' ? INK.other : INK.text}>{kind}</Reading>
        </Readings>
        <p className="font-mono text-xs [overflow-wrap:anywhere]" style={{ color: INK.dim }}>{parts.slice(0, 40).join(' + ')}{parts.length > 40 ? ' + …' : ''} = {count(s)}</p>
      </Board>
      <DemoControls>
        <div className="flex flex-wrap gap-2">
          <ActionButton primary disabled={!pairs.length} onClick={() => go(pairs[(at + 1) % pairs.length])}>Next amicable pair</ActionButton>
          <ZoomButtons onZoom={zoom} onReset={() => setView(HOME)} />
        </div>
        <LabeledSlider label="n" value={n} min={2} max={20000} displayValue={count(n)} onValueChange={show} />
        <DemoCallout tone={kind === 'amicable' ? 'emerald' : undefined}>
          {kind === 'amicable'
            ? `${count(n)} and ${count(s)} are amicable. The points (${count(n)}, ${count(s)}) and (${count(s)}, ${count(n)}) face each other across the dashed line.`
            : kind === 'perfect' ? `${count(n)} is perfect and lies on the line.`
              : `The smaller divisors of ${count(n)} add up to ${count(s)}, which is ${s > n ? 'more' : 'less'} than ${count(n)}. Two numbers are amicable when their points are mirror images in the dashed line.`}
        </DemoCallout>
        <DemoNote>{pairs.length ? `There are ${pairs.length} amicable pairs with both numbers below ${count(LIMIT)}, all found just now on this page.` : 'Adding up divisors…'} 220 and 284 were known in antiquity. 1184 and 1210 were overlooked by Fermat, Descartes and Euler; Nicolò Paganini found them in 1866, aged 16.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
