'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ActionButton, DemoControls, DemoFrame, DemoStat, OptionGroup, ToggleButton } from '@/components/shared/DemoControls';
import { canLower, canRaise, lower, lozenges, macMahon, raise, randomStack, sampleStack, stackToWalkers, type Heights, type Lozenge, type Room } from '@/lib/combinatorics/boxes';
import { show } from '@/lib/combinatorics/exact';
import { DemoCallout, INK, Stage, Stepper, count, tint, WRAP_STAT } from '../shared/kit';

const C = Math.sqrt(3) / 2;
/** A corner of the room on the page: the first two axes run down to the two sides, the third runs up. */
const flat = (x: number, y: number, z: number): [number, number] => [(y - x) * C, (x + y) / 2 - z];
const cornersOf = ({ kind, i, j, k }: Lozenge): [number, number][] =>
  (kind === 'top' ? [[i, j, k], [i + 1, j, k], [i + 1, j + 1, k], [i, j + 1, k]] : kind === 'left' ? [[i, j, k], [i, j + 1, k], [i, j + 1, k + 1], [i, j, k + 1]] : [[i, j, k], [i + 1, j, k], [i + 1, j, k + 1], [i, j, k + 1]]).map(([x, y, z]) => flat(x, y, z));
const KINDS = ['top', 'left', 'right'] as const;
const SHADES = { top: '#fed7aa', left: '#fb923c', right: '#9a3412' };
const PLAIN = { top: '#e2e8f0', left: '#38bdf8', right: '#0f766e' };
const START: Room = { a: 6, b: 6, c: 6 };

/** Boxes in the corner of a room, which are also the tilings of a hexagon by lozenges. */
export function StackedBoxes() {
  const [room, setRoom] = useState<Room>(START);
  const [heights, setHeights] = useState<Heights>(() => randomStack(START, 5));
  const [tool, setTool] = useState<'add' | 'take'>('add');
  const [plain, setPlain] = useState(false);
  const [paths, setPaths] = useState(false);
  const [cursor, setCursor] = useState<[number, number] | null>(null);
  const [working, setWorking] = useState(false);
  const [note, setNote] = useState<'start' | 'random' | 'hand'>('random');
  const seed = useRef(11);
  const job = useRef(0);
  const { a, b, c } = room;
  const faces = useMemo(() => lozenges(room, heights), [room, heights]);
  const boxes = heights.reduce((s, v) => s + v, 0);
  const total = useMemo(() => macMahon(room), [room]);
  const walkers = useMemo(() => (paths ? stackToWalkers(room, heights) : []), [paths, room, heights]);
  const view = useRef({ x: 0, y: 0, k: 1 });
  useEffect(() => () => cancelAnimationFrame(job.current), []);

  const resize = (next: Room) => {
    cancelAnimationFrame(job.current);
    setWorking(false);
    setRoom(next);
    // The part of the old stack that still fits.
    setHeights(Uint8Array.from({ length: next.a * next.b }, (_, k) => {
      const [i, j] = [Math.floor(k / next.b), k % next.b];
      return i < a && j < b ? Math.min(next.c, heights[i * b + j]) : 0;
    }));
    setCursor(null);
    setNote('start');
  };
  const draw = () => {
    cancelAnimationFrame(job.current);
    const g = sampleStack(room, seed.current++);
    setWorking(true);
    setNote('random');
    const go = () => {
      const until = performance.now() + 12;
      while (performance.now() < until) {
        const s = g.next();
        if (!s.done) continue;
        setHeights(s.value);
        setWorking(false);
        return;
      }
      job.current = requestAnimationFrame(go);
    };
    go();
  };
  const work = (i: number, j: number, how: 'add' | 'take') => {
    if (working) return;
    setHeights((how === 'add' ? raise : lower)(room, heights, i, j));
    setCursor([i, j]);
    setNote('hand');
  };
  const press = (px: number, py: number) => {
    const { x, y, k } = view.current;
    const [u, v] = [(px - x) / k, (py - y) / k];
    const hit = faces.find((f) => {
      const p = cornersOf(f);
      return p.every(([x0, y0], i) => {
        const [x1, y1] = p[(i + 1) % 4];
        const [x2, y2] = p[(i + 2) % 4];
        const side = (qx: number, qy: number) => (x1 - x0) * (qy - y0) - (y1 - y0) * (qx - x0);
        return side(u, v) * side(x2, y2) >= 0;
      });
    });
    if (!hit) return;
    // A side face belongs to the column whose side it is; a wall face to the column in front of it.
    const [i, j] = [hit.kind === 'left' && hit.i > 0 ? hit.i - 1 : hit.i, hit.kind === 'right' && hit.j > 0 ? hit.j - 1 : hit.j];
    work(i, j, tool);
  };
  const colour = plain ? PLAIN : SHADES;
  const [ci, cj] = cursor ?? [0, 0];
  return (
    <DemoFrame>
      <Stage<true>
        height={(w) => Math.min(w * 1.02, 560)}
        label={`A room of ${a} by ${b} by ${c} with ${boxes} boxes stacked in its corner. Arrow keys choose a column, Enter adds a box, Backspace takes one away.`}
        drag={{ start: (x, y) => (press(x, y), null) }}
        pan
        onKeyDown={(e) => {
          const d = ({ ArrowLeft: [0, -1], ArrowRight: [0, 1], ArrowUp: [-1, 0], ArrowDown: [1, 0] } as Record<string, [number, number]>)[e.key];
          if (d) setCursor([Math.max(0, Math.min(a - 1, ci + d[0])), Math.max(0, Math.min(b - 1, cj + d[1]))]);
          else if (e.key === 'Enter' || e.key === ' ') work(ci, cj, 'add');
          else if (e.key === 'Backspace' || e.key === 'Delete') work(ci, cj, 'take');
          else return;
          e.preventDefault();
        }}
      >
        {(w, h) => {
          const [width, height] = [(a + b) * C, (a + b) / 2 + c];
          const k = Math.min((w - 20) / width, (h - 20) / height);
          const [x, y] = [w / 2 - ((b - a) * C * k) / 2, h / 2 + (c - (a + b) / 2) * (k / 2)];
          view.current = { x, y, k };
          const put = ([u, v]: [number, number]) => `${(x + u * k).toFixed(1)},${(y + v * k).toFixed(1)}`;
          return (
            <g opacity={working ? 0.45 : 1}>
              {KINDS.map((kind) => (
                <path key={kind} d={faces.filter((f) => f.kind === kind).map((f) => `M${cornersOf(f).map(put).join('L')}Z`).join('')} fill={colour[kind]} stroke={INK.background} strokeWidth={Math.min(1.5, k / 14)} strokeLinejoin="round" />
              ))}
              {cursor && !plain && <path d={`M${cornersOf({ kind: 'top', i: ci, j: cj, k: heights[ci * b + cj] }).map(put).join('L')}Z`} fill="none" stroke={INK.point} strokeWidth={3} strokeLinejoin="round" />}
              {walkers.map((path, j) => {
                // Walker j crosses the faces of column j: over a top it steps along i, down a front it steps along k.
                let [i, level] = [0, c];
                const pts: [number, number][] = [flat(0, j + 0.5, c)];
                for (let s = 1; s < path.length; s++) {
                  if (path[s] > path[s - 1]) i++;
                  else level--;
                  pts.push(flat(i, j + 0.5, level));
                }
                return <polyline key={j} points={pts.map(put).join(' ')} fill="none" stroke={tint(j)} strokeWidth={Math.max(2.5, k * 0.13)} strokeLinejoin="round" strokeLinecap="round" style={{ paintOrder: 'stroke' }} />;
              })}
            </g>
          );
        }}
      </Stage>
      <DemoControls>
        <OptionGroup aria-label="What a tap does" value={tool} onValueChange={setTool} options={[{ value: 'add', label: 'Tap adds a box' }, { value: 'take', label: 'Tap takes one away' }]} />
        <div className="flex flex-wrap items-center gap-2">
          <ActionButton primary onClick={draw} disabled={working}>{working ? 'Working it out …' : 'A fair random stack'}</ActionButton>
          <ActionButton onClick={() => { setHeights(new Uint8Array(a * b)); setNote('hand'); }} disabled={working || boxes === 0}>Empty the room</ActionButton>
          <ToggleButton pressed={plain} onPressedChange={setPlain}>See it as flat tiles</ToggleButton>
          <ToggleButton pressed={paths} onPressedChange={setPaths}>Draw the paths</ToggleButton>
        </div>
        <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
          <Stepper label="Width" value={a} min={1} max={20} onChange={(v) => resize({ a: v, b, c })} />
          <Stepper label="Depth" value={b} min={1} max={20} onChange={(v) => resize({ a, b: v, c })} />
          <Stepper label="Height" value={c} min={1} max={20} onChange={(v) => resize({ a, b, c: v })} />
          <ActionButton onClick={() => resize({ a: 16, b: 16, c: 16 })}>16 × 16 × 16</ActionButton>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <DemoStat className={WRAP_STAT} value={show(total, 20)} label="stacks that fit this room, all counted" />
          <DemoStat value={`${count(boxes)} of ${count(a * b * c)}`} label="boxes in the room" tone="cyan" />
        </div>
        <DemoCallout>
          {plain
            ? `Forget the boxes, and this is a hexagon covered with ${a * b} light tiles, ${b * c} blue ones and ${a * c} green ones. Every tiling uses the same numbers, because each colour is a wall of the room seen straight on.`
            : paths
              ? `Each path crosses the room and goes down ${c} steps and out ${a}. No two paths touch. Counting tilings is the same as counting families of paths that stay apart.`
              : note === 'random'
                ? a * b * c >= 1500
                  ? 'All stacks were equally likely, and yet the corners of the room are perfectly regular. The rough part stays inside a curve that touches all six sides.'
                  : 'All stacks that fit had the same chance to be drawn. Tap to add boxes. If a box would have nothing behind it, what it needs is put there first.'
                : boxes === 0
                  ? 'An empty room is one of the stacks too. Tap the floor.'
                  : boxes === a * b * c
                    ? 'The room is full. There is exactly one way to do that.'
                    : `There are ${heights.reduce((s, _, k) => s + (canRaise(room, heights, Math.floor(k / b), k % b) ? 1 : 0), 0)} places where one more box fits by itself, and ${heights.reduce((s, _, k) => s + (canLower(room, heights, Math.floor(k / b), k % b) ? 1 : 0), 0)} boxes that can be taken away alone.`}
        </DemoCallout>
      </DemoControls>
    </DemoFrame>
  );
}
