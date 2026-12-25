'use client';

import React, { useMemo, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, OptionGroup } from '@/components/shared/DemoControls';
import { divG, factorG, gcdG, mulG, normG, showG, tidy, type G } from '@/lib/number-theory/gaussian';
import { Board, Caption, Key, Reading, Readings, Stage, clamp, dot, segment, text } from '../shared/Kit';
import { INK, alpha } from '../shared/palette';

const SPAN = 13;
const brackets = (z: G) => (z[0] && z[1] ? `(${showG(z)})` : showG(z));

/** The multiples of b form a tilted grid; the nearest one to a gives quotient and remainder. */
export function DivideOnTheGrid() {
  const [a, setA] = useState<G>([11, 7]);
  const [b, setB] = useState<G>([3, 2]);
  const [held, setHeld] = useState<'a' | 'b'>('a');
  const { q, r } = divG(a, b);
  const near = mulG(b, q);
  const nb = normG(b);
  const chain = useMemo(() => {
    const out: { a: G; b: G; q: G; r: G }[] = [];
    let [x, y] = [a, b];
    while (normG(y)) { const d = divG(x, y); out.push({ a: x, b: y, ...d }); [x, y] = [y, d.r]; }
    return out;
  }, [a, b]);
  const g = tidy(gcdG(a, b));
  const place = (which: 'a' | 'b', x: number, y: number) => {
    const z: G = [clamp(Math.round(x), -12, 12) || 0, clamp(Math.round(y), -12, 12) || 0];
    if (which === 'a') setA(z);
    else if (normG(z)) setB(z);
  };
  const next = () => { if (normG(r)) { setA(b); setB(r); } };
  return (
    <DemoFrame>
      <Board>
        <Caption>Drag a or b. The tilted grid holds every multiple of b, and the arrow is the remainder.</Caption>
        <Stage
          height="clamp(310px, 60vw, 480px)"
          label={`${showG(a)} divided by ${showG(b)} is ${showG(q)} with remainder ${showG(r)}.`}
          deps={[a, b, held]}
          onDrag={(p, first) => {
            const s = Math.min(p.w, p.h) / 2 / SPAN;
            const [x, y] = [(p.x - p.w / 2) / s, (p.h / 2 - p.y) / s];
            const which = first ? (Math.hypot(b[0] - x, b[1] - y) < Math.min(2.2, Math.hypot(a[0] - x, a[1] - y)) ? 'b' : 'a') : held;
            if (first) setHeld(which);
            place(which, x, y);
          }}
          onNudge={(dx, dy) => { const z = held === 'a' ? a : b; place(held, z[0] + dx, z[1] + dy); }}
          draw={(ctx, w, h) => {
            const s = Math.min(w, h) / 2 / SPAN;
            const X = (z: G) => [w / 2 + z[0] * s, h / 2 - z[1] * s] as const;
            const [wide, tall] = [Math.ceil(w / 2 / s), Math.ceil(h / 2 / s)];
            const reach = Math.ceil((wide + tall) / Math.sqrt(nb)) + 1;
            const lines = alpha(INK.other, 0.3);
            for (let k = -reach; k <= reach; k++) {
              segment(ctx, ...X(mulG(b, [k, -reach])), ...X(mulG(b, [k, reach])), lines, 1);
              segment(ctx, ...X(mulG(b, [-reach, k])), ...X(mulG(b, [reach, k])), lines, 1);
            }
            for (let x = -wide; x <= wide; x++) for (let y = -tall; y <= tall; y++) dot(ctx, ...X([x, y]), 1.6, INK.axis);
            for (let u = -reach; u <= reach; u++) for (let v = -reach; v <= reach; v++) dot(ctx, ...X(mulG(b, [u, v])), 3.6, INK.other);
            segment(ctx, 0, h / 2, w, h / 2, INK.faint);
            segment(ctx, w / 2, 0, w / 2, h, INK.faint);
            ctx.beginPath();
            ctx.arc(...X(near), Math.sqrt(nb) * s, 0, 7);
            ctx.fillStyle = alpha(INK.good, 0.1);
            ctx.fill();
            ctx.strokeStyle = alpha(INK.good, 0.6);
            ctx.lineWidth = 1.2;
            ctx.stroke();
            segment(ctx, ...X(near), ...X(a), INK.third, 3.5);
            dot(ctx, ...X(near), 6, INK.good, INK.background);
            for (const [z, name, colour] of [[b, 'b', INK.other], [a, 'a', INK.prime]] as const) {
              dot(ctx, ...X(z), 10, colour, held === name ? INK.white : INK.background);
              text(ctx, name, ...X(z), { size: 13, colour: INK.background });
            }
          }}
        />
        <Key items={[[INK.other, 'multiples of b'], [INK.good, 'the nearest multiple, with a disc as wide as b is long'], [INK.third, 'the remainder']]} />
        <Readings>
          <Reading name="a" colour={INK.prime}>{showG(a)}</Reading>
          <Reading name="b" colour={INK.other}>{showG(b)}</Reading>
          <Reading name="Quotient" colour={INK.good}>{showG(q)}</Reading>
          <Reading name={`Remainder, norm ${normG(r)}`} colour={INK.third}>{showG(r)}</Reading>
        </Readings>
        <div className="overflow-x-auto rounded-lg p-3 font-mono text-xs leading-relaxed" style={{ background: INK.panel }}>
          {chain.map((c, i) => <div key={i} className="whitespace-nowrap">{showG(c.a)} = {brackets(c.q)}{brackets(c.b)}{normG(c.r) ? <> + <span style={{ color: INK.third }}>{brackets(c.r)}</span></> : ' exactly'}</div>)}
          <div style={{ color: INK.good }}>greatest common divisor: {showG(g)}</div>
        </div>
      </Board>
      <DemoControls>
        <OptionGroup aria-label="Which number the arrow keys move" value={held} options={[{ value: 'a', label: 'Move a' }, { value: 'b', label: 'Move b' }]} onValueChange={setHeld} />
        <div className="flex flex-wrap gap-2">
          <ActionButton primary onClick={next} disabled={!normG(r)}>Divide again: b by the remainder</ActionButton>
          <ActionButton onClick={() => { setA([11, 7]); setB([3, 2]); }}>Start again</ActionButton>
        </div>
        <DemoCallout tone={normG(r) ? undefined : 'emerald'}>
          {normG(r)
            ? `The remainder has norm ${normG(r)}, and b has norm ${nb}. Inside a square of the tilted grid no point is further from a corner than 1 ⁄ √2 of the side, so the remainder’s norm is never more than half of b’s.`
            : `${showG(b)} divides ${showG(a)} exactly.`}
          {normG(a) > 1 && ` In primes, ${showG(a)} = ${factorText(a)}.`}
        </DemoCallout>
        <DemoNote>The norm of x + yi is x² + y², the square of its distance from 0. It plays the part that size plays for whole numbers.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}

function factorText(z: G): string {
  const { unit, primes } = factorG(z);
  const front = unit[0] === 1 && !unit[1] ? '' : unit[0] === -1 && !unit[1] ? '−' : `${showG(unit)} · `;
  return primes.length === 1 && !front ? 'itself, a prime' : front + primes.map(brackets).join('');
}
