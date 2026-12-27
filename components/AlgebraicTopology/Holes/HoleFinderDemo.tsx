'use client';

import { useDeferredValue, useMemo, useRef, useState } from 'react';
import { ActionButton, DemoControls, DemoFrame, DemoNote, DemoStat, OptionGroup, ToggleButton } from '@/components/shared/DemoControls';
import { groupName } from '@/lib/algebraic-topology/algebra';
import { above, canon, cellAt, cellKey, cut, dimOf, findHoles, names, put, READY, readyShape, SIZE, type Cell, type Findings, type Loop, type Room, type Shape } from '@/lib/algebraic-topology/rooms';
import { Callout, INK, Key, LabeledSlider, Legend, line, low, Pair, Panel, plural, Scene3, Stage, tag, type Hit, type Shape3 } from '../shared/kit';
import { rounded, tube } from '../shared/draw';

const N = 2 * SIZE;
/** Where a cell sits in the picture; the third coordinate of the grid points up. */
const at = (c: readonly number[]): number[] => [c[0] - SIZE, c[2] - SIZE, SIZE - c[1]].map((v) => v / SIZE);
const step = (c: Cell, i: number, s: number): Cell => c.map((v, k) => (k === i ? v + s : v)) as unknown as Cell;
const corners = (c: Cell): number[][] => {
  const [i, j] = [0, 1, 2].filter((k) => c[k] & 1);
  return [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([s, t]) => at(step(step(c, i, s), j, t)));
};
const inside = (c: Cell) => c.every((v) => v >= 0 && v <= N);
/** A loop as unbroken paths: where it goes through a glued wall, a new path starts on the other side. */
function runs(room: Room, f: Findings, loop: Loop): number[][][] {
  const out: Cell[][] = [];
  for (const [e, s] of loop.edges) {
    const options = names(room, f.complex.cells[1][e]).map((m): [Cell, Cell] => {
      const i = m.findIndex((v) => v & 1);
      const dir = s * canon(room, m).sign;
      return [step(m, i, -dir), step(m, i, dir)];
    });
    const run = out[out.length - 1];
    const next = run && options.find(([a]) => a.join() === run[run.length - 1].join());
    if (next) run.push(next[1]);
    else out.push([...options[0]]);
  }
  return out.map((r) => {
    const closed = r[0].join() === r[r.length - 1].join();
    const p = rounded((closed ? r.slice(1) : r).map(at), 2, closed);
    return closed ? [...p, p[0]] : p;
  });
}
type Thing = { cell: Cell; owner: Cell | null; next: Cell | null };
/** What there is to draw, and what a tap on each part means. */
function build(room: Room, shape: Shape, glass: boolean): { faces: NonNullable<Shape3['faces']>; rods: NonNullable<Shape3['rods']>; balls: NonNullable<Shape3['balls']>; things: Thing[] } {
  const has = (c: Cell) => inside(c) && shape.has(cellKey(room.n, canon(room, c).cell));
  const [faces, rods, balls, things]: [NonNullable<Shape3['faces']>, NonNullable<Shape3['rods']>, NonNullable<Shape3['balls']>, Thing[]] = [[], [], [], []];
  for (const k of shape) {
    const c = cellAt(room.n, k);
    const dim = dimOf(c);
    if (dim === 3) continue;
    if (dim < 2 && above(room, c).some((u) => shape.has(cellKey(room.n, u)))) continue;
    for (const m of names(room, c)) {
      if (dim === 1) {
        const i = m.findIndex((v) => v & 1);
        rods.push({ from: at(step(m, i, -1)), to: at(step(m, i, 1)), colour: INK.space, r: 0.02, id: things.length });
        things.push({ cell: m, owner: null, next: null });
      } else if (dim === 0) balls.push({ at: at(m), colour: INK.space, r: 0.04 });
      else {
        const i = m.findIndex((v) => !(v & 1));
        const [low3, high] = [step(m, i, -1), step(m, i, 1)];
        const [a, b] = [has(low3), has(high)];
        if (a && b) continue;
        faces.push({ loop: corners(m), colour: a || b ? INK.space : '#fda4af', alpha: glass ? 0.42 : 1, id: things.length });
        const ring = corners(m);
        ring.forEach((p, k) => rods.push({ from: p, to: ring[(k + 1) % 4], colour: '#9f3a50', r: 0.005 }));
        things.push({ cell: m, owner: a ? low3 : b ? high : null, next: a ? high : b ? low3 : null });
      }
    }
  }
  return { faces, rods, balls, things };
}
const EDGES = [0, 1, 2].flatMap((i) => [0, N].flatMap((u) => [0, N].map((v): [number[], number[]] => {
  const c = [0, 0, 0];
  [c[(i + 1) % 3], c[(i + 2) % 3]] = [u, v];
  const d = c.slice();
  d[i] = N;
  return [at(c), at(d)];
})));
const WALLS: Record<Room['kind'], string> = {
  plain: 'The walls of this room are just the end of the grid.',
  doughnut: 'Opposite walls of this room are the same wall: walk out on one side and you walk in on the other.',
  mirror: 'Opposite walls are the same wall, but going through one pair of them swaps your left and right.',
  antipodal: 'Every place on the wall is the same as the place straight across the middle of the room.',
};
/** Build or carve any shape and have its holes found, over the whole numbers, with a loop round each. */
export function HoleFinderDemo() {
  const [preset, setPreset] = useState('house');
  const [now, setNow] = useState<{ room: Room; shape: Shape }>(() => readyShape('house'));
  const [past, setPast] = useState<{ room: Room; shape: Shape }[]>([]);
  const [tap, setTap] = useState<'cut' | 'add'>('cut');
  const [glass, setGlass] = useState(true);
  const [shells, setShells] = useState(true);
  const [level, setLevel] = useState(5);
  const [pen, setPen] = useState<'squares' | 'lines'>('squares');
  const [spin, setSpin] = useState(false);
  const cursor = useRef<[number, number]>([7, 7]);
  const [, redraw] = useState(0);
  const { room, shape } = now;
  // The room and the shape are held back together: a shape is only right in its own room.
  const late = useDeferredValue(now);
  const slow = late.shape;
  const found = useMemo(() => findHoles(late.room, late.shape), [late]);
  const base = useMemo(() => build(room, shape, glass), [room, shape, glass]);
  const paths = useMemo(() => found.loops.map((l) => ({ loop: l, runs: runs(late.room, found, l) })), [late, found]);
  const scene = useMemo((): Shape3 => ({
    faces: [...base.faces, ...(shells ? found.hollows.flatMap((h) => [...h].flatMap((t) => names(late.room, found.complex.cells[2][t]).slice(0, 1).map((m) => ({ loop: corners(m), colour: INK.hollow, alpha: 0.4 })))) : [])],
    rods: [
      ...EDGES.map(([from, to]) => ({ from, to, colour: room.kind === 'plain' ? '#475569' : '#a5b4fc', r: 0.007 })),
      ...base.rods,
      ...paths.flatMap(({ loop, runs: r }) => r.flatMap((p) => tube(p, loop.order ? INK.twist : INK.loop, 0.028))),
    ],
    balls: base.balls,
  }), [base, paths, found, shells, room, late]);
  const change = (next: Set<number>, keep = true) => {
    if (keep) setPast((p) => [...p.slice(-40), { room, shape }]);
    setNow({ room, shape: next });
    setPreset('');
  };
  const onTap = (hit: Hit) => {
    const t = base.things[hit.id];
    if (!t) return;
    if (tap === 'cut') change(cut(room, shape, [t.owner ?? t.cell]));
    else if (t.next && inside(t.next)) change(put(room, shape, [t.next]));
    else if (!t.owner && dimOf(t.cell) === 2) {
      const i = t.cell.findIndex((v) => !(v & 1));
      const up = [step(t.cell, i, 1), step(t.cell, i, -1)].find(inside);
      if (up) change(put(room, shape, [up]));
    }
  };
  // The flat editor: one level of the grid, in half steps.
  const has = (c: Cell) => shape.has(cellKey(room.n, canon(room, c).cell));
  const target = (x: number, y: number, w: number): Cell | null => {
    const m = 14;
    const [u, v] = [((x - m) / (w - 2 * m)) * N, ((y - m) / (w - 2 * m)) * N];
    if (u < -0.6 || v < -0.6 || u > N + 0.6 || v > N + 0.6) return null;
    const odd = (t: number) => Math.max(1, Math.min(N - 1, 2 * Math.floor(t / 2) + 1));
    const even = (t: number) => Math.max(0, Math.min(N, 2 * Math.round(t / 2)));
    if (pen === 'squares') return [odd(u), odd(v), level];
    const [du, dv] = [Math.abs(u - even(u)), Math.abs(v - even(v))];
    if (level & 1 && du < 0.45 && dv < 0.45) return [even(u), even(v), level];
    return du < dv ? [even(u), odd(v), level] : [odd(u), even(v), level];
  };
  const paint = (c: Cell, on: boolean, s: Shape) => (on ? put(room, s, [c]) : cut(room, s, [c]));
  const load = (id: string) => {
    setPreset(id);
    setPast([]);
    setNow(readyShape(id));
  };
  const [pieces, loops, hollow] = found.groups;
  const whole = found.groups[3];
  const doubled = found.loops.filter((l) => l.order);
  const free = loops?.rank ?? 0;
  return (
    <DemoFrame>
      <Pair>
        <Panel title={tap === 'cut' ? 'Turn it, and tap a block to cut it out' : 'Turn it, and tap a face to glue a block on'}>
          <Scene3 shape={scene} reach={1.8} label="A shape built from blocks, tiles and sticks" height={(w) => Math.min(440, Math.max(300, w * 0.86))} spin={spin} onTap={onTap} />
        </Panel>
        <Panel title={`Level ${level} from above: ${level & 1 ? 'blocks, and walls standing between them' : 'flat tiles, and sticks'}`}>
          <Stage<{ on: boolean; shape: Shape; last: string }>
            label={`Level ${level} of the grid. Arrow keys move the cursor, space fills or clears.`}
            height={(w) => Math.min(440, w)}
            draw={(ctx, w) => {
              const m = 14;
              const side = Math.min(w, 440);
              const k = (side - 2 * m) / N;
              const X = (v: number) => m + v * k;
              for (let i = 0; i <= N; i += 2) {
                line(ctx, X(i), X(0), X(i), X(N), INK.grid);
                line(ctx, X(0), X(i), X(N), X(i), INK.grid);
              }
              for (let i = 0; i <= N; i++) for (let j = 0; j <= N; j++) {
                const c: Cell = [i, j, level];
                if (!has(c)) continue;
                if (i & 1 && j & 1) {
                  ctx.fillStyle = level & 1 ? 'rgba(251, 113, 133, 0.75)' : 'rgba(253, 164, 175, 0.6)';
                  ctx.fillRect(X(i - 1) + 1.5, X(j - 1) + 1.5, 2 * k - 3, 2 * k - 3);
                } else if ((i & 1) !== (j & 1)) line(ctx, X(i & 1 ? i - 1 : i), X(j & 1 ? j - 1 : j), X(i & 1 ? i + 1 : i), X(j & 1 ? j + 1 : j), INK.space, 3);
                else {
                  ctx.fillStyle = INK.space;
                  ctx.fillRect(X(i) - 2.5, X(j) - 2.5, 5, 5);
                }
              }
              const [a, b] = cursor.current;
              ctx.strokeStyle = 'rgba(248, 250, 252, 0.55)';
              ctx.lineWidth = 1.5;
              ctx.strokeRect(X(a) - (a & 1 ? k - 2 : 5), X(b) - (b & 1 ? k - 2 : 5), a & 1 ? 2 * k - 4 : 10, b & 1 ? 2 * k - 4 : 10);
              if (![...shape].some((s) => cellAt(room.n, s)[2] === level)) tag(ctx, side, 'Nothing at this level yet: draw here', side / 2, side / 2, INK.dim);
            }}
            pointer={{
              start: (x, y, w) => {
                const c = target(x, y, Math.min(w, 440));
                if (!c) return null;
                cursor.current = [c[0], c[1]];
                const on = !has(c);
                const next = paint(c, on, shape);
                change(next);
                return { on, shape: next, last: c.join() };
              },
              move: (x, y, s, w) => {
                const c = target(x, y, Math.min(w, 440));
                if (!c || c.join() === s.last) return;
                s.last = c.join();
                s.shape = paint(c, s.on, s.shape);
                change(s.shape as Set<number>, false);
              },
            }}
            onKeyDown={(e) => {
              const d = { ArrowUp: [0, -1], ArrowRight: [1, 0], ArrowDown: [0, 1], ArrowLeft: [-1, 0] }[e.key];
              const [a, b] = cursor.current;
              if (d) {
                cursor.current = [a + d[0], b + d[1]].map((v) => Math.max(0, Math.min(N, v))) as [number, number];
                redraw((v) => v + 1);
              } else if (e.key === ' ' || e.key === 'Enter') change(paint([a, b, level], !has([a, b, level]), shape));
              else return;
              e.preventDefault();
            }}
          />
        </Panel>
      </Pair>
      <DemoControls>
        <OptionGroup aria-label="Shape to start from" value={preset} onValueChange={load} options={READY.map((r) => ({ value: r.id, label: r.name }))} />
        <div className="flex flex-wrap items-center gap-2">
          <OptionGroup aria-label="Tapping the shape" value={tap} onValueChange={setTap} options={[{ value: 'cut', label: 'Tap to cut' }, { value: 'add', label: 'Tap to glue' }]} />
          <OptionGroup aria-label="Pen in the flat picture" value={pen} onValueChange={setPen} options={[{ value: 'squares', label: level & 1 ? 'Fill blocks' : 'Fill tiles' }, { value: 'lines', label: level & 1 ? 'Draw walls' : 'Draw sticks' }]} />
          <ActionButton disabled={!past.length} onClick={() => { setNow(past[past.length - 1]); setPast(past.slice(0, -1)); setPreset(''); }}>Undo</ActionButton>
          <ActionButton disabled={!shape.size} onClick={() => change(new Set())}>Empty the room</ActionButton>
        </div>
        <LabeledSlider label="Level shown from above" value={level} min={0} max={N} onValueChange={setLevel} displayValue={`${level} of ${N}`} />
        <div className="flex flex-wrap items-center gap-2">
          <ToggleButton pressed={glass} onPressedChange={setGlass}>See-through</ToggleButton>
          <ToggleButton pressed={shells} onPressedChange={setShells}>Show hollows</ToggleButton>
          <ToggleButton pressed={spin} onPressedChange={setSpin}>Keep turning</ToggleButton>
        </div>
        <Legend>
          <Key colour={INK.loop}>a loop round a hole</Key>
          {doubled.length > 0 && <Key colour={INK.twist}>a loop that vanishes when run {doubled[0].order === 2 ? 'twice' : `${doubled[0].order} times`}</Key>}
          <Key colour={INK.hollow}>the wall round a hollow</Key>
        </Legend>
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={pieces?.rank ?? 0} label="pieces" />
          <DemoStat value={free} label="independent loops round holes" />
          <DemoStat value={hollow?.rank ?? 0} label="hollows" />
        </div>
        <Callout>
          {!slow.size ? 'An empty room: no pieces, no holes. Draw something in the flat picture.' : <>
            {plural(pieces.rank, 'piece')}, {plural(free, 'loop')} that no surface inside the shape can fill, and {plural(hollow?.rank ?? 0, 'closed wall')} with nothing solid behind it.
            {doubled.length > 0 && ` Besides, ${doubled.length === 1 ? 'there is one loop' : `there are ${doubled.length} loops`} (violet) that cannot be filled once, although run ${doubled[0].order === 2 ? 'twice' : `${doubled[0].order} times`} it can. That is possible only because the walls are glued with a twist.`}
            {(whole?.rank ?? 0) > 0 && ' The shape fills the whole room, and since the room has no edge, the room itself counts as one closed thing of dimension three.'}
          </>}
        </Callout>
        <p className="overflow-x-auto font-mono text-xs text-foreground">{found.groups.map((g, k) => `H${low(k)} = ${groupName(g)}`).slice(0, whole?.rank || whole?.torsion.length ? 4 : 3).join('   ')}</p>
        <DemoNote>{WALLS[room.kind]} Everything is worked out with whole numbers, from {found.complex.sizes.reduce((a, b) => a + b, 0).toLocaleString('en-US')} cells. The yellow loops are as short as loops along the grid can be{found.complex.sizes[0] > 260 ? ', or nearly so in a shape as large as this' : ''}, and other choices would do as well.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
