'use client';

import { useMemo, useState } from 'react';
import { DemoControls, DemoFrame, DemoStat, OptionGroup } from '@/components/shared/DemoControls';
import { HUBBLE_1929 } from '@/lib/cosmology/ladder';
import { flatUniverse, distances, hubbleGyr, LY, timeline } from '@/lib/cosmology/universe';
import { UNION3_MU, UNION3_Z } from '@/lib/relativity/data/union3';
import { supernovaChi2 } from '@/lib/relativity/cosmology';
import { Callout, chart, clamp, fmt, Grip, INK, Key, label, LabeledSlider, layout, Legend, SMALL, Stage, trace, type Axes } from '../shared/kit';

const C = 299792.458;
const BEST = (() => HUBBLE_1929.reduce((s, [, d, v]) => s + d * v, 0) / HUBBLE_1929.reduce((s, [, d]) => s + d * d, 0))();
const H = 73.5;
/** Union3's distances in Mpc, with their free overall level set by H0 = 73.5. */
const MODERN = (() => {
  const u = flatUniverse(0.33, -1, 0, H);
  const { offset } = supernovaChi2(u);
  // Moduli of the model are 5 log₁₀ of the distance in units of c/H0.
  return UNION3_Z.map((z, i) => ({ d: (10 ** ((UNION3_MU[i] - offset) / 5) * C) / H, v: C * z, z })).filter((p) => p.z < 0.82);
})();
/** Hubble's twenty-four nebulae of 1929, and the same plot ninety-four years later. */
export function HubbleLineDemo() {
  const [era, setEra] = useState('1929');
  const [slope, setSlope] = useState(250);
  const old = era === '1929';
  const k = slope;
  const axes: Axes = useMemo(
    () => (old
      ? { x: [0, 2.2], y: [-350, 1250], xTicks: [0, 0.5, 1, 1.5, 2], yTicks: [0, 500, 1000], xName: 'distance as Hubble believed it, millions of parsecs', yName: 'speed away from us, km/s', left: 44 }
      : { x: [0, 5200], y: [0, 260000], xTicks: [0, 1000, 2000, 3000, 4000, 5000], yTicks: [0, 50000, 100000, 150000, 200000, 250000], xName: 'distance from brightness, millions of parsecs', yName: 'redshift times c, km/s', yText: (v) => (v ? `${v / 1000}k` : '0'), left: 44 }),
    [old],
  );
  const curve = useMemo(() => {
    const T = timeline(flatUniverse(0.33, -1, 0, H))!;
    return trace((z) => z, 0.001, 0.86, 60).map(([z]) => [(distances(T, z).luminosity * 1000) / LY, C * z] as [number, number]);
  }, []);
  // The straight line that would suit the nearer half of the points.
  const good = old ? Math.abs(k - BEST) < 60 : Math.abs(k - H) < 3;
  const handle = old ? 2 : 2600;
  return (
    <DemoFrame>
      <Stage
        label="Speed against distance for galaxies"
        height={(w) => clamp(w * 0.66, 310, 440)}
        overlay={(w, h) => {
          const p = layout(w, h, axes);
          return <Grip x={p.X(handle)} y={clamp(p.Y(k * handle), p.top, p.bottom)} colour={INK.model} name="Slope of the line" value={`${fmt(k, 0)} km/s per megaparsec`} onMove={(_x, y) => setSlope(clamp(p.atY(y) / handle, old ? 0 : 20, old ? 600 : 100))} onNudge={(dx, dy) => setSlope((v) => clamp(v + (dx + dy) * (old ? 10 : 1), old ? 0 : 20, old ? 600 : 100))} />;
        }}
        draw={(ctx, w, h) => {
          const c = chart(ctx, w, h, axes);
          c.curve([[0, 0], [axes.x[1], k * axes.x[1]]], INK.model, 2.4);
          if (old) {
            c.level(0, INK.axis, []);
            HUBBLE_1929.forEach(([, d, v]) => c.dot(d, v, INK.data, 4.5));
            const at = HUBBLE_1929.findIndex((n) => n[0] === 'Andromeda');
            label(ctx, 'Andromeda', c.X(HUBBLE_1929[at][1]) + 9, c.Y(HUBBLE_1929[at][2]) + 4, INK.dim, 'left', SMALL);
          } else {
            c.curve(curve, INK.standard, 1.6, [5, 4]);
            MODERN.forEach((p) => c.dot(p.d, p.v, INK.data, 4));
            c.dot(1, 200, INK.here, 3);
            label(ctx, '← all of Hubble’s plot fits in this dot', c.X(0) + 12, c.bottom - 9, INK.here, 'left', SMALL);
          }
        }}
      />
      <DemoControls>
        <Legend>
          <Key colour={INK.data} dot>{old ? '24 galaxies, 1929' : 'supernovae in 16 groups, 2023'}</Key>
          <Key colour={INK.model}>your line</Key>
          {!old && <Key colour={INK.standard} dashed>a universe with matter and dark energy</Key>}
        </Legend>
        <OptionGroup aria-label="Data" value={era} onValueChange={(v) => { setEra(v); setSlope(v === '1929' ? 250 : 50); }} options={[{ value: '1929', label: 'Hubble, 1929' }, { value: 'now', label: 'Union3, 2023' }]} />
        <LabeledSlider label="Slope: the Hubble constant" value={k} min={old ? 0 : 20} max={old ? 600 : 100} step={old ? 5 : 0.5} displayValue={`${fmt(k, old ? 0 : 1)} km/s/Mpc`} onValueChange={setSlope} />
        <div className="grid grid-cols-2 gap-3">
          <DemoStat value={k > 1 ? `${fmt(hubbleGyr(k), 1)} bn years` : '—'} label="ago everything was together, at a steady speed" />
          <DemoStat value={`${fmt(k * 0.306601, old ? 0 : 1)} km/s`} label="more for every million light years" />
        </div>
        <Callout>
          {old ? (
            good ? <>That is about where Hubble drew his. The pattern was right and the scale was wrong: he took the galaxies to be seven times nearer than most of them are. By his slope the universe was {fmt(hubbleGyr(Math.max(1, k)), 1)} billion years old, younger than the rocks of the Earth.</> : <>Drag the ring until the line runs through the middle of the points. Notice Andromeda and a few others below zero: near by, galaxies’ own motions win over the expansion.</>
          ) : good ? <>Near by, the points follow your line. Farther out they bend away to the right. This light is billions of years old, and the bend shows how fast space was growing then. It holds the evidence for{' '}dark energy.</> : <>The farthest group here is two thousand times as far as the end of Hubble’s plot. Fit the line to the nearest points, close to the corner, and see what the far ones do.</>}
        </Callout>
        <p className="text-xs leading-relaxed text-muted-foreground">Edwin Hubble, 1929, Table 1; most speeds were measured by Vesto Slipher. Union3: D. Rubin and colleagues, MIT licence; its distances need a scale, set here with H<sub>0</sub> = 73.5.</p>
      </DemoControls>
    </DemoFrame>
  );
}
