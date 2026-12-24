'use client';

import React, { useMemo, useState } from 'react';
import { DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider } from '@/components/shared/DemoControls';
import { drawRadius, energy, meanRadius, radial, shellName } from '@/lib/quantum-mechanics/hydrogen';
import { BOHR, COULOMB, H2M } from '@/lib/quantum-mechanics/units';
import { CanvasBox, DemoCallout, INK, Key, Legend, clamp, drawArea, drawAxes, drawCurve, fmt, line, makePlot, tick, ticks, useCanvas } from '../shared/kit';

/** The pull of the nucleus, the push of angular momentum, and where the electron is found between. */

export function LevelsDemo() {
  const [n, setN] = useState(3);
  const [l, setL] = useState(0);
  const E = energy(n);
  const reach = drawRadius(n) * BOHR * 0.95;
  const V = (r: number) => -COULOMB / r + (H2M * l * (l + 1)) / (r * r);
  const pts = useMemo(
    () =>
      Array.from({ length: 500 }, (_, i): [number, number] => {
        const r = ((i + 0.5) / 500) * reach;
        return [r, (radial(n, l, r / BOHR) ** 2 * (r / BOHR) ** 2) / BOHR];
      }),
    [n, l, reach],
  );
  const peak = Math.max(...pts.map((p) => p[1]));
  const likeliest = pts.find((p) => p[1] === peak)![0];
  // Chance within one Bohr radius: how much of this state is near the nucleus.
  const inner = useMemo(() => {
    let s = 0;
    for (let i = 0; i < 400; i++) {
      const r = (i + 0.5) / 400;
      s += (radial(n, l, r) * r) ** 2 / 400;
    }
    return s;
  }, [n, l]);

  const ref = useCanvas(
    (ctx, w, h) => {
      const top = h * 0.52;
      const lo = l === 0 ? Math.max(-16, 6 * E) : Math.max(-16, 1.5 * E - 1);
      const hi = -0.55 * lo;
      const pad = { left: 52, right: 14, top: 12, bottom: 20 };
      const p = makePlot(w, top, [0, reach], [lo, hi], pad);
      drawAxes(ctx, p, [], ticks(lo, hi, 4), { yLabel: 'energy (eV)', fmtY: tick });
      const line_ = pts.map(([r]): [number, number] => [r, clamp(V(r), lo * 1.3, hi * 1.3)]);
      drawCurve(ctx, p, line_, INK.potential, 2.2);
      for (let k = Math.max(1, l + 1); k <= 6; k++) if (energy(k) > lo) line(ctx, p.left, p.y(energy(k)), p.left + p.width, p.y(energy(k)), k === n ? INK.energy : INK.energySoft, k === n ? 2.2 : 1.2);
      ctx.save();
      ctx.translate(0, top);
      const q = makePlot(w, h - top, [0, reach], [0, peak * 1.12], { ...pad, top: 8, bottom: 42 });
      drawAxes(ctx, q, ticks(0, reach, 5), ticks(0, peak * 1.12, 3), { xLabel: 'distance from the nucleus (nm)', yLabel: 'chance per nm' });
      drawArea(ctx, q, pts, 0, INK.probSoft);
      drawCurve(ctx, q, pts, INK.prob, 2);
      const mean = meanRadius(n, l) * BOHR;
      line(ctx, q.x(mean), q.top, q.x(mean), q.top + q.height, INK.exact, 1.4, [5, 4]);
      ctx.restore();
    },
    [pts, peak, n, l, E, reach],
  );

  return (
    <DemoFrame>
      <CanvasBox>
        <canvas ref={ref} className="h-[430px] w-full" role="img" aria-label={`State ${shellName(n, l)}: ${n - l} humps of probability, likeliest distance ${fmt(likeliest, 2)} nanometres`} />
      </CanvasBox>
      <DemoControls>
        <div className="grid grid-cols-2 gap-4">
          <LabeledSlider label="n" value={n} min={1} max={6} onValueChange={(v) => { setN(v); setL(Math.min(l, v - 1)); }} />
          <LabeledSlider label="l" value={l} min={0} max={Math.max(1, n - 1)} disabled={n === 1} onValueChange={(v) => setL(Math.min(v, n - 1))} />
        </div>
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={`${fmt(E, 3)} eV`} label={`energy of ${shellName(n, l)}`} />
          <DemoStat value={`${fmt(likeliest, 2)} nm`} label="likeliest distance" />
          <DemoStat value={inner < 0.0001 ? 'under 0.01%' : `${fmt(inner * 100, 2)}%`} label="chance within 0.053 nm" />
        </div>
        <DemoCallout>
          {l === 0 && n === 1 ? (
            <>The likeliest distance is {fmt(likeliest, 3)} nm, the radius Niels Bohr gave his smallest orbit in 1913. Here it is the peak of a spread-out wave.</>
          ) : l === 0 ? (
            <>With l = 0 nothing keeps the electron from the nucleus. The wave has {n} humps, the first of them close in, and all {n} values of l at this n have the same energy.</>
          ) : l === n - 1 ? (
            <>With the largest l there is one hump, held away from the nucleus by the hump in the amber curve. This is the state most like a circular orbit.</>
          ) : (
            <>Turning keeps the electron out: only {inner < 0.0001 ? 'a tiny share' : `${fmt(inner * 100, 2)}%`} of the chance is within one Bohr radius. The energy is still {fmt(E, 3)} eV, the same as for l = 0.</>
          )}
        </DemoCallout>
        <Legend>
          <Key colour={INK.potential}>pull of the nucleus{l > 0 ? ' plus the effect of turning' : ''}</Key>
          <Key colour={INK.energy}>levels</Key>
          <Key colour={INK.prob}>chance at each distance</Key>
          <Key colour={INK.exact} dashed>average distance</Key>
        </Legend>
        <DemoNote>Exact solutions. The chance is for a whole thin shell at each distance, 4πr² times the average density there, so it falls to zero at the nucleus even where the density is greatest.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
