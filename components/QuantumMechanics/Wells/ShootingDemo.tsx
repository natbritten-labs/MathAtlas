'use client';

import React, { useMemo, useState } from 'react';
import { ActionButton, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { countNodes, levels, makeLine, shoot } from '@/lib/quantum-mechanics/line';
import { CanvasBox, DemoCallout, INK, Key, Legend, clamp, curve, drawArea, drawAxes, drawCurve, fmt, line, makePlot, tick, useCanvas } from '../shared/kit';

/** Try an energy, start the wave at one wall, and see whether it lands on zero at the other. */

const HALF = 1.6;
const TOP = 5;
type Well = 'flat' | 'bowl' | 'tilt';
const WELLS: Record<Well, (x: number) => number> = {
  flat: (x) => (Math.abs(x) < 0.8 ? 0 : 6),
  bowl: (x) => 2.4 * x * x,
  tilt: (x) => 1.3 * (x + HALF),
};
const SOLVED = Object.fromEntries(
  (Object.keys(WELLS) as Well[]).map((k) => {
    const line_ = makeLine(-HALF, HALF, 1600, WELLS[k]);
    return [k, { grid: line_, found: null as ReturnType<typeof levels> | null }];
  }),
) as Record<Well, { grid: ReturnType<typeof makeLine>; found: ReturnType<typeof levels> | null }>;
const solve = (w: Well) => {
  const s = SOLVED[w];
  s.found ??= levels(s.grid, 20, TOP);
  return { grid: s.grid, found: s.found };
};

export function ShootingDemo() {
  const [well, setWell] = useState<Well>('flat');
  const [E, setE] = useState(0.62);
  const [seen, setSeen] = useState<Record<string, true>>({});
  const { grid, found } = solve(well);
  const nearest = found.reduce((b, l, i) => (Math.abs(l.E - E) < Math.abs(found[b].E - E) ? i : b), 0);
  const off = found[nearest].E - E;
  const hit = Math.abs(off) < 0.004;
  // Scale by the size inside the well, so that the runaway end shows as running away.
  const { scaled, end } = useMemo(() => {
    // On a level the wave is drawn at the level itself: a few meV to the side, it already runs away.
    if (hit) {
      const { psi } = found[nearest];
      const top = psi.reduce((m, v) => Math.max(m, Math.abs(v)), 0);
      const sign = (psi.find((v) => Math.abs(v) > 0.05 * top) ?? 1) < 0 ? -1 : 1;
      return { scaled: Float64Array.from(psi, (v) => (sign * v) / top), end: 0 };
    }
    const y = shoot(grid, E);
    let m = 0;
    for (let i = 0; i < y.length; i++) if (grid.V[i] < E) m = Math.max(m, Math.abs(y[i]));
    const s = y.map((v) => v / (m || 1));
    return { scaled: s, end: s[s.length - 1] };
  }, [grid, E, hit, found, nearest]);
  // Held to its size in the well, or the runaway end would hide the crossings before it.
  const nodes = countNodes(scaled.slice(0, scaled.length - 2).map((v) => clamp(v, -1, 1)), 1e-3);

  const set = (v: number) => {
    const e = clamp(v, 0.02, TOP);
    setE(e);
    const i = found.findIndex((l) => Math.abs(l.E - e) < 0.004);
    if (i >= 0) setSeen((s) => ({ ...s, [`${well} ${i}`]: true }));
  };

  const ref = useCanvas(
    (ctx, w, h) => {
      const p = makePlot(w, h, [-HALF, HALF], [-0.4, TOP + 0.8], { left: 40, right: 14, top: 14, bottom: 42 });
      drawAxes(ctx, p, [-1, 0, 1], [0, 1, 2, 3, 4, 5], { xLabel: 'position (nm)', yLabel: 'energy (eV)', fmtX: tick });
      const V = curve(grid.x, (i) => Math.min(TOP + 0.8, grid.V[i]), 4);
      drawArea(ctx, p, V, -0.4, INK.potentialSoft);
      drawCurve(ctx, p, V, INK.potential, 2);
      found.forEach((l, i) => {
        if (seen[`${well} ${i}`]) line(ctx, p.left, p.y(l.E), p.left + p.width, p.y(l.E), INK.energySoft, 1.5);
      });
      line(ctx, p.left, p.y(E), p.left + p.width, p.y(E), hit ? INK.energy : INK.muted, hit ? 2 : 1, hit ? [] : [4, 4]);
      drawCurve(ctx, p, curve(grid.x, (i) => E + 0.75 * clamp(scaled[i], -20, 20), 3), INK.re, 2.4);
    },
    [grid, scaled, E, seen, well, hit],
  );

  const count = found.filter((_, i) => seen[`${well} ${i}`]).length;
  return (
    <DemoFrame>
      <CanvasBox>
        <canvas ref={ref} className="h-[380px] w-full" role="img" aria-label={`A wave started at one wall with energy ${fmt(E, 3)} electronvolts ${hit ? 'returns to zero at the other wall' : 'runs away at the other end'}`} />
      </CanvasBox>
      <DemoControls>
        <OptionGroup
          aria-label="Well"
          options={[
            { value: 'flat', label: 'Flat bottom' },
            { value: 'bowl', label: 'Bowl' },
            { value: 'tilt', label: 'Ramp' },
          ]}
          value={well}
          onValueChange={setWell}
        />
        <LabeledSlider label="Energy to try" value={E} displayValue={`${fmt(E, 3)} eV`} min={0.02} max={TOP} step={0.002} onValueChange={set} />
        <div className="flex flex-wrap gap-2">
          <ActionButton onClick={() => set(E - 0.002)}>A touch lower</ActionButton>
          <ActionButton onClick={() => set(E + 0.002)}>A touch higher</ActionButton>
          <ActionButton onClick={() => set(found[(hit ? nearest + 1 : found.findIndex((l) => l.E > E) + found.length) % found.length]?.E ?? found[0].E)}>Find the next one for me</ActionButton>
        </div>
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={hit ? '≈ 0' : Math.abs(end) > 1e4 ? 'enormous' : fmt(end, 1)} label="height at the far wall (must be 0)" alarming={!hit} />
          <DemoStat value={nodes} label="crossings of zero" />
          <DemoStat value={`${count} of ${found.length}`} label={`levels found below ${TOP} eV`} />
        </div>
        <DemoCallout>
          {hit ? (
            <>
              This one fits. At {fmt(found[nearest].E, 3)} eV the wave leaves one wall at zero and comes back to zero at the other, with {nearest === 0 ? 'no crossing' : nearest === 1 ? 'one crossing' : `${nearest} crossings`} between. It is level {nearest + 1}.
            </>
          ) : Math.abs(off) < 0.06 ? (
            <>Very close to a level, and the wave still flies off {end > 0 ? 'upwards' : 'downwards'}. A little to one side of an allowed energy it turns up, a little to the other side it turns down. Exactly between, it lands.</>
          ) : (
            <>At this energy the equation has a solution, and it is useless: it grows without limit where the electron should not be. Slide the energy until the far end swings through zero.</>
          )}
        </DemoCallout>
        <Legend>
          <Key colour={INK.potential}>potential</Key>
          <Key colour={INK.re}>ψ started at the first wall</Key>
          <Key colour={INK.energy}>levels you have found</Key>
        </Legend>
        <DemoNote>The wave is built point by point by Numerov’s rule from the first wall. A level counts as found within 4 meV, and the wave is then drawn at the level itself. Its height on the chart is scaled to its size inside the well.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
