'use client';

import React, { useMemo, useState } from 'react';
import { DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { MathText } from '@/components/shared/MathText';
import { REAL_GAPS, absorptionEdge, fermiLevel, gapFactor, occupation } from '@/lib/quantum-mechanics/crystals';
import { CanvasBox, DemoCallout, INK, Key, Legend, disc, drawAxes, drawCurve, fmt, line, makePlot, sci, tick, useCanvas } from '../shared/kit';

/** Fill two bands with electrons, then push: a part-filled band carries a current and a full one cannot. */

const N = 44;
const KS = Array.from({ length: N }, (_, i) => -Math.PI + ((i + 0.5) / N) * 2 * Math.PI);
type Solid = 'metal' | 'Germanium' | 'Silicon' | 'Gallium arsenide' | 'Diamond';
const HALF_WIDTH = 1.2;

export function FillBandsDemo() {
  const [solid, setSolid] = useState<Solid>('metal');
  const [kelvin, setKelvin] = useState(300);
  const [push, setPush] = useState(4);
  const gap = solid === 'metal' ? 2 : REAL_GAPS.find((g) => g.name === solid)!.gap;
  const lower = (k: number) => -HALF_WIDTH - HALF_WIDTH * Math.cos(k);
  const upper = (k: number) => gap + HALF_WIDTH - HALF_WIDTH * Math.cos(k);
  const { low, high, current } = useMemo(() => {
    const E1 = KS.map((k) => -HALF_WIDTH - HALF_WIDTH * Math.cos(k));
    const E2 = KS.map((k) => gap + HALF_WIDTH - HALF_WIDTH * Math.cos(k));
    const electrons = solid === 'metal' ? N : 2 * N;
    const mu = fermiLevel([...E1, ...E2], electrons, kelvin);
    const f1 = E1.map((E) => occupation(E, mu, kelvin));
    const f2 = E2.map((E) => occupation(E, mu, kelvin));
    // A field moves every electron along k at the same rate, round and round its band.
    const at = (f: number[], i: number) => f[(((i - push) % N) + N) % N];
    const l = KS.map((_, i) => at(f1, i));
    const h = KS.map((_, i) => at(f2, i));
    const flow = KS.reduce((s, k, i) => s + (l[i] + h[i]) * Math.sin(k), 0);
    return { low: l, high: h, current: flow };
  }, [gap, solid, kelvin, push]);
  // The most the half-full band could ever carry, for scale.
  const full = KS.reduce((s, k) => s + Math.max(0, Math.sin(k)), 0);
  const share = Math.abs(current) / full;
  const factor = gapFactor(gap, kelvin);
  const edge = absorptionEdge(gap);

  const ref = useCanvas(
    (ctx, w, h) => {
      const p = makePlot(w, h, [-Math.PI, Math.PI], [-2.9, 8.4], { left: 46, right: 14, top: 14, bottom: 42 });
      drawAxes(ctx, p, [-Math.PI, 0, Math.PI], [-2, 0, 2, 4, 6, 8], { xLabel: 'wave number', yLabel: 'energy (eV)', fmtX: (v) => (v === 0 ? '0' : v > 0 ? 'π/a' : '−π/a'), fmtY: tick });
      for (const f of [lower, upper]) drawCurve(ctx, p, Array.from({ length: 81 }, (_, i): [number, number] => [-Math.PI + (i / 80) * 2 * Math.PI, f(-Math.PI + (i / 80) * 2 * Math.PI)]), INK.energySoft, 1.4);
      KS.forEach((k, i) => {
        for (const [E, f] of [[lower(k), low[i]], [upper(k), high[i]]] as const) {
          ctx.beginPath();
          ctx.arc(p.x(k), p.y(E), 3.2, 0, 2 * Math.PI);
          ctx.strokeStyle = INK.muted;
          ctx.lineWidth = 1;
          ctx.stroke();
          ctx.globalAlpha = Math.min(1, f);
          disc(ctx, p.x(k), p.y(E), 3.2, INK.prob);
          ctx.globalAlpha = 1;
        }
      });
      const c = Math.sign(current) * Math.min(1, share) * p.width * 0.4;
      const y = p.top + 16;
      line(ctx, p.x(0), y, p.x(0) + c, y, INK.potential, 6);
      disc(ctx, p.x(0), y, 3, INK.potential);
    },
    [low, high, gap, current, share],
  );

  return (
    <DemoFrame>
      <CanvasBox>
        <canvas ref={ref} className="h-[360px] w-full" role="img" aria-label={`${solid === 'metal' ? 'A half-filled band' : `A full band below a gap of ${fmt(gap, 2)} electronvolts`}; the current is ${fmt(share * 100, 1)}% of the most a band can carry`} />
      </CanvasBox>
      <DemoControls>
        <OptionGroup
          aria-label="Solid"
          options={[{ value: 'metal' as Solid, label: 'A metal' }, ...REAL_GAPS.map((g) => ({ value: g.name as Solid, label: g.name }))]}
          value={solid}
          onValueChange={setSolid}
        />
        <div className="grid gap-4 sm:grid-cols-2">
          <LabeledSlider label="Push from a battery" value={push} min={0} max={10} onValueChange={setPush} />
          <LabeledSlider label="Temperature" value={kelvin} displayValue={`${kelvin} K`} min={50} max={1500} step={50} onValueChange={setKelvin} />
        </div>
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={share < 1e-4 ? <MathText>{sci(share * 100, 0) + '%'}</MathText> : `${fmt(share * 100, share < 0.01 ? 2 : 0)}%`} label="current, against the most one band can carry" />
          <DemoStat value={solid === 'metal' ? '—' : `${fmt(gap, 2)} eV`} label="gap to the next empty state" />
          <DemoStat value={solid === 'metal' ? '—' : <MathText>{sci(factor, 0)}</MathText>} label="exp(−gap/2kT), the thermal share" />
        </div>
        <DemoCallout>
          {solid === 'metal' ? (
            <>
              One electron from each atom half fills the band. {push === 0 ? 'With no push, as many go one way as the other. Turn on the battery.' : 'Pushed along, more of them now move one way than the other, and a current flows. There are empty states just above the filled ones, so any push will do.'}
            </>
          ) : solid === 'Diamond' ? (
            <>
              Two electrons from each cell fill the lower band. Push as hard as you like: every electron moves along, the band is still full, and for each one going one way another goes back. Light needs at least {fmt(gap, 1)} eV to be absorbed, beyond the violet, so pure diamond is clear.
            </>
          ) : (
            <>
              A full band, as in diamond, but the next is only {fmt(gap, 2)} eV up. Warmth lifts a few electrons across, about {sci(factor, 0)} of them by this measure, and both they and the holes they leave can move. It absorbs light of wavelength below {fmt(edge, 0)} nm, {edge > 700 ? 'which includes all the visible colours: it looks dark.' : 'in the visible.'}
            </>
          )}
        </DemoCallout>
        <Legend>
          <Key colour={INK.prob} dot>filled states (brighter, fuller)</Key>
          <Key colour={INK.muted}>empty states</Key>
          <Key colour={INK.potential}>current</Key>
        </Legend>
        <DemoNote>The gaps are measured, at 300 K (Ioffe Institute, Saint Petersburg). The shapes of the bands are simple cosines, for illustration. In a real wire collisions hold the push to a small shift. Real germanium, silicon and diamond absorb only weakly just above the gap.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
