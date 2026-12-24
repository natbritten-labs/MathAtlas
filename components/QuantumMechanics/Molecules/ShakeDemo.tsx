'use client';

import React, { useMemo, useState } from 'react';
import { DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { bondingCurve, inWavenumbers, vibrations } from '@/lib/quantum-mechanics/h2plus';
import { H2_PLUS } from '@/lib/quantum-mechanics/data/molecules';
import { BOHR, PROTON } from '@/lib/quantum-mechanics/units';
import { CanvasBox, DemoCallout, INK, Key, Legend, curve, drawArea, drawAxes, drawCurve, fmt, label, line, makePlot, tick, useCanvas } from '../shared/kit';

/** The protons move too: every vibration of the simplest molecule, from the exact curve. */

/** Deuteron to proton mass ratio, CODATA 2022. */
const DEUTERON = PROTON * 1.9990075012699;
const cache: Partial<Record<'H' | 'D', ReturnType<typeof vibrations>>> = {};

export function ShakeDemo() {
  const [atom, setAtom] = useState<'H' | 'D'>('H');
  const [v, setV] = useState(4);
  const { levels, x } = useMemo(() => (cache[atom] ??= vibrations(32, atom === 'H' ? PROTON : DEUTERON)), [atom]);
  const V = useMemo(() => bondingCurve(), []);
  const bottom = useMemo(() => Math.min(...Array.from({ length: 200 }, (_, i) => V(1.6 + i * 0.005))), [V]);
  const k = Math.min(v, levels.length - 1);
  const E = levels[k].E;
  const first = inWavenumbers(levels[1].E - levels[0].E);
  const mean = useMemo(() => {
    const f = levels[k].psi;
    let s = 0;
    let n = 0;
    for (let i = 0; i < x.length; i++) {
      s += x[i] * f[i] * f[i];
      n += f[i] * f[i];
    }
    return s / n;
  }, [levels, k, x]);

  const ref = useCanvas(
    (ctx, w, h) => {
      // The loosest levels reach far out, so the chart widens for them.
      const hi = mean > 0.45 ? 2.6 * mean : k > 13 ? 0.62 : 0.45;
      const every = hi > 2 ? 1 : hi > 1 ? 0.5 : 0.1;
      const p = makePlot(w, h, [0.04, hi], [-3, 0.45], { left: 48, right: 14, top: 14, bottom: 42 });
      drawAxes(ctx, p, Array.from({ length: Math.floor(hi / every + 1e-9) }, (_, i) => Math.round((i + 1) * every * 10) / 10), [-3, -2, -1, 0], { xLabel: 'distance between the nuclei (nm)', yLabel: 'energy (eV)', fmtY: tick });
      const pts = Array.from({ length: 260 }, (_, i): [number, number] => {
        const r = 0.04 + ((hi - 0.04) * i) / 259;
        return [r, Math.min(1, r < 15 * BOHR ? V(r / BOHR) : 0)];
      });
      for (const [i, l] of levels.entries()) {
        const inside = pts.filter(([, u]) => u < l.E);
        if (inside.length < 2) continue;
        line(ctx, p.x(inside[0][0]), p.y(l.E), p.x(inside[inside.length - 1][0]), p.y(l.E), i === k ? INK.energy : INK.energySoft, i === k ? 2 : 1.2);
      }
      drawCurve(ctx, p, pts, INK.potential, 2.2);
      const f = levels[k].psi;
      let peak = 0;
      for (const a of f) peak = Math.max(peak, a * a);
      const cloud = curve(x, (i) => E + ((f[i] * f[i]) / peak) * 0.38).filter(([r, y]) => r < hi && y > E + 0.001);
      drawArea(ctx, p, cloud, E, INK.probSoft);
      drawCurve(ctx, p, cloud, INK.prob, 1.8);
      label(ctx, `v = ${k}`, p.left + p.width - 6, p.y(-2.8), INK.energy, 'right');
    },
    [levels, k, x, E, V, mean],
  );

  return (
    <DemoFrame>
      <CanvasBox>
        <canvas ref={ref} className="h-[340px] w-full" role="img" aria-label={`Vibration level ${k} of ${levels.length}, ${fmt(-E, 3)} electronvolts below breaking`} />
      </CanvasBox>
      <DemoControls>
        <OptionGroup
          aria-label="Nuclei"
          options={[
            { value: 'H', label: 'Two protons' },
            { value: 'D', label: 'Two deuterons' },
          ]}
          value={atom}
          onValueChange={setAtom}
        />
        <LabeledSlider label="Vibration level v" value={k} min={0} max={levels.length - 1} onValueChange={setV} />
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={levels.length} label="levels before it breaks" />
          <DemoStat value={E > -0.01 ? `${fmt(-1000 * E, 2)} meV` : `${fmt(-E, 3)} eV`} label="needed to break it from here" />
          <DemoStat value={`${fmt(mean, 3)} nm`} label="average length" />
          <DemoStat value={`${fmt(first, 1)} cm⁻¹`} label={`first step, computed${atom === 'H' ? `; measured ${fmt(H2_PLUS.fundamental, 1)}` : ''}`} />
        </div>
        <DemoCallout>
          {k === levels.length - 1 ? (
            <>The last level hangs on by {E > -0.001 ? 'less than a thousandth of an electronvolt' : `${fmt(-E, 4)} eV`}. The molecule spends nearly all its time stretched far beyond its usual length.</>
          ) : k === 0 ? (
            <>
              The lowest level is {fmt(E - bottom, 3)} eV above the bottom, so breaking the molecule takes {fmt(-E, 2)} eV and not {fmt(-bottom, 2)} eV. {atom === 'H' ? `With no measured number in the curve, the first step comes out within ${fmt(100 * Math.abs(first / H2_PLUS.fundamental - 1), 2)}% of experiment.` : 'The heavier nuclei sit lower and are harder to separate.'}
            </>
          ) : (
            <>Levels crowd together towards the top, and the cloud gathers at the far wall, where the nuclei turn slowly. The average length has grown to {fmt(mean, 3)} nm.</>
          )}
        </DemoCallout>
        <Legend>
          <Key colour={INK.potential}>exact bonding curve</Key>
          <Key colour={INK.energy}>vibration levels</Key>
          <Key colour={INK.prob}>where the nuclei are likely to be</Key>
        </Legend>
        <DemoNote>The nuclei are treated as slow and the electron as adjusting at once, the approximation of Max Born and Robert Oppenheimer (1927). The molecule is not rotating. Measured first step: I. Doran and colleagues (2024).</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
