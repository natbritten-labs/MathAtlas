'use client';

import React, { useState } from 'react';
import { add, cx, formatComplex, neg, ZERO, type Complex } from '@/lib/complex/arithmetic';
import { formula } from '@/lib/complex/formula';
import { fromRoots } from '@/lib/complex/polynomial';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, Legend, OptionGroup, PortraitKey, tidyZero } from '../shared/kit';
import { INK } from '../shared/palette';
import { Plane } from '../shared/Plane';

/** A polynomial, or a fraction, given by its zeros and poles, all of which the reader drags. */

const VIEW = { re: 0, im: 0, half: 2.6 };
const POLY = formula('(z-a)*(z-b)*(z-c)*(z-d)', ['a', 'b', 'c', 'd']);
const FRACTION = formula('(z-a)*(z-b)/((z-c)*(z-d))', ['a', 'b', 'c', 'd']);
const START = [cx(-1.4, 0.6), cx(-0.4, -1.2), cx(0.6, 1.1), cx(1.5, -0.4)];
const NAMES = ['a', 'b', 'c', 'd'];

export function DragTheRoots() {
  const [kind, setKind] = useState<'polynomial' | 'fraction'>('polynomial');
  const [p, setP] = useState<Complex[]>(START);
  const [contours, setContours] = useState(false);
  const isPole = (k: number) => kind === 'fraction' && k > 1;
  const gap = (i: number, j: number) => Math.hypot(p[i].re - p[j].re, p[i].im - p[j].im);
  const pairs = [[0, 1], [0, 2], [0, 3], [1, 2], [1, 3], [2, 3]].filter(([i, j]) => gap(i, j) < 0.12);
  const cancelled = pairs.find(([i, j]) => isPole(i) !== isPole(j));
  const coefficients = kind === 'polynomial' ? fromRoots(p) : null;
  const sum = p.reduce(add, ZERO);
  const conjugate = kind === 'polynomial' && coefficients!.every((c) => Math.abs(c.im) < 0.02);

  let message: string;
  if (cancelled) message = 'A zero sits on a pole, and the two have cancelled. The colours no longer meet there: from outside you cannot tell that anything happened.';
  else if (pairs.length > 1) message = 'Three or more have run together. Count how often each colour meets the point: that number is the order.';
  else if (pairs.length) message = `Two ${isPole(pairs[0][0]) ? 'poles' : 'zeros'} have merged into one of order 2, and every colour now meets it twice. Pull them apart a little and look from far off: the edge of the picture barely changes.`;
  else if (kind === 'fraction') message = 'As many poles as zeros, so far away the two kinds undo one another and f(z) settles towards 1. The edge of the picture is nearly one colour.';
  else if (conjugate) message = 'These zeros come in mirror pairs, so every coefficient is real, and the picture has a mirror line along the real axis.';
  else message = 'Four zeros, so on a wide enough loop every colour passes four times, wherever you put them. Far out a polynomial of degree 4 looks like z⁴.';

  return (
    <DemoFrame>
      <div className="mx-auto max-w-xl p-3 sm:p-4">
        <Plane
          view={VIEW}
          paint={kind === 'polynomial' ? POLY : FRACTION}
          params={p}
          contours={contours}
          label={`Phase portrait of a ${kind} with movable zeros${kind === 'fraction' ? ' and poles' : ''}`}
          handles={p.map((z, k) => ({
            id: NAMES[k],
            label: `${isPole(k) ? 'Pole' : 'Zero'} ${NAMES[k]}`,
            z,
            tag: NAMES[k],
            colour: isPole(k) ? INK.white : INK.background,
            onMove: (to) => setP((all) => all.map((v, j) => (j === k ? to : v))),
          }))}
        />
      </div>
      <DemoControls>
        <OptionGroup aria-label="Function" options={[{ value: 'polynomial', label: '(z − a)(z − b)(z − c)(z − d)' }, { value: 'fraction', label: '(z − a)(z − b)/((z − c)(z − d))' }]} value={kind} onValueChange={setKind} className="flex-wrap" />
        <PortraitKey contours={contours} onContours={setContours} />
        <Legend items={kind === 'fraction' ? [['#475569', 'zeros a and b, dark'], [INK.white, 'poles c and d, white']] : [['#475569', 'the four zeros']]} />
        <DemoCallout>{message}</DemoCallout>
        {coefficients && (
          <p className="break-words font-mono text-xs leading-relaxed text-muted-foreground">
            Multiplied out: z⁴ {[3, 2, 1, 0].map((n) => `+ (${formatComplex(tidyZero(coefficients[n], 1e-6))})${n ? `z${['', '', '²', '³'][n]}` : ''}`).join(' ')}
          </p>
        )}
        <div className="flex flex-wrap gap-2">
          <ActionButton onClick={() => setP([cx(1), cx(0, 1), cx(-1), cx(0, -1)])}>{kind === 'polynomial' ? 'z⁴ − 1' : 'zeros 1, i; poles −1, −i'}</ActionButton>
          <ActionButton onClick={() => setP([ZERO, ZERO, cx(1.2, 0.8), cx(-1.2, 0.8)])}>two at 0</ActionButton>
          <ActionButton onClick={() => setP(START)}>start again</ActionButton>
        </div>
        {coefficients && <DemoNote>The coefficient of z³ is minus the sum of the zeros, {formatComplex(tidyZero(neg(sum), 1e-6))}. Every coefficient is some symmetric combination of all four, which is why finding zeros from coefficients is hard and the reverse is easy.</DemoNote>}
      </DemoControls>
    </DemoFrame>
  );
}
