'use client';

import React, { useMemo, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider } from '@/components/shared/DemoControls';
import { freshSeed, seededRng } from '@/lib/crypto/random';
import { fmt, type Vec } from '@/lib/linear-algebra/dense';
import { chainEnergy, chainModes, chainPosition, chainVelocity, modeCoefficients, modeEnergies } from '@/lib/linear-algebra/quadratic-forms';
import { SERIES, useAnimationLoop } from '../shared/canvas';
import { SimButtons } from '../shared/ui';
import { ChainBoard, DRAG_LIMIT } from './ChainBoard';
import { ModesPanel } from './ModesPanel';

/**
 * Demo 3, "Normal modes of a chain". n equal masses on n + 1 equal springs between two walls obey
 * m x″ = −Kx with K = tridiagonal(−1, 2, −1) (taking k = m = 1). K is symmetric, so its eigenvectors
 * are perpendicular: they are the normal modes, and x(t) = Σ cₖ cos(ωₖt) vₖ exactly, with ωₖ = √λₖ.
 * Drag masses (or pick a mode) and play: the masses may move irregularly, but every mode's amplitude
 * and energy stay fixed.
 */

/** Simulated time units per second of real time at speed 1. */
const RATE = 2.5;
const STEP = 0.2;

const pluck = (n: number): Vec => Array.from({ length: n }, (_, i) => (i === 0 ? 0.8 : 0));

export function NormalModes() {
  const [n, setN] = useState(4);
  const [x0, setX0] = useState<Vec>(() => pluck(4));
  const [t, setT] = useState(0);
  const [running, setRunning] = useState(false);
  const [speed, setSpeed] = useState(1);

  const chain = useMemo(() => chainModes(n), [n]);
  const amounts = useMemo(() => modeCoefficients(chain, x0), [chain, x0]);
  const start = useMemo(() => modeEnergies(chain, x0, new Array(n).fill(0)), [chain, x0, n]);

  const x = useMemo(() => chainPosition(chain, amounts, t), [chain, amounts, t]);
  const v = useMemo(() => chainVelocity(chain, amounts, t), [chain, amounts, t]);
  const energies = useMemo(() => modeEnergies(chain, x, v), [chain, x, v]);
  const current = useMemo(() => modeCoefficients(chain, x), [chain, x]);
  const total = chainEnergy(chain, x, v);
  const drift = Math.max(0, ...energies.map((e, k) => Math.abs(e - start[k])));

  useAnimationLoop((dt) => setT((old) => old + dt * speed * RATE), running);

  const totalStart = start.reduce((s, e) => s + e, 0);
  const present = start.map((e) => totalStart > 0 && e / totalStart > 1e-6);
  const count = present.filter(Boolean).length;
  const pure = count === 1 ? present.indexOf(true) : null;

  const changeN = (next: number) => {
    setN(next);
    setX0((old) => Array.from({ length: next }, (_, i) => old[i] ?? 0));
    setT(0);
  };
  const drag = (i: number, value: number) => {
    setRunning(false);
    setX0(x.map((xi, k) => Math.max(-DRAG_LIMIT, Math.min(DRAG_LIMIT, k === i ? value : Math.round(xi * 100) / 100))));
    setT(0);
  };
  const chooseMode = (k: number) => {
    const shape = chain.modes[k].shape;
    const peak = Math.max(...shape.map(Math.abs));
    setX0(shape.map((s) => (0.8 * s) / peak));
    setT(0);
    setRunning(true);
  };
  const randomStart = () => {
    const rng = seededRng(freshSeed());
    setX0(Array.from({ length: n }, () => Math.round((rng() * 1.6 - 0.8) * 100) / 100));
    setT(0);
    setRunning(true);
  };

  let story: string;
  if (totalStart === 0) story = 'Everything is at rest. Drag a mass up or down, or pick a mode, then press Play.';
  else if (pure !== null) {
    const w = chain.modes[pure].omega;
    story = `Only mode ${pure + 1} is present, so every mass swings in step at ω = ${fmt(w, 3)}, period ${fmt((2 * Math.PI) / w, 2)}: the shape keeps its form and just grows, shrinks and flips. ${pure === 0 ? 'Mode 1 is the slowest: all the masses move the same way together.' : `Mode ${pure + 1} has ${pure} still point${pure === 1 ? '' : 's'} (nodes) between the walls.`}`;
  } else
    story = `This start is a mixture of ${count} modes. Each swings at its own frequency, so the masses move irregularly, sometimes passing the motion along the chain, yet the energy share of every mode stays exactly where it began: the modes never trade energy.`;

  return (
    <DemoFrame>
      <ChainBoard
        displacement={x}
        envelope={pure !== null ? { shape: chain.modes[pure].shape, mode: pure, amplitude: amounts[pure] } : null}
        envelopeColour={pure !== null ? SERIES[pure % SERIES.length] : undefined}
        onDrag={drag}
      />
      <div className="border-t border-slate-800">
        <ModesPanel chain={chain} amounts={amounts} current={current} energies={energies} highlight={pure} />
      </div>
      <DemoControls>
        <SimButtons
          running={running}
          onToggle={() => setRunning((r) => !r)}
          onStep={() => setT((old) => old + STEP)}
          onReset={() => {
            setRunning(false);
            setT(0);
          }}
          resetLabel="Back to the start"
        />
        <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Start the chain in one pure mode">
          {chain.modes.map((_, k) => (
            <ActionButton key={k} onClick={() => chooseMode(k)} aria-label={`Start in pure mode ${k + 1}`}>
              <span aria-hidden className="mr-1.5 inline-block h-2.5 w-2.5 rounded-full" style={{ background: SERIES[k % SERIES.length] }} />
              Mode {k + 1}
            </ActionButton>
          ))}
          <ActionButton
            onClick={() => {
              setX0(pluck(n));
              setT(0);
            }}
          >
            Pluck mass 1
          </ActionButton>
          <ActionButton onClick={randomStart}>Random start</ActionButton>
        </div>
        <div className="grid gap-x-6 gap-y-2 sm:grid-cols-2">
          <LabeledSlider label="number of masses n" value={n} min={2} max={8} step={1} onValueChange={changeN} />
          <LabeledSlider label="speed" value={speed} min={0.25} max={2} step={0.25} onValueChange={setSpeed} displayValue={`${fmt(speed, 2)}×`} />
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat label="time t" value={fmt(t, 1)} />
          <DemoStat label="total energy (constant)" value={fmt(total, 4)} />
          <DemoStat label="modes present" value={totalStart === 0 ? '0' : `${count} of ${n}`} />
          <DemoStat label="largest change in any mode’s energy" value={fmt(drift, 6)} />
        </div>
        <DemoCallout>{story}</DemoCallout>
        <DemoNote>
          Masses and springs are all equal (k = m = 1), so K has 2 on the diagonal and −1 beside it and ωₖ = √λₖ. Displacements are drawn sideways. Dragging a mass
          pauses the motion; the chain is then released from rest. Colours match each mode’s row; the dashed curves are a pure mode’s extremes.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
