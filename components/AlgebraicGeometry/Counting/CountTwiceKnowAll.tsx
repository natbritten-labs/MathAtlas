'use client';

import React, { useMemo, useState } from 'react';
import { ActionButton, DemoControls, DemoFrame, DemoStat, OptionGroup } from '@/components/shared/DemoControls';
import { countOver, field, goodPrime, weil } from '@/lib/algebraic-geometry/counting';
import { abs } from '@/lib/complex/arithmetic';
import { DemoCallout, INK, Key, label, Legend, plural } from '../shared/kit';
import { mark, Plane } from '../shared/Plane';

const CURVES = [
  { id: 'cubic', name: 'y² = x³ − x + 1', h: [1, -1, 0, 1] },
  { id: 'five', name: 'y² = x⁵ + x + 1', h: [1, 1, 0, 0, 0, 1] },
  { id: 'fermat', name: 'y² = x⁵ + 1', h: [1, 0, 0, 0, 0, 1] },
  { id: 'seven', name: 'y² = x⁷ − x + 1', h: [1, -1, 0, 0, 0, 0, 0, 1] },
] as const;
type Id = (typeof CURVES)[number]['id'];
const PRIMES = [3, 5, 7, 11, 13];
/** Above this many elements a field is not counted by hand. */
const CAP = 20000;
const say = (n: number) => (Number.isSafeInteger(n) ? n.toLocaleString('en-US') : n.toExponential(6));

export function CountTwiceKnowAll() {
  const [id, setId] = useState<Id>('five');
  const [p, setP] = useState(5);
  const [checked, setChecked] = useState<Record<string, number>>({});
  const C = CURVES.find((c) => c.id === id)!;
  const good = goodPrime(C.h, p);
  const genus = Math.floor((C.h.length - 2) / 2);
  const w = useMemo(() => (good ? weil(Array.from({ length: genus }, (_, i) => countOver(C.h, field(p, i + 1))), p) : null), [good, genus, C, p]);
  const rows = 7;
  const key = (k: number) => `${id}/${p}/${k}`;
  const next = w ? Array.from({ length: rows }, (_, i) => i + 1).find((k) => k > genus && p ** k <= CAP && checked[key(k)] === undefined) : undefined;
  const r = Math.sqrt(p);
  return (
    <DemoFrame>
      <div className="grid sm:grid-cols-2">
        <Plane
          window={{ cx: 0, cy: 0, span: r * 1.35 }}
          className="aspect-square"
          label={w ? `${2 * genus} complex numbers on a circle of radius √${p}` : 'No numbers at this prime'}
          deps={[w, r]}
          draw={(ctx, f) => {
            ctx.beginPath();
            ctx.arc(f.x(0), f.y(0), r * f.unit, 0, 7);
            ctx.strokeStyle = INK.other;
            ctx.lineWidth = 2;
            ctx.stroke();
            label(ctx, `radius √${p}`, f.x(0), f.y(r) - 13, INK.other, 'center', '12px ui-sans-serif, system-ui, sans-serif');
            w?.roots.forEach((z) => {
              ctx.beginPath();
              ctx.moveTo(f.x(0), f.y(0));
              ctx.lineTo(f.x(z.re), f.y(z.im));
              ctx.strokeStyle = INK.guide;
              ctx.lineWidth = 1.2;
              ctx.stroke();
              mark(ctx, f.x(z.re), f.y(z.im), 'disc', INK.found, 7);
            });
          }}
        />
        <div className="border-t p-4 sm:border-l sm:border-t-0">
          <table className="w-full text-xs tabular-nums">
            <caption className="mb-2 text-left text-muted-foreground">Points over larger and larger fields</caption>
            <thead className="text-muted-foreground">
              <tr><th className="py-1 text-left font-medium">Field size</th><th className="py-1 text-right font-medium">Points</th><th className="py-1 pl-3 text-left font-medium">How we know</th></tr>
            </thead>
            <tbody>
              {w && Array.from({ length: rows }, (_, i) => i + 1).map((k) => {
                const seen = checked[key(k)];
                return (
                  <tr key={k} className="border-t">
                    <td className="py-1.5 font-mono">{say(p ** k)}</td>
                    <td className="py-1.5 text-right font-mono">{say(w.predict(k))}</td>
                    <td className="py-1.5 pl-3">{k <= genus ? <strong>counted</strong> : seen === undefined ? 'predicted' : seen === w.predict(k) ? <span className="text-emerald-600 dark:text-emerald-400">predicted, then counted ✓</span> : <span className="text-rose-600 dark:text-rose-400">counted {say(seen)}</span>}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
      <DemoControls>
        <OptionGroup aria-label="Curve" options={CURVES.map((c) => ({ value: c.id, label: c.name }))} value={id} onValueChange={setId} />
        <OptionGroup aria-label="Prime p" options={PRIMES.map((v) => ({ value: v, label: `p = ${v}` }))} value={p} onValueChange={setP} />
        <ActionButton primary disabled={!next} onClick={() => next && setChecked((s) => ({ ...s, [key(next)]: countOver(C.h, field(p, next)) }))}>
          {next ? `Count the field with ${say(p ** next)} elements` : 'No larger field to count here'}
        </ActionButton>
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={genus} label="genus: holes in the complex curve" />
          <DemoStat value={2 * genus} label="numbers α on the circle" />
          <DemoStat value={w ? Math.max(...w.roots.map(abs)).toFixed(4) : '—'} label="largest size of an α" />
        </div>
        <Legend>
          <Key colour={INK.found} dot>the numbers α</Key>
          <Key colour={INK.other}>the circle of radius √p</Key>
        </Legend>
        <DemoCallout>
          {!w ? (
            <p><strong>A bad clock for this curve.</strong> Modulo {p} the polynomial in x has a repeated root, so the curve is singular there and the theorem does not apply. Choose another prime.</p>
          ) : (
            <p>
              <strong>{plural(genus, 'count')} {genus === 1 ? 'decides' : 'decide'} all the others.</strong> A curve of genus {genus} has {2 * genus} hidden numbers α, all of size exactly √{p}. The number of points over the field with p<sup>k</sup> elements is p<sup>k</sup> + 1 minus the sum of the α<sup>k</sup>. The table finds them from the {genus === 1 ? 'first count' : `first ${genus} counts`} and predicts the rest. Press the button to test a prediction point by point.
            </p>
          )}
        </DemoCallout>
      </DemoControls>
    </DemoFrame>
  );
}
