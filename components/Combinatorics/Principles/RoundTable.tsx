'use client';

import React, { useMemo, useState } from 'react';
import { ActionButton, DemoControls, DemoFrame, DemoStat, LabeledSlider, OptionGroup, ToggleButton } from '@/components/shared/DemoControls';
import { full, factorial } from '@/lib/combinatorics/exact';
import { sameTable, standardSeating, turn, mirror } from '@/lib/combinatorics/tables';
import { DemoCallout, INK, Stage, Words, pressable, tint } from '../shared/kit';

const NAMES = 'ABCDEFG';
type Same = 'none' | 'turns' | 'both';

const arrangements = (n: number): number[][] => {
  const out: number[][] = [];
  const grow = (row: number[]) => {
    if (row.length === n) out.push(row);
    else for (let v = 0; v < n; v++) if (!row.includes(v)) grow([...row, v]);
  };
  grow([]);
  return out;
};

function Table({ x, y, r, seats, lit, faint }: { x: number; y: number; r: number; seats: readonly number[]; lit?: boolean; faint?: boolean }) {
  return (
    <g opacity={faint ? 0.42 : 1}>
      <circle cx={x} cy={y} r={r * 0.5} fill={INK.panel} stroke={lit ? INK.point : INK.grid} strokeWidth={lit ? 2 : 1} />
      {seats.map((p, i) => {
        const a = -Math.PI / 2 + (2 * Math.PI * i) / seats.length;
        return (
          <g key={i}>
            <circle cx={x + r * Math.cos(a)} cy={y + r * Math.sin(a)} r={Math.max(4.5, r * 0.31)} fill={tint(p)} />
            {r > 17 && <text x={x + r * Math.cos(a)} y={y + r * Math.sin(a)} fontSize={Math.max(10, r * 0.4)} textAnchor="middle" dominantBaseline="central" fontWeight={700} fill={INK.background}>{NAMES[p]}</text>}
          </g>
        );
      })}
    </g>
  );
}

/** Friends round a table: how many seatings are really different when the table may be turned? */
export function RoundTable() {
  const [seats, setSeats] = useState([0, 1, 2, 3, 4]);
  const [same, setSame] = useState<Same>('turns');
  const [held, setHeld] = useState<{ from: number; x: number; y: number } | null>(null);
  const [picked, setPicked] = useState<number | null>(null);
  const [seen, setSeen] = useState<ReadonlySet<string>>(new Set(['5:0,1,2,3,4']));
  const [together, setTogether] = useState(false);
  const n = seats.length;

  const group = useMemo(() => (same === 'none' ? [seats] : sameTable(seats, same === 'both')), [seats, same]);
  const classes = useMemo(() => {
    if (n > 5 || same === 'none') return null;
    const names = new Map<string, number[]>();
    for (const s of arrangements(n)) {
      if (s[0] !== 0) continue;
      const std = standardSeating(s, same === 'both');
      names.set(std.join(), std);
    }
    return [...names.values()];
  }, [n, same]);
  const mine = same === 'none' ? seats.join() : standardSeating(seats, same === 'both').join();
  const found = classes ? classes.filter((c) => [...seen].some((s) => s.startsWith(`${n}:`) && standardSeating(s.slice(2).split(',').map(Number), same === 'both').join() === c.join())).length : 0;

  const seat = (next: number[]) => {
    setSeats(next);
    setSeen((s) => new Set(s).add(`${next.length}:${next.join()}`));
  };
  const swap = (i: number, j: number) => {
    if (i === j) return;
    const next = [...seats];
    [next[i], next[j]] = [next[j], next[i]];
    seat(next);
  };
  const press = (i: number) => {
    if (picked === null) setPicked(i);
    else {
      swap(picked, i);
      setPicked(null);
    }
  };
  const frame = (w: number, h: number) => ({ cx: w / 2, cy: h / 2, R: Math.min(w, h) * 0.36 });
  const spot = (i: number, w: number, h: number): [number, number] => {
    const { cx, cy, R } = frame(w, h);
    const a = -Math.PI / 2 + (2 * Math.PI * i) / n;
    return [cx + R * Math.cos(a), cy + R * Math.sin(a)];
  };
  const H = 320;
  const [W, setW] = useState(640);
  const nearest = (x: number, y: number, w: number) => seats.map((_, i) => i).sort((a, b) => Math.hypot(spot(a, w, H)[0] - x, spot(a, w, H)[1] - y) - Math.hypot(spot(b, w, H)[0] - x, spot(b, w, H)[1] - y))[0];

  const all = factorial(n);
  const size = same === 'none' ? 1 : group.length;
  const pair = seats.indexOf(0);
  const beside = n > 1 && [seats[(pair + 1) % n], seats[(pair + n - 1) % n]].includes(1);
  // With A and B glued into one guest, n − 1 guests sit down and the pair has two orders.
  const adjacent = same === 'none' ? BigInt(n === 2 ? 2 : 2 * n) * factorial(n - 2) : n === 2 ? BigInt(1) : (factorial(n - 2) * BigInt(2)) / (same === 'both' && n > 2 ? BigInt(2) : BigInt(1));
  const total = same === 'none' ? all : n < 3 ? BigInt(1) : all / BigInt(same === 'both' ? 2 * n : n);
  return (
    <DemoFrame>
      <div className="grid sm:grid-cols-2" style={{ background: INK.background }}>
        <Stage<number>
          height={H}
          label={`A round table. In order: ${seats.map((p) => NAMES[p]).join(', ')}. Drag one friend onto another to swap them.`}
          drag={{
            start: (x, y) => {
              const i = nearest(x, y, W);
              if (Math.hypot(spot(i, W, H)[0] - x, spot(i, W, H)[1] - y) > 34) return null;
              setHeld({ from: i, x, y });
              return i;
            },
            move: (x, y, from) => setHeld({ from, x, y }),
            end: () => {
              if (held) {
                const to = nearest(held.x, held.y, W);
                if (Math.hypot(spot(to, W, H)[0] - held.x, spot(to, W, H)[1] - held.y) < 46) swap(held.from, to);
              }
              setHeld(null);
            },
          }}
        >
          {(w, h) => {
            if (w !== W) queueMicrotask(() => setW(w));
            const { cx, cy, R } = frame(w, h);
            const target = held ? nearest(held.x, held.y, w) : null;
            return (
              <>
                <circle cx={cx} cy={cy} r={R * 0.64} fill={INK.panel} stroke={INK.axis} strokeWidth={1.5} />
                <Words x={cx} y={cy + 4} size={12} colour={INK.dim} halo={false}>{same === 'none' ? 'fixed seats' : 'turns freely'}</Words>
                {seats.map((p, i) => {
                  const [x, y] = held?.from === i ? [held.x, held.y] : spot(i, w, h);
                  const joined = together && p < 2;
                  return (
                    <g key={p} role="button" tabIndex={0} aria-label={`${NAMES[p]}, in seat ${i + 1}${picked === i ? ', picked' : ''}`} className="cursor-grab focus-visible:outline-2 focus-visible:outline-yellow-300" onKeyDown={(e) => {
                      if (e.key !== 'Enter' && e.key !== ' ') return;
                      e.preventDefault();
                      press(i);
                    }}>
                      <circle cx={spot(i, w, h)[0]} cy={spot(i, w, h)[1]} r={27} fill="none" stroke={target === i && held?.from !== i ? INK.point : INK.grid} strokeDasharray="4 4" />
                      <circle cx={x} cy={y} r={23} fill={tint(p)} stroke={picked === i || held?.from === i ? INK.point : joined ? INK.exact : 'none'} strokeWidth={3} />
                      <Words x={x} y={y + 1} size={17} bold colour={INK.background} halo={false}>{NAMES[p]}</Words>
                    </g>
                  );
                })}
              </>
            );
          }}
        </Stage>
        <Stage height={(w) => (classes ? (classes.length > 12 ? Math.ceil(24 / Math.floor(w / 58)) * 58 + 44 : H) : H)} label={classes ? `${found} of the ${classes.length} different tables found` : `${group.length} seatings that count as the same`}>
          {(w, h) => {
            const list = classes ?? group;
            const columns = Math.max(3, classes && classes.length > 12 ? Math.floor(w / 58) : Math.min(4, list.length));
            const rows = Math.ceil(list.length / columns);
            const cell = Math.min((w - 16) / columns, (h - 40) / rows);
            const left = (w - cell * columns) / 2;
            return (
              <>
                <Words x={w / 2} y={16} size={12} colour={INK.dim}>{classes ? 'every different table; the ones you have made are lit' : same === 'none' ? 'this seating stands alone' : 'all these are one table, turned' + (same === 'both' ? ' or reflected' : '')}</Words>
                {list.map((s, i) => {
                  const [x, y] = [left + ((i % columns) + 0.5) * cell, 32 + (Math.floor(i / columns) + 0.5) * cell];
                  const on = !classes || [...seen].some((v) => v.startsWith(`${n}:`) && standardSeating(v.slice(2).split(',').map(Number), same === 'both').join() === s.join());
                  return (
                    <g key={s.join()} {...pressable(`Seat them ${s.map((p) => NAMES[p]).join(', ')}`, () => seat([...s]))}>
                      <rect x={x - cell / 2} y={y - cell / 2} width={cell} height={cell} fill="transparent" />
                      <Table x={x} y={y} r={Math.min(46, cell * 0.32)} seats={s} lit={classes ? s.join() === mine : s.join() === seats.join()} faint={!on} />
                    </g>
                  );
                })}
              </>
            );
          }}
        </Stage>
      </div>
      <DemoControls>
        <OptionGroup aria-label="What counts as the same" value={same} onValueChange={setSame} options={[{ value: 'none', label: 'Every seat matters' }, { value: 'turns', label: 'A turn changes nothing' }, { value: 'both', label: 'Nor does a mirror image' }]} />
        <LabeledSlider label="Friends" value={n} min={3} max={7} onValueChange={(v) => { seat(Array.from({ length: v }, (_, i) => i)); setPicked(null); }} />
        <div className="flex flex-wrap items-center gap-2">
          <ActionButton onClick={() => seat(turn(seats, 1))}>Turn by one seat</ActionButton>
          <ActionButton onClick={() => seat(mirror(seats))}>Mirror</ActionButton>
          <ToggleButton pressed={together} onPressedChange={setTogether}>A and B must sit together</ToggleButton>
        </div>
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={full(all)} label={`orders on a list (${n}!)`} tone="cyan" />
          <DemoStat value={size} label="of them look like this table" tone="amber" />
          <DemoStat value={full(total)} label="really different tables" />
        </div>
        <DemoCallout>
          {together
            ? `Glue A and B into one guest: ${n - 1} guests sit down, and the pair can sit in 2 orders. That makes ${full(adjacent)} of the ${full(total)} tables${n === 3 ? '. Among three, everyone sits beside everyone' : `, a share of 2/${n - 1} whichever rule you count by`}. ${beside ? 'In this one they are side by side.' : 'In this one they are apart.'}`
            : same === 'none'
              ? `Chair by chair the choices are ${seats.map((_, i) => n - i).join(' × ')}, so there are ${full(all)} seatings.`
              : `Every table has been counted ${size} times in the ${full(all)}, once for each ${same === 'both' ? 'turn and mirror image' : 'turn'}. All the groups have that size, so dividing is fair: ${full(all)} ÷ ${size} = ${full(total)}.${classes ? found === classes.length ? ' You have made every one of them.' : ` You have made ${found} of the ${classes.length} so far.` : ''}`}
        </DemoCallout>
      </DemoControls>
    </DemoFrame>
  );
}
