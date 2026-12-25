'use client';

import React, { useMemo, useState } from 'react';
import { ActionButton, DemoControls, DemoFrame, DemoStat, LabeledSlider, ToggleButton } from '@/components/shared/DemoControls';
import { useSinglePointerDrag } from '@/hooks/useSinglePointerDrag';
import { colourWith, countFinishes, sudokuGraph } from '@/lib/graph-theory/coloring';
import { makeRandom } from '@/lib/quantum-mechanics/random';
import { DemoCallout, INK, cssPoint, line, list, useCanvas } from '../shared/kit';

const NET = sudokuGraph();
/** Nine colours that stay apart, in the order of the digits. */
const NINE = ['#2dd4bf', '#fbbf24', '#38bdf8', '#fb7185', '#a78bfa', '#e2e8f0', '#fb923c', '#a3e635', '#94a3b8'];

/** A full grid: a fixed one with digits, rows, columns and bands shuffled. */
function fullGrid(rand: () => number): number[] {
  const mix = (n: number) => {
    const o = Array.from({ length: n }, (_, i) => i);
    for (let i = n - 1; i > 0; i--) {
      const j = Math.floor(rand() * (i + 1));
      [o[i], o[j]] = [o[j], o[i]];
    }
    return o;
  };
  const lines = () => mix(3).flatMap((b) => mix(3).map((r) => 3 * b + r));
  const [digit, rows, cols] = [mix(9), lines(), lines()];
  return Array.from({ length: 81 }, (_, i) => {
    const [r, c] = [rows[Math.floor(i / 9)], cols[i % 9]];
    return digit[(3 * (r % 3) + Math.floor(r / 3) + c) % 9];
  });
}
/** A puzzle with one solution, dug out of a full grid until `clues` are left or nothing more can go. */
export function dig(seed: number, clues: number): number[] {
  const rand = makeRandom(seed);
  const grid = fullGrid(rand);
  const cells = Array.from({ length: 81 }, (_, i) => i).sort(() => rand() - 0.5);
  let left = 81;
  for (const c of cells) {
    if (left <= clues) break;
    const was = grid[c];
    grid[c] = -1;
    if (countFinishes(NET, 9, grid) === 1) left--;
    else grid[c] = was;
  }
  return grid;
}

export function SudokuGraph() {
  const [seed, setSeed] = useState(2);
  const [clues, setClues] = useState(30);
  const [given, setGiven] = useState<readonly number[]>(() => dig(2, 30));
  const [grid, setGrid] = useState<readonly number[]>(given);
  const [cell, setCell] = useState(40);
  const [marks, setMarks] = useState(false);
  const [hues, setHues] = useState(true);
  const [word, setWord] = useState('');
  const ways = useMemo(() => countFinishes(NET, 9, grid, 100), [grid]);
  const bad = useMemo(() => new Set(NET.flatMap((near, a) => (grid[a] >= 0 && near.some((b) => grid[b] === grid[a]) ? [a] : []))), [grid]);
  const bare = grid.filter((d) => d < 0).length;
  const load = (s: number, n: number) => {
    const p = dig(s, n);
    setGiven(p);
    setGrid(p);
    setWord('');
  };
  const free = (c: number, g = grid) => Array.from({ length: 9 }, (_, d) => d).filter((d) => NET[c].every((o) => g[o] !== d));
  const put = (d: number) => {
    setWord('');
    if (given[cell] >= 0) return setWord('That cell was given.');
    setGrid(grid.map((v, i) => (i === cell ? (v === d ? -1 : d) : v)));
  };
  const hint = () => {
    const open = grid.flatMap((v, c) => (v < 0 ? [c] : []));
    // The cell with fewest colours left; its colour comes from the solution.
    const c = open.reduce((a, b) => (free(b).length < free(a).length ? b : a), open[0]);
    const full = colourWith(NET, 9, grid);
    if (typeof full !== 'object') return;
    setCell(c);
    setGrid(grid.map((v, i) => (i === c ? full.colour[c] : v)));
    const n = free(c).length;
    setWord(n === 1 ? `Eight different digits stand among the 20 cells joined to this one, so only ${full.colour[c] + 1} was left.` : `Here ${n} digits looked possible. Only ${full.colour[c] + 1} leads to a solution, which takes some looking ahead.`);
  };
  const seat = (w: number, h: number) => {
    const S = Math.min(w, h) - 20;
    return { S, x: (w - S) / 2, y: (h - S) / 2, u: S / 9 };
  };
  const canvas = useCanvas((ctx, w, h) => {
    const { S, x, y, u } = seat(w, h);
    const near = new Set(NET[cell]);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    for (let c = 0; c < 81; c++) {
      const [cx, cy] = [x + (c % 9) * u, y + Math.floor(c / 9) * u];
      ctx.fillStyle = c === cell ? '#475569' : near.has(c) ? '#1f3046' : '#0f172a';
      ctx.fillRect(cx, cy, u, u);
      const d = grid[c];
      if (d >= 0) {
        if (hues) {
          ctx.fillStyle = NINE[d];
          ctx.beginPath();
          ctx.arc(cx + u / 2, cy + u / 2, u * 0.38, 0, 2 * Math.PI);
          ctx.fill();
        }
        if (bad.has(c)) {
          ctx.strokeStyle = INK.warn;
          ctx.lineWidth = 3;
          ctx.strokeRect(cx + 3, cy + 3, u - 6, u - 6);
        }
        ctx.fillStyle = hues ? '#0a0a1a' : given[c] >= 0 ? '#e2e8f0' : INK.node;
        ctx.font = `${given[c] >= 0 ? 700 : 500} ${Math.round(u * 0.46)}px ui-sans-serif, system-ui, sans-serif`;
        ctx.fillText(String(d + 1), cx + u / 2, cy + u / 2 + 1);
      } else if (marks) {
        for (const f of free(c)) {
          const [px, py] = [cx + u * (0.22 + 0.28 * (f % 3)), cy + u * (0.22 + 0.28 * Math.floor(f / 3))];
          ctx.fillStyle = NINE[f];
          ctx.beginPath();
          ctx.arc(px, py, Math.max(2, u * 0.07), 0, 2 * Math.PI);
          ctx.fill();
        }
      }
    }
    for (let i = 0; i <= 9; i++) {
      const [ink, wide] = i % 3 ? [INK.faint, 1] : ['rgba(226, 232, 240, 0.8)', 2];
      line(ctx, x + i * u, y, x + i * u, y + S, ink, wide);
      line(ctx, x, y + i * u, x + S, y + i * u, ink, wide);
    }
    // The edges at the chosen cell.
    const mid = (c: number) => [x + (c % 9 + 0.5) * u, y + (Math.floor(c / 9) + 0.5) * u] as const;
    const [mx, my] = mid(cell);
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.55)';
    ctx.lineWidth = 1.2;
    for (const o of NET[cell]) {
      const [ox, oy] = mid(o);
      const long = Math.hypot(ox - mx, oy - my);
      const [nx, ny] = [(oy - my) / long, (mx - ox) / long];
      const bow = long > 1.5 * u ? 0.16 * long : 0;
      ctx.beginPath();
      ctx.moveTo(mx, my);
      ctx.quadraticCurveTo((mx + ox) / 2 + bow * nx, (my + oy) / 2 + bow * ny, ox, oy);
      ctx.stroke();
    }
  }, [grid, given, cell, marks, hues, bad]);
  const tap = useSinglePointerDrag<number>({
    onStart: (e) => {
      const el = e.currentTarget;
      const [px, py] = cssPoint(e);
      const { x, y, u } = seat(el.clientWidth, el.clientHeight);
      const [c, r] = [Math.floor((px - x) / u), Math.floor((py - y) / u)];
      return c < 0 || r < 0 || c > 8 || r > 8 ? null : 9 * r + c;
    },
    onMove: () => {},
    onEnd: (c) => (setCell(c), setWord('')),
  });
  const here = free(cell);
  return (
    <DemoFrame>
      <canvas
        ref={canvas}
        {...tap}
        tabIndex={0}
        data-keyboard-scope
        role="application"
        aria-label={`A sudoku. Arrow keys go from cell to cell, digits fill one in, Delete empties it. Row ${Math.floor(cell / 9) + 1}, column ${(cell % 9) + 1}: ${grid[cell] < 0 ? 'empty' : grid[cell] + 1}.`}
        onKeyDown={(e) => {
          if (e.altKey || e.ctrlKey || e.metaKey) return;
          const d = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -9, ArrowDown: 9 }[e.key];
          if (d) setCell(Math.abs(d) === 1 ? 9 * Math.floor(cell / 9) + ((cell % 9) + d + 9) % 9 : (cell + d + 81) % 81);
          else if (/^[1-9]$/.test(e.key)) put(Number(e.key) - 1);
          else if ((e.key === 'Delete' || e.key === 'Backspace') && given[cell] < 0) setGrid(grid.map((v, i) => (i === cell ? -1 : v)));
          else return;
          e.preventDefault();
        }}
        className="block h-[370px] w-full cursor-pointer outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-white/70 sm:h-[520px]"
        style={{ background: INK.background, touchAction: 'pinch-zoom' }}
      />
      <DemoControls>
        <div className="flex flex-wrap gap-2" role="group" aria-label="Fill the chosen cell">
          {NINE.map((ink, d) => (
            <ActionButton key={d} onClick={() => put(d)} disabled={given[cell] >= 0}>
              <span className="inline-flex items-center gap-1.5"><span aria-hidden className="inline-block h-3 w-3 rounded-full" style={{ background: ink }} />{d + 1}</span>
            </ActionButton>
          ))}
        </div>
        <div className="flex flex-wrap gap-2">
          <ToggleButton pressed={hues} onPressedChange={setHues}>Show the digits as colours</ToggleButton>
          <ToggleButton pressed={marks} onPressedChange={setMarks}>Colours still free</ToggleButton>
          <ActionButton primary onClick={hint} disabled={!ways || !bare}>Fill one in</ActionButton>
          <ActionButton onClick={() => { const full = colourWith(NET, 9, grid); if (typeof full === 'object') setGrid(full.colour); setWord(''); }} disabled={!ways || !bare}>Solve it</ActionButton>
          <ActionButton onClick={() => (setGrid(given), setWord(''))} disabled={grid === given}>Start again</ActionButton>
          <ActionButton onClick={() => (setSeed(seed + 1), load(seed + 1, clues))}>New puzzle</ActionButton>
        </div>
        <LabeledSlider label="Digits given, at least" value={clues} displayValue={String(clues)} min={24} max={50} step={1} onValueChange={(v) => (setClues(v), load(seed, v))} />
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={bare} label="cells to colour" />
          <DemoStat value={ways >= 100 ? '100 or more' : ways} label={ways === 1 ? 'way to finish from here' : 'ways to finish from here'} alarming={ways === 0} />
          <DemoStat value={810} label="edges in the graph" />
        </div>
        <DemoCallout tone={bad.size || !ways ? 'rose' : undefined}>
          {bad.size
            ? 'Two joined cells have the same colour. They are framed in rose.'
            : !ways
              ? 'Nothing clashes yet, but from here the puzzle cannot be finished. Some digit you put in is wrong.'
              : !bare
                ? 'Solved. Nine colours, 81 vertices, and none of the 810 edges joins two of one colour.'
                : word || (grid[cell] < 0 ? `The chosen cell is joined to 20 others: those in its row, its column and its box. Among them they leave ${here.length === 1 ? `only ${here[0] + 1}` : `${list(here.map((d) => d + 1))}`}.` : 'Tap an empty cell. The lines go to the 20 cells that must be different from it.')}
        </DemoCallout>
      </DemoControls>
    </DemoFrame>
  );
}
