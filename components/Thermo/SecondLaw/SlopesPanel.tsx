'use client';

import React, { useMemo, useRef, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoNote, DemoStat, LabeledSlider } from '@/components/shared/DemoControls';
import { fixed, niceTicks, sig } from '@/components/QFT/Vacuum/plot';
import { type Body, type Pair, createPair, entropyOf, hop, slopeOf, splitSpread, splitsOf, temperatureAt } from '@/lib/thermo/entropy';
import { INK, arrow, disc, drawAxes, drawCurve, label, makePlot, useAnimationLoop, useCanvas } from '../shared/canvas';
import { Key, Legend, clamp } from '../shared/ui';
import { line, useVisible } from '../Gas/shared';
import { drawTangent, signedSig, title, useDrag, useRedraw } from './shared';

/** Two blocks of oscillators share a fixed energy. Each entropy curve has a slope, and the total peaks where the slopes agree. */

interface Setup {
  nA: number;
  nB: number;
  q: number;
}
const DEFAULT: Setup = { nA: 240, nB: 60, q: 300 };
const DEFAULT_SPLIT = 170;
/** Tries per unit of the pair per second of real time when heat is let flow. */
const SWEEPS = 1.4;

const MARGIN = { left: 58, right: 16, top: 14, bottom: 38 };

export function SlopesPanel() {
  const [setup, setSetup] = useState(DEFAULT);
  const [split, setSplit] = useState(DEFAULT_SPLIT);
  const [flowing, setFlowing] = useState(false);
  const [tick, redraw] = useRedraw();
  const [visible, watch] = useVisible();
  const pair = useRef<Pair | null>(null);
  const seed = useRef(11);
  const owed = useRef(0);

  const { nA, nB, q } = setup;
  const a: Body = useMemo(() => ({ kind: 'solid', n: nA }), [nA]);
  const b: Body = useMemo(() => ({ kind: 'solid', n: nB }), [nB]);
  const curves = useMemo(() => {
    const steps = Array.from({ length: q + 1 }, (_, i) => i);
    const splits = splitsOf(a, b, q);
    return {
      sA: steps.map((i): [number, number] => [i, entropyOf(a, i)]),
      sB: steps.map((i): [number, number] => [i, entropyOf(b, i)]),
      total: splits.total.map((s, i): [number, number] => [i, s]),
      splits,
      spread: splitSpread(splits),
    };
  }, [a, b, q]);

  const qA = flowing && pair.current ? pair.current.qA : split;
  const qB = q - qA;

  useAnimationLoop((dt) => {
    const p = pair.current;
    if (!p) return;
    owed.current += dt * SWEEPS * p.quanta.length;
    const tries = Math.floor(owed.current);
    owed.current -= tries;
    hop(p, tries);
    redraw();
  }, flowing && visible);

  const place = (next: number) => {
    setFlowing(false);
    setSplit(clamp(Math.round(next), 0, q));
  };
  const change = (part: Partial<Setup>) => {
    const next = { ...setup, ...part };
    setSetup(next);
    setSplit(clamp(Math.round((qA / Math.max(1, q)) * next.q), 0, next.q));
    setFlowing(false);
  };
  const start = () => {
    seed.current++;
    pair.current = createPair(a, b, qA, qB, seed.current);
    owed.current = 0;
    setFlowing(true);
  };
  const stop = () => {
    setSplit(qA);
    setFlowing(false);
  };

  const slopeA = slopeOf(a, qA);
  const slopeB = slopeOf(b, qB);
  const tA = temperatureAt(a, qA);
  const tB = temperatureAt(b, qB);
  // Move a visible parcel of quanta from the hotter block to the colder.
  const direction = slopeA >= slopeB ? 1 : -1;
  const parcel = Math.min(Math.max(1, Math.round(q / 15)), direction > 0 ? qB : qA);
  const gainA = parcel > 0 ? entropyOf(a, qA + direction * parcel) - entropyOf(a, qA) : 0;
  const gainB = parcel > 0 ? entropyOf(b, qB - direction * parcel) - entropyOf(b, qB) : 0;
  const { peak } = curves.splits;
  const settled = Math.abs(qA - curves.spread.mean) < Math.max(1, 2 * curves.spread.sd);
  const colourA = settled ? INK.text : slopeA > slopeB ? INK.cold : INK.hot;
  const colourB = settled ? INK.text : slopeA > slopeB ? INK.hot : INK.cold;
  const top = 1.08 * Math.max(curves.sA[q][1], curves.sB[q][1], 1);
  const plotFor = (w: number, h: number) => makePlot(w, h, [0, q], [0, top], MARGIN);

  const drawBlock = (ctx: CanvasRenderingContext2D, w: number, h: number, which: 'A' | 'B') => {
    const plot = plotFor(w, h);
    const first = which === 'A';
    const body = first ? a : b;
    const at = first ? qA : qB;
    const to = at + (first ? direction : -direction) * parcel;
    const colour = first ? colourA : colourB;
    drawAxes(ctx, plot, niceTicks(0, q, 4), niceTicks(0, top, 4), {
      xLabel: `energy of block ${which}, quanta`,
      yLabel: 'entropy, k',
      fmtX: (v) => fixed(v, 0),
      fmtY: (v) => fixed(v, 0),
    });
    drawCurve(ctx, plot, first ? curves.sA : curves.sB, INK.entropy, 2.5);
    const here = entropyOf(body, at);
    drawTangent(ctx, plot, at, here, slopeOf(body, at), q * 0.28, colour);
    if (parcel > 0 && to >= 0) {
      const there = entropyOf(body, to);
      line(ctx, plot.x(at), plot.y(here), plot.x(to), plot.y(here), INK.dim, 1, [3, 3]);
      arrow(ctx, plot.x(to), plot.y(here), 0, plot.y(there) - plot.y(here), INK.other, 2.5);
      const right = to > at;
      label(ctx, signedSig(there - here, 3), plot.x(to) + (right ? 8 : -8), (plot.y(here) + plot.y(there)) / 2, INK.other, right ? 'left' : 'right');
    }
    title(ctx, plot, `block ${which}: T = ${sig(first ? tA : tB, 3)}`, colour);
  };

  const aRef = useCanvas((ctx, w, h) => drawBlock(ctx, w, h, 'A'), [setup, qA, tick]);
  const bRef = useCanvas((ctx, w, h) => drawBlock(ctx, w, h, 'B'), [setup, qA, tick]);
  const totals = curves.total.map(([, s]) => s);
  const high = Math.max(...totals);
  const low = Math.min(...totals);
  const yRange: [number, number] = [low - 0.04 * (high - low + 1), high + 0.16 * (high - low + 1)];
  const totalRef = useCanvas(
    (ctx, w, h) => {
      const plot = makePlot(w, h, [0, q], yRange, MARGIN);
      drawAxes(ctx, plot, niceTicks(0, q, 5), niceTicks(yRange[0], yRange[1], 4), {
        xLabel: 'energy of block A (the rest is in B)',
        yLabel: 'total entropy, k',
        fmtX: (v) => fixed(v, 0),
        fmtY: (v) => fixed(v, 0),
      });
      line(ctx, plot.x(peak), plot.top, plot.x(peak), plot.top + plot.height, INK.exact, 1.5, [6, 4]);
      drawCurve(ctx, plot, curves.total, INK.entropy, 3);
      const y = plot.y(totals[qA]);
      disc(ctx, plot.x(qA), y, 6, INK.measured);
      if (!settled) {
        arrow(ctx, plot.x(qA), y - 14, direction * 34, 0, INK.hot, 3);
        label(ctx, 'heat', plot.x(qA) + direction * 40, y - 14, INK.hot, direction > 0 ? 'left' : 'right');
      }
      label(ctx, 'slopes agree', plot.x(peak) + (peak > q / 2 ? -6 : 6), plot.top + plot.height - 12, INK.exact, peak > q / 2 ? 'right' : 'left');
    },
    [setup, qA, tick],
  );

  const dragA = useDrag((x) => aRef.current && place(plotFor(aRef.current.clientWidth, aRef.current.clientHeight).xInv(x)));
  const dragB = useDrag((x) => bRef.current && place(q - plotFor(bRef.current.clientWidth, bRef.current.clientHeight).xInv(x)));
  const dragTotal = useDrag((x) => totalRef.current && place(plotFor(totalRef.current.clientWidth, totalRef.current.clientHeight).xInv(x)));

  return (
    <div ref={watch}>
      <div style={{ background: INK.background }}>
        <div className="grid md:grid-cols-2">
          <canvas
            ref={aRef}
            className="h-[230px] w-full cursor-ew-resize touch-pan-y"
            role="img"
            aria-label={`Entropy of block A against its energy, with the tangent at ${qA} quanta. Temperature ${sig(tA, 3)}.`}
            {...dragA}
          />
          <canvas
            ref={bRef}
            className="h-[230px] w-full cursor-ew-resize touch-pan-y"
            role="img"
            aria-label={`Entropy of block B against its energy, with the tangent at ${qB} quanta. Temperature ${sig(tB, 3)}.`}
            {...dragB}
          />
        </div>
        <canvas
          ref={totalRef}
          className="h-[250px] w-full cursor-ew-resize touch-pan-y"
          role="img"
          aria-label={`Total entropy against the energy of block A. The peak is at ${peak} quanta and the marker at ${qA}.`}
          {...dragTotal}
        />
      </div>
      <DemoControls>
        <div className="flex flex-wrap gap-2">
          <ActionButton primary onClick={flowing ? stop : start}>
            {flowing ? 'Stop the flow' : 'Let heat flow'}
          </ActionButton>
          <ActionButton onClick={() => { setSetup(DEFAULT); place(DEFAULT_SPLIT); }}>Big and cold, small and hot</ActionButton>
          <ActionButton onClick={() => { setSetup({ nA: 150, nB: 150, q: 300 }); setFlowing(false); setSplit(285); }}>Equal blocks, A hot</ActionButton>
          <ActionButton onClick={() => { setSetup({ nA: 6, nB: 4, q: 30 }); setFlowing(false); setSplit(4); }}>Ten oscillators</ActionButton>
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <LabeledSlider label="Energy in block A" value={qA} displayValue={`${qA} of ${q} quanta`} min={0} max={q} onValueChange={place} tone="orange" />
          <LabeledSlider label="Energy of the pair" value={q} displayValue={`${q} quanta`} min={10} max={600} step={10} onValueChange={(v) => change({ q: v })} tone="orange" />
          <LabeledSlider label="Oscillators in block A" value={nA} min={2} max={300} step={2} onValueChange={(v) => change({ nA: v })} />
          <LabeledSlider label="Oscillators in block B" value={nB} min={2} max={300} step={2} onValueChange={(v) => change({ nB: v })} />
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={`${sig(slopeA, 3)} k`} label={`slope for A: entropy per quantum. T_A = 1/slope = ${sig(tA, 3)}`} tone="violet" />
          <DemoStat value={`${sig(slopeB, 3)} k`} label={`slope for B: entropy per quantum. T_B = 1/slope = ${sig(tB, 3)}`} tone="violet" />
          <DemoStat value={`${signedSig(gainA + gainB, 3)} k`} label={`total, if ${parcel} quanta move to ${direction > 0 ? 'A' : 'B'}`} />
          <DemoStat value={`${fixed(curves.spread.mean, 1)} ± ${fixed(curves.spread.sd, 1)}`} label="energy of A if every arrangement is equally likely" tone="teal" />
        </div>
        <DemoCallout>
          {settled ? (
            <>
              The two tangents are equally steep. Whatever one block gains by a quantum the other loses, so there is nothing to be won by moving one. That is what equal
              temperatures means.{nA + nB < 30 ? ' With so few oscillators the split keeps wandering all the same.' : ''}
            </>
          ) : (
            <>
              Block {direction > 0 ? 'A' : 'B'} is on the steeper part of its curve: it is the colder one
              {(direction > 0 ? qA > qB : qB > qA) ? ', although it holds more energy' : ''}. Give it {parcel} quanta and it gains {sig(direction > 0 ? gainA : gainB, 3)} k,
              while the other loses only {sig(Math.abs(direction > 0 ? gainB : gainA), 3)} k. There are more arrangements that way, so that is the way heat goes.
            </>
          )}
        </DemoCallout>
        <Legend>
          <Key colour={INK.entropy}>entropy, ln Ω</Key>
          <Key colour={INK.hot}>tangent of the hotter block</Key>
          <Key colour={INK.cold}>tangent of the colder block</Key>
          <Key colour={INK.other}>change in entropy if {parcel} quanta cross</Key>
          <Key colour={INK.exact} dashed>
            peak of the total
          </Key>
        </Legend>
        <DemoNote>
          Drag on any chart to share the energy differently. Energies are whole quanta, entropies are in units of k and counted exactly, Ω = (q + N − 1 choose q), and
          temperatures are in quanta per k; the two upper charts use the same scales, so steepness can be compared by eye. The slope at a point is taken over the two
          quanta around it. “Let heat flow” moves one quantum at a time from a random oscillator to a random oscillator, in either block; nothing steers it.
        </DemoNote>
      </DemoControls>
    </div>
  );
}
