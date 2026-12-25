'use client';

import React, { useMemo, useState } from 'react';
import { DemoControls, DemoFrame, DemoStat, ToggleButton } from '@/components/shared/DemoControls';
import { compileInterval } from '@/lib/real-analysis/interval';
import { readCondition, upperEdge } from '@/lib/real-analysis/line';
import { exact, fractionsBetween, textQ, toNumber } from '@/lib/real-analysis/rational';
import { INK, Key, Legend, SMALL, Stage, TypeBox, DemoCallout, box, disc, line, makeFrame, plain, ring, ticks } from '../shared/kit';

const EXAMPLES = ['x^2 < 2', 'x^3 + x < 1', '3x < 1', 'x^2 < -1', 'x^2 < 3x', 'e^x < 5'];
const RANGE = 6;

/** Any set of fractions with a ceiling cuts the fractions in two. Is there a number at the cut? */
export function DedekindCutsDemo() {
  const [source, setSource] = useState('x^2 < 2');
  const [reals, setReals] = useState(false);
  const { edge, holds } = useMemo(() => {
    const expr = readCondition(source).expr!;
    const f = compileInterval(expr);
    return {
      edge: upperEdge(expr, -RANGE, RANGE),
      holds: (x: number) => {
        const v = f.at(x);
        return !!v && v.hi < 0;
      },
    };
  }, [source]);
  const sup = edge.kind === 'edge' ? (edge.at ? toNumber(edge.at) : (edge.lo + edge.hi) / 2) : null;
  const [centre, half] = sup === null ? [0, 3] : [sup, 1.6];
  const dots = useMemo(() => fractionsBetween(exact(centre - half), exact(centre + half), BigInt(24)).list.map((x) => ({ x: toNumber(x), q: Number(x.d) })), [centre, half]);

  return (
    <DemoFrame>
      <Stage
        height={330}
        label={`The fractions with ${source}, and the cut they make`}
        frame={(w, h) => makeFrame(w, h, [centre - half, centre + half], [0, 1], { left: 14, right: 14, top: 12, bottom: 30 })}
        deps={[dots, edge, reals, source]}
        draw={(ctx, f) => {
          const ground = f.y(0.1);
          if (sup !== null) {
            const cut = f.x(sup);
            box(ctx, f.left, f.top, cut - f.left, ground - f.top, 'rgba(52, 211, 153, 0.07)');
            box(ctx, cut, f.top, f.left + f.width - cut, ground - f.top, 'rgba(56, 189, 248, 0.07)');
          }
          for (const t of ticks(f.x0, f.x1, 6)) {
            line(ctx, f.x(t), ground, f.x(t), ground + 6, INK.axis);
            ctx.font = SMALL;
            ctx.fillStyle = INK.dim;
            ctx.textAlign = 'center';
            ctx.fillText(plain(t), f.x(t), f.h - 10);
          }
          // each fraction hangs at a height given by its denominator, so that none hides another
          for (const d of dots) {
            const y = f.y(0.1 + 0.86 / Math.sqrt(d.q));
            const below = sup === null ? edge.kind === 'unbounded' : d.x < sup - 1e-12;
            const at = edge.kind === 'edge' && !!edge.at && Math.abs(d.x - sup!) < 1e-12;
            const inside = holds(d.x);
            const colour = at ? INK.point : below ? INK.curve : INK.other;
            line(ctx, f.x(d.x), ground, f.x(d.x), y, below ? 'rgba(52, 211, 153, 0.18)' : 'rgba(56, 189, 248, 0.16)');
            if (inside || at) disc(ctx, f.x(d.x), y, at ? 7 : 4, colour);
            else ring(ctx, f.x(d.x), y, 3, colour);
          }
          line(ctx, f.left, ground, f.left + f.width, ground, INK.axis, 1.5, reals ? [] : [2, 3]);
          if (sup !== null) {
            const x = f.x(sup);
            ctx.save();
            ctx.shadowColor = edge.kind === 'edge' && edge.at ? INK.point : INK.fail;
            ctx.shadowBlur = 12;
            line(ctx, x, f.top, x, ground + 4, reals || (edge.kind === 'edge' && edge.at) ? INK.point : INK.fail, 2);
            ctx.restore();
            if (reals || (edge.kind === 'edge' && edge.at)) disc(ctx, x, ground, 7, INK.point);
            else ring(ctx, x, ground, 7);
          }
        }}
      />
      <DemoControls>
        <Legend>
          <Key colour={INK.curve} dot>filled: in your set</Key>
          <Key colour={INK.curve}>the lower side: something in the set is larger</Key>
          <Key colour={INK.other}>the upper side: nothing in the set is larger</Key>
        </Legend>
        <TypeBox label="All fractions x with" aria-label="condition that defines a set of fractions" value={source} check={(s) => readCondition(s).error} onChange={setSource} presets={EXAMPLES} />
        <ToggleButton pressed={reals} onPressedChange={setReals}>Fill the holes with real numbers</ToggleButton>
        <DemoStat
          value={edge.kind === 'edge' ? (edge.at ? textQ(edge.at) : `${((edge.lo + edge.hi) / 2).toFixed(9)}…`) : edge.kind === 'empty' ? 'no such fractions' : edge.kind === 'unbounded' ? `still going at ${RANGE}` : 'could not tell'}
          label="where the cut falls, looking from −6 to 6"
          tone={edge.kind === 'edge' ? 'amber' : undefined}
        />
        <DemoCallout>
          {edge.kind === 'empty'
            ? 'No fraction between −6 and 6 satisfies this, so there is nothing on the lower side and no cut.'
            : edge.kind === 'unbounded'
              ? 'The set reaches the end of the stretch being looked at, so no ceiling was found here.'
              : edge.kind === 'undecided'
                ? 'The condition gets too close to equality for the bounds used here to place the cut.'
                : edge.jump
                  ? 'The formula jumps at the cut, so which side the cut itself belongs to is left open here.'
                : edge.at
                  ? `The cut falls on the fraction ${textQ(edge.at)}, which is the smallest member of the upper side. The fractions already have a number there.`
                  : reals
                    ? 'The upper side of the fractions has no smallest member. Dedekind’s idea was to let the cut itself be the number. With those added, every set with a ceiling has a lowest ceiling.'
                    : 'No small fraction lies on the cut. If it is irrational, the lower side has no largest member and the upper side no smallest: a cut that touches nothing.'}
        </DemoCallout>
      </DemoControls>
    </DemoFrame>
  );
}
