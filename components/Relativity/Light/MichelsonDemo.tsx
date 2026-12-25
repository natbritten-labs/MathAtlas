'use client';

import { useState } from 'react';
import { DemoControls, DemoFrame, DemoNote, DemoStat, OptionGroup } from '@/components/shared/DemoControls';
import { EVENING, etherShift, foldedMean, halfTurnAmplitude, NOON, ORBITAL_BETA } from '@/lib/relativity/michelson';
import { arrow, BOLD, Callout, clamp, disc, drawAxes, drawCurve, fmt, Grip, INK, Keep, Key, label, LabeledSlider, Legend, line, makePlot, Pair, Panel, SMALL, Stage } from '../shared/kit';

const DATA = { noon: foldedMean(NOON), evening: foldedMean(EVENING) };
const KMS = 299792.458;
const wrap = (a: number) => ((a % (2 * Math.PI)) + 2 * Math.PI) % (2 * Math.PI);

/** The interferometer seen from above, the pattern it makes, and the readings of July 1887. */
export function MichelsonDemo() {
  const [heading, setHeading] = useState(0.5);
  const [wind, setWind] = useState(30);
  const [run, setRun] = useState<'noon' | 'evening'>('noon');
  const [turned, setTurned] = useState(0.5);
  const beta = wind / KMS;
  const shift = etherShift(beta, heading);
  const amplitude = etherShift(beta, 0);
  const seen = halfTurnAmplitude(DATA[run]);
  const limit = ORBITAL_BETA * KMS * Math.sqrt(seen / etherShift(ORBITAL_BETA, 0));
  const turn = (a: number) => {
    const d = Math.atan2(Math.sin(a - heading), Math.cos(a - heading));
    setTurned((t) => Math.min(99, t + Math.abs(d)));
    setHeading(wrap(a));
  };
  const table = (w: number, h: number) => ({ cx: w / 2, cy: h / 2 + 4, R: Math.min(w, h) * 0.4 });

  return (
    <DemoFrame>
      <Pair>
        <Panel title="The apparatus from above. Turn the stone." tone={INK.home}>
          <Stage
            label="Two arms at right angles on a turning stone, with an ether wind blowing past"
            height={() => 300}
            draw={(ctx, w, h) => {
              const { cx, cy, R } = table(w, h);
              // The supposed wind.
              for (let k = 0; k < 7; k++) {
                const y = 24 + (k * (h - 40)) / 6;
                const len = 10 + wind * 0.7;
                if (wind > 0) arrow(ctx, 10, y, 10 + len, y, 'rgba(148,163,184,0.45)', 1.4, 6);
              }
              disc(ctx, cx, cy, R * 1.08, '#1e293b');
              disc(ctx, cx, cy, R * 1.02, '#111827');
              const c = Math.cos(heading);
              const s = Math.sin(heading);
              const P = (u: number, v: number): [number, number] => [cx + R * (u * c + v * s), cy - R * (u * s - v * c)];
              const to = (a: [number, number], b: [number, number], colour: string, width: number) => line(ctx, a[0], a[1], b[0], b[1], colour, width);
              to(P(-0.85, 0.03), P(0, 0.03), INK.light, 3);
              to(P(0, 0.03), P(0.85, 0.03), INK.light, 2.4);
              to(P(0, -0.85), P(0, 0.03), INK.exact, 2.4);
              to(P(0, 0.03), P(0, 0.85), INK.light, 2.4);
              to(P(0.85, -0.12), P(0.85, 0.16), INK.event, 4);
              to(P(-0.14, -0.85), P(0.14, -0.85), INK.event, 4);
              to(P(-0.1, -0.08), P(0.1, 0.12), INK.home, 3);
              disc(ctx, ...P(-0.85, 0.03), 6, INK.light);
              label(ctx, 'lamp', ...P(-0.7, 0.2), INK.light, 'center', SMALL);
              label(ctx, 'eye', ...P(0.17, 0.78), INK.dim, 'center', SMALL);
              if (wind > 0) label(ctx, 'supposed ether wind', 8, 12, INK.old, 'left', SMALL);
            }}
            overlay={(w, h) => {
              const { cx, cy, R } = table(w, h);
              const at = [cx + R * 1.12 * Math.cos(heading), cy - R * 1.12 * Math.sin(heading)];
              return <Grip x={at[0]} y={at[1]} colour={INK.home} name="Heading of the apparatus" value={`${Math.round((heading * 180) / Math.PI)} degrees`} onMove={(x, y) => turn(Math.atan2(cy - y, x - cx))} onNudge={(a, b) => turn(heading + ((a + b) * Math.PI) / 32)} />;
            }}
          />
        </Panel>
        <Panel title="Through the eyepiece, if the wind were real" tone={INK.light}>
          <Stage
            label="Interference fringes that slide as the apparatus turns"
            height={() => 300}
            draw={(ctx, w, h) => {
              const R = Math.min(w, h) * 0.42;
              const cx = w / 2;
              const cy = h / 2;
              const fringe = R / 2.2;
              ctx.save();
              ctx.beginPath();
              ctx.arc(cx, cy, R, 0, 2 * Math.PI);
              ctx.clip();
              for (let x = -R; x < R; x += 1.5) {
                const b = 0.5 + 0.5 * Math.cos(2 * Math.PI * (x / fringe - shift));
                ctx.fillStyle = `rgba(253, 224, 71, ${(0.04 + 0.9 * b * b).toFixed(3)})`;
                ctx.fillRect(cx + x, cy - R, 1.6, 2 * R);
              }
              ctx.restore();
              line(ctx, cx, cy - R - 8, cx, cy + R + 8, INK.data, 1.6);
              label(ctx, `moved ${fmt(shift, 2)} of a fringe`, cx, h - 12, INK.text, 'center');
            }}
          />
        </Panel>
      </Pair>
      <Stage
        label="Fringe shift against heading: the prediction swings, the measured readings stay near zero"
        height={() => 250}
        draw={(ctx, w, h) => {
          const top = Math.max(0.25, amplitude * 1.15);
          const p = makePlot(w, h, [0, 180], [-top, top], { left: 46, right: 22, top: 30, bottom: 40 });
          drawAxes(ctx, p, [0, 45, 90, 135, 180], [-0.4, -0.2, 0, 0.2, 0.4].filter((v) => Math.abs(v) <= top), { xLabel: 'heading of the apparatus, degrees', fmtX: (v) => `${v}°`, fmtY: (v) => fmt(v, 1) });
          label(ctx, 'fringes moved', 8, 14, INK.dim, 'left', SMALL);
          drawCurve(ctx, p, Array.from({ length: 91 }, (_, i) => [2 * i, etherShift(beta, (2 * i * Math.PI) / 180)]), INK.old, 2.5, [7, 5]);
          const pts = DATA[run].map((v, i) => [i * 22.5, v] as [number, number]);
          drawCurve(ctx, p, pts, INK.data, 1.5);
          for (const [x, y] of pts) disc(ctx, p.x(x), p.y(y), 4.5, INK.data);
          const deg = (((heading * 180) / Math.PI) % 180 + 180) % 180;
          line(ctx, p.x(deg), p.top, p.x(deg), p.top + p.height, INK.home, 1.5);
          disc(ctx, p.x(deg), p.y(clamp(shift, -top, top)), 5, INK.home);
          label(ctx, 'measured, 1887', p.x(90), p.y(0) - 16, INK.data, 'center', BOLD);
        }}
      />
      <DemoControls>
        <Legend>
          <Key colour={INK.old} dashed>expected from an ether wind</Key>
          <Key colour={INK.data} dot>Michelson and Morley’s readings</Key>
          <Key colour={INK.home}>your heading</Key>
        </Legend>
        <div className="grid gap-4 sm:grid-cols-2">
          <LabeledSlider label="Speed of the supposed wind" value={wind} min={0} max={45} step={1} displayValue={`${wind} km/s`} onValueChange={setWind} />
          <OptionGroup aria-label="Readings" value={run} onValueChange={setRun} options={[{ value: 'noon', label: 'Noon readings' }, { value: 'evening', label: 'Evening readings' }]} />
        </div>
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={fmt(2 * amplitude, 2)} label="swing expected, in fringes" />
          <DemoStat value={fmt(2 * seen, 3)} label="half-turn swing in the readings" tone="rose" />
          <DemoStat value={`${fmt(limit, 0)} km/s`} label="wind that would explain them" />
        </div>
        <Callout>
          {wind === 0 ? (
            <>With no wind the pattern stands still however you turn the stone, which is what Michelson and Morley saw.</>
          ) : turned < 2 ? (
            <>The Earth goes round the Sun at 30 km/s, so that much wind was expected. Turn the stone a quarter turn and watch the pattern slide by {fmt(2 * amplitude, 2)} of a fringe.</>
          ) : (
            <>
              A wind of {wind} km/s would slide the pattern by {fmt(2 * amplitude, 2)} of a fringe every quarter turn. The {run} readings repeat with the half turn by only {fmt(2 * seen, 3)}
              {amplitude > seen ? `, ${fmt(amplitude / seen, 0)} times less` : ', so a wind this gentle could not be ruled out'}.
            </>
          )}
        </Callout>
        <DemoNote>
          Readings: Michelson and Morley, Philosophical Magazine 24, 449 (1887), mean of three runs, with the steady drift removed and the two half turns averaged, as in the paper. The light travelled about 11 metres along each arm.
        </DemoNote>
      </DemoControls>
      <Keep name="heading" value={heading} min={-7} max={7} onRestore={setHeading} />
    </DemoFrame>
  );
}
