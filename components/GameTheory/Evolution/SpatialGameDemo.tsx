'use client';

import React, { useEffect, useRef, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider, OptionGroup, ToggleButton } from '@/components/shared/DemoControls';
import { makeRng } from '@/lib/codes/random';
import { cooperators, oneDefector, randomGrid, stepInTurn, stepTogether, type Grid } from '@/lib/game-theory/evolution';
import { Axes, Board, Key, Panels, PixelSvg, linear, pathThrough, percent, plain, useLoop } from '../shared/Kit';
import { INK } from '../shared/palette';

const SIZE = 75;
const MOST = 400;
type Start = 'random' | 'one';
/** The picture is already in full bloom when the page opens. */
const FIRST_STEPS = 40;
const begin = (s: Start): Grid => (s === 'one' ? oneDefector(SIZE) : randomGrid(SIZE, 0.9, makeRng(17)));

/** Cooperators and defectors on a grid, each copying its best neighbour. */
export function SpatialGameDemo() {
  const board = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const [b, setB] = useState(185);
  const [together, setTogether] = useState(true);
  const [kind, setKind] = useState<Start>('one');
  const [state, setState] = useState(() => {
    let grid = begin('one');
    let before = grid;
    const seen = [cooperators(grid)];
    for (let k = 0; k < FIRST_STEPS; k++) {
      before = grid;
      grid = stepTogether(grid, 1.85);
      seen.push(cooperators(grid));
    }
    return { grid, before, seen };
  });
  const [playing, setPlaying] = useState(false);
  const wait = useRef(0);
  const rng = useRef(makeRng(5));
  const step = (n = 1) => setState((s) => {
    let { grid, before } = s;
    const seen = [...s.seen];
    for (let k = 0; k < n && seen.length <= MOST; k++) {
      before = grid;
      grid = together ? stepTogether(grid, b / 100) : stepInTurn(grid, b / 100, rng.current);
      seen.push(cooperators(grid));
    }
    return { grid, before, seen };
  });
  const restart = (s: Start) => { const g = begin(s); rng.current = makeRng(5); setKind(s); setState({ grid: g, before: g, seen: [cooperators(g)] }); };
  useLoop(board, playing && state.seen.length <= MOST, (dt) => {
    wait.current += dt;
    if (wait.current > 0.12) { wait.current = 0; step(); }
  });
  useEffect(() => {
    const ctx = canvas.current?.getContext('2d');
    if (!ctx) return;
    const image = ctx.createImageData(SIZE, SIZE);
    const paint = { '11': [56, 189, 248], '00': [159, 18, 57], '01': [52, 211, 153], '10': [253, 224, 71] } as Record<string, number[]>;
    state.grid.cells.forEach((c, i) => {
      const [red, green, blue] = paint[`${state.before.cells[i]}${c}`];
      image.data.set([red, green, blue, 255], 4 * i);
    });
    ctx.putImageData(image, 0, 0);
  }, [state]);
  const share = state.seen[state.seen.length - 1];
  const n = state.seen.length - 1;
  const still = n > 0 && state.grid.cells.every((v, i) => v === state.before.cells[i]);

  return (
    <DemoFrame>
      <Board boardRef={board}>
        <Panels>
          <canvas ref={canvas} width={SIZE} height={SIZE} role="img" aria-label={`Grid of ${SIZE} by ${SIZE} players, ${percent(share)} cooperating.`} className="mx-auto w-full max-w-80 rounded" style={{ imageRendering: 'pixelated', aspectRatio: '1' }} />
          <PixelSvg height={240} label={`Cooperators: ${percent(share)} after ${n} steps.`}>
            {(w, h) => {
              const box = { left: 42, right: w - 16, top: 26, bottom: h - 34 };
              const last = Math.max(50, n);
              const x = linear(0, last, box.left, box.right);
              const y = linear(0, 1, box.bottom, box.top);
              return (
                <>
                  <Axes box={box} x={x} y={y} xTicks={[0, last / 2, last]} yTicks={[0, 0.5, 1]} xLabel="steps" yLabel="share cooperating" formatX={(v) => String(Math.round(v))} formatY={(v) => `${v * 100}%`} />
                  <path d={pathThrough(state.seen.map((v, i) => [x(i), y(v)]))} fill="none" stroke={INK.you} strokeWidth={2.5} />
                </>
              );
            }}
          </PixelSvg>
        </Panels>
        <Key items={[['#38bdf8', 'cooperates'], ['#9f1239', 'defects'], ['#34d399', 'has just turned to cooperating'], ['#fde047', 'has just turned to defecting']]} />
      </Board>
      <DemoControls>
        <div className="flex flex-wrap gap-2">
          <ActionButton primary onClick={() => setPlaying(!playing)} disabled={n >= MOST}>{playing && n < MOST ? 'Pause' : 'Play'}</ActionButton>
          <ActionButton onClick={() => step()} disabled={n >= MOST}>One step</ActionButton>
          <ActionButton onClick={() => step(50)} disabled={n >= MOST}>Fifty steps</ActionButton>
          <ActionButton onClick={() => restart(kind)}>Start again</ActionButton>
        </div>
        <OptionGroup aria-label="Start" value={kind} onValueChange={restart} options={[{ value: 'one', label: 'One defector in the middle' }, { value: 'random', label: 'One in ten defects, at random' }]} />
        <ToggleButton pressed={together} onPressedChange={setTogether}>Everybody updates at the same moment</ToggleButton>
        <LabeledSlider label="What a defector earns from each cooperating neighbour, when a cooperator earns 1" value={b} displayValue={plain(b / 100)} min={101} max={220} onValueChange={setB} />
        <div className="grid grid-cols-2 gap-3">
          <DemoStat value={percent(share)} label="cooperate now" tone="blue" />
          <DemoStat value={n} label={n >= MOST ? 'steps, the most this demo takes' : 'steps so far'} />
        </div>
        <DemoCallout tone={share === 0 ? 'rose' : undefined}>
          {n === 0
            ? 'Every cell plays its eight neighbours and itself, then copies whichever of them scored best. In a well-mixed crowd defectors would always win this game.'
            : share === 0
              ? 'The cooperators are gone. The pay for defecting was too high for clusters of them to hold out.'
              : still
                ? `Nothing changes any more, with ${percent(share)} cooperating. Clusters protect their insides.`
                : `${percent(share)} cooperate. Cooperators last by living next to one another, although nobody remembers anything or plans ahead.`}{' '}
          {!together ? 'Cells now take turns in random order, and the regular patterns disappear.' : kind === 'one' && b > 180 && b < 200 && n > 5 ? 'The symmetric carpet depends on everybody moving in step.' : ''}
        </DemoCallout>
        <DemoNote>Martin Nowak and Robert May published this model in 1992. Bernardo Huberman and Natalie Glance answered in 1993 that some of its results depend on the shared clock, which is what the switch lets you test. The edges of the board join up.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
