'use client';

import React, { useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, LabeledSlider } from '@/components/shared/DemoControls';
import { MathText } from '@/components/shared/MathText';
import {
  antisymmetric,
  reflexive,
  reflexiveClosure,
  symmetric,
  symmetricClosure,
  transitive,
  type PropertyCheck,
} from '@/lib/set-theory/relations';
import { addedPairs, elementNames, endoPreset, ENDO_PRESETS, formatRoster, pairCount, warshallSteps, type EndoPresetId, type WarshallStep } from '@/lib/set-theory/products';
import { INK, useAnimationLoop } from '../shared/canvas';
import { Key, Legend, SimButtons } from '../shared/ui';
import { RelationCircle, type PairStyle } from './RelationCircle';
import { RelationGrid, type CellMark } from './RelationGrid';

/**
 * Demo 2, "Properties": one relation on X = {1, …, n} shown three ways at once (the grid, the arrow
 * picture on a circle, and the roster), all editable and all in step. Four live verdicts (reflexive,
 * symmetric, antisymmetric, transitive) come from relations.ts with their witnesses; the chosen
 * verdict's witness is lit in both pictures: the pairs involved in rose, the missing pair dashed.
 * "Close it" adds the fewest pairs that make a property hold, the new pairs in blue; the transitive
 * closure runs Warshall's algorithm one pivot at a time with Play / Step / Reset.
 */

type PropId = 'reflexive' | 'symmetric' | 'antisymmetric' | 'transitive';
const PROPS: { id: PropId; name: string; rule: string; check: (r: boolean[][]) => PropertyCheck }[] = [
  { id: 'reflexive', name: 'Reflexive', rule: 'a R a for every a', check: reflexive },
  { id: 'symmetric', name: 'Symmetric', rule: 'a R b ⇒ b R a', check: symmetric },
  { id: 'antisymmetric', name: 'Antisymmetric', rule: 'a R b and b R a ⇒ a = b', check: antisymmetric },
  { id: 'transitive', name: 'Transitive', rule: 'a R b and b R c ⇒ a R c', check: transitive },
];

const PRESET_ORDER: EndoPresetId[] = ['successor', 'equal', 'leq', 'less', 'neq', 'divides', 'parity', 'near', 'empty', 'full'];
const STEP_SECONDS = 1.1;

interface Run {
  base: boolean[][];
  steps: WarshallStep[];
  /** −1 before the first pivot. */
  index: number;
}

type Marks = { witness: [number, number][]; missing: [number, number][] };

function marksFor(id: PropId, w: number[] | null): Marks {
  if (!w) return { witness: [], missing: [] };
  if (id === 'reflexive') return { witness: [], missing: [[w[0], w[0]]] };
  if (id === 'symmetric') return { witness: [[w[0], w[1]]], missing: [[w[1], w[0]]] };
  if (id === 'antisymmetric') return { witness: [[w[0], w[1]], [w[1], w[0]]], missing: [] };
  return { witness: [[w[0], w[1]], [w[1], w[2]]], missing: [[w[0], w[2]]] };
}

function sentence(id: PropId, c: PropertyCheck, names: readonly string[], empty: boolean): string {
  const w = c.witness;
  if (id === 'reflexive') return c.holds ? 'every element has its loop' : `no loop at ${names[w![0]]}: ${names[w![0]]} is not related to itself`;
  if (id === 'symmetric') {
    if (c.holds) return empty ? 'no arrows, so none lacks its reverse (vacuously true)' : 'every arrow has its reverse';
    return `${names[w![0]]} → ${names[w![1]]} but not ${names[w![1]]} → ${names[w![0]]}`;
  }
  if (id === 'antisymmetric') {
    if (c.holds) return 'no two different elements point at each other';
    return `${names[w![0]]} → ${names[w![1]]} and ${names[w![1]]} → ${names[w![0]]}, but ${names[w![0]]} ≠ ${names[w![1]]}`;
  }
  if (c.holds) return empty ? 'no arrows, so no two-step paths to check (vacuously true)' : 'every two-step path a → b → c has its shortcut a → c';
  const [a, b, cc] = w!;
  return a === cc
    ? `${names[a]} → ${names[b]} → ${names[a]}, but no loop at ${names[a]}`
    : `${names[a]} → ${names[b]} → ${names[cc]}, but not ${names[a]} → ${names[cc]}`;
}

const key = (a: number, b: number) => `${a},${b}`;

export function RelationProperties() {
  const [n, setN] = useState(5);
  const [rel, setRel] = useState<boolean[][]>(() => endoPreset('successor', 5));
  const [preset, setPreset] = useState<EndoPresetId | null>('successor');
  const [added, setAdded] = useState<[number, number][]>([]);
  const [run, setRun] = useState<Run | null>(null);
  const [running, setRunning] = useState(false);
  const [focus, setFocus] = useState<PropId | null>(null);
  const clock = useRef(0);

  const names = useMemo(() => elementNames('numbers', n), [n]);
  const shown = run ? (run.index < 0 ? run.base : run.steps[run.index].matrix) : rel;
  const highlightAdded = useMemo(() => {
    if (!run) return added;
    return run.steps.slice(0, run.index + 1).flatMap((s) => s.added);
  }, [run, added]);
  const addedSet = useMemo(() => new Set(highlightAdded.map(([a, b]) => key(a, b))), [highlightAdded]);
  const pivot = run && run.index >= 0 ? run.steps[run.index].k : null;
  const done = !!run && run.index === run.steps.length - 1;

  const checks = useMemo(() => PROPS.map((p) => ({ ...p, c: p.check(shown) })), [shown]);
  const empty = pairCount(shown) === 0;
  const active = focus ?? checks.find((p) => !p.c.holds)?.id ?? null;
  const activeCheck = checks.find((p) => p.id === active);
  const marks = active && activeCheck ? marksFor(active, activeCheck.c.witness) : { witness: [], missing: [] };
  const witnessSet = new Set(marks.witness.map(([a, b]) => key(a, b)));
  const missingSet = new Set(marks.missing.map(([a, b]) => key(a, b)));

  /** Leave any closure in progress, keeping what is on screen. */
  const commit = (next: boolean[][], newlyAdded: [number, number][] = []) => {
    setRel(next);
    setAdded(newlyAdded);
    setRun(null);
    setRunning(false);
  };

  const toggle = (a: number, b: number) => {
    setPreset(null);
    commit(shown.map((row, i) => (i === a ? row.map((x, j) => (j === b ? !x : x)) : row)));
  };

  const choosePreset = (id: EndoPresetId, size = n) => {
    setPreset(id);
    setFocus(null);
    commit(endoPreset(id, size));
  };

  const resize = (size: number) => {
    setN(size);
    if (preset) choosePreset(preset, size);
    else commit(Array.from({ length: size }, (_, a) => Array.from({ length: size }, (_, b) => !!shown[a]?.[b])));
  };

  const close = (f: (r: boolean[][]) => boolean[][]) => {
    const next = f(shown);
    setPreset(null);
    commit(next, addedPairs(shown, next));
  };

  const startTransitive = () => {
    setPreset(null);
    setAdded([]);
    clock.current = 0;
    setRun({ base: shown.map((row) => row.slice()), steps: warshallSteps(shown), index: -1 });
    setRunning(true);
  };

  const step = () =>
    setRun((r) => {
      if (!r || r.index >= r.steps.length - 1) return r;
      return { ...r, index: r.index + 1 };
    });

  useAnimationLoop((dt) => {
    clock.current += dt;
    if (clock.current < STEP_SECONDS) return;
    clock.current = 0;
    if (!run || run.index >= run.steps.length - 1) {
      setRunning(false);
      return;
    }
    step();
    if (run.index + 1 >= run.steps.length - 1) setRunning(false);
  }, running);

  const cellMark = (a: number, b: number): CellMark => {
    const k = key(a, b);
    if (missingSet.has(k)) return 'missing';
    if (witnessSet.has(k) && shown[a][b]) return 'witness';
    if (addedSet.has(k) && shown[a][b]) return 'added';
    if (pivot !== null && (a === pivot || b === pivot)) return 'focus';
    return null;
  };
  const pairStyle = (a: number, b: number): PairStyle => {
    const k = key(a, b);
    if (witnessSet.has(k)) return 'witness';
    if (addedSet.has(k)) return 'added';
    return null;
  };

  const roster = formatRoster(shown, names, names);
  const holds = (id: PropId) => checks.find((p) => p.id === id)!.c.holds;
  const isEq = holds('reflexive') && holds('symmetric') && holds('transitive');
  const isPo = holds('reflexive') && holds('antisymmetric') && holds('transitive');

  let runText = '';
  if (run) {
    const total = run.steps.reduce((s, x) => s + x.added.length, 0);
    if (run.index < 0) runText = 'Warshall’s algorithm takes each element k in turn and adds a → b whenever a → k and k → b are already there.';
    else {
      const s = run.steps[run.index];
      const list = s.added.map(([a, b]) => `(${names[a]}, ${names[b]})`).join(', ');
      runText = `Step ${run.index + 1} of ${run.steps.length}, through ${names[s.k]}: ${s.added.length ? `added ${list}, each a path a → ${names[s.k]} → b` : 'nothing new'}.`;
      if (done) runText += ` Done: the transitive closure, ${total === 0 ? 'which adds nothing because R was already transitive' : `${total} pair${total === 1 ? '' : 's'} added in all`}.`;
    }
  }

  return (
    <DemoFrame>
      <div className="grid gap-4 p-3 md:grid-cols-2 md:p-4">
        <div className="min-w-0 space-y-1">
          <div className="text-xs text-muted-foreground">The grid: row a, column b is filled when a R b</div>
          <RelationGrid
            value={shown}
            rowNames={names}
            colNames={names}
            rowSet="X"
            colSet="X"
            rowColour={INK.a}
            colColour={INK.a}
            onToggle={toggle}
            mark={cellMark}
            ariaLabel={`The relation on {${names.join(', ')}} as a grid; tap a cell to add or remove that pair`}
          />
        </div>
        <div className="min-w-0 space-y-1">
          <div className="text-xs text-muted-foreground">The arrow picture: tap one element, then another (or itself for a loop)</div>
          <RelationCircle
            value={shown}
            names={names}
            onToggle={toggle}
            pairStyle={pairStyle}
            ghosts={marks.missing}
            pivot={pivot}
            ariaLabel="The relation as arrows between elements on a circle"
          />
        </div>
        <div className="rounded-lg border bg-muted/30 p-3 text-sm md:col-span-2">
          <div className="mb-1 text-xs text-muted-foreground">
            The roster, on X = {`{${names.join(', ')}}`}
            {preset ? ` (preset: ${ENDO_PRESETS[preset].label})` : ''}: {pairCount(shown)} of {n * n} pairs
          </div>
          <div className="break-words font-mono">
            R = <span style={{ color: INK.result }}>{roster}</span>
          </div>
        </div>
        <div className="grid gap-2 sm:grid-cols-2 md:col-span-2 lg:grid-cols-4" aria-live="polite">
          {checks.map((p) => {
            const colour = p.c.holds ? INK.good : INK.bad;
            const selected = active === p.id;
            return (
              <button
                key={p.id}
                type="button"
                aria-pressed={selected}
                onClick={() => setFocus(p.id)}
                className="rounded-lg border p-2.5 text-left transition-shadow"
                style={{ borderColor: colour, background: `${colour}14`, boxShadow: selected ? `0 0 0 2px ${colour}` : undefined }}
              >
                <div className="flex items-baseline justify-between gap-2">
                  <span className="text-sm font-semibold">{p.name}</span>
                  <span className="font-mono text-sm font-bold" style={{ color: colour }}>
                    {p.c.holds ? 'yes' : 'no'}
                  </span>
                </div>
                <div className="font-mono text-[11px] text-muted-foreground">{p.rule}</div>
                <div className="mt-1 text-xs">
                  <MathText>{sentence(p.id, p.c, names, empty)}</MathText>
                </div>
              </button>
            );
          })}
        </div>
        {(isEq || isPo) && (
          <div className="md:col-span-2">
            <DemoCallout tone="emerald">
              {isEq && isPo ? (
                <>
                  Reflexive, symmetric, antisymmetric and transitive: only equality itself is all four. It is both an{' '}
                  <Link href="/set-theory/equivalence-relations" className="underline underline-offset-2">
                    equivalence relation
                  </Link>{' '}
                  and a{' '}
                  <Link href="/set-theory/orders" className="underline underline-offset-2">
                    partial order
                  </Link>
                  .
                </>
              ) : isEq ? (
                <>
                  Reflexive, symmetric and transitive: an{' '}
                  <Link href="/set-theory/equivalence-relations" className="underline underline-offset-2">
                    equivalence relation
                  </Link>
                  , which sorts X into groups of related elements.
                </>
              ) : (
                <>
                  Reflexive, antisymmetric and transitive: a{' '}
                  <Link href="/set-theory/orders" className="underline underline-offset-2">
                    partial order
                  </Link>
                  , a way of ranking X in which some pairs may be incomparable.
                </>
              )}
            </DemoCallout>
          </div>
        )}
      </div>
      <DemoControls>
        <div className="space-y-1">
          <div className="text-xs text-muted-foreground">Close it: add the fewest pairs that make the property hold</div>
          <div className="flex flex-wrap gap-2">
            <ActionButton onClick={() => close(reflexiveClosure)} disabled={holds('reflexive')}>
              Reflexive closure
            </ActionButton>
            <ActionButton onClick={() => close(symmetricClosure)} disabled={holds('symmetric')}>
              Symmetric closure
            </ActionButton>
            <ActionButton onClick={startTransitive} disabled={!!run || holds('transitive')}>
              Transitive closure, step by step
            </ActionButton>
          </div>
        </div>
        {run && (
          <div className="space-y-2">
            <SimButtons
              running={running}
              onToggle={() => {
                clock.current = STEP_SECONDS;
                if (done) {
                  setRun({ ...run, index: -1 });
                  setRunning(true);
                } else setRunning(!running);
              }}
              onStep={step}
              onReset={() => {
                setRunning(false);
                setRun({ ...run, index: -1 });
              }}
            />
            <DemoCallout tone="blue">{runText}</DemoCallout>
          </div>
        )}
        <LabeledSlider label="Number of elements" value={n} min={3} max={7} onValueChange={resize} tone="cyan" />
        <div className="space-y-1">
          <div className="text-xs text-muted-foreground">Relations on {`{1, …, ${n}}`}</div>
          <div className="flex flex-wrap gap-2">
            {PRESET_ORDER.map((id) => (
              <ActionButton key={id} primary={preset === id} onClick={() => choosePreset(id)}>
                {ENDO_PRESETS[id].label}
              </ActionButton>
            ))}
          </div>
        </div>
        <Legend>
          <Key colour={INK.result}>pair in R</Key>
          <Key colour={INK.bad}>pairs that break the chosen property</Key>
          <Key colour={INK.bad} dashed>
            the pair that is missing
          </Key>
          <Key colour="#e2e8f0">added by a closure (outlined cell, blue arrow)</Key>
        </Legend>
        <DemoNote>
          The grid and the arrow picture are the same relation: filling cell (a, b) draws the arrow a → b, and a cell on the diagonal is a loop. Tap a verdict to
          light up its witness; the first property that fails is lit by default. Closures change the relation; editing a cell afterwards starts from what you see.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
