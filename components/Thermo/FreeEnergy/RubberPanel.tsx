'use client';

import React, { useMemo, useRef, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoNote, DemoStat, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { fixed, sig } from '@/components/QFT/Vacuum/plot';
import { createChain, heldLength, langevinExtension, planarEntropy, planarExtension, stepChain, type Grip } from '@/lib/thermo/free-energy';
import { RunningMean } from '@/lib/thermo/kinetic';
import { grip as drawGrip, withError } from '../Boltzmann/shared';
import { errorDot, line, useGasLoop, useVisible } from '../Gas/shared';
import { useDrag } from '../SecondLaw/shared';
import { INK, arrow, disc, drawAxes, drawCurve, label, makePlot, useCanvas } from '../shared/canvas';
import { Key, Legend, SimButtons, clamp } from '../shared/ui';
import { kTpN } from './shared';

/** Chains of loose links: hang a load on them, or hold their ends, and heat them. */

type Mode = 'load' | 'hold';
const MODES: { value: Mode; label: string }[] = [
  { value: 'load', label: 'Hang a load' },
  { value: 'hold', label: 'Hold the end' },
];
const LINKS = 40; // each 1 nm
const CHAINS = 15;
const MAX_LOAD = 16; // pN
/** Stiffness of the hand in kT per nm². */
const HAND = 1.5;
const SETTLE = 40;

function make(seed: number) {
  return {
    seed,
    chains: Array.from({ length: CHAINS }, (_, i) => createChain(LINKS, seed * 100 + i)),
    extension: new RunningMean(),
    wait: SETTLE,
  };
}

export function RubberPanel() {
  const [mode, setMode] = useState<Mode>('load');
  const [kelvin, setKelvin] = useState(300);
  const [load, setLoad] = useState(5);
  const [held, setHeld] = useState(22);
  const [running, setRunning] = useState(true);
  const [visible, watch] = useVisible();
  const sim = useRef<ReturnType<typeof make> | null>(null);
  sim.current ??= make(1);
  const s = sim.current;
  const kT = kTpN(kelvin);
  const u = mode === 'load' ? load / kT : 0;

  const step = () => {
    const hand: Grip | null = mode === 'hold' ? { at: held, stiffness: HAND } : null;
    let sum = 0;
    for (const c of s.chains) {
      stepChain(c, u, 60, hand);
      sum += c.y;
    }
    if (s.wait > 0) s.wait--;
    else s.extension.add(sum / CHAINS);
  };
  const { tick, advance, redraw } = useGasLoop(step, running && visible, 1, 1 / 60);
  const afresh = () => {
    s.extension = new RunningMean();
    s.wait = SETTLE;
    redraw();
  };
  const reset = () => {
    sim.current = make(s.seed + 1);
    redraw();
  };

  const extension = s.extension.mean;
  const error = s.extension.error;
  const exact = LINKS * planarExtension(load / kT);
  const force = mode === 'load' ? load : HAND * kT * (held - extension);
  const forceError = mode === 'load' ? NaN : HAND * kT * error;
  // The hand gives a little, so the chains end where their pull and the hand's are equal.
  const reach = useMemo(() => heldLength(LINKS, { at: held, stiffness: HAND }), [held]);
  const exactForce = HAND * kT * (held - reach);
  const now = mode === 'load' ? exact : reach;
  const entropy = useMemo(() => LINKS * planarEntropy(clamp(now / LINKS, 0, 0.98)), [now]);

  const layout = (h: number) => ({ top: 24, scale: (h - 66) / LINKS });
  const pictureRef = useCanvas(
    (ctx, w, h) => {
      const { top, scale } = layout(h);
      for (let y = 0; y <= LINKS; y += 10) {
        line(ctx, 34, top + y * scale, w - 10, top + y * scale, INK.grid);
        label(ctx, y === 0 ? '0 nm' : String(y), 30, top + y * scale, INK.dim, 'right');
      }
      const room = Math.min(w - 90, 420);
      const anchor = (i: number) => 40 + (w - 50 - room) / 2 + (room * (i + 0.5)) / CHAINS;
      ctx.lineJoin = 'round';
      const draw = (i: number, colour: string, width: number) => {
        const c = s.chains[i];
        let px = anchor(i);
        let py = top;
        ctx.strokeStyle = colour;
        ctx.lineWidth = width;
        ctx.beginPath();
        ctx.moveTo(px, py);
        for (const a of c.angle) {
          px += Math.sin(a) * scale;
          py += Math.cos(a) * scale;
          ctx.lineTo(px, py);
        }
        ctx.stroke();
        disc(ctx, px, py, width > 2 ? 5 : 2.5, colour);
        return [px, py] as const;
      };
      const middle = (CHAINS - 1) / 2;
      for (let i = 0; i < CHAINS; i++) if (i !== middle) draw(i, 'rgba(167, 139, 250, 0.4)', 1.2);
      const [ex, ey] = draw(middle, INK.entropy, 2.6);
      ctx.fillStyle = INK.axis;
      ctx.fillRect(34, top - 6, w - 44, 6);
      const prediction = top + (mode === 'load' ? exact : held) * scale;
      if (mode === 'load') {
        line(ctx, 34, prediction, w - 10, prediction, INK.exact, 1.75, [6, 4]);
        arrow(ctx, ex, ey + 5, 0, 8 + load * 2.2, INK.work, 3);
        label(ctx, `${fixed(load, 1)} pN on each`, ex + 10, ey + 14 + load, INK.work);
      } else {
        line(ctx, 34, prediction, w - 10, prediction, INK.work, 4);
        arrow(ctx, w - 46, prediction, 0, -8 - clamp(Number.isFinite(force) ? force : 0, 0, 26) * 2.4, INK.entropy, 3);
        label(ctx, 'the chains pull', w - 56, prediction + 14, INK.entropy, 'right');
      }
      drawGrip(ctx, mode === 'load' ? ex : w / 2, mode === 'load' ? ey : prediction, INK.work);
    },
    [tick, mode, load, held, kelvin],
  );
  const drag = useDrag((_, y) => {
    const el = pictureRef.current;
    if (!el) return;
    const { top, scale } = layout(el.clientHeight);
    setMode('hold');
    setHeld(Math.round(clamp((y - top) / scale, 0, 0.92 * LINKS)));
    s.wait = SETTLE;
    s.extension = new RunningMean();
    redraw();
  });

  const chartRef = useCanvas(
    (ctx, w, h) => {
      const plot = makePlot(w, h, [0, MAX_LOAD], [0, 1], { left: 56, right: 14, top: 14, bottom: 38 });
      drawAxes(ctx, plot, [0, 4, 8, 12, 16], [0, 0.25, 0.5, 0.75, 1], { xLabel: 'force, pN', yLabel: 'share of full length', fmtY: (v) => fixed(v, 2) });
      const curve = (f: (x: number) => number, K: number): [number, number][] =>
        Array.from({ length: 81 }, (_, i) => [(MAX_LOAD * i) / 80, f((MAX_LOAD * i) / 80 / kTpN(K))]);
      drawCurve(ctx, plot, curve(planarExtension, 200), INK.cold, 1);
      drawCurve(ctx, plot, curve(planarExtension, 500), INK.hot, 1);
      drawCurve(ctx, plot, curve(langevinExtension, kelvin), INK.muted, 1.5, [2, 3]);
      drawCurve(ctx, plot, curve(planarExtension, kelvin), INK.exact, 2.25, [6, 4]);
      if (Number.isFinite(extension)) {
        const x = clamp(force, 0, MAX_LOAD);
        errorDot(ctx, plot, x, extension / LINKS, error / LINKS, INK.measured, 5);
        if (forceError > 0) line(ctx, plot.x(clamp(force - forceError, 0, MAX_LOAD)), plot.y(extension / LINKS), plot.x(clamp(force + forceError, 0, MAX_LOAD)), plot.y(extension / LINKS), INK.measured, 1.25);
      }
    },
    [tick, mode, load, held, kelvin],
  );

  return (
    <div ref={watch}>
      <div className="grid md:grid-cols-[3fr_2fr]" style={{ background: INK.background }}>
        <canvas ref={pictureRef} className="h-[340px] w-full cursor-ns-resize touch-none" role="img" aria-label="Chains of forty loose links hanging from a bar. Drag up or down to hold their ends." {...drag} />
        <canvas ref={chartRef} className="h-[260px] w-full md:h-[340px]" role="img" aria-label="How far the chains reach against the force on them: measured, and from the formula." />
      </div>
      <DemoControls>
        <SimButtons running={running} onToggle={() => setRunning((v) => !v)} onStep={() => advance(1 / 30)} onReset={reset}>
          <OptionGroup
            options={MODES}
            value={mode}
            onValueChange={(m) => {
              setMode(m);
              afresh();
            }}
            aria-label="What acts on the chains"
          />
          <ActionButton
            onClick={() => {
              setKelvin(kelvin < 400 ? 480 : 220);
              afresh();
            }}
          >
            {kelvin < 400 ? 'Heat it' : 'Chill it'}
          </ActionButton>
        </SimButtons>
        <div className="grid gap-4 sm:grid-cols-2">
          <LabeledSlider
            label="Temperature"
            value={kelvin}
            displayValue={`${kelvin} K`}
            min={200}
            max={500}
            step={10}
            onValueChange={(v) => {
              setKelvin(v);
              afresh();
            }}
            tone="rose"
          />
          {mode === 'load' ? (
            <LabeledSlider
              label="Load on each chain"
              value={load}
              displayValue={`${fixed(load, 1)} pN`}
              min={0}
              max={MAX_LOAD}
              step={0.5}
              onValueChange={(v) => {
                setLoad(v);
                afresh();
              }}
              tone="amber"
            />
          ) : (
            <LabeledSlider
              label="Where the end is held"
              value={held}
              displayValue={`${held} nm`}
              min={0}
              max={36}
              onValueChange={(v) => {
                setHeld(v);
                afresh();
              }}
              tone="amber"
            />
          )}
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {mode === 'load' ? (
            <DemoStat value={`${withError(extension, error, (v) => fixed(v, 2))} nm`} label={`measured length; formula ${fixed(exact, 2)} nm`} />
          ) : (
            <DemoStat value={`${withError(force, forceError, (v) => fixed(v, 1))} pN`} label={`measured pull of each chain; formula ${fixed(exactForce, 1)} pN`} />
          )}
          <DemoStat value="0" label="energy stored in the links, at any length" tone="orange" />
          <DemoStat value={`${fixed(entropy, 1)} k`} label="entropy of a long chain of this length, from its limp value" tone="violet" />
          <DemoStat value={`${fixed(-entropy * kT, 0)} pN nm`} label={`−TΔS, the free energy: work to stretch it slowly (kT = ${sig(kT, 3)})`} tone="emerald" />
        </div>
        <DemoCallout>
          {mode === 'load'
            ? kelvin >= 400
              ? 'Hotter, and the loaded chains are shorter. Most things grow when heated; a stretched rubber band lifts its load.'
              : 'No link is a spring, and none minds which way it points. The load straightens them a little; jostling crumples them again. Heat it and watch the ends.'
            : 'Held where they are, the chains pull back with nothing but their jostling, and the pull grows in proportion to the temperature: that is the mark of a force made of entropy.'}
        </DemoCallout>
        <Legend>
          <Key colour={INK.entropy}>chains of {LINKS} links</Key>
          <Key colour={INK.work}>load, or the hand</Key>
          <Key colour={INK.measured}>measured</Key>
          <Key colour={INK.exact} dashed>
            formula for a flat chain, now
          </Key>
          <Key colour={INK.muted} dashed>
            in space (Langevin)
          </Key>
          <Key colour={INK.cold}>200 K</Key>
          <Key colour={INK.hot}>500 K</Key>
        </Legend>
        <DemoNote>
          Links of 1 nm, jointed freely, in a flat world, moved by Metropolis steps of Boltzmann’s distribution; they pass through one another, as rubber’s chains cannot. Each length is an average over {CHAINS} chains and over time, with its
          standard error. The hand gives a little, so the ends sit just short of the bar. For holding, the formula includes the first correction for a chain of only {LINKS} links.
        </DemoNote>
      </DemoControls>
    </div>
  );
}
