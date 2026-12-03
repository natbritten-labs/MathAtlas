'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import { addFlows, brushFlow, gridEnergy, gridInner, meanWind, presetFlow, splitGridFlow, zeroFlow, type BrushKind, type GridFlow, type GridPreset } from '@/lib/hodge/grid-flow';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { INK } from '../shared/canvas';
import { Key, Legend } from '../shared/ui';
import { GridCanvas, largestArrow, type PaintEvent } from './GridCanvas';
import { fmt, sci } from './shared';

/**
 * A flow on the flat torus (a 48 × 48 grid whose opposite edges are glued), painted by the reader, and
 * its three parts: the gradient dα, the rotation curlᵀβ and the harmonic part, which is the average
 * wind. Every stroke re-splits the flow with `splitGridFlow` (two exact Fourier solves). Below the
 * pictures, the energies add up because the parts are perpendicular, and the harmonic part found by
 * the solves equals the mean of the edge values computed directly.
 */

const N = 48;

const BRUSHES: { value: BrushKind; label: string }[] = [
  { value: 'source', label: 'Source' },
  { value: 'sink', label: 'Sink' },
  { value: 'swirlLeft', label: 'Swirl anticlockwise' },
  { value: 'swirlRight', label: 'Swirl clockwise' },
  { value: 'wind', label: 'Wind (drag to aim)' },
];

const PRESETS: { value: GridPreset; label: string }[] = [
  { value: 'storm', label: 'A storm system' },
  { value: 'trade', label: 'Trade winds' },
  { value: 'sourceSink', label: 'A source and a sink' },
  { value: 'swirl', label: 'Pure swirl' },
];

/** How much one dab of each brush adds: a click gives a modest feature, a drag builds it up. */
const DAB: Record<BrushKind, number> = { source: 0.4, sink: 0.4, swirlLeft: 0.45, swirlRight: 0.45, wind: 0.35 };

export function ThreePartsOfAFlow() {
  const [flow, setFlow] = useState<GridFlow>(() => presetFlow(N, 'storm'));
  const [preset, setPreset] = useState<GridPreset | null>('storm');
  const [brush, setBrush] = useState<BrushKind>('swirlLeft');
  const [radius, setRadius] = useState(7);
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);
  const windMoved = useRef(false);
  const windDirection = useRef<[number, number]>([1, 0]);
  const pressAt = useRef<[number, number]>([0, 0]);

  const split = useMemo(() => splitGridFlow(flow), [flow]);
  const height = useMemo(() => split.potential.map((x) => -x), [split]);
  const scale = useMemo(
    () => Math.max(largestArrow(flow), largestArrow(split.exact), largestArrow(split.coexact), largestArrow(split.harmonic)),
    [flow, split],
  );

  const total = gridEnergy(flow);
  const eExact = gridEnergy(split.exact);
  const eCoexact = gridEnergy(split.coexact);
  const eHarmonic = gridEnergy(split.harmonic);
  const sum = eExact + eCoexact + eHarmonic;
  const share = (e: number) => (total > 1e-12 ? `${fmt((100 * e) / total, 1)}%` : '—');
  const [mx, my] = meanWind(flow);
  const [hx, hy] = meanWind(split.harmonic);
  const windGap = Math.max(Math.abs(mx - hx), Math.abs(my - hy));
  const worstCross = total > 1e-12 ? Math.max(Math.abs(gridInner(split.exact, split.coexact)), Math.abs(gridInner(split.exact, split.harmonic)), Math.abs(gridInner(split.coexact, split.harmonic))) / total : null;

  const paint = (e: PaintEvent) => {
    setPreset(null);
    if (brush === 'wind') {
      if (e.first) {
        windMoved.current = false;
        pressAt.current = [e.x, e.y];
        return;
      }
      windMoved.current = true;
      windDirection.current = [e.dx, e.dy];
      const dab = brushFlow(N, 'wind', e.x, e.y, radius, DAB.wind, [e.dx, e.dy]);
      setFlow((old) => addFlows(old, dab));
      return;
    }
    const dab = brushFlow(N, brush, e.x, e.y, radius, e.first ? DAB[brush] : DAB[brush] * 0.5);
    setFlow((old) => addFlows(old, dab));
  };
  const paintEnd = () => {
    if (brush === 'wind' && !windMoved.current) {
      const dab = brushFlow(N, 'wind', pressAt.current[0], pressAt.current[1], radius, DAB.wind * 2, windDirection.current);
      setFlow((old) => addFlows(old, dab));
    }
  };

  const choosePreset = (p: GridPreset) => {
    setPreset(p);
    setFlow(presetFlow(N, p));
  };

  return (
    <DemoFrame>
      <div className="grid gap-3 p-3 sm:grid-cols-2">
        <div>
          <GridCanvas
            flow={flow}
            colour={INK.measured}
            scale={scale}
            onPaint={paint}
            onPaintEnd={paintEnd}
            caption="the flow (paint here)"
            ariaLabel="The whole flow on a square whose opposite edges are glued, drawn as arrows. Press or drag to paint with the chosen brush."
          />
          <p className="mt-1 text-xs text-muted-foreground">
            energy <span className="font-mono">{fmt(total, 2)}</span> · the three parts’ energies add to{' '}
            <span className="font-mono">{fmt(sum, 2)}</span>
          </p>
        </div>
        <div>
          <GridCanvas
            flow={split.exact}
            colour={INK.exact}
            shade={height}
            shadeOn="vertices"
            scale={scale}
            caption="gradient part dα"
            ariaLabel="The gradient part of the flow, sky arrows, over shading of the height it runs down: emerald high, rose low."
          />
          <p className="mt-1 text-xs text-muted-foreground">
            energy <span className="font-mono">{fmt(eExact, 2)}</span> ({share(eExact)}) · runs downhill, from emerald to rose
          </p>
        </div>
        <div>
          <GridCanvas
            flow={split.coexact}
            colour={INK.coexact}
            shade={split.stream}
            shadeOn="cells"
            scale={scale}
            caption="rotation part"
            ariaLabel="The rotation part of the flow, rose arrows, over shading of its stream function: emerald where it turns anticlockwise, rose where it turns clockwise."
          />
          <p className="mt-1 text-xs text-muted-foreground">
            energy <span className="font-mono">{fmt(eCoexact, 2)}</span> ({share(eCoexact)}) · anticlockwise round emerald, clockwise round rose
          </p>
        </div>
        <div>
          <GridCanvas
            flow={split.harmonic}
            colour={INK.harmonic}
            scale={scale}
            caption="harmonic part h"
            ariaLabel="The harmonic part of the flow, emerald arrows: the same wind at every point."
          />
          <p className="mt-1 text-xs text-muted-foreground">
            energy <span className="font-mono">{fmt(eHarmonic, 2)}</span> ({share(eHarmonic)}) · the same arrow everywhere
          </p>
        </div>
      </div>
      <DemoControls>
        <OptionGroup options={BRUSHES} value={brush} onValueChange={setBrush} aria-label="Brush" />
        <div className="grid gap-3 sm:grid-cols-2">
          <LabeledSlider label="Brush radius" value={radius} min={2} max={16} step={1} displayValue={`${radius} cells`} onValueChange={setRadius} tone="cyan" />
        </div>
        <div className="flex flex-wrap gap-2">
          {PRESETS.map((p) => (
            <ActionButton key={p.value} primary={preset === p.value} onClick={() => choosePreset(p.value)}>
              {p.label}
            </ActionButton>
          ))}
          <ActionButton
            onClick={() => {
              setPreset(null);
              setFlow(zeroFlow(N));
            }}
          >
            Clear
          </ActionButton>
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={fmt(total, 2)} label="energy of the flow" />
          <DemoStat value={fmt(sum, 2)} label="gradient + rotation + harmonic energies" tone="cyan" />
          <DemoStat value={`(${fmt(mx, 4)}, ${fmt(my, 4)})`} label="average wind: mean of the edge values" tone="emerald" />
          <DemoStat value={`(${fmt(hx, 4)}, ${fmt(hy, 4)})`} label="harmonic part found by the solves" tone="emerald" />
        </div>
        <DemoCallout>
          {total <= 1e-12 ? (
            <>The flow is zero, so every part is zero. Pick a brush and paint on the first picture, or choose a preset.</>
          ) : (
            <>
              Two routes, one answer. The energies of the parts add up to the energy of the flow (largest cross term{' '}
              {mounted ? sci(worstCross) : '—'} of the total) because the three parts are perpendicular, and the harmonic part the
              solves leave behind is exactly the average wind (they differ by {mounted ? sci(windGap) : '—'}).{' '}
              {eHarmonic < 1e-9 * total
                ? 'This flow has no average wind, so its harmonic part is zero: sources, sinks and swirls never reach it.'
                : 'Only the wind brush can change it: sources, sinks and swirls add nothing to the average.'}
            </>
          )}
        </DemoCallout>
        <Legend>
          <Key colour={INK.measured}>the flow</Key>
          <Key colour={INK.exact}>gradient part</Key>
          <Key colour={INK.coexact}>rotation part</Key>
          <Key colour={INK.harmonic}>harmonic part</Key>
        </Legend>
        <DemoNote>
          The square’s opposite edges are glued (dashed border), so it is a flat torus: what leaves on the right comes back on the
          left. A flow is one number on each edge of the 48 × 48 grid; the split is computed exactly by two Fourier solves. All four
          pictures use the same arrow scale, so a part can be larger than the flow where the others cancel it. The shading is the
          height the gradient part runs down, and the stream function the rotation part circles.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
