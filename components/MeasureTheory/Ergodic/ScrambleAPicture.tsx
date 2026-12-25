'use client';

import React, { useMemo, useRef, useState } from 'react';
import { meeting, order, power, shuffle, type Shuffle } from '@/lib/measure-theory/ergodic';
import { Board, axes, box, curve, type Pen } from '../shared/Board';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoStat, INK, LabeledSlider, OptionGroup, count, disc, fmt, label, pixels, useSimLoop } from '../shared/kit';

const KINDS: { value: Shuffle; label: string }[] = [
  { value: 'cat', label: 'Cat map' },
  { value: 'baker', label: 'Baker’s map' },
  { value: 'shift', label: 'Slide' },
  { value: 'shear', label: 'Shear' },
];
const SIZES = [64, 100, 128, 150];
const MOST = 40;
/** A face in bold shapes, so that it can be recognised the moment it comes back. */
function paint(x: number, y: number): [number, number, number] {
  const d = Math.hypot(x - 0.5, y - 0.48);
  if (Math.hypot(x - 0.38, y - 0.56) < 0.05 || Math.hypot(x - 0.62, y - 0.56) < 0.05) return [10, 10, 26];
  if (Math.abs(Math.hypot(x - 0.5, y - 0.5) - 0.2) < 0.022 && y < 0.42) return [10, 10, 26];
  if (d < 0.33) return [251, 191, 36];
  return (Math.floor(x * 8) + Math.floor(y * 8)) % 2 ? [56, 189, 248] : [30, 64, 120];
}
/** Two squares a quarter of the picture in size. At the start half of A lies in B. */
const inA = (x: number, y: number) => x < 0.5 && y < 0.5;
const inB = (x: number, y: number) => x >= 0.25 && x < 0.75 && y < 0.5;

export function ScrambleAPicture() {
  const [kind, setKind] = useState<Shuffle>('cat');
  const [N, setN] = useState(100);
  const [n, setSteps] = useState(2);
  const [colour, setColour] = useState<'picture' | 'sets'>('picture');
  const [running, setRunning] = useState(false);
  const clock = useRef(0);
  const holder = useRef<HTMLDivElement>(null);
  const to = useMemo(() => shuffle(kind, N), [kind, N]);
  const full = useMemo(() => order(to), [to]);
  const big = full > BigInt(1000000000);
  const home = big ? Infinity : Number(full);
  useSimLoop((dt) => {
    clock.current += dt;
    if (clock.current < 0.35) return;
    clock.current = 0;
    if ((n + 1) % home === 0) setRunning(false);
    setSteps(n + 1);
  }, running, holder);
  const where = useMemo(() => power(to, n), [to, n]);
  const [A, B] = useMemo(() => [Uint8Array.from(to, (_, i) => Number(inA((i % N) / N, Math.floor(i / N) / N))), Uint8Array.from(to, (_, i) => Number(inB((i % N) / N, Math.floor(i / N) / N)))], [to, N]);
  const overlap = useMemo(() => {
    const out: [number, number][] = [];
    let now = power(to, 0);
    for (let k = 0; k <= MOST; k++) {
      out.push([k, meeting(now, A, B)]);
      now = now.map((v) => to[v]);
    }
    return out;
  }, [to, A, B]);
  const here = meeting(where, A, B);
  const back = where.every((v, i) => v === i);
  const share = 0.25 * 0.25;
  const image = useMemo(() => {
    const source = new Uint32Array(N * N);
    where.forEach((v, i) => (source[v] = i));
    return () => pixels(N, N, (i, j, data, k) => {
      const from = source[(N - 1 - j) * N + i];
      const [x, y] = [((from % N) + 0.5) / N, (Math.floor(from / N) + 0.5) / N];
      const c = colour === 'picture' ? paint(x, y) : inA(x, y) ? [251, 113, 133] : [26, 32, 56];
      for (let q = 0; q < 3; q++) data[k + q] = c[q];
      data[k + 3] = 255;
    });
  }, [where, N, colour]);
  const picture = (pen: Pen) => {
    const img = image();
    if (img) {
      pen.ctx.imageSmoothingEnabled = false;
      pen.ctx.drawImage(img, pen.x(0), pen.y(1), pen.x(1) - pen.x(0), pen.y(0) - pen.y(1));
    }
    if (colour === 'sets') {
      box(pen, 0.25, 0, 0.75, 0.5, null, INK.outer, 3);
      label(pen.ctx, 'B', pen.x(0.7), pen.y(0.45), INK.outer, 'center', '600 16px ui-serif, Georgia, serif');
    }
  };
  const chart = (pen: Pen) => {
    axes(pen, [0, 10, 20, 30, 40], [0, 0.0625, 0.125, 0.1875], { yName: 'share that began in A and is in B now', xName: 'steps' });
    curve(pen, [[0, share], [MOST, share]], INK.exact, { dash: [5, 4], width: 1.5 });
    curve(pen, overlap, INK.set, { width: 2 });
    if (n <= MOST) disc(pen.ctx, pen.x(n), pen.y(here), 5.5, INK.inner);
  };
  const reset = () => (setSteps(0), setRunning(false));
  return (
    <DemoFrame>
      <div ref={holder} className="grid grid-cols-1 sm:grid-cols-2">
        <Board view={[-0.02, 1.02, -0.02, 1.02]} height={350} even draw={picture} label={`The picture after ${n} steps`} />
        <Board view={[0, MOST, 0, 0.21]} height={350} margin={{ left: 44, right: 16, top: 30, bottom: 42 }} draw={chart} onTap={(x) => (setRunning(false), setSteps(Math.max(0, Math.min(MOST, Math.round(x)))))} cursorStep={1 / MOST} label="How much of A lies in B after each number of steps" />
      </div>
      <DemoControls>
        <OptionGroup aria-label="Map" value={kind} onValueChange={(v) => (setKind(v), reset())} options={KINDS} />
        <OptionGroup aria-label="Cells along a side" value={N} onValueChange={(v) => (setN(v), reset())} options={SIZES.map((value) => ({ value, label: `${value} × ${value}` }))} />
        <OptionGroup aria-label="Show" value={colour} onValueChange={setColour} options={[{ value: 'picture', label: 'The picture' }, { value: 'sets', label: 'The set A, in red' }]} />
        <div className="flex flex-wrap gap-2">
          <ActionButton primary onClick={() => setRunning(!running)}>{running ? 'Stop' : 'Run'}</ActionButton>
          <ActionButton onClick={() => setSteps(n + 1)}>One step</ActionButton>
          <ActionButton onClick={() => (setRunning(false), setSteps(Math.max(0, home - 3)))} disabled={big}>Three steps before the end</ActionButton>
          <ActionButton onClick={reset}>Start again</ActionButton>
        </div>
        <LabeledSlider label="Steps" displayValue={count(n)} value={Math.min(n, 200)} min={0} max={200} onValueChange={(v) => (setRunning(false), setSteps(v))} />
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={big ? `${String(full).length} digits` : count(home)} label="steps until every cell is home" />
          <DemoStat value={fmt(here, 4)} label="of the square began in A and is in B" />
          <DemoStat value={fmt(share, 4)} label="size of A times size of B" />
        </div>
        <DemoCallout>
          {back && n > 0
            ? `After ${count(n)} steps every cell is back where it began. A finite picture has to come back, since it has only finitely many arrangements and no two lead to the same one.`
            : kind === 'cat' || kind === 'baker'
              ? `Nothing is lost at any step: each cell goes to a new place, and no two to the same one. ${n < 3 ? 'Take a few more steps.' : `${Math.abs(here - share) < 0.004 ? 'Yet the share of A that lies in B is now close to the size of A times the size of B, as if places were dealt out at random.' : 'At this step the share of A that lies in B is off the dashed line, which marks what places dealt out at random would give.'}`} On the true square, with no cells, this map mixes for ever. A grid of cells only copies it for a while.`
              : kind === 'shift'
                ? 'A slide carries the picture round without stirring it. The overlap of A and B swings and never settles, so there is no mixing.'
                : 'A shear moves each row at its own speed. It smears the picture sideways, but no cell ever leaves its row, so what is above never mixes with what is below.'}
        </DemoCallout>
      </DemoControls>
    </DemoFrame>
  );
}
