'use client';

import { useMemo, useRef, useState } from 'react';
import { machAngle, windSpeed } from '@/lib/pdes/families';
import { SWING } from '../shared/colours';
import { CurvePad, sample } from '../shared/CurvePad';
import { ActionButton, Callout, chart, clamp, DemoControls, DemoFrame, DemoNote, DemoStat, fmt, INK, Key, label, LabeledSlider, Legend, line, paintGrid, PlayButtons, Row, Scale, Stage, Stats, ToggleButton, trace, useRunning, useSimLoop } from '../shared/kit';

const [NX, NY] = [170, 104];
const N = 81;
const PIECES = 40;
/** Half-thickness of the wing; everything is worked out for a wing this thin, and drawn thicker. */
const THIN = 0.05;
const WINGS: [string, (x: number) => number][] = [
  ['Lens', (x) => 4 * x * (1 - x)],
  ['Wedge', (x) => (x < 0.5 ? 2 * x : 2 - 2 * x)],
  ['Drop', (x) => 2.6 * Math.sqrt(Math.max(0, x)) * (1 - x)],
];
/** One equation that is elliptic below the speed of sound and hyperbolic above it. */
export function SoundBarrierDemo() {
  const [mach, setMach] = useState(0.6);
  const [wing, setWing] = useState(() => sample(WINGS[0][1], N));
  const [rings, setRings] = useState(true);
  const [clock, setClock] = useState(0);
  const [running, setRunning] = useRunning();
  const box = useRef<HTMLDivElement>(null);
  useSimLoop((dt) => setClock((c) => (c + dt) % 1000), running && rings, box);
  const near = Math.abs(mach - 1) < 0.035;
  const slope = useMemo(() => Float64Array.from({ length: PIECES }, (_, i) => THIN * PIECES * (wing[2 * (i + 1)] - wing[2 * i])), [wing]);
  const field = useMemo(() => (near ? null : Float64Array.from({ length: NX * NY }, (_, i) => windSpeed(slope, mach, ((i % NX) + 0.5) / 62 - 0.72, (NY / 2 - Math.floor(i / NX) - 0.5) / 62))), [slope, mach, near]);
  // Pressure drag on both sides: minus four times the added speed at the surface times the slope.
  const drag = useMemo(() => (near ? 0 : slope.reduce((s, q, i) => s - (4 * windSpeed(slope, mach, (i + 0.5) / PIECES, 1e-9) * q) / PIECES, 0)), [slope, mach, near]);
  const wild = mach > 0.8 && mach < 1.2;
  const text = near
    ? 'At the speed of sound itself the first term of the equation disappears, and this simple theory gives nonsense. Real air follows a law that is no longer linear.'
    : mach < 1
      ? 'The wing is felt everywhere, even far ahead of it. The air has been warned and makes room. In this theory a wing in smooth air feels no drag at all.'
      : `The air ahead knows nothing. All news stays inside a wedge that opens ${fmt((2 * machAngle(mach) * 180) / Math.PI, 0)}° behind the nose, and carrying it away costs power: the wing feels drag.`;
  return (
    <DemoFrame>
      <div ref={box}>
        <Stage
          label={`Air streaming past a wing at Mach ${fmt(mach, 2)}`}
          height={(w) => w * (NY / NX)}
          draw={(ctx, w, h) => {
            const s = (w / NX) * 62;
            const [X, Y] = [(x: number) => (x + 0.72) * s, (y: number) => h / 2 - y * s];
            if (field) paintGrid(ctx, NX, NY, (i) => 0.5 + 0.48 * Math.tanh(9 * field[i]), SWING, { x: 0, y: 0, w, h });
            if (rings) for (let k = 0; k < 9; k++) {
              // Rings of sound that left the nose earlier, swept downstream.
              const age = ((clock * 0.55 + k * 0.22) % 1.98) + 0.01;
              ctx.strokeStyle = `rgba(248, 250, 252, ${0.5 * (1 - age / 2)})`;
              ctx.lineWidth = 1.3;
              ctx.beginPath();
              ctx.arc(X(age * mach), Y(0), age * s, 0, 2 * Math.PI);
              ctx.stroke();
            }
            if (mach > 1 && !near) for (const side of [1, -1]) line(ctx, X(0), Y(0), X(3), Y(3 * side * Math.tan(machAngle(mach))), INK.other, 2);
            ctx.fillStyle = INK.wall;
            ctx.beginPath();
            const pts = Array.from(wing, (v, i) => [i / (N - 1), 0.1 * v] as const);
            pts.forEach(([x, y], i) => (i ? ctx.lineTo(X(x), Y(y)) : ctx.moveTo(X(x), Y(y))));
            [...pts].reverse().forEach(([x, y]) => ctx.lineTo(X(x), Y(-y)));
            ctx.fill();
            label(ctx, 'wind →', 10, 16, INK.exact);
            if (near) label(ctx, 'no answer from this theory', w / 2, 30, INK.warn, 'center');
          }}
        />
        <div className="grid gap-px bg-border md:grid-cols-2">
          <CurvePad label="Upper half of the wing" pinned values={wing} onChange={(v) => setWing(v.map((q) => clamp(q, 0, 1.2)))} axes={{ x: [0, 1], y: [0, 1.2], yTicks: [0], left: 14, right: 14, bottom: 12, yName: 'draw the upper half of the wing' }} height={() => 150} />
          <Stage
            label="Drag against speed"
            height={() => 150}
            draw={(ctx, w, h) => {
              const total = slope.reduce((s, q) => s + (q * q) / PIECES, 0);
              const top = Math.max(0.02, 4 * total * 1.6);
              const c = chart(ctx, w, h, { x: [0, 2.2], y: [0, top], xTicks: [0, 0.5, 1, 1.5, 2], left: 14, xName: 'speed of the wind, in units of the speed of sound', yName: 'drag in this theory' });
              ctx.fillStyle = INK.warnSoft;
              ctx.fillRect(c.X(0.8), c.top, c.X(1.2) - c.X(0.8), c.bottom - c.top);
              c.curve([[0, 0], [0.8, 0]], INK.now, 2.6);
              c.curve(trace((m) => (4 * total) / Math.sqrt(m * m - 1), 1.2, 2.2, 60), INK.now, 2.6);
              if (!near) c.dot(mach, clamp(drag, 0, top), INK.exact, 5);
            }}
          />
        </div>
      </div>
      <DemoControls>
        <Legend>
          <Scale colours={SWING} from="air slowed, high pressure" to="air sped up" />
          {rings && <Key colour={INK.exact}>rings of sound from the nose</Key>}
          {mach > 1 && <Key colour={INK.other}>edge of the wedge</Key>}
          <Key colour={INK.warn}>speeds at which this theory fails</Key>
        </Legend>
        <LabeledSlider label="Speed" value={mach} min={0} max={2.2} step={0.01} displayValue={`Mach ${fmt(mach, 2)}`} onValueChange={setMach} />
        <Row>
          <PlayButtons running={running} onToggle={() => setRunning(!running)} />
          <ToggleButton aria-label="Rings of sound" pressed={rings} onPressedChange={setRings}>Rings of sound</ToggleButton>
          {WINGS.map(([name, f]) => (
            <ActionButton key={name} onClick={() => setWing(sample(f, N))}>{name}</ActionButton>
          ))}
        </Row>
        <Stats>
          <DemoStat value={near ? '…' : mach < 1 ? 'elliptic' : 'hyperbolic'} label="kind of the equation" />
          <DemoStat value={near ? 'none' : fmt(drag, 3)} label="drag coefficient, from the pressure" />
        </Stats>
        <Callout tone={wild ? 'rose' : undefined}>{text}{wild && !near ? ' So close to the speed of sound, though, the theory of thin wings is not to be trusted.' : ''}</Callout>
        <DemoNote>(1 − M<sup>2</sup>)φ<sub>xx</sub> + φ<sub>yy</sub> = 0, for a wing {fmt(200 * THIN, 0)}% as thick as it is long, drawn twice as thick. Friction, lift and strong shock waves are left out. The blunt nose of the drop is more than a theory of small slopes can bear.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
