'use client';

import { useRef, useState } from 'react';
import { DemoControls, DemoFrame, DemoStat, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { sagnac, sagnacSeconds } from '@/lib/relativity/acceleration';
import { Callout, disc, drawClock, fmt, INK, Key, label, Legend, line, Pair, Panel, PlayButtons, polyline, sci, SMALL, Stage, useRunning, useSimLoop } from '../shared/kit';

const TAU = 2 * Math.PI;
const N = 12;
/** Light sent both ways round a turning ring comes back at two different times, and so do clocks set hand to hand. */
export function SpinningRingDemo() {
  const box = useRef<HTMLDivElement>(null);
  const [beta, setBeta] = useState(0.25);
  const [show, setShow] = useState<'race' | 'clocks'>('race');
  const [t, setT] = useState(4.2);
  const [running, setRunning] = useRunning();
  const s = sagnac(1, beta);
  const end = Math.max(s.withSpin, s.against) + 1.2;
  useSimLoop((dt) => setT((v) => (v > end ? 0 : v + 1.3 * dt)), running, box);
  const g = 1 / Math.sqrt(1 - beta * beta);
  const spin = beta * t;
  const co = Math.min(t, s.withSpin);
  const counter = Math.min(t, s.against);
  const still = Math.abs(beta) < 0.003;
  // Walk round the rim handing on "now": each hop of length γ·TAU/N shifts the reading by β times it.
  const offset = (k: number) => (g * beta * TAU * k) / N;
  // A kilometre of fibre on a coil 10 cm across encloses length × diameter / 4.
  const fibre = sagnacSeconds((1000 * 0.1) / 4, (15 / 3600) * (Math.PI / 180));

  return (
    <DemoFrame>
      <div ref={box}>
        <Pair>
          <Panel title="The turning ring, from above">
            <Stage
              label="A turning ring with light going both ways round"
              height={() => 360}
              draw={(ctx, w, h) => {
                const R = Math.min(w, h) * 0.38;
                const [cx, cy] = [w / 2, h / 2];
                const at = (a: number, r = R): [number, number] => [cx + r * Math.sin(a), cy - r * Math.cos(a)];
                ctx.strokeStyle = 'rgba(232,121,249,0.45)';
                ctx.lineWidth = 9;
                ctx.beginPath();
                ctx.arc(cx, cy, R, 0, TAU);
                ctx.stroke();
                for (let k = 0; k < N; k++) line(ctx, ...at(spin + (TAU * k) / N, R - 5), ...at(spin + (TAU * k) / N, R * 0.86), INK.mover, 1.5);
                if (show === 'race') {
                  const trail = (a: number, r: number, colour: string) => polyline(ctx, Array.from({ length: 61 }, (_, i) => at((a * i) / 60, r)), colour, 3);
                  trail(co, R * 1.1, INK.light);
                  trail(-counter, R * 0.93, INK.exact);
                  disc(ctx, ...at(co, R * 1.1), 6, INK.light);
                  disc(ctx, ...at(-counter, R * 0.93), 6, INK.exact);
                  disc(ctx, ...at(0, R * 1.2), 3, INK.home);
                  label(ctx, 'start', at(0, R * 1.2)[0] + 8, at(0, R * 1.2)[1], INK.home, 'left', SMALL);
                } else
                  for (let k = 0; k <= N; k++) {
                    const [x, y] = at(spin + (TAU * k) / N, k === N ? R * 0.68 : R);
                    drawClock(ctx, x, y, 14, (t / g + offset(k)) / 6 + 100, k === 0 ? INK.event : k === N ? INK.data : INK.mover);
                  }
                disc(ctx, ...at(spin), 7, INK.mover);
                label(ctx, show === 'race' ? (t >= s.withSpin && t >= s.against ? 'both back' : t >= s.against ? 'one is back' : 'racing') : 'back to the first', cx, cy, show === 'race' ? INK.text : INK.data, 'center', SMALL);
              }}
            />
          </Panel>
          <Panel title="The rim cut open and laid flat, time going up">
            <Stage
              label="Unrolled spacetime diagram of the rim with both light paths"
              height={() => 360}
              draw={(ctx, w, h) => {
                const m = 22;
                const X = (a: number) => m + ((w - 2 * m) * a) / TAU;
                const top = 1.05 * Math.max(s.withSpin, 7);
                const Y = (q: number) => h - 28 - ((h - 58) * q) / top;
                line(ctx, X(0), Y(0), X(0), Y(top), INK.home, 1, [3, 4]);
                line(ctx, X(TAU), Y(0), X(TAU), Y(top), INK.home, 1, [3, 4]);
                label(ctx, 'these two edges are the same place', w / 2, h - 10, INK.home, 'center', SMALL);
                label(ctx, 'time ↑', 6, 11, INK.dim, 'left', SMALL);
                /** A path at angular speed v, broken where it crosses the seam. */
                const wind = (v: number, a0: number, T: number, colour: string, width: number) => {
                  let piece: [number, number][] = [];
                  for (let i = 0; i <= 240; i++) {
                    const q = (T * i) / 240;
                    const a = (((a0 + v * q) % TAU) + TAU) % TAU;
                    const x = X(i === 0 ? a0 : a);
                    if (piece.length && Math.abs(piece[piece.length - 1][0] - x) > w / 2) {
                      polyline(ctx, piece, colour, width);
                      piece = [];
                    }
                    piece.push([x, Y(q)]);
                  }
                  polyline(ctx, piece, colour, width);
                };
                wind(beta, 0, Math.min(t, top), INK.mover, 3);
                if (show === 'race') {
                  if (co > 0) wind(1, 0, co, INK.light, 2.4);
                  if (counter > 0) wind(-1, TAU, counter, INK.exact, 2.4);
                  for (const [q, c] of [[s.withSpin, INK.light], [s.against, INK.exact]] as const) if (t >= q) disc(ctx, X((beta * q) % TAU), Y(q), 6, c);
                } else {
                  // The hand-to-hand "now" climbs as it goes round and misses its start.
                  const base = 0.9;
                  line(ctx, X(0), Y(base), X(TAU), Y(base + beta * TAU), INK.mover, 2, [7, 4]);
                  line(ctx, X(TAU), Y(base), X(TAU), Y(base + beta * TAU), INK.data, 5);
                  label(ctx, 'gap', X(TAU) - 10, Y(base + (beta * TAU) / 2), INK.data, 'right', SMALL);
                  disc(ctx, X(0), Y(base), 5, INK.event);
                }
              }}
            />
          </Panel>
        </Pair>
      </div>
      <DemoControls>
        <Legend>
          <Key colour={INK.mover}>a mark on the rim</Key>
          {show === 'race' ? (
            <>
              <Key colour={INK.light}>light going with the turn</Key>
              <Key colour={INK.exact}>light going against it</Key>
            </>
          ) : (
            <Key colour={INK.data}>the mismatch after one round</Key>
          )}
        </Legend>
        <OptionGroup aria-label="Experiment" value={show} onValueChange={setShow} options={[{ value: 'race', label: 'Race light both ways' }, { value: 'clocks', label: 'Set clocks hand to hand' }]} />
        <LabeledSlider label="Speed of the rim" value={beta} min={0} max={0.6} step={0.01} displayValue={`${fmt(beta, 2)} c`} onValueChange={setBeta} />
        <PlayButtons running={running} onToggle={() => setRunning(!running)} onReset={() => setT(0)} resetLabel="Start again" />
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={fmt(s.withSpin / g, 2)} label="round with the turn, by a rim clock" />
          <DemoStat value={fmt(s.against / g, 2)} label="round against it, by a rim clock" />
          <DemoStat value={fmt(show === 'race' ? s.rimDifference : s.gap, 2)} label={show === 'race' ? 'one behind the other' : 'clocks fail to match by'} tone="rose" />
          <DemoStat value={fmt(s.rimLength, 2)} label={`rim measured by riders; at rest ${fmt(TAU, 2)}`} />
        </div>
        <Callout>
          {still ? (
            <>A ring at rest: both flashes come back together. Set it turning.</>
          ) : show === 'race' ? (
            <>
              The mark on the rim runs away from one flash and towards the other, so they return {fmt(s.rimDifference, 2)} apart. Those riding on the rim, in a closed box, can tell from this that they are turning. In a fibre-optic gyroscope with a kilometre of fibre on a coil 10 centimetres across, the Earth’s own turning makes a difference of {sci(fibre)} seconds, and it is measured.
            </>
          ) : (
            <>
              Each rider sets their clock by the neighbour behind, allowing for the light travel time between them. All goes well until the last hands back to the first, and the two differ by {fmt(s.gap, 2)}. Riders on a turning rim cannot share one “now”. The Earth turns too, so clocks around it are set by its centre’s time instead.
            </>
          )}
        </Callout>
      </DemoControls>
    </DemoFrame>
  );
}
