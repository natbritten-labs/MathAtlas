'use client';

import React, { useMemo, useRef, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoNote, DemoStat, LabeledSlider } from '@/components/shared/DemoControls';
import { fixed, niceTicks, sig } from '@/components/QFT/Vacuum/plot';
import { type Body, type Pair, createPair, entropyOf, hop, slopeOf, splitsOf, temperatureAt } from '@/lib/thermo/entropy';
import { INK, arrow, disc, drawAxes, drawCurve, label, makePlot, useAnimationLoop, useCanvas } from '../shared/canvas';
import { Key, Legend, clamp } from '../shared/ui';
import { line, useVisible } from '../Gas/shared';
import { SMALL, drawQuanta, drawTangent, signedSig, temperatureText, title, useDrag, useRedraw } from './shared';

/** Spins in a field can hold only so much energy, so their entropy turns over and its slope, 1/T, goes negative. */

const SPINS = 100;
const MARGIN = { left: 60, right: 16, top: 14, bottom: 38 };
const SWEEPS = 1.1;
const SAMPLE = 0.1;

interface Record {
  t: number;
  spins: number;
  solid: number;
}
interface Sim {
  pair: Pair;
  t: number;
  next: number;
  record: Record[];
  before: number;
  qStart: number;
}

const a: Body = { kind: 'spins', n: SPINS };

function makeSim(b: Body, qA: number, qB: number, seed: number): Sim {
  const pair = createPair(a, b, qA, qB, seed);
  return { pair, t: 0, next: 0, record: [], before: entropyOf(a, qA) + entropyOf(b, qB), qStart: qA };
}

export function NegativePanel() {
  const [nB, setNB] = useState(50);
  const [qA, setQA] = useState(86);
  const [qB, setQB] = useState(30);
  const [touching, setTouching] = useState(false);
  const [tick, redraw] = useRedraw();
  const [visible, watch] = useVisible();
  const seed = useRef(31);
  const owed = useRef(0);
  const b: Body = useMemo(() => ({ kind: 'solid', n: nB }), [nB]);
  const ref = useRef<Sim | null>(null);
  ref.current ??= makeSim(b, qA, qB, seed.current);
  const s = ref.current;

  const rebuild = (body: Body, spins: number, solid: number) => {
    seed.current++;
    ref.current = makeSim(body, spins, solid, seed.current);
    setTouching(false);
    redraw();
  };
  const setSpins = (v: number) => {
    const next = clamp(Math.round(v), 0, SPINS);
    if (next === qA && !touching && s.t === 0) return;
    setQA(next);
    rebuild(b, next, qB);
  };

  useAnimationLoop((dt) => {
    const sim = ref.current;
    if (!sim) return;
    owed.current += dt * SWEEPS * sim.pair.quanta.length;
    const tries = Math.floor(owed.current);
    owed.current -= tries;
    hop(sim.pair, tries);
    sim.t += dt;
    if (sim.t >= sim.next) {
      sim.next = sim.t + SAMPLE;
      sim.record.push({ t: sim.t, spins: slopeOf(sim.pair.a, sim.pair.qA), solid: slopeOf(sim.pair.b, sim.pair.qB) });
      if (sim.record.length > 400) sim.record.shift();
    }
    redraw();
  }, touching && visible);

  const { pair } = s;
  const slopeA = slopeOf(a, pair.qA);
  const slopeB = slopeOf(b, pair.qB);
  const splits = useMemo(() => splitsOf(a, b, qA + qB), [b, qA, qB]);
  const equilibrium = slopeOf(b, qA + qB - splits.peak);
  const total = entropyOf(a, pair.qA) + entropyOf(b, pair.qB);
  const tall = Math.max(8, Math.ceil((1.6 * (qA + qB)) / nB) + 5);

  const curve = useMemo(() => Array.from({ length: SPINS + 1 }, (_, q): [number, number] => [q, entropyOf(a, q)]), []);
  const plotFor = (w: number, h: number) => makePlot(w, h, [0, SPINS], [0, 78], MARGIN);

  const curveRef = useCanvas(
    (ctx, w, h) => {
      const plot = plotFor(w, h);
      ctx.fillStyle = INK.hotSoft;
      ctx.globalAlpha = 0.35;
      ctx.fillRect(plot.x(SPINS / 2), plot.top, plot.width / 2, plot.height);
      ctx.globalAlpha = 1;
      drawAxes(ctx, plot, [0, 25, 50, 75, 100], niceTicks(0, 78, 4), {
        xLabel: 'energy of the spins, quanta',
        yLabel: 'entropy, k',
      });
      drawCurve(ctx, plot, curve, INK.entropy, 2.5);
      drawTangent(ctx, plot, pair.qA, entropyOf(a, pair.qA), slopeA, 16, slopeA < 0 ? INK.hot : INK.cold);
      label(ctx, 'T positive', plot.x(22), plot.top + plot.height - 14, INK.dim, 'center');
      label(ctx, 'T negative', plot.x(78), plot.top + plot.height - 14, INK.dim, 'center');
    },
    [tick, qA, qB, nB],
  );
  const drag = useDrag((x) => curveRef.current && setSpins(plotFor(curveRef.current.clientWidth, curveRef.current.clientHeight).xInv(x)));

  const pictureRef = useCanvas(
    (ctx, w, h) => {
      const side = Math.min(h - 88, w * 0.42);
      const x0 = 14;
      const y0 = 28;
      const cell = side / 10;
      for (let i = 0; i < SPINS; i++) {
        const cx = x0 + ((i % 10) + 0.5) * cell;
        const cy = y0 + (Math.floor(i / 10) + 0.5) * cell;
        const up = pair.quanta[i] > 0;
        arrow(ctx, cx, cy + (up ? 0.3 : -0.3) * cell, 0, (up ? -0.6 : 0.6) * cell, up ? INK.hot : INK.cold, 2);
      }
      label(ctx, `${SPINS} spins: ${pair.qA} quanta`, x0, 13, INK.text, 'left', SMALL);
      const left = x0 + side + 26;
      drawQuanta(ctx, pair.quanta, SPINS, nB, left, y0, w - left - 12, side, tall, INK.energy);
      label(ctx, `${nB} oscillators: ${pair.qB} quanta`, left, 13, INK.text, 'left', SMALL);
      if (touching || s.t > 0) line(ctx, left - 13, y0, left - 13, y0 + side, INK.energy, 3);
      // A ruler of hotness: −1/T runs smoothly from the coldest to the hottest.
      const y = y0 + side + 30;
      const rx = (beta: number) => clamp(w / 2 - (beta / 5) * (w / 2 - 20), 20, w - 20);
      const ramp = ctx.createLinearGradient(20, 0, w - 20, 0);
      ramp.addColorStop(0, INK.cold);
      ramp.addColorStop(1, INK.hot);
      ctx.fillStyle = ramp;
      ctx.fillRect(20, y - 2, w - 40, 4);
      line(ctx, w / 2, y - 6, w / 2, y + 6, INK.text, 1.5);
      label(ctx, 'colder', 20, y + 16, INK.cold, 'left', SMALL);
      label(ctx, 'T = ±∞', w / 2, y + 16, INK.dim, 'center', SMALL);
      label(ctx, 'hotter: negative T', w - 20, y + 16, INK.hot, 'right', SMALL);
      for (const [beta, name, colour, dy] of [
        [slopeA, 'spins', INK.other, -15],
        [slopeB, 'solid', INK.energy, -15],
      ] as const) {
        disc(ctx, rx(beta), y, 6, colour);
        const near = Math.abs(rx(slopeA) - rx(slopeB)) < 40;
        label(ctx, name, rx(beta) + (near ? (name === 'spins' ? 22 : -22) : 0), y + dy, colour, 'center', SMALL);
      }
    },
    [tick, qA, qB, nB, touching],
  );

  const traceRef = useCanvas(
    (ctx, w, h) => {
      const t1 = Math.max(12, s.t);
      const t0 = Math.max(0, t1 - 30);
      const first = [slopeOf(a, s.qStart), slopeOf(b, qB), equilibrium];
      const lo = Math.min(-0.5, ...first) - 0.4;
      const hi = Math.max(1, ...first) + 0.4;
      const plot = makePlot(w, h, [t0, t1], [lo, hi], MARGIN);
      drawAxes(ctx, plot, niceTicks(t0, t1, 5), niceTicks(lo, hi, 5), { xLabel: 'time, s', yLabel: '1/T = slope', fmtX: (v) => fixed(v, 0), fmtY: (v) => fixed(v, 1) });
      line(ctx, plot.left, plot.y(0), plot.left + plot.width, plot.y(0), INK.axis, 1);
      line(ctx, plot.left, plot.y(equilibrium), plot.left + plot.width, plot.y(equilibrium), INK.exact, 1.5, [6, 4]);
      drawCurve(ctx, plot, s.record.map((r) => [r.t, r.spins]), INK.other, 2);
      drawCurve(ctx, plot, s.record.map((r) => [r.t, r.solid]), INK.energy, 2);
      if (s.record.length === 0) {
        disc(ctx, plot.x(0), plot.y(slopeA), 4, INK.other);
        disc(ctx, plot.x(0), plot.y(slopeB), 4, INK.energy);
        title(ctx, plot, 'touch them together to start', INK.dim);
      }
    },
    [tick, qA, qB, nB],
  );

  const moved = s.qStart - pair.qA;
  return (
    <div ref={watch}>
      <div style={{ background: INK.background }}>
        <div className="grid md:grid-cols-2">
          <canvas
            ref={curveRef}
            className="h-[260px] w-full cursor-ew-resize touch-pan-y"
            role="img"
            aria-label={`Entropy of ${SPINS} spins against energy: it rises to a peak at half filling and falls again. The marker is at ${pair.qA} quanta, where the temperature is ${temperatureText(temperatureAt(a, pair.qA))}.`}
            {...drag}
          />
          <canvas
            ref={pictureRef}
            className="h-[260px] w-full"
            role="img"
            aria-label={`A grid of spins, ${pair.qA} of them up, beside ${nB} oscillators holding ${pair.qB} quanta, over a ruler of hotness.`}
          />
        </div>
        <canvas ref={traceRef} className="h-[220px] w-full" role="img" aria-label="One over temperature of the spins and of the solid against time, meeting at the predicted positive value." />
      </div>
      <DemoControls>
        <div className="flex flex-wrap gap-2">
          <ActionButton primary onClick={() => setTouching((v) => !v)}>
            {touching ? 'Separate them' : 'Touch them together'}
          </ActionButton>
          <ActionButton onClick={() => rebuild(b, qA, qB)}>Start again</ActionButton>
        </div>
        <div className="grid gap-4 sm:grid-cols-3">
          <LabeledSlider label="Energy in the spins at the start" value={qA} displayValue={`${qA} quanta`} min={0} max={SPINS} onValueChange={setSpins} tone="rose" />
          <LabeledSlider
            label="Energy in the solid at the start"
            value={qB}
            displayValue={`${qB} quanta`}
            min={0}
            max={400}
            step={5}
            onValueChange={(v) => {
              setQB(v);
              rebuild(b, qA, v);
            }}
            tone="orange"
          />
          <LabeledSlider
            label="Oscillators in the solid"
            value={nB}
            min={10}
            max={100}
            step={5}
            onValueChange={(v) => {
              setNB(v);
              rebuild({ kind: 'solid', n: v }, qA, qB);
            }}
          />
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={temperatureText(temperatureAt(a, pair.qA))} label="temperature of the spins" />
          <DemoStat value={temperatureText(temperatureAt(b, pair.qB))} label="temperature of the solid" tone="orange" />
          <DemoStat value={`${sig(1 / equilibrium, 3)}`} label="temperature predicted for both, at the peak of the total" tone="teal" />
          <DemoStat value={`${signedSig(total - s.before, 3)} k`} label={`total entropy gained; ${Math.abs(moved)} quanta have ${moved >= 0 ? 'left' : 'entered'} the spins`} tone="violet" />
        </div>
        <DemoCallout>
          {s.t > 0 ? (
            moved > 0 && s.qStart > SPINS / 2 ? (
              <>
                Energy leaves the spins, however hot the solid is. On the falling side of their curve the spins gain entropy by losing energy, and the solid
                gains by taking it. Both gain, so both sides want the same thing. A body with a negative temperature is hotter than one with any positive temperature.
              </>
            ) : (
              <>The two slopes are drawn together, and the total entropy climbs to its peak. Start the spins past the middle of their curve to see the strange side.</>
            )
          ) : slopeA < 0 ? (
            <>
              More than half the spins point the costly way. One more quantum leaves them fewer arrangements, not more: the slope, 1/T, is negative. Now touch them to
              the solid.
            </>
          ) : (
            <>Fewer than half the spins hold a quantum, and more energy means more arrangements: an ordinary positive temperature. Drag past the middle.</>
          )}
        </DemoCallout>
        <Legend>
          <Key colour={INK.entropy}>entropy of the spins</Key>
          <Key colour={INK.other}>spins</Key>
          <Key colour={INK.energy}>solid</Key>
          <Key colour={INK.exact} dashed>
            predicted
          </Key>
        </Legend>
        <DemoNote>
          Each spin holds one quantum (up, against the field) or none (down); an oscillator of the solid holds any number. Quanta of both are the same size.
          Temperatures are in quanta per k. Contact is the same random hopping of single quanta as before. A negative temperature needs a body with a most energy it
          can hold, cut off from everything else, so you will not meet one in a kettle.
        </DemoNote>
      </DemoControls>
    </div>
  );
}
