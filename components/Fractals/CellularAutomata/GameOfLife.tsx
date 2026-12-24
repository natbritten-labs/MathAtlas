'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
import { ActionButton, DemoControls, DemoFrame, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { useSinglePointerDrag } from '@/hooks/useSinglePointerDrag';
import { getCanvasPoint } from '@/lib/canvas-pointer';
import { LIFE_PATTERNS, emptySheet, lifeStep, place, population, soup, type Sheet } from '@/lib/fractals/automata';
import { cancelStroke, paintCell, startStroke, type PaintStroke } from '@/lib/fractals/paint-stroke';
import { DemoCallout, INK } from '../shared/kit';

/** The whole sheet; the view shows its middle, or all of it. */
const SHEET = { width: 360, height: 240 };
const CANVAS = { width: 720, height: 480 };
const VIEWS = [6, 3, 2];
const SPEEDS = [2, 5, 10, 30, 100];
/** Pictures change at most ten times a second; faster speeds take several generations each time. */
const TICK = 100;

function load(name: string, seed: number): Sheet {
  const sheet = emptySheet(SHEET.width, SHEET.height);
  if (name === 'random') return soup(SHEET.width, SHEET.height, 0.3, seed, 0.34);
  const pattern = LIFE_PATTERNS.find((p) => p.id === name);
  return pattern ? place(sheet, pattern.rle, SHEET.width / 2, SHEET.height / 2) : sheet;
}

/** Conway's Life on a large sheet, with patterns to load and cells to draw. */
export function GameOfLife({ initialPattern = 'gun' }: { initialPattern?: string }) {
  const [name, setName] = useState(initialPattern);
  const [sheet, setSheet] = useState(() => load(initialPattern, 1));
  const [generation, setGeneration] = useState(0);
  const [running, setRunning] = useState(false);
  const [speed, setSpeed] = useState(2);
  const [cell, setCell] = useState(VIEWS[0]);
  const [cursor, setCursor] = useState<[number, number] | null>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const visible = useRef(true);
  const seed = useRef(1);

  const [across, down] = [CANVAS.width / cell, CANVAS.height / cell];
  const [left, top] = [(SHEET.width - across) / 2, (SHEET.height - down) / 2];

  const advance = useCallback((times: number) => {
    setSheet((s) => {
      for (let k = 0; k < times; k++) s = lifeStep(s);
      return s;
    });
    setGeneration((g) => g + times);
  }, []);

  useEffect(() => {
    const el = canvas.current;
    if (!el || typeof IntersectionObserver === 'undefined') return;
    const io = new IntersectionObserver((es) => es.forEach((e) => (visible.current = e.isIntersecting)));
    io.observe(el);
    return () => io.disconnect();
  }, []);
  useEffect(() => {
    if (!running) return;
    const rate = SPEEDS[speed];
    const timer = setInterval(() => visible.current && advance(Math.max(1, (rate * TICK) / 1000)), Math.max(TICK, 1000 / rate));
    return () => clearInterval(timer);
  }, [running, speed, advance]);

  useEffect(() => {
    const ctx = canvas.current?.getContext('2d');
    if (!ctx) return;
    ctx.fillStyle = INK.background;
    ctx.fillRect(0, 0, CANVAS.width, CANVAS.height);
    if (cell >= 6) {
      ctx.fillStyle = '#17172a';
      for (let i = 1; i < across; i++) ctx.fillRect(i * cell, 0, 0.5, CANVAS.height);
      for (let j = 1; j < down; j++) ctx.fillRect(0, j * cell, CANVAS.width, 0.5);
    }
    ctx.fillStyle = INK.shape;
    const gap = cell > 3 ? 1 : 0;
    for (let j = 0; j < down; j++) {
      for (let i = 0; i < across; i++) {
        if (sheet.cells[(top + j) * SHEET.width + left + i]) ctx.fillRect(i * cell + gap, j * cell + gap, cell - gap, cell - gap);
      }
    }
    if (cursor) {
      ctx.strokeStyle = INK.point;
      ctx.lineWidth = 2;
      ctx.strokeRect((cursor[0] - left) * cell - 1, (cursor[1] - top) * cell - 1, cell + 2, cell + 2);
    }
  }, [sheet, cell, across, down, left, top, cursor]);

  // One pointer paints cells to life. A pinch (a second finger, or the browser cancelling the pointer)
  // takes back only what the stroke painted, and only if nothing else has changed the sheet since.
  const paintAt = (e: React.PointerEvent<HTMLCanvasElement>, stroke: PaintStroke) => {
    const p = getCanvasPoint(e, e.currentTarget);
    const [i, j] = [Math.floor(p.x / cell), Math.floor(p.y / cell)];
    if (i >= 0 && j >= 0 && i < across && j < down) setSheet((s) => paintCell(s, left + i, top + j, stroke));
  };
  const paint = useSinglePointerDrag<PaintStroke, HTMLCanvasElement>({
    onStart: (e) => {
      const stroke = startStroke();
      setCursor(null);
      paintAt(e, stroke);
      return stroke;
    },
    onMove: paintAt,
    onCancel: (stroke) => setSheet((s) => cancelStroke(s, stroke)),
  });
  const key = (e: React.KeyboardEvent) => {
    const move = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key];
    const at = cursor ?? [SHEET.width / 2, SHEET.height / 2];
    if (move) setCursor([Math.min(left + across - 1, Math.max(left, at[0] + move[0])), Math.min(top + down - 1, Math.max(top, at[1] + move[1]))]);
    else if (e.key === ' ' || e.key === 'Enter') {
      const k = at[1] * SHEET.width + at[0];
      setCursor([at[0], at[1]]);
      setSheet((s) => {
        const cells = s.cells.slice();
        cells[k] = cells[k] ? 0 : 1;
        return { ...s, cells };
      });
    } else return;
    e.preventDefault();
  };
  const choose = (next: string) => {
    setRunning(false);
    setName(next);
    setSheet(load(next, ++seed.current));
    setGeneration(0);
  };

  const pattern = LIFE_PATTERNS.find((p) => p.id === name);
  const alive = population(sheet);
  return (
    <DemoFrame>
      <canvas
        ref={canvas}
        width={CANVAS.width}
        height={CANVAS.height}
        className="block w-full cursor-crosshair outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-white"
        // One finger draws instead of scrolling; two fingers still pinch-zoom the page.
        style={{ touchAction: 'pinch-zoom' }}
        tabIndex={0}
        data-keyboard-scope
        role="application"
        aria-label="Sheet of cells. Arrow keys move a cursor, space turns a cell on or off."
        onKeyDown={key}
        {...paint}
      />
      <DemoControls>
        <div className="flex gap-4 font-mono text-sm text-muted-foreground">
          <span>Generation: {generation}</span>
          <span>Population: {alive}</span>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <ActionButton primary={!running} onClick={() => setRunning(!running)}>{running ? 'Pause' : 'Play'}</ActionButton>
          <ActionButton onClick={() => advance(1)} disabled={running}>Step</ActionButton>
          <OptionGroup aria-label="Cells shown across" value={cell} onValueChange={(v) => (setCell(v), setCursor(null))} options={VIEWS.map((v) => ({ value: v, label: `${CANVAS.width / v} cells across` }))} />
        </div>
        <LabeledSlider label="Generations a second" displayValue={String(SPEEDS[speed])} value={speed} min={0} max={SPEEDS.length - 1} onValueChange={setSpeed} />
        <div className="flex flex-wrap gap-2" role="group" aria-label="Patterns">
          {LIFE_PATTERNS.map((p) => <ActionButton key={p.id} primary={name === p.id} onClick={() => choose(p.id)}>{p.name}</ActionButton>)}
          <ActionButton primary={name === 'random'} onClick={() => choose('random')}>random</ActionButton>
          <ActionButton primary={name === 'clear'} onClick={() => choose('clear')}>clear</ActionButton>
        </div>
        <DemoCallout>
          {pattern ? pattern.note : name === 'random' ? 'A random patch boils away to ash: blocks, blinkers and the odd glider. Which survive depends on every cell of the start.' : 'An empty sheet. Draw with one finger or the mouse, or use the arrow keys and the space bar.'}{' '}
          {generation > 0 && alive === 0 ? 'Nothing is left alive.' : 'The sheet is 360 cells wide and 240 high. What reaches its edge disappears, so a pattern that grows outwards is followed only so far.'}
        </DemoCallout>
      </DemoControls>
    </DemoFrame>
  );
}
