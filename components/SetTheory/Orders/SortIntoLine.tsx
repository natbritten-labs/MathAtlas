'use client';

import React, { useMemo, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, OptionGroup } from '@/components/shared/DemoControls';
import { formatBig } from '@/lib/set-theory/counting';
import { relationFrom } from '@/lib/set-theory/relations';
import { available, countLinearExtensions, divisorPoset, findCycle, gettingDressed, hasseLayout, linearExtensions, subsetPoset } from '@/lib/set-theory/posets';
import { INK, useAnimationLoop } from '../shared/canvas';
import { Key, Legend, SimButtons } from '../shared/ui';
import { LETTER_NAMES, PairEditor, keepPairs, type Pair } from './PairEditor';
import { PosetPicture, circlePoints, hassePoints, pictureHeight, type EdgeLook, type NodeLook } from './PosetPicture';
import { joinList } from './posetChoices';

/**
 * Demo 3, "Sort it into a line": Kahn's algorithm on a dependency poset. The elements with nothing
 * unplaced before them glow green; Step (or Play) places the first of them, or the reader taps any
 * glowing one. The line underneath fills up, and when it is full the demo says which of the valid
 * orders it is (all of them are listed for n ≤ 8 by lib/set-theory/posets.ts, and "Show another"
 * cycles through them). In "your own" the reader adds "before" pairs freely; a pair that closes a
 * cycle turns the cycle rose, the count drops to 0 and Kahn's algorithm gets stuck.
 */

type Preset = 'dressing' | 'divisors' | 'subsets' | 'custom';

const START_PAIRS: Pair[] = [
  [0, 1],
  [0, 2],
  [1, 3],
  [2, 3],
  [4, 2],
];
const STEP_SECONDS = 0.75;

interface Problem {
  names: string[];
  /** r[a][b]: a must come before b (a ≠ b); for the presets this is the partial order itself. */
  r: boolean[][];
  x: number[];
  y: number[];
  edges: [number, number][];
  cycle: number[] | null;
  height: number;
}

function buildProblem(preset: Preset, size: number, pairs: readonly Pair[]): Problem {
  if (preset === 'custom') {
    const r = relationFrom(size, (a, b) => a !== b && pairs.some(([p, q]) => p === a && q === b));
    const pts = circlePoints(size);
    return { names: LETTER_NAMES.slice(0, size), r, ...pts, edges: pairs.map(([a, b]) => [a, b]), cycle: findCycle(size, pairs), height: 300 };
  }
  const p = preset === 'dressing' ? gettingDressed() : preset === 'divisors' ? divisorPoset(12) : subsetPoset(3);
  const layout = hasseLayout(p.leq)!;
  return { names: p.names, r: p.leq, ...hassePoints(layout), edges: layout.edges, cycle: null, height: pictureHeight(layout.rows.length) };
}

export function SortIntoLine() {
  const [preset, setPreset] = useState<Preset>('dressing');
  const [size, setSize] = useState(5);
  const [pairs, setPairs] = useState<Pair[]>(START_PAIRS);
  const [mode, setMode] = useState<'add' | 'place'>('place');
  const [pending, setPending] = useState<number | null>(null);
  const [placed, setPlaced] = useState<number[]>([]);
  const [running, setRunning] = useState(false);
  const [clock, setClock] = useState(0);
  const [shown, setShown] = useState(0);
  const [message, setMessage] = useState<string | null>(null);

  const prob = useMemo(() => buildProblem(preset, size, pairs), [preset, size, pairs]);
  const n = prob.names.length;
  const extensions = useMemo(() => linearExtensions(prob.r), [prob]);
  const total = useMemo(() => countLinearExtensions(prob.r), [prob]);
  const avail = useMemo(() => available(prob.r, placed), [prob, placed]);
  const done = placed.length === n;
  const stuck = !done && avail.length === 0;
  const rank = useMemo(() => (done && extensions ? extensions.findIndex((o) => o.join() === placed.join()) : -1), [done, extensions, placed]);
  const cycleEdges = useMemo(() => {
    const c = prob.cycle;
    return c ? new Set(c.map((a, i) => `${a}-${c[(i + 1) % c.length]}`)) : new Set<string>();
  }, [prob]);

  const reset = () => {
    setPlaced([]);
    setRunning(false);
    setClock(0);
    setMessage(null);
  };

  const step = () => {
    if (done || stuck) {
      setRunning(false);
      return;
    }
    setPlaced((p) => [...p, avail[0]]);
  };

  useAnimationLoop((dt) => {
    const t = clock + dt;
    if (t >= STEP_SECONDS) {
      setClock(0);
      if (done || stuck) setRunning(false);
      else step();
    } else setClock(t);
  }, running);

  const nm = (i: number) => prob.names[i];

  const tap = (i: number) => {
    setMessage(null);
    if (preset === 'custom' && mode === 'add') {
      if (pending === null) return setPending(i);
      if (pending === i) return setPending(null);
      const [a, b] = [pending, i];
      setPending(null);
      setPairs((ps) => (ps.some(([p, q]) => p === a && q === b) ? ps.filter(([p, q]) => !(p === a && q === b)) : [...ps, [a, b]]));
      reset();
      return;
    }
    if (placed.includes(i)) return setMessage(`${nm(i)} is already in the line, at place ${placed.indexOf(i) + 1}.`);
    if (!avail.includes(i)) {
      const waiting = prob.names.filter((_, a) => a !== i && prob.r[a][i] && !placed.includes(a));
      return setMessage(`${nm(i)} has to wait: ${joinList(waiting)} must come before it.`);
    }
    setRunning(false);
    setPlaced((p) => [...p, i]);
  };

  const look = (i: number): NodeLook => {
    if (pending === i) return { fill: INK.panel, stroke: INK.muted, ring: INK.handle, ringDashed: true };
    const pos = placed.indexOf(i);
    const onCycle = prob.cycle?.includes(i);
    if (pos >= 0) return { fill: INK.resultSoft, stroke: INK.result, opacity: 0.55, badge: String(pos + 1), badgeColour: INK.result };
    if (avail.includes(i)) return { fill: INK.goodSoft, stroke: INK.good, glow: INK.goodSoft };
    if (onCycle) return { fill: INK.badSoft, stroke: INK.bad };
    return { fill: INK.panel, stroke: INK.muted };
  };

  const edges: EdgeLook[] = prob.edges.map(([a, b]) => {
    const onCycle = cycleEdges.has(`${a}-${b}`);
    const twoWay = preset === 'custom' && prob.r[b][a];
    return {
      a,
      b,
      colour: onCycle ? INK.bad : INK.order,
      width: onCycle ? 3 : 2,
      opacity: placed.includes(a) ? 0.25 : 1,
      head: true,
      bow: twoWay ? 14 : 0,
    };
  });

  const choosePreset = (p: Preset) => {
    setPreset(p);
    setPending(null);
    setShown(0);
    setMode(p === 'custom' ? 'add' : 'place');
    reset();
  };

  const showAnother = () => {
    if (!extensions || extensions.length === 0) return;
    const k = shown % extensions.length;
    setRunning(false);
    setMessage(null);
    setPlaced(extensions[k]);
    setShown(k + 1);
  };

  const cycleText = prob.cycle ? [...prob.cycle, prob.cycle[0]].map(nm).join(' before ') : '';

  return (
    <DemoFrame>
      <div className="space-y-3 p-3 md:p-4">
        <PosetPicture
          names={prob.names}
          x={prob.x}
          y={prob.y}
          edges={edges}
          look={look}
          onTap={tap}
          nodeLabel={(i) =>
            preset === 'custom' && mode === 'add'
              ? pending === null
                ? `${nm(i)}: pick as the element that comes first`
                : `${nm(i)}: add or remove ${nm(pending)} before ${nm(i)}`
              : `${nm(i)}${placed.includes(i) ? ', placed' : avail.includes(i) ? ', can go next: place it' : ', waiting'}`
          }
          ariaLabel="What must come before what"
          height={prob.height}
          description={`Arrows: ${prob.edges.map(([a, b]) => `${nm(a)} before ${nm(b)}`).join(', ') || 'none'}.`}
        />
        <div>
          <div className="mb-1 text-xs font-semibold uppercase tracking-wide text-muted-foreground">The line</div>
          <ol className="flex flex-wrap items-center gap-1.5" aria-label="The order so far">
            {Array.from({ length: n }, (_, k) => {
              const e = placed[k];
              return (
                <li
                  key={k}
                  className="flex min-w-[2.75rem] items-center gap-1 rounded-md border px-2 py-1 font-mono text-xs"
                  style={e !== undefined ? { borderColor: INK.result, background: INK.resultSoft, color: INK.text } : { borderStyle: 'dashed', color: INK.muted }}
                >
                  <span className="text-[10px] opacity-70">{k + 1}</span>
                  <span>{e !== undefined ? nm(e) : '·'}</span>
                </li>
              );
            })}
          </ol>
        </div>
      </div>
      <DemoControls>
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={total === null ? '—' : formatBig(BigInt(total))} label="valid orders in all" alarming={total === 0} />
          <DemoStat value={`${placed.length} / ${n}`} label="placed so far" />
          <DemoStat value={String(avail.length)} label="free to go next" tone="emerald" />
        </div>
        <SimButtons running={running} onToggle={() => {
            if (stuck) return;
            if (done && !running) {
              setPlaced([]);
              setClock(0);
              setMessage(null);
            }
            setRunning((r) => !r);
          }} onStep={step} onReset={reset}>
          <ActionButton onClick={showAnother} disabled={!extensions || extensions.length === 0}>
            Show another valid order
          </ActionButton>
        </SimButtons>

        {prob.cycle ? (
          <DemoCallout tone="rose">
            No order is possible: {cycleText}. Whichever of these went first, the one just before it in the cycle would have to go earlier still.
            {stuck && placed.length > 0 ? ' Kahn’s algorithm placed what it could and is now stuck.' : stuck ? ' Kahn’s algorithm is stuck at once.' : ''}
          </DemoCallout>
        ) : done ? (
          <DemoCallout tone="emerald">
            The line is complete and every arrow points forwards along it.{' '}
            {rank >= 0 && total !== null ? `It is number ${rank + 1} of the ${formatBig(BigInt(total))} valid orders in the list that “Show another valid order” steps through.` : ''}
          </DemoCallout>
        ) : (
          <DemoCallout>
            Free to go next: <span style={{ color: INK.good }}>{joinList(avail.map(nm))}</span>, since nothing still unplaced must come before{' '}
            {avail.length === 1 ? 'it' : 'them'}. Tap one, or let Step take the first.
          </DemoCallout>
        )}
        {message && <DemoCallout tone="amber">{message}</DemoCallout>}

        <OptionGroup
          aria-label="Which dependencies"
          options={[
            { value: 'dressing' as const, label: 'Getting dressed' },
            { value: 'divisors' as const, label: 'Divisors of 12' },
            { value: 'subsets' as const, label: 'Subsets of {a, b, c}' },
            { value: 'custom' as const, label: 'Your own' },
          ]}
          value={preset}
          onValueChange={choosePreset}
        />
        {preset === 'custom' && (
          <div className="space-y-2">
            <OptionGroup
              aria-label="What tapping does"
              options={[
                { value: 'add' as const, label: 'Tap to add or remove pairs' },
                { value: 'place' as const, label: 'Tap to place' },
              ]}
              value={mode}
              onValueChange={(v) => {
                setMode(v);
                setPending(null);
              }}
            />
            {mode === 'add' && (
              <PairEditor
                n={size}
                onSize={(m) => {
                  setPending(null);
                  setSize(m);
                  setPairs((ps) => keepPairs(ps, m));
                  setShown(0);
                  reset();
                }}
                pairs={pairs}
                onRemove={(idx) => {
                  setPairs((ps) => ps.filter((_, j) => j !== idx));
                  setShown(0);
                  reset();
                }}
                onClear={() => {
                  setPairs([]);
                  setShown(0);
                  reset();
                }}
                names={prob.names}
                pending={pending}
                highlight={([a, b]) => (cycleEdges.has(`${a}-${b}`) ? INK.bad : undefined)}
              />
            )}
          </div>
        )}
        <Legend>
          <Key colour={INK.order}>must come before (arrow)</Key>
          <Key colour={INK.good}>free to go next</Key>
          <Key colour={INK.result}>placed, with its place in the line</Key>
          <Key colour={INK.bad}>a cycle</Key>
        </Legend>
        <DemoNote>
          Kahn’s algorithm: place anything with nothing unplaced before it, and repeat. Step always takes the first free element in the list’s own order (underwear,
          socks, trousers, …); tapping lets you choose, and when there is no cycle every choice still ends in a valid order.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
