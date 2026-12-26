'use client';

import { useMemo, useState } from 'react';
import { holdEnds } from '@/lib/pdes/heat';
import { SWING } from '../shared/colours';
import { CurvePad, sample } from '../shared/CurvePad';
import { ActionButton, Callout, clamp, DemoControls, DemoFrame, DemoNote, DemoStat, disc, fmt, INK, Key, label, LabeledSlider, Legend, paintGrid, Panel, Row, Scale, Stage, Stats, ToggleButton } from '../shared/kit';

const [NX, NT] = [96, 120];
/** The start in the middle third, the two ends through time in the outer thirds, the later the farther out. */
const EDGE = 2 * NT + NX;
const STARTS: Record<string, (x: number) => number> = {
  hill: (x) => (x < 1 / 3 ? -0.5 * Math.sin(9 * x) : x > 2 / 3 ? 0.45 * Math.sin(22 * (x - 2 / 3)) : 0.85 * Math.sin(3 * Math.PI * (x - 1 / 3)) ** 2),
  ends: (x) => (x < 1 / 3 ? 0.9 * (1 - 3 * x) : x > 2 / 3 ? -0.9 * (3 * x - 2) : 0),
};
/** The hottest and the coldest moment of a rod always lie on the edge of its history, unless there is a heater. */
export function MaximumDemo() {
  const [edge, setEdge] = useState(() => sample(STARTS.hill, EDGE));
  const [heater, setHeater] = useState(false);
  const [power, setPower] = useState(1.5);
  const { rows, hot, cold } = useMemo(() => {
    let u: Float64Array = Float64Array.from({ length: NX }, (_, i) => edge[NT + i]);
    const rows = [u];
    for (let k = 1; k < NT; k++) {
      // Two half steps for each row.
      for (let s = 0; s < 2; s++) u = holdEnds(u, 6, edge[NT - k], edge[NT + NX - 1 + k], heater ? (i) => 0.006 * power * Math.exp(-(((i - NX * 0.6) / 7) ** 2)) : undefined);
      rows.push(u);
    }
    const find = (sign: number) => {
      let best = { v: -Infinity, x: 0, k: 0 };
      rows.forEach((r, k) => r.forEach((v, x) => { if (sign * v > best.v + 1e-9) best = { v: sign * v, x, k }; }));
      return { ...best, v: sign * best.v, inside: best.k > 0 && best.x > 0 && best.x < NX - 1 };
    };
    return { rows, hot: find(1), cold: find(-1) };
  }, [edge, heater, power]);
  const where = (p: { x: number; k: number; inside: boolean }) => (p.inside ? 'inside the picture' : p.k === 0 ? 'at the start' : p.x === 0 ? 'at the first end' : 'at the second end');
  return (
    <DemoFrame>
      <CurvePad
        label="Temperatures along the edge"
        values={edge}
        onChange={setEdge}
        axes={{ x: [0, 1], y: [-1, 1], left: 14, right: 14, top: 26, bottom: 16, yTicks: [0], yName: 'draw everything that you may choose' }}
        height={(w) => clamp(w * 0.28, 160, 220)}
        extra={(c, ctx) => {
          c.upright(NT / EDGE, INK.wall, [], 1.2);
          c.upright((NT + NX) / EDGE, INK.wall, [], 1.2);
          const y = c.bottom - 8;
          label(ctx, 'first end, in time ←', c.X(1 / 6), y, INK.dim, 'center');
          label(ctx, 'start', c.X(0.5), y, INK.dim, 'center');
          label(ctx, '→ second end', c.X(5 / 6), y, INK.dim, 'center');
        }}
      />
      <Panel title="The whole history of the rod: place across, time upwards">
        <Stage
          label={`Hottest point ${where(hot)}, coldest ${where(cold)}`}
          height={(w) => clamp(w * 0.5, 240, 380)}
          draw={(ctx, w, h) => {
            paintGrid(ctx, NX, NT, (_, x, y) => 0.5 + 0.5 * clamp(rows[NT - 1 - y][x], -1, 1), SWING, { x: 14, y: 8, w: w - 28, h: h - 22 });
            const at = (p: { x: number; k: number }): [number, number] => [14 + ((p.x + 0.5) / NX) * (w - 28), 8 + (1 - (p.k + 0.5) / NT) * (h - 22)];
            for (const [p, name] of [[hot, 'hottest'], [cold, 'coldest']] as const) {
              const [x, y] = at(p);
              disc(ctx, x, y, 8, INK.background);
              disc(ctx, x, y, 5.5, p.inside ? INK.warn : INK.exact);
              label(ctx, name, clamp(x, 34, w - 34), y > h / 2 ? y - 16 : y + 18, INK.exact, 'center');
            }
          }}
        />
      </Panel>
      <DemoControls>
        <Legend>
          <Scale colours={SWING} from="cold" to="hot" />
          <Key colour={INK.exact} dot>extreme on the edge</Key>
          <Key colour={INK.warn} dot>extreme inside</Key>
        </Legend>
        <Row>
          <ToggleButton aria-label="Heater inside the rod" pressed={heater} onPressedChange={setHeater}>Heater inside the rod</ToggleButton>
          <ActionButton onClick={() => setEdge(sample(STARTS.hill, EDGE))}>A hot start</ActionButton>
          <ActionButton onClick={() => setEdge(sample(STARTS.ends, EDGE))}>Ends that drift apart</ActionButton>
        </Row>
        {heater && <LabeledSlider label="Power of the heater" value={power} min={0.1} max={4} step={0.1} displayValue={fmt(power, 1)} onValueChange={setPower} />}
        <Stats>
          <DemoStat value={fmt(hot.v, 2)} label={`hottest, ${where(hot)}`} alarming={hot.inside} />
          <DemoStat value={fmt(cold.v, 2)} label={`coldest, ${where(cold)}`} alarming={cold.inside} />
        </Stats>
        <Callout>
          {heater
            ? hot.inside
              ? 'The heater has beaten the principle: now the hottest moment lies inside. The law with a source is a different law.'
              : 'The heater is on but too weak: the edge is still hotter than anything inside.'
            : 'However you draw the edge, both white dots stay on it. A hottest point inside would be hotter than its neighbours, so it would be cooling, so it was hotter a moment ago.'}
        </Callout>
        <DemoNote>A square of {NX} × {NT} steps, each solved so that no rounding of time can create a new extreme.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
