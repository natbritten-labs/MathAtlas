'use client';

import { useMemo, useState } from 'react';
import { ActionButton, DemoControls, DemoFrame, DemoNote, DemoStat, OptionGroup } from '@/components/shared/DemoControls';
import { MACHINES6, SIDE, smallestRoom, type Machine6 } from '@/lib/functional-analysis/strange';
import { Callout, clamp, fmt, INK, Key, label, Legend, line, SMALL, Stage } from '../shared/kit';

const IDS = Object.keys(MACHINES6) as Machine6[];
const STARTS: { name: string; v: number[] }[] = [
  { name: 'First only', v: [1, 0, 0, 0, 0, 0] },
  { name: 'Last only', v: [0, 0, 0, 0, 0, 1] },
  { name: 'All equal', v: [1, 1, 1, 1, 1, 1] },
  { name: 'Up and down', v: [1, -1, 1, -1, 1, -1] },
  { name: 'Uneven', v: [1, 0.4, -0.7, 0.9, -0.2, 0.6] },
];
const SAYS: Record<Machine6, string> = {
  dials: 'Each coordinate is multiplied by its own number. The room is spanned by the coordinates you switched on, and no others can ever be reached.',
  chain: 'Each push moves everything one place on, and the last falls off. The room holds every coordinate from your first non-zero one onwards.',
  ring: 'Each push moves everything one place round. A start that repeats round the ring stays in a small room; almost any other start fills the whole space.',
  pairs: 'Three planes, each turning by its own angle. The room is made of the planes your start has a part in.',
};
export function RoomsDemo() {
  const [id, setId] = useState<Machine6>('ring');
  const [v, setV] = useState<number[]>(STARTS[3].v);
  const { at } = MACHINES6[id];
  const zero = v.every((x) => Math.abs(x) < 0.02);
  const room = useMemo(() => (zero ? [] : smallestRoom(at, v)), [at, v, zero]);
  const orbit = useMemo(() => {
    const out = [v];
    for (let k = 1; k <= SIDE; k++) { const w = out[k - 1]; out.push(w.map((_, i) => w.reduce((s, x, j) => s + at(i, j) * x, 0))); }
    return out;
  }, [at, v]);
  // How much of each coordinate direction lies in the room.
  const holds = Array.from({ length: SIDE }, (_, i) => Math.sqrt(room.reduce((s, e) => s + e[i] ** 2, 0)));
  const set = (i: number, y: number) => setV((q) => q.map((x, k) => (k === i ? (Math.abs(y) < 0.07 ? 0 : clamp(y, -1, 1)) : x)));
  const cell = (w: number) => (w - 20) / (SIDE + 1);
  return (
    <DemoFrame>
      <Stage<number>
        label={`The start: ${v.map((x) => fmt(x, 1)).join(', ')}. Drag a bar up or down.`}
        height={() => 150}
        pointer={{ start: (x, y, w, h) => { const i = clamp(Math.floor(((x - 40) / (w - 52)) * SIDE), 0, SIDE - 1); set(i, (h / 2 + 6 - y) / 56); return i; }, move: (_x, y, i, _w, h) => set(i, (h / 2 + 6 - y) / 56) }}
        draw={(ctx, w, h) => {
          const m = h / 2 + 6;
          label(ctx, 'the start x: drag the six bars', 8, 12, INK.dim, 'left', SMALL);
          line(ctx, 34, m, w - 12, m, INK.axis);
          const u = (w - 52) / SIDE;
          v.forEach((x, i) => {
            ctx.fillStyle = INK.oneSoft;
            ctx.fillRect(40 + i * u + 4, m - 56, u - 8, 112);
            ctx.fillStyle = INK.one;
            ctx.fillRect(40 + i * u + 4, Math.min(m, m - 56 * x) - (x ? 0 : 1), u - 8, Math.max(2, Math.abs(56 * x)));
          });
        }}
      />
      <Stage
        label={`x and its next ${SIDE} images. The room they span has dimension ${room.length}.`}
        height={(w) => Math.min(cell(w), 52) * SIDE + 52}
        draw={(ctx, w) => {
          const u = cell(w);
          const t = Math.min(u, 52);
          label(ctx, 'x, Tx, T²x, …: one column each', 8, 12, INK.dim, 'left', SMALL);
          orbit.forEach((col, k) => {
            const top = Math.max(1e-9, ...col.map(Math.abs));
            const fresh = k < room.length;
            col.forEach((x, i) => {
              const a = Math.abs(x) / top;
              ctx.fillStyle = a < 1e-6 ? 'rgba(148, 163, 184, 0.1)' : x > 0 ? `rgba(232, 121, 249, ${0.2 + 0.75 * a})` : `rgba(56, 189, 248, ${0.2 + 0.75 * a})`;
              ctx.fillRect(10 + k * u + 2, 26 + i * t + 1, u - 4, t - 2);
            });
            label(ctx, k ? (u > 60 ? (fresh ? `${k}: new` : `${k}: nothing new`) : String(k)) : 'x', 10 + (k + 0.5) * u, 26 + SIDE * t + 13, fresh ? INK.out : INK.dim, 'center', SMALL);
            if (fresh) line(ctx, 10 + k * u + 4, 26 + SIDE * t + 2, 10 + (k + 1) * u - 4, 26 + SIDE * t + 2, INK.out, 3);
          });
        }}
      />
      <DemoControls>
        <Legend>
          <Key colour={INK.one}>positive</Key>
          <Key colour={INK.crowd}>negative</Key>
          <Key colour={INK.out}>an image that adds a new direction</Key>
        </Legend>
        <OptionGroup aria-label="Machine" value={id} onValueChange={setId} options={IDS.map((k) => ({ value: k, label: MACHINES6[k].name }))} />
        <div className="flex flex-wrap gap-2">
          {STARTS.map((s) => <ActionButton key={s.name} onClick={() => setV(s.v)}>{s.name}</ActionButton>)}
        </div>
        <div className="grid grid-cols-6 gap-1 sm:gap-2">
          {v.map((x, i) => <ActionButton key={i} aria-label={`Coordinate ${i + 1}, now ${fmt(x, 1)}: step it`} onClick={() => setV((q) => q.map((y, k) => (k === i ? (y > 0.75 ? -1 : Math.round((y + 0.5) * 2) / 2) : y)))}>{fmt(x, 1)}</ActionButton>)}
        </div>
        <div className="grid grid-cols-2 gap-3">
          <DemoStat value={`${room.length} of ${SIDE}`} label="dimension of the smallest room holding x" />
          <DemoStat value={holds.filter((h) => h > 1 - 1e-6).length} label="coordinate axes lying wholly inside it" />
        </div>
        <Callout tone={room.length > 0 && room.length < SIDE ? 'teal' : undefined}>
          {zero
            ? <>The start is 0, and 0 never goes anywhere. Give it a coordinate.</>
            : <>{SAYS[id]} {room.length < SIDE ? <>Here x is shut in: a room of dimension {room.length} that the machine never leaves.</> : <>Here x reaches everything. Look for a start that doesn’t: with complex numbers allowed, every finite machine has one, namely an eigenvector.</>}</>}
        </Callout>
        <DemoNote>Such a room is an invariant subspace. For infinitely many coordinates a room must also contain all its limits, and the question is whether every bounded operator has one besides 0 and the whole space.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
