'use client';

import React, { useDeferredValue, useMemo, useRef, useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { Key, Legend } from '@/components/Mechanics/Rotation/shared';
import { classNumbers, expPiSqrt, MAX_CLASS_LIMIT } from '@/lib/diophantine/linear-forms';
import { sci } from '../Ineffective/format';
import { INK, disc, drawAxes, drawCurve, label, makePlot, niceTicks, useCanvas } from '../shared/canvas';

/**
 * The class number h(D) of every imaginary quadratic field with |D| up to a limit, counted live
 * as reduced binary quadratic forms. Nine discriminants have h = 1, the last being −163; proving
 * there is no tenth took Heegner, Baker and Stark.
 */

const HEEGNER_ODD = [19, 43, 67, 163] as const;

export function ClassNumberOne() {
  const [logLimit, setLogLimit] = useState(3);
  const [d, setD] = useState<number>(163);
  const limit = Math.round(10 ** logLimit);
  const deferred = useDeferredValue(limit);
  // Class numbers up to 50,000 take a few hundred milliseconds, so keep what has been computed and
  // only extend it when the slider goes further out.
  const cache = useRef<{ limit: number; list: [number, number][] }>({ limit: 2, list: [] });
  const list = useMemo(() => {
    const c = cache.current;
    if (deferred > c.limit) {
      c.list = c.list.concat(classNumbers(deferred, c.limit + 1));
      c.limit = deferred;
    }
    return c.list.filter(([D]) => -D <= deferred);
  }, [deferred]);
  const ones = list.filter(([, h]) => h === 1);
  const hMax = Math.max(...list.map(([, h]) => h), 2);
  const near = useMemo(() => expPiSqrt(d, 24), [d]);

  const ref = useCanvas(
    (ctx, width, height) => {
      const plot = makePlot(width, height, [0, deferred], [0, hMax * 1.08], { left: 44, right: 14, top: 14, bottom: 38 });
      drawAxes(ctx, plot, niceTicks(0, deferred, 4), niceTicks(0, hMax, 4), {
        xLabel: '|D|',
        fmtX: (v) => (v >= 1000 ? `${v / 1000}k` : String(v)),
      });
      const r = list.length > 5000 ? 1.1 : 1.8;
      for (const [D, h] of list) if (h > 1) disc(ctx, plot.x(-D), plot.y(h), r, INK.muted);
      const pts: [number, number][] = [];
      for (let k = 1; k <= 200; k++) {
        const x = (deferred * k) / 200;
        pts.push([x, Math.sqrt(x) / Math.PI]);
      }
      drawCurve(ctx, plot, pts, INK.bound, 1.5, [6, 4]);
      for (const [D] of ones) disc(ctx, plot.x(-D), plot.y(1), 4, INK.effective);
      const last = ones[ones.length - 1];
      if (last) label(ctx, `${last[0]}`, plot.x(-last[0]), plot.y(1) - 12, INK.effective, plot.x(-last[0]) > plot.left + plot.width - 30 ? 'right' : 'center');
    },
    [list, ones, hMax, deferred]
  );

  return (
    <DemoFrame>
      <div className="grid gap-4 p-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,240px)]">
        <canvas
          ref={ref}
          className="h-[280px] w-full rounded"
          role="img"
          aria-label="Class numbers of imaginary quadratic fields against the size of the discriminant, with the nine of class number one marked"
        />
        <div className="grid grid-cols-2 content-start gap-3">
          <DemoStat value={list.length.toLocaleString('en-US')} label={`fundamental discriminants down to −${deferred.toLocaleString('en-US')}`} />
          <DemoStat value={ones.length} label="with class number 1" tone="emerald" />
          <DemoStat value={ones.length ? ones[ones.length - 1][0] : '–'} label="the last of them" tone="emerald" />
          <DemoStat value={hMax} label="largest class number" />
        </div>
      </div>
      <DemoControls>
        <LabeledSlider
          label="|D| up to"
          min={1}
          max={Math.log10(MAX_CLASS_LIMIT)}
          step={0.01}
          value={logLimit}
          displayValue={limit.toLocaleString('en-US')}
          onValueChange={setLogLimit}
        />
        <Legend>
          <Key colour={INK.effective}>h(D) = 1</Key>
          <Key colour={INK.muted}>other fields</Key>
          <Key colour={INK.bound} dashed>
            √|D| / π, the typical size
          </Key>
        </Legend>
        <div className="space-y-2">
          <OptionGroup aria-label="Heegner number" value={d} onValueChange={setD} options={HEEGNER_ODD.map((v) => ({ value: v, label: `d = ${v}` }))} />
          <p className="break-all font-mono text-sm">
            e<sup>π√{d}</sup> = {near}
          </p>
        </div>
        <ClassCallout limit={deferred} ones={ones.length} last={ones.length ? ones[ones.length - 1][0] : null} d={d} near={near} />
        <DemoNote>
          h(D) is computed by counting reduced forms ax² + bxy + cy² with b² − 4ac = D, |b| ≤ a ≤ c and gcd(a, b, c) = 1, for every fundamental discriminant.
          e<sup>π√d</sup> is computed from π in BigInt fixed point, with 60 guard digits beyond those shown.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}

function ClassCallout({ limit, ones, last, d, near }: { limit: number; ones: number; last: number | null; d: number; near: string }) {
  const f = parseFloat(`0.${near.split('.')[1] ?? '0'}`);
  const gap = Math.min(f, 1 - f);
  if (limit < 163) {
    return (
      <DemoCallout>
        {ones} discriminants with class number 1 so far{last !== null ? `, down to ${last}` : ''}. Extend the range past 163.
      </DemoCallout>
    );
  }
  return (
    <DemoCallout tone="emerald">
      Up to |D| = {limit.toLocaleString('en-US')} there are exactly {ones} fields with class number 1, the last at {last}, while the typical class number climbs
      like √|D|. Heilbronn proved in 1934 that h(D) tends to infinity, and Siegel’s 1935 lower bound is ineffective, so neither could rule out a tenth field far out. Heegner (1952),
      Baker (1966) and Stark (1967) did. Each of them leaves a trace: e<sup>π√{d}</sup> is within {sci(gap, 2)} of an integer, closer
      the larger d is, because the field for −{d} has class number 1.
    </DemoCallout>
  );
}
