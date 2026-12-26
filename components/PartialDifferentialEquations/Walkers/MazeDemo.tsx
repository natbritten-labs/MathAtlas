'use client';

import { useMemo, useRef, useState } from 'react';
import { makeRng } from '@/lib/mechanics/numerics';
import { solveBoard } from '@/lib/pdes/laplace';
import { EMBER } from '../shared/colours';
import { ActionButton, Callout, clamp, DemoControls, DemoFrame, DemoNote, DemoStat, disc, fmt, Grip, INK, Keep, Key, label, Legend, OptionGroup, paintGrid, PlayButtons, Row, Scale, Stage, Stats, useRunning, useSimLoop } from '../shared/kit';

const [NX, NY] = [42, 27];
/** Open floor, wall, green door, red door. */
type Cell = 0 | 1 | 2 | 3;
const PLAN = [
  '##########################################',
  '#.........#..............#...............#',
  '#.........#..............#...............#',
  '#.........#..............#...............#',
  '#.........#......#########.......#.......#',
  '#................#...............#.......#',
  '#................#...............#.......#',
  '#.........#......#...............#.......#',
  '######.####......#.......#########.......#',
  '#.........#..............#...............R',
  '#.........#..............#...............R',
  '#.........#..............#...............R',
  '#.........########.#######...............#',
  '#........................................#',
  '#........................................#',
  '#........................................#',
  '######.##########.........######.#########',
  '#...............#.........#..............#',
  '#...............#.........#..............#',
  '#...............#.........#..............#',
  '#...............#.........#..............#',
  '#.........................#..............#',
  '#.........................#..............#',
  '#...............#.........#..............#',
  '#...............#.........#..............#',
  '#...............#.........#..............#',
  '###GGG####################################',
];
const FIRST: Cell[] = PLAN.flatMap((r) => [...r].map((c): Cell => (c === '#' ? 1 : c === 'G' ? 2 : c === 'R' ? 3 : 0)));
const CROWD = 60;
const nearCells = (i: number) => {
  const [x, y] = [i % NX, Math.floor(i / NX)];
  return [x > 0 ? i - 1 : -1, x < NX - 1 ? i + 1 : -1, y > 0 ? i - NX : -1, y < NY - 1 ? i + NX : -1];
};
/** Which door will someone find who walks at random? Laplace's equation knows without a single walk. */
export function MazeDemo() {
  const [cells, setCells] = useState<Cell[]>(FIRST);
  const [tool, setTool] = useState<'me' | 'wall' | 'floor' | 'green' | 'red'>('me');
  const [me, setMe] = useState(20 * NX + 21);
  const [running, setRunning] = useRunning();
  const { chance, reach } = useMemo(() => {
    const value = Float64Array.from(cells, (c) => (c === 2 ? 1 : 0));
    // Which floor cells lead to a door at all.
    const reach = new Uint8Array(cells.length);
    const queue = cells.flatMap((c, i) => (c > 1 ? [i] : []));
    queue.forEach((i) => (reach[i] = 1));
    for (let q = 0; q < queue.length; q++) for (const j of nearCells(queue[q])) {
      if (j < 0 || reach[j] || cells[j] !== 0) continue;
      reach[j] = 1;
      queue.push(j);
    }
    solveBoard({ nx: NX, ny: NY, kind: Uint8Array.from(cells, (c, i) => (c > 1 ? 0 : c === 1 || !reach[i] ? 2 : 1)), value }, undefined, 1e-9);
    return { chance: value, reach };
  }, [cells]);
  const rng = useRef(makeRng(3));
  const crowd = useRef<number[]>([]);
  const tally = useRef([0, 0]);
  const seen = useRef<unknown[]>([]);
  if (seen.current[0] !== me || seen.current[1] !== cells) {
    seen.current = [me, cells];
    crowd.current = Array<number>(CROWD).fill(me);
    tally.current = [0, 0];
  }
  const [, redraw] = useState(0);
  const box = useRef<HTMLDivElement>(null);
  const walk = (n: number) => {
    if (!reach[me]) return;
    for (let k = 0; k < n; k++)
      crowd.current.forEach((i, w) => {
        // A step against a wall is lost, just as heat finds no way through.
        const j = nearCells(i)[Math.floor(4 * rng.current.uniform())];
        if (j < 0 || cells[j] === 1) return;
        if (cells[j] > 1) {
          tally.current[cells[j] - 2]++;
          crowd.current[w] = me;
        } else crowd.current[w] = j;
      });
  };
  useSimLoop(() => {
    walk(20);
    redraw((k) => k + 1);
  }, running, box);
  const [g, r] = tally.current;
  const all = g + r;
  const at = (x: number, y: number, w: number, h: number) => clamp(Math.floor((y / h) * NY), 0, NY - 1) * NX + clamp(Math.floor((x / w) * NX), 0, NX - 1);
  const touch = (i: number) => {
    if (tool === 'me') {
      if (cells[i] === 0) setMe(i);
    } else if (i !== me) {
      const to = { wall: 1, floor: 0, green: 2, red: 3 }[tool] as Cell;
      setCells((old) => (old[i] === to ? old : old.map((c, j) => (j === i ? to : c))));
    }
  };
  return (
    <DemoFrame>
      <div ref={box}>
        <Stage<{ last: number }>
          label="A maze seen from above, coloured by the chance to find the green door first"
          height={(w) => w * (NY / NX)}
          pointer={{
            start: (x, y, w, h) => {
              const i = at(x, y, w, h);
              touch(i);
              return { last: i };
            },
            move: (x, y, s, w, h) => {
              const i = at(x, y, w, h);
              if (i !== s.last) touch(i);
              s.last = i;
            },
          }}
          draw={(ctx, w, h) => {
            const s = w / NX;
            paintGrid(ctx, NX, NY, (i) => (cells[i] === 1 || (cells[i] === 0 && !reach[i]) ? null : 0.1 + 0.75 * chance[i]), EMBER, { x: 0, y: 0, w, h }, false);
            cells.forEach((c, i) => {
              if (c === 0) return;
              ctx.fillStyle = c === 1 ? '#475569' : c === 2 ? '#34d399' : INK.warn;
              ctx.fillRect((i % NX) * s, Math.floor(i / NX) * s, s + 0.5, s + 0.5);
            });
            crowd.current.forEach((i, k) => disc(ctx, ((i % NX) + 0.3 + 0.4 * ((k * 0.618) % 1)) * s, (Math.floor(i / NX) + 0.3 + 0.4 * ((k * 0.381) % 1)) * s, Math.max(1.6, s * 0.17), INK.exact));
            label(ctx, reach[me] ? `${fmt(100 * chance[me], 1)}% green` : 'no way out', clamp(((me % NX) + 0.5) * s, 40, w - 40), Math.max(12, (Math.floor(me / NX) - 0.9) * s), INK.exact, 'center');
          }}
          overlay={(w, h) => tool === 'me' && <Grip x={(((me % NX) + 0.5) / NX) * w} y={((Math.floor(me / NX) + 0.5) / NY) * h} colour={INK.exact} name="Where you are" value={`${fmt(100 * chance[me], 0)} per cent for the green door`} onMove={(x, y) => touch(at(x, y, w, h))} onNudge={(x, y) => { const j = me + Math.sign(x) - NX * Math.sign(y); if (cells[j] === 0) setMe(j); }} />}
        />
      </div>
      <DemoControls>
        <Legend>
          <Scale colours={EMBER} from="red door first" to="green door first" />
          <Key colour={INK.exact} dot>{CROWD} people walking at random</Key>
        </Legend>
        <OptionGroup aria-label="Pointer" options={[{ value: 'me', label: 'Move the start' }, { value: 'wall', label: 'Build walls' }, { value: 'floor', label: 'Break walls' }, { value: 'green', label: 'Green door' }, { value: 'red', label: 'Red door' }]} value={tool} onValueChange={setTool} />
        <Row>
          <PlayButtons running={running} onToggle={() => setRunning(!running)} onReset={() => { tally.current = [0, 0]; redraw((k) => k + 1); }} resetLabel="Count again" />
          <ActionButton onClick={() => { walk(4000); redraw((k) => k + 1); }}>Skip ahead</ActionButton>
          <ActionButton onClick={() => setCells(FIRST)}>First maze</ActionButton>
        </Row>
        <Keep name="start cell" value={me} min={0} max={NX * NY - 1} onRestore={(v) => { const i = Math.round(v); if (cells[i] === 0) setMe(i); }} />
        <Stats>
          <DemoStat value={reach[me] ? `${fmt(100 * chance[me], 1)}%` : 'none'} label="green door first, from Laplace’s equation" />
          <DemoStat value={all ? `${fmt((100 * g) / all, 1)}%` : '…'} label={`green door first, among ${all} who got out`} />
        </Stats>
        <Callout>
          {!reach[me]
            ? 'You are walled in. The equation has no door to take its value from here. Break a wall.'
            : all < 200
              ? 'The colours were there before anyone had moved. Let the crowd walk and see whether it agrees.'
              : Math.abs(g / all - chance[me]) < 2.5 * Math.sqrt((chance[me] * (1 - chance[me])) / all) + 0.01
                ? 'The crowd agrees with the equation. Each cell simply holds the average of its neighbours, because that is what one random step does to a chance.'
                : 'The crowd still differs from the equation by more than usual. Give it time.'}
        </Callout>
        <DemoNote>On this grid the two are the same thing, not an approximation: the chance at a cell is exactly the average of the chances at the cells next to it, where a step into a wall means staying put.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
