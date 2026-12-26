'use client';

import { useMemo, useState } from 'react';
import { cook, EGG, eggMeans, newEgg, shellRadius } from '@/lib/pdes/heat';
import { cssAt, EMBER } from '../shared/colours';
import { CurvePad, sample } from '../shared/CurvePad';
import { ActionButton, Callout, clamp, DemoControls, DemoFrame, DemoNote, DemoStat, fmt, INK, Key, label, LabeledSlider, Legend, Pair, Panel, Row, Scale, Stage, Stats, type Points } from '../shared/kit';

const MINUTES = 40;
const N = 401;
/** Water temperature through time: hot until `end`, then a cold tap. */
const until = (hot: number, end: number) => (m: number) => (m <= end ? hot : 15);
const PLANS: { name: string; plan: (m: number) => number }[] = [
  { name: '32 minutes in turns', plan: (m) => (m < 32 ? (Math.floor(m / 2) % 2 ? 30 : 100) : 15) },
  { name: 'Hard-boiled, 12 minutes', plan: until(100, 12) },
  { name: 'Soft, 6 minutes', plan: until(100, 6) },
  { name: 'A warm bath at 65 °C', plan: () => 65 },
];
/** An egg in water whose temperature the reader draws. */
export function CookEggDemo() {
  const [water, setWater] = useState(() => sample((x) => PLANS[0].plan(x * MINUTES), N));
  const [minute, setMinute] = useState(32);
  const run = useMemo(() => {
    const egg = newEgg();
    const now: Float64Array[] = [];
    const most: Float64Array[] = [];
    const means: { white: number; yolk: number }[] = [];
    for (let k = 0; k < N; k++) {
      now.push(egg.u.slice());
      most.push(egg.most.slice());
      means.push(eggMeans(egg.u));
      for (let s = 0; s < 3; s++) cook(egg, water[k], (60 * MINUTES) / (N - 1) / 3);
    }
    return { now, most, means };
  }, [water]);
  const k = Math.round((minute / MINUTES) * (N - 1));
  const { yolk, white } = eggMeans(run.most[k]);
  const shade = (t: number) => cssAt(EMBER, clamp(t / 100, 0, 1));
  const line = (f: (i: number) => number): Points => Array.from({ length: N }, (_, i) => [(i / (N - 1)) * MINUTES, f(i)] as const);
  // How often the water has gone from hot to cool or back by now.
  let switches = 0;
  for (let i = 1; i <= k; i++) if (water[i] > 65 !== water[i - 1] > 65) switches++;
  const whiteText = white < 62 ? 'raw in places' : white < 78 ? 'just set' : 'firm';
  const yolkText = yolk < 62 ? 'runny' : yolk < 70 ? 'creamy' : yolk < 80 ? 'firm' : 'dry and crumbly';
  return (
    <DemoFrame>
      <CurvePad
        label="Temperature of the water through 40 minutes"
        values={water}
        onChange={setWater}
        axes={{ x: [0, MINUTES], y: [0, 105], xTicks: [0, 10, 20, 30, 40], yTicks: [0, 30, 65, 100], yText: (v) => `${v}°`, yName: 'draw the temperature of the water', xName: 'minutes', bottom: 38 }}
        height={(w) => clamp(w * 0.34, 210, 280)}
        extra={(c) => {
          c.curve(line((i) => run.means[i].white), INK.exact, 2);
          c.curve(line((i) => run.means[i].yolk), INK.now, 2.6);
          c.upright(minute, INK.other, [], 1.5);
        }}
      />
      <Pair>
        <Panel title={`Temperature inside after ${fmt(minute, 0)} minutes`}>
          <EggPicture values={run.now[k]} shade={shade} />
        </Panel>
        <Panel title="The hottest that each layer has been so far">
          <EggPicture values={run.most[k]} shade={shade} />
        </Panel>
      </Pair>
      <DemoControls>
        <Legend>
          <Key colour={INK.start}>water</Key>
          <Key colour={INK.exact}>white, on average</Key>
          <Key colour={INK.now}>yolk, on average</Key>
          <Scale colours={EMBER} from="0°" to="100 °C" />
        </Legend>
        <Row>
          {PLANS.map((p) => (
            <ActionButton key={p.name} onClick={() => setWater(sample((x) => p.plan(x * MINUTES), N))}>{p.name}</ActionButton>
          ))}
        </Row>
        <LabeledSlider label="Open the egg after" value={minute} min={0} max={MINUTES} step={1} displayValue={`${minute} min`} onValueChange={setMinute} />
        <Stats>
          <DemoStat value={`${fmt(white, 0)} °C`} label={`hottest so far in the white: ${whiteText}`} />
          <DemoStat value={`${fmt(yolk, 0)} °C`} label={`hottest so far in the yolk: ${yolkText}`} />
        </Stats>
        <Callout>
          {white - yolk > 14
            ? 'The white has been much hotter than the yolk. The heat equation lets the outside follow the water and gives the middle only a late, softened copy.'
            : white - yolk < 6
              ? 'White and yolk have had nearly the same heat, so they cannot both be at their best: the white needs more than the yolk.'
              : switches > 5
                ? 'White hotter than yolk by some ten degrees: close to what each of them wants. The middle never notices the switches between hot and cold. It feels only their average.'
                : `White hotter than yolk by some ten degrees.${yolk > 70 ? ' But both have become so hot that the yolk is no longer creamy.' : ''} The middle follows the water late and softly.`}
        </Callout>
        <DemoNote>
          The egg is a ball {2 * EGG.radius} mm across with a yolk of {2 * EGG.yolk} mm, heat moves by conduction alone, and the shell takes the temperature of the water at once. The words for “set” and “creamy” are rough: how long an egg stays hot matters as well.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
function EggPicture({ values, shade }: { values: Float64Array; shade: (t: number) => string }) {
  return (
    <Stage
      label={`An egg cut open: ${fmt(values[0], 0)} degrees in the middle, ${fmt(values[values.length - 1], 0)} at the rim`}
      height={(w) => clamp(w * 0.55, 170, 240)}
      draw={(ctx, w, h) => {
        const unit = (h * 0.42) / EGG.radius;
        for (let i = values.length - 1; i >= 0; i--) {
          const r = shellRadius(i) + EGG.radius / values.length / 2;
          ctx.fillStyle = shade(values[i]);
          ctx.beginPath();
          ctx.ellipse(w / 2, h / 2, r * unit * 1.18, r * unit, 0, 0, 2 * Math.PI);
          ctx.fill();
        }
        ctx.setLineDash([4, 4]);
        ctx.strokeStyle = INK.exact;
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.ellipse(w / 2, h / 2, EGG.yolk * unit * 1.18, EGG.yolk * unit, 0, 0, 2 * Math.PI);
        ctx.stroke();
        ctx.setLineDash([]);
        label(ctx, `${fmt(values[0], 0)}°`, w / 2, h / 2, INK.exact, 'center');
        label(ctx, 'dashed: edge of the yolk', 8, h - 10, INK.dim, 'left');
      }}
    />
  );
}
