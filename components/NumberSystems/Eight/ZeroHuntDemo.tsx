'use client';

import { useMemo, useState } from 'react';
import { ActionButton, DemoControls, DemoFrame, DemoNote, ToggleButton } from '@/components/shared/DemoControls';
import { multiply, normSquared, pairVec, unit, unitProduct, vecText, zeroPairs, type Pair } from '@/lib/number-systems/hypercomplex';
import { Callout, disc, fade, INK, Key, label, Legend, line, Row, Rows, SMALL, Stage, stamp } from '../shared/kit';

const same = (p: Pair, q: Pair) => p.a === q.a && p.b === q.b && p.sign === q.sign;
const sorted = (a: number, b: number, sign: 1 | -1): Pair => (a < b ? { a, b, sign } : { a: b, b: a, sign });
const name = (p: Pair) => vecText(pairVec(16, p));
export function ZeroHuntDemo() {
  const [x, setX] = useState<Pair>({ a: 1, b: 10, sign: 1 });
  const [y, setY] = useState<Pair>({ a: 5, b: 12, sign: 1 });
  const [turn, setTurn] = useState<'x' | 'y'>('y');
  const [half, setHalf] = useState<number | null>(null);
  const [hint, setHint] = useState(false);
  const [found, setFound] = useState<string[]>([]);
  const zeros = useMemo(() => zeroPairs(16), []);
  const partners = useMemo(() => zeros.filter(([p]) => same(p, x)).map(([, q]) => q), [zeros, x]);
  const product = multiply(pairVec(16, x), pairVec(16, y));
  const n2 = normSquared(product);
  const terms = [[x.a, y.a, 1], [x.a, y.b, y.sign], [x.b, y.a, x.sign], [x.b, y.b, x.sign * y.sign]].map(([i, j, s]) => ({ i, j, r: unitProduct(16, { index: i, sign: 1 }, { index: j, sign: s as 1 | -1 }) }));
  const hit = n2 === 0;
  const key = `${name(x)}|${name(y)}`;
  if (hit && !found.includes(key)) setFound([...found, key]);
  const tap = (k: number) => {
    if (half === null) return setHalf(k);
    if (half === k) return setHalf(null);
    if (turn === 'x') setX(sorted(half, k, x.sign)); else setY(sorted(half, k, y.sign));
    setHalf(null);
  };
  const place = (k: number, w: number, h: number): [number, number] => { const t = (2 * Math.PI * (k - 1)) / 15 - Math.PI / 2; const r = Math.min(w, h) / 2 - 26; return [w / 2 + r * Math.cos(t), h / 2 + r * Math.sin(t)]; };
  const show = () => { const k = (found.length * 53 + 7) % zeros.length; setX(zeros[k][0]); setY(zeros[k][1]); };
  return (
    <DemoFrame>
      <Stage
        height={(w) => Math.min(400, w)}
        label={`Fifteen imaginary units on a ring. The first number is ${name(x)}, the second ${name(y)}. The size of the product is the square root of ${n2}.`}
        draw={(ctx, w, h) => {
          if (hint) for (const p of partners) line(ctx, ...place(p.a, w, h), ...place(p.b, w, h), fade(INK.good, 0.45), 9);
          for (const [p, c] of [[x, INK.one], [y, INK.two]] as const) {
            line(ctx, ...place(p.a, w, h), ...place(p.b, w, h), c, 4, p.sign < 0 ? [8, 6] : []);
          }
          for (let k = 1; k <= 15; k++) {
            const [px, py] = place(k, w, h);
            const [inX, inY] = [k === x.a || k === x.b, k === y.a || k === y.b];
            disc(ctx, px, py, 16, half === k ? INK.exact : INK.background);
            disc(ctx, px, py, 14, inX ? INK.one : inY ? INK.two : '#334155');
            if (inX && inY) { ctx.beginPath(); ctx.arc(px, py, 14, 0, Math.PI); ctx.fillStyle = INK.two; ctx.fill(); }
            stamp(ctx, String(k), px, py + 1, inX || inY ? '#0a0a1a' : INK.exact);
          }
          ctx.fillStyle = 'rgba(10, 10, 26, 0.82)';
          ctx.fillRect(w / 2 - 84, h / 2 - 24, 168, 50);
          label(ctx, hit ? 'product: 0' : `product: size √${n2}`, w / 2, h / 2 - 8, hit ? INK.bad : INK.exact, 'center', '600 18px ui-sans-serif, system-ui, sans-serif');
          label(ctx, hit ? 'and neither factor is 0' : 'each factor has size √2', w / 2, h / 2 + 14, INK.dim, 'center', SMALL);
        }}
        overlay={(w, h) => Array.from({ length: 15 }, (_, i) => i + 1).map((k) => { const [px, py] = place(k, w, h); return <button key={k} type="button" aria-label={`Unit ${k}`} aria-pressed={half === k} onClick={() => tap(k)} className="absolute h-10 w-10 -translate-x-1/2 -translate-y-1/2 rounded-full outline-none focus-visible:ring-2 focus-visible:ring-white" style={{ left: px, top: py }} />; })}
      />
      <Legend>
        <Key colour={INK.one}>x, a sum of two units (dashed: a difference)</Key>
        <Key colour={INK.two}>y, the same</Key>
        {hint ? <Key colour={INK.good}>partners that give 0, with one sign or the other</Key> : null}
      </Legend>
      <DemoControls>
        <div className="flex flex-wrap gap-2">
          <ToggleButton pressed={turn === 'x'} onPressedChange={() => { setTurn('x'); setHalf(null); }}>Change x</ToggleButton>
          <ToggleButton pressed={turn === 'y'} onPressedChange={() => { setTurn('y'); setHalf(null); }}>Change y</ToggleButton>
          <ActionButton onClick={() => (turn === 'x' ? setX({ ...x, sign: x.sign === 1 ? -1 : 1 }) : setY({ ...y, sign: y.sign === 1 ? -1 : 1 }))}>Flip its sign</ActionButton>
          <ToggleButton pressed={hint} onPressedChange={setHint}>Show partners of x</ToggleButton>
          <ActionButton onClick={show}>Give me one</ActionButton>
        </div>
        <Rows>
          <Row name="x times y"><>({name(x)})({name(y)})</></Row>
          <Row name="its four terms"><>{terms.map((t, i) => <span key={i}>{i ? (t.r.sign < 0 ? ' − ' : ' + ') : t.r.sign < 0 ? '−' : ''}{t.r.index ? <>e<sub>{t.r.index}</sub></> : '1'}</span>)}</></Row>
          <Row name="the answer" tone={hit ? 'bad' : undefined}>{vecText(product)}</Row>
        </Rows>
        <Callout tone={hit ? 'rose' : undefined}>
          {half !== null ? `Now tap a second unit to go with e_${half}.`
            : hit ? <><strong>Nothing left.</strong> The four terms cancel two by two. If you know that xy = 0, you cannot tell what y was, so there is no dividing by x. You have found {found.length} of the {zeros.length} such products of two sums.</>
              : n2 === 4 && new Set(terms.map((t) => t.r.index)).size < 4 ? 'Two of the four terms cancel and the other two add up, so the size is 2 all the same. Factors made from the same two units give no trouble.'
              : n2 === 4 ? `The four terms are four different units, so nothing cancels, and the size is √4 = 2 = √2 × √2, just as it would be in the octonions. Tap two units to choose a new ${turn}. You want products that land on the same unit.`
                : `The terms land on the same units, but with signs that add up. The size is √${n2}, not 2, so sizes no longer multiply here. Try the other sign.`}
        </Callout>
        <DemoNote>{partners.length ? `This x has ${partners.length} partners among the sums and differences of two units.` : `This x has no partner among the sums and differences of two units. ${x.b === 8 || x.a === 8 || x.b - x.a === 8 ? 'Unit 8, and pairs that lie 8 apart, never have one.' : x.b < 8 ? 'Units 1 to 7 are octonions, and division works among those.' : x.a > 8 ? 'One of the two units has to come from 1 to 7.' : ''}`} Unit {'n'} on the ring is e<sub>n</sub>; {vecText(unit(16, 8))} is the unit that the last doubling brought in.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
