'use client';

import React, { useMemo, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider } from '@/components/shared/DemoControls';
import { PENROSE_MAX_GAIN, areaChange, bestPenroseSplit, horizonOmega, horizons, penroseRange, penroseSplit } from '@/lib/black-holes/kerr';
import { CanvasBox, INK, Key, Legend, clamp, fmt, label, useCanvas } from '../shared/kit';

/**
 * The Penrose process. A particle falls in from rest far away and, at its turning point r, splits
 * into a photon that falls into the hole and a piece that flies back out. If the split happens inside
 * the ergosphere the photon can carry negative energy, so the escaping piece leaves with more energy
 * than the particle brought. The bars show the energy budget E₀ = E₁ + E₂.
 */

export function PenroseProcessDemo() {
  const [a, setA] = useState(0.99);
  const [r, setR] = useState(1.6);
  const [pos, setPos] = useState(() => {
    // Start at the split that extracts the most energy for the default settings.
    const range0 = penroseRange(0.99, 1.6);
    const b = bestPenroseSplit(0.99, 1.6);
    return range0 && b ? (b.L1 - range0[0]) / (range0[1] - range0[0]) : 0.1;
  });
  const { outer } = horizons(a);
  const rr = clamp(r, outer + 0.01, 3);
  const range = useMemo(() => penroseRange(a, rr), [a, rr]);
  const L1 = range ? range[0] + (range[1] - range[0]) * pos : NaN;
  const res = range ? penroseSplit(a, rr, L1) : null;
  const ok = !!res?.ok;
  const inErgo = rr < 2;
  const dA = ok ? areaChange(a, res!.E1, L1) : NaN;

  const best = () => {
    const b = bestPenroseSplit(a, rr);
    if (b && range) setPos((b.L1 - range[0]) / (range[1] - range[0] || 1));
  };

  const ref = useCanvas(
    (ctx, width, height) => {
      const left = 110;
      const right = width - 24;
      const zero = left + (right - left) * 0.3;
      const unit = (right - zero) / 1.4;
      ctx.strokeStyle = INK.axis;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(zero, 10);
      ctx.lineTo(zero, height - 24);
      ctx.stroke();
      const rows: [string, number, string][] = ok
        ? [
            ['falls in, E₀', 1, INK.text],
            ['photon in, E₁', res!.E1, INK.captured],
            ['escapes, E₂', res!.E2, INK.energy],
          ]
        : [['falls in, E₀', 1, INK.text]];
      rows.forEach(([name, v, colour], i) => {
        const y = 28 + i * ((height - 60) / 2);
        const x0 = Math.min(zero, zero + v * unit);
        const w = Math.abs(v) * unit;
        ctx.fillStyle = colour;
        ctx.fillRect(x0, y - 11, Math.max(1, w), 22);
        label(ctx, name, left - 8, y, INK.text, 'right');
        label(ctx, fmt(v, 3), v >= 0 ? zero + w + 6 : x0 - 6, y, INK.text, v >= 0 ? 'left' : 'right');
      });
      label(ctx, 'energy, in units of the particle’s rest energy', zero, height - 8, INK.dim, 'center');
    },
    [ok, res?.E1, res?.E2],
  );

  return (
    <DemoFrame>
      <CanvasBox>
        <canvas
          ref={ref}
          className="h-[200px] w-full"
          role="img"
          aria-label={ok ? `Energy budget of the split: the photon carries ${fmt(res!.E1, 3)} and the escaping piece ${fmt(res!.E2, 3)}` : 'No split is possible with these settings'}
        />
      </CanvasBox>
      <DemoControls>
        <LabeledSlider label="Spin a" value={a} displayValue={`${fmt(a, 3)} M`} min={0} max={0.999} step={0.001} onValueChange={setA} />
        <LabeledSlider label="Split at radius" value={rr} displayValue={`${fmt(rr, 3)} M (horizon ${fmt(outer, 3)} M)`} min={1.05} max={3} step={0.005} onValueChange={setR} />
        <LabeledSlider
          label="Angular momentum given to the photon"
          value={pos}
          displayValue={Number.isFinite(L1) ? `L₁ = ${fmt(L1, 3)} M` : 'no split possible'}
          min={0}
          max={1}
          step={0.002}
          onValueChange={setPos}
        />
        <div className="flex flex-wrap gap-2">
          <ActionButton onClick={best} disabled={!range}>
            Most energy out
          </ActionButton>
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={ok ? fmt(res!.E1, 4) : '—'} label="photon’s energy E₁" tone="orange" />
          <DemoStat value={ok ? `${res!.gain >= 0 ? '+' : '−'}${fmt(Math.abs(res!.gain) * 100, 2)}%` : '—'} label="energy gained" tone="emerald" />
          <DemoStat value={ok ? fmt(res!.E1 - horizonOmega(a) * L1, 4) : '—'} label="E₁ − Ω_H L₁ (never negative)" />
          <DemoStat value={ok ? fmt(dA, 3) : '—'} label="horizon area change per unit mass (M)" />
        </div>
        <DemoCallout>
          {!range ? (
            <>No split at this radius is possible: the infalling particle does not turn round here, or the pieces cannot both be physical. Move the split outwards.</>
          ) : !ok ? (
            <>{res?.reason}</>
          ) : res!.E1 < 0 ? (
            <>
              The photon falls in with negative energy {fmt(res!.E1, 3)}, so the escaping piece carries {fmt(res!.E2, 3)}: {fmt(res!.gain * 100, 1)}% more than came in. The extra comes from the hole’s
              spin: the photon also carries angular momentum against it. Even so the horizon area grows, by {fmt(dA, 2)}M² per unit mass, as Hawking’s area theorem demands. No single split can gain more
              than {fmt(PENROSE_MAX_GAIN * 100, 1)}%.
            </>
          ) : inErgo ? (
            <>The split is inside the ergosphere, but this photon still has positive energy. Give it less angular momentum, or press “Most energy out”.</>
          ) : (
            <>Outside the ergosphere, at r ≥ 2M, every photon has positive energy, so the piece that escapes always has less than the particle brought in. Move the split inside 2M.</>
          )}
        </DemoCallout>
        <Legend>
          <Key colour={INK.captured}>photon that falls in</Key>
          <Key colour={INK.energy}>piece that escapes</Key>
        </Legend>
        <DemoNote>
          A particle of unit rest mass falls in the equatorial plane from rest far away, with the angular momentum that makes r its turning point. There it splits; the photon is also at a turning
          point, which fixes its energy from its angular momentum, and the second piece takes the rest by conservation of energy and angular momentum. Splits where either piece would need to be
          faster than light or heavier than the original are refused.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
