'use client';

import React, { useMemo, useState } from 'react';
import { Plane } from '@/components/ComplexAnalysis/shared/Plane';
import { abs, add, cx, exp, type Complex } from '@/lib/complex/arithmetic';
import { lindemann, PRETENDERS } from '@/lib/schanuel/lindemann';
import { polyText } from '@/lib/schanuel/sky';
import { Board, DemoCallout, DemoControls, DemoFrame, DemoNote, Key, LabeledSlider, OptionGroup, Panels, plural, small, Stat, whole, withMath } from '../shared/Kit';
import { INK } from '../shared/palette';

/** "10^43" or "88", never a false string of digits. */
const rough = (v: number) => (v < 1e6 ? whole(Math.ceil(v)) : small(v, 1));

/** Lindemann's proof for π, run on numbers that only pretend to be π. */
export function PretendPi() {
  const [id, setId] = useState('cube');
  const [part, setPart] = useState(64);
  const q = PRETENDERS.find((p) => p.id === id)!;
  const l = useMemo(() => lindemann(q), [q]);
  const chain = useMemo(() => {
    // In order of direction, so that a walk that closes traces the edge of a convex shape.
    const turn = (v: Complex) => { const t = Math.atan2(v.im, v.re); return t < -1e-9 ? t + 2 * Math.PI : t; };
    const list = l.sums.map((b) => exp(b)).sort((a, b) => turn(a) - turn(b));
    const path: Complex[] = [cx(0)];
    for (const v of list) path.push(add(path[path.length - 1], v));
    return path;
  }, [l]);
  const n = l.sums.length;
  const steps = Math.min(part, n);
  const spread = Math.max(...l.sums.map((b) => Math.max(Math.abs(b.re), Math.abs(b.im)))) * 1.18;
  const copies = new Map<string, { z: Complex; count: number }>();
  for (const b of l.sums) {
    const key = `${b.re.toFixed(5)},${b.im.toFixed(5)}`.replace(/-(0\.0+)(?=,|$)/g, '$1');
    const e = copies.get(key);
    if (e) e.count++;
    else copies.set(key, { z: b, count: 1 });
  }
  const [x0, x1] = [Math.min(...chain.map((p) => p.re)), Math.max(...chain.map((p) => p.re))];
  const [y0, y1] = [Math.min(...chain.map((p) => p.im)), Math.max(...chain.map((p) => p.im))];
  return (
    <DemoFrame>
      <Board>
        <Panels>
          <Plane
            view={{ re: 0, im: 0, half: spread }}
            label={`${l.thetas.length} partners and all ${n} sums of some of them`}
            caption={`First picture: the partners θ and all ${n} sums of them`}
            overlay={(pen) => {
              for (const { z, count } of copies.values()) pen.dot(z, INK.algebraic, 3 + 1.2 * Math.sqrt(count));
              l.thetas.forEach((z) => pen.ring(z, INK.input, 9));
              const zero = copies.get('0.00000,0.00000');
              if (zero) pen.text(cx(0), `× ${zero.count}`, INK.text, { dx: 9, dy: -9 });
            }}
          />
          <Plane
            view={{ re: (x0 + x1) / 2, im: (y0 + y1) / 2, half: 0.6 * Math.max(x1 - x0, y1 - y0) }}
            label={`The numbers e to the sum, laid end to end. After ${steps} of ${n} the walk is ${abs(chain[steps]).toFixed(5)} from the start.`}
            caption={<>Second picture: <i>e</i><sup>sum</sup> laid end to end, from 0</>}
            overlay={(pen) => {
              pen.line(chain.slice(0, steps + 1), INK.path, { width: 2.4 });
              pen.dot(cx(0), INK.good, 7);
              pen.dot(chain[steps], INK.free, 5);
            }}
          />
        </Panels>
        <Key items={[[INK.input, 'the partners'], [INK.algebraic, 'their sums'], [INK.path, 'the walk'], [INK.good, 'the start, 0']]} />
      </Board>
      <DemoControls>
        <OptionGroup aria-label="Pretend that π is" value={id} onValueChange={(v) => { setId(v); setPart(64); }} options={PRETENDERS.map((p) => ({ value: p.id, label: `π = ${p.label}?` }))} />
        <LabeledSlider label="Steps of the walk" value={steps} displayValue={`${steps} of ${n}`} min={0} max={n} onValueChange={setPart} />
        <div className="grid grid-cols-2 gap-3">
          <Stat value={withMath(small(abs(l.product), 2))} label="how far the walk ends from 0" />
          <Stat value={withMath(rough(l.crossing))} label="primes beyond this one finish the proof" />
        </div>
        <DemoCallout>
          If π were {withMath(q.label)}, then π<i>i</i> would be a root of {withMath(polyText(q.poly))}, and its {plural(l.thetas.length, 'partner')} θ would include it. Because <i>e</i><sup>π<i>i</i></sup> = −1, the product of all the 1 + <i>e</i><sup>θ</sup> would be 0. Multiplied out, that product is the walk: {n} terms <i>e</i><sup>sum</sup>. {l.zeros} of the sums are 0 and give {l.zeros} ones, so the walk would say that {l.zeros} plus {n - l.zeros} exponentials is 0. Hermite’s squeeze shows that this is impossible. {steps === n ? <>Here the walk misses 0 by {withMath(small(abs(l.product), 2))}, because {withMath(q.label)} is not π.</> : ''}
        </DemoCallout>
        <DemoNote>For a true π the walk would have to close exactly. The squeeze needs a prime, and the one it needs here can be enormous. The proof only has to know that such a prime exists.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
