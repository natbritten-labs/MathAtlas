'use client';

import { useMemo, useState } from 'react';
import { tipPower, wedge, wedgeHeight, wedgeSlope } from '@/lib/pdes/limits';
import { EMBER } from '../shared/colours';
import { CurvePad, sample } from '../shared/CurvePad';
import { ActionButton, Callout, chart, DemoControls, DemoFrame, DemoNote, DemoStat, fmt, Grip, INK, Key, LabeledSlider, Legend, line, OptionGroup, Pair, paintGrid, Panel, Row, Scale, sci, Stage, Stats, tens, trace, clamp } from '../shared/kit';

const N = 128;
const RIM = 61;
const TERMS = 10;
const DEG = Math.PI / 180;
/** A membrane fixed along two walls that meet in a corner. How steep is it at the tip? */
export function CornerDemo() {
  const [degrees, setDegrees] = useState(270);
  const [rim, setRim] = useState(() => sample((x) => Math.sin(Math.PI * x), RIM));
  const [view, setView] = useState<'height' | 'slope'>('slope');
  const [zoom, setZoom] = useState(0);
  const angle = degrees * DEG;
  const w = useMemo(() => wedge(angle, rim, TERMS), [angle, rim]);
  const reach = 10 ** -zoom;
  const field = useMemo(() => Float64Array.from({ length: N * N }, (_, i) => {
    const [x, y] = [(((i % N) + 0.5) / N) * 2.1 - 1.05, 1.05 - ((Math.floor(i / N) + 0.5) / N) * 2.1];
    const r = Math.hypot(x, y);
    const a = (Math.atan2(y, x) + 2 * Math.PI) % (2 * Math.PI);
    if (r > 1 || a > angle) return NaN;
    return view === 'height' ? wedgeHeight(w, r * reach, a) : wedgeSlope(w, r * reach, a);
  }), [w, view, reach, angle]);
  const top = field.reduce((s, v) => (Number.isFinite(v) ? Math.max(s, Math.abs(v)) : s), 1e-12);
  const power = tipPower(angle);
  const at = (r: number) => wedgeSlope(w, r, angle / 2);
  const flat = !w.amounts.some((v) => Math.abs(v) > 1e-9);
  const turn = (px: number, py: number, W: number, H: number) => {
    const a = (Math.atan2(H / 2 - py, px - W / 2) / DEG + 360) % 360;
    setDegrees(clamp(Math.round(a < 15 ? (degrees > 180 ? 360 : 20) : a), 20, 360));
  };
  const shade = (v: number) => (view === 'height' ? 0.08 + (0.86 * Math.abs(v)) / top : 0.06 + 0.88 * Math.min(1, Math.abs(v) / 3));
  return (
    <DemoFrame>
      <Pair>
        <Panel title={zoom ? `The corner, enlarged ${tens(10 ** zoom)} times` : 'The membrane from above: turn the second wall'}>
          <Stage
            label={`A corner of ${degrees} degrees`}
            height={(W) => Math.min(W, 340)}
            draw={(ctx, W, H) => {
              const s = Math.min(W, H);
              const [cx, cy, R] = [W / 2, H / 2, s / 2.1];
              ctx.save();
              ctx.beginPath();
              ctx.moveTo(cx, cy);
              ctx.arc(cx, cy, R, 0, -angle, true);
              ctx.closePath();
              ctx.clip();
              paintGrid(ctx, N, N, (i) => (Number.isFinite(field[i]) ? shade(field[i]) : null), EMBER, { x: cx - s / 2, y: cy - s / 2, w: s, h: s });
              ctx.restore();
              line(ctx, cx, cy, cx + R, cy, INK.wall, 4);
              line(ctx, cx, cy, cx + R * Math.cos(angle), cy - R * Math.sin(angle), INK.wall, 4);
              ctx.strokeStyle = zoom ? INK.grid : INK.start;
              ctx.lineWidth = 2.5;
              ctx.beginPath();
              ctx.arc(cx, cy, R, 0, -angle, true);
              ctx.stroke();
            }}
            overlay={(W, H) => {
              const R = (Math.min(W, H) / 2.1) * 0.88;
              return <Grip x={W / 2 + R * Math.cos(angle)} y={H / 2 - R * Math.sin(angle)} colour={INK.exact} name="Second wall" value={`${degrees} degrees`} onMove={(x, y) => turn(x, y, W, H)} onNudge={(x, y) => setDegrees(clamp(degrees + 5 * (y - x), 20, 360))} />;
            }}
          />
        </Panel>
        <Panel title="How steep it is on the way to the tip">
          <Stage label="Slope against distance from the tip, on logarithmic scales" height={(W) => Math.min(W, 340)} draw={(ctx, W, H) => {
            const c = chart(ctx, W, H, { x: [1e-6, 1], y: [1e-3, 1e4], logX: true, logY: true, xTicks: [1e-6, 1e-4, 1e-2, 1], yTicks: [1e-2, 1, 100, 1e4], xText: tens, yText: tens, left: 46, xName: 'distance from the tip', yName: 'slope along the middle line' });
            if (flat) return;
            const lead = (Math.abs(w.amounts[0]) * Math.PI) / angle;
            if (lead > 1e-9) c.curve(trace((r) => lead * r ** power, 1e-6, 1, 60, true), INK.exact, 1.4, [5, 5]);
            c.curve(trace(at, 1e-6, 1, 120, true), power < 0 ? INK.warn : INK.now, 2.8);
            c.upright(reach, INK.start);
          }} />
        </Panel>
      </Pair>
      <CurvePad label="Height along the round rim" values={rim} pinned onChange={(v) => setRim(v)} axes={{ x: [0, 1], y: [-1, 1], left: 0, right: 0, top: 22, bottom: 6, yTicks: [0], yName: 'height along the round rim: draw it' }} height={() => 110} />
      <DemoControls>
        <Legend>
          <Scale colours={EMBER} from={view === 'slope' ? 'flat' : 'level with the walls'} to={view === 'slope' ? 'slope 3 or more' : 'highest here'} />
          <Key colour={INK.exact} dashed>r to the power {fmt(power, 2)}</Key>
          <Key colour={INK.start} dashed>edge of the enlarged picture</Key>
        </Legend>
        <Row>
          <OptionGroup aria-label="Colours show" options={[{ value: 'slope', label: 'Steepness' }, { value: 'height', label: 'Height' }]} value={view} onValueChange={setView} />
          {([['Inner corner', 90], ['Flat wall', 180], ['Jutting corner', 270], ['A crack', 360]] as const).map(([name, a]) => (
            <ActionButton key={name} onClick={() => setDegrees(a)}>{name}</ActionButton>
          ))}
        </Row>
        <LabeledSlider label="Angle" value={degrees} min={20} max={360} step={1} displayValue={`${degrees}°`} onValueChange={setDegrees} />
        <LabeledSlider label="Enlarge the tip" value={zoom} min={0} max={5} step={0.5} displayValue={`${tens(10 ** Math.round(zoom))} times`} onValueChange={setZoom} />
        <Stats>
          <DemoStat value={flat ? '0' : sci(at(1e-3), 1)} label="slope a thousandth from the tip" alarming={power < 0} />
          <DemoStat value={flat ? '0' : sci(at(1e-6), 1)} label="slope a millionth from the tip" alarming={power < 0} />
        </Stats>
        <Callout tone={power < -0.005 && !flat ? 'rose' : undefined}>
          {flat
            ? 'The rim is level, so the membrane is flat. Draw a rim.'
            : power < -0.005
              ? `The rim is smooth and the equation could not be simpler, yet the slope at the tip has no limit. ${degrees === 360 ? 'A crack is the worst corner of all, and that is one reason why cracks grow.' : 'Engineers round off such corners, because this is where things tear.'}`
              : power > 0.005
                ? 'The tip lies sheltered between its walls. The narrower the corner, the faster everything calms down towards it.'
                : 'On a flat wall nothing special happens: the slope tends to an ordinary number. This is the last angle at which it does.'}
        </Callout>
        <DemoNote>An exact sum of {TERMS} terms for Laplace’s equation in the sector. The jutting corner is wider than a half turn, measured inside the membrane. If the first term of the sum happens to be missing, the slope follows the next one.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
