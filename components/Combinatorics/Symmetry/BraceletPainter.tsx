'use client';

import React, { useMemo, useState } from 'react';
import { ActionButton, DemoControls, DemoFrame, DemoStat, OptionGroup } from '@/components/shared/DemoControls';
import { dihedral, orbit, patternTotal, rotations } from '@/lib/combinatorics/polya';
import { DemoCallout, INK, Stage, Stepper, Words, count, pressable, several, tint } from '../shared/kit';
import { useTween } from '../shared/useTween';

const SLOTS = 40;
const NAMES = ['orange', 'blue', 'yellow', 'teal'];

/** A small mark for each colour, so that beads can be told apart without it. */
function Bead({ x, y, r, colour }: { x: number; y: number; r: number; colour: number }) {
  return (
    <g>
      <circle cx={x} cy={y} r={r} fill={tint(colour)} stroke={INK.background} strokeWidth={r > 8 ? 2 : 1} />
      {r > 8 && colour > 0 && <circle cx={x} cy={y} r={r * 0.42} fill={colour === 1 ? '#0a0a1a' : 'none'} stroke={colour === 1 ? 'none' : '#0a0a1a'} strokeWidth={2.5} strokeDasharray={colour === 3 ? '4 3' : undefined} />}
    </g>
  );
}
const at = (i: number, n: number, cx: number, cy: number, r: number): [number, number] => [cx + r * Math.sin((2 * Math.PI * i) / n), cy - r * Math.cos((2 * Math.PI * i) / n)];

function Small({ beads, x, y, r, mark }: { beads: readonly number[]; x: number; y: number; r: number; mark?: string }) {
  const n = beads.length;
  return (
    <g>
      {mark && <rect x={x - r * 1.45} y={y - r * 1.45} width={r * 2.9} height={r * 2.9} rx={6} fill="none" stroke={mark} strokeWidth={2} />}
      <circle cx={x} cy={y} r={r} fill="none" stroke={INK.muted} />
      {beads.map((c, i) => {
        const [bx, by] = at(i, n, x, y, r);
        return <Bead key={i} x={bx} y={by} r={Math.min(r * 0.36, (r * 2.4) / n)} colour={c} />;
      })}
    </g>
  );
}

/** A bracelet to paint, all of its disguises, and a tray that collects one of each kind. */
export function BraceletPainter() {
  const [beads, setBeads] = useState<readonly number[]>([0, 0, 1, 0, 1, 1]);
  const [colours, setColours] = useState(2);
  const [brush, setBrush] = useState(1);
  const [over, setOver] = useState<'turn' | 'flip'>('flip');
  const [pose, setPose] = useState<[number, number]>([0, 1]);
  const [found, setFound] = useState<readonly (readonly number[])[]>([[0, 0, 1, 0, 1, 1]]);
  const [all, setAll] = useState(false);
  const [turn, side] = useTween(pose);
  const n = beads.length;
  const group = useMemo(() => (over === 'flip' ? dihedral(n) : rotations(n)), [n, over]);
  // The beads as they lie now, clockwise from the top.
  const seen = Array.from({ length: n }, (_, p) => beads[((((pose[1] > 0 ? p : -p) - pose[0]) % n) + n) % n]);
  const disguises = useMemo(() => orbit(group, beads), [group, beads]);
  const total = Number(patternTotal(group, colours));
  const still = group.length / disguises.length;
  const kinds = useMemo(() => {
    // One from each class of the collection, under the rule in force.
    const known = new Set<string>();
    return found.filter((c) => {
      if (known.has(c.join())) return false;
      for (const o of orbit(group, c)) known.add(o.join());
      return true;
    });
  }, [found, group]);
  const everything = useMemo(() => {
    if (!all || total > SLOTS) return null;
    const known = new Set<string>();
    const out: number[][] = [];
    for (let code = 0; code < colours ** n; code++) {
      const c = Array.from({ length: n }, (_, i) => Math.floor(code / colours ** i) % colours);
      if (known.has(c.join())) continue;
      for (const o of orbit(group, c)) known.add(o.join());
      out.push(c);
    }
    return out;
  }, [all, total, colours, n, group]);
  const tray = everything ?? kinds;
  const here = new Set(disguises.map(String));

  const put = (next: readonly number[]) => {
    setBeads(next);
    setFound((f) => (f.some((c) => c.join() === next.join()) ? f : [...f, next]));
  };
  const paint = (i: number) => {
    if (beads[i] !== brush) put(beads.map((c, k) => (k === i ? brush : c)));
  };
  const restart = (length: number, k: number) => {
    const next = Array.from({ length }, (_, i) => Math.min(k - 1, beads[i] ?? 0));
    setPose([0, 1]);
    setBeads(next);
    setFound([next]);
    setColours(k);
    setBrush(Math.min(brush, k - 1));
    setAll(false);
  };
  const geometry = (w: number) => {
    const narrow = w < 620;
    const r = narrow ? Math.min(w * 0.36, 130) : 145;
    return { narrow, r, cx: narrow ? w / 2 : 200, cy: narrow ? r + 40 : 200, bead: Math.min(26, (r * 2.2) / n) };
  };
  const nearest = (x: number, y: number, w: number): number | null => {
    const { cx, cy, r, bead } = geometry(w);
    for (let i = 0; i < n; i++) {
      const [bx, by] = place(i, cx, cy, r);
      if (Math.hypot(x - bx, y - by) < Math.max(bead, 20) + 3) return i;
    }
    return null;
  };
  const place = (i: number, cx: number, cy: number, r: number): [number, number] => {
    const [x, y] = at(i + turn, n, cx, cy, r);
    return [cx + (x - cx) * side, y];
  };
  const wide = React.useRef(640);
  return (
    <DemoFrame>
      <Stage<true>
        height={(w) => (w < 620 ? 2 * geometry(w).r + 90 + Math.ceil(disguises.length / 5) * ((w - 20) / 5) + 24 : 410)}
        label={`A bracelet of ${n} beads: ${seen.map((c) => NAMES[c]).join(', ')}. It has ${several(disguises.length, 'disguise')}.`}
        drag={{
          start: (x, y) => {
            const i = nearest(x, y, wide.current);
            if (i === null) return null;
            paint(i);
            return true;
          },
          move: (x, y) => {
            const i = nearest(x, y, wide.current);
            if (i !== null) paint(i);
          },
        }}
      >
        {(w) => {
          wide.current = w;
          const { narrow, r, cx, cy, bead } = geometry(w);
          const left = narrow ? 10 : 400;
          const top = narrow ? cy + r + 62 : 40;
          const columns = 5;
          // As large as the room allows, for up to 20 disguises.
          const cell = narrow ? (w - 20) / columns : Math.min((w - left - 12) / columns, 350 / Math.ceil(disguises.length / columns), 116);
          return (
            <>
              {Array.from({ length: over === 'flip' ? n : 0 }, (_, s) => s).filter((s) => seen.every((c, i) => c === seen[(((s - i) % n) + n) % n])).map((s) => {
                const [x, y] = at(s / 2, n, 0, 0, r + bead + 12);
                return <line key={s} x1={cx - x} y1={cy - y} x2={cx + x} y2={cy + y} stroke={INK.good} strokeWidth={1.5} strokeDasharray="6 5" />;
              })}
              <ellipse cx={cx} cy={cy} rx={Math.max(1, r * Math.abs(side))} ry={r} fill="none" stroke={INK.axis} strokeWidth={3} />
              {beads.map((c, i) => {
                const [x, y] = place(i, cx, cy, r);
                return (
                  <g key={i} {...pressable(`Bead ${i + 1} is ${NAMES[c]}. Paint it ${NAMES[brush]}.`, () => paint(i))}>
                    <Bead x={x} y={y} r={bead} colour={c} />
                  </g>
                );
              })}
              <Words x={left} y={top - 20} anchor="start" size={12} colour={INK.dim}>{`the same bracelet in ${several(disguises.length, 'position')}`}</Words>
              {disguises.map((d, i) => <Small key={i} beads={d} x={left + (i % columns + 0.5) * cell} y={top + (Math.floor(i / columns) + 0.5) * cell} r={cell * 0.31} mark={d.join() === seen.join() ? INK.point : undefined} />)}
            </>
          );
        }}
      </Stage>
      <Stage height={(w) => 40 + Math.ceil((total <= SLOTS ? total : Math.max(1, Math.min(60, tray.length))) / Math.floor((w - 16) / 52)) * 52} label={`Collection: ${kinds.length} of ${total} kinds found.`}>
        {(w) => {
          const columns = Math.floor((w - 16) / 52);
          const slots = total <= SLOTS ? total : Math.min(60, tray.length);
          return (
            <>
              <Words x={14} y={16} anchor="start" size={12} colour={INK.dim}>{`your collection: ${count(kinds.length)} of ${count(total)} kinds`}</Words>
              {Array.from({ length: slots }, (_, i) => {
                const [x, y] = [8 + ((i % columns) + 0.5) * 52, 30 + (Math.floor(i / columns) + 0.5) * 52];
                const c = tray[i];
                if (!c) return <circle key={i} cx={x} cy={y} r={15} fill="none" stroke={INK.grid} strokeWidth={2} strokeDasharray="3 4" />;
                return (
                  <g key={i} {...pressable(`Take the bracelet ${c.map((v) => NAMES[v]).join(', ')}`, () => { setPose([0, 1]); put(c); })}>
                    <rect x={x - 24} y={y - 24} width={48} height={48} fill="transparent" />
                    <Small beads={c} x={x} y={y} r={15} mark={here.has(c.join()) ? INK.point : undefined} />
                  </g>
                );
              })}
            </>
          );
        }}
      </Stage>
      <DemoControls>
        <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Brush">
          <span className="text-xs text-muted-foreground">Brush</span>
          {NAMES.slice(0, colours).map((name, c) => (
            <button key={name} type="button" aria-pressed={brush === c} aria-label={name} onClick={() => setBrush(c)} className={`flex h-10 w-10 items-center justify-center rounded-md border ${brush === c ? 'border-foreground bg-accent' : 'bg-background'}`}>
              <svg width="26" height="26" aria-hidden="true"><Bead x={13} y={13} r={12} colour={c} /></svg>
            </button>
          ))}
          <ActionButton onClick={() => setPose([pose[0] + 1, pose[1]])}>Turn</ActionButton>
          <ActionButton onClick={() => setPose([pose[0], -pose[1]])}>Turn over</ActionButton>
        </div>
        <OptionGroup aria-label="Moves allowed" value={over} onValueChange={(v) => { setOver(v); setAll(false); }} options={[{ value: 'flip', label: 'Bracelet: may be turned over' }, { value: 'turn', label: 'Painted plate: turns only' }]} />
        <div className="flex flex-wrap items-center gap-x-6 gap-y-3">
          <Stepper label="Beads" value={n} min={3} max={10} onChange={(v) => restart(v, colours)} />
          <Stepper label="Colours" value={colours} min={2} max={4} onChange={(v) => restart(n, v)} />
          {total <= SLOTS && <ActionButton onClick={() => setAll(!all)}>{all ? 'Only what I found' : 'Show every kind'}</ActionButton>}
        </div>
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={disguises.length} label="positions that look different" />
          <DemoStat value={still} label="moves that change nothing" tone="teal" />
          <DemoStat value={group.length} label="moves in all: the product" tone="amber" />
        </div>
        <DemoCallout>
          {`${disguises.length} × ${still} = ${group.length}. ${still === 1 ? `Nothing but standing still leaves this ${over === 'flip' ? 'bracelet' : 'plate'} as it is, so all ${group.length} moves give different views.` : disguises.length === 1 ? 'Every move leaves this one as it is, so it has no disguises at all.' : `The more symmetric a ${over === 'flip' ? 'bracelet' : 'plate'} is, the fewer disguises it has.`} ${kinds.length === total ? `You have found all ${count(total)} kinds.` : `There are ${count(colours ** n)} ways to paint the beads, but only ${count(total)} kinds.`}`}
        </DemoCallout>
      </DemoControls>
    </DemoFrame>
  );
}
