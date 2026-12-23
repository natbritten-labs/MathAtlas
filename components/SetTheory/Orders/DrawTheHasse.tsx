'use client';

import React, { useMemo, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { bound, hasseLayout } from '@/lib/set-theory/posets';
import { INK, useAnimationLoop } from '../shared/canvas';
import { Key, Legend } from '../shared/ui';
import { PairEditor, keepPairs, type Pair } from './PairEditor';
import { PosetPicture, hassePoints, pictureHeight, type EdgeLook, type LoopLook, type NodeLook } from './PosetPicture';
import { ALL_WORDS, boundSentence, buildPoset, joinList, type Kind } from './posetChoices';

/**
 * Demo 1, "Draw the Hasse diagram". The same partial order twice: first with every pair of the
 * relation drawn (loops for a ≤ a, bowed grey arrows for the pairs transitivity implies, violet
 * arrows for the covering pairs), then as its Hasse diagram, which keeps only the covering pairs.
 * The slider fades the loops and the implied pairs out until the first picture is the second.
 * Tapping an element lights its down-set (sky) and up-set (amber); tapping two finds their meet and
 * join, or says why there is none. The custom poset is built by tapping two elements: "this before
 * that", refused when it would close a cycle.
 */

const KIND_OPTIONS = [
  { value: 'divisors' as const, label: 'Divisors of n' },
  { value: 'subsets' as const, label: 'Subsets' },
  { value: 'words' as const, label: 'Prefixes of words' },
  { value: 'custom' as const, label: 'Your own' },
];
const PRESETS = [12, 36, 60, 72];
const START_WORDS = ['', 'a', 'b', 'aa', 'ab', 'ba', 'aba', 'abb'];
const START_PAIRS: Pair[] = [
  [0, 2],
  [0, 3],
  [1, 2],
  [1, 3],
  [2, 4],
];

export function DrawTheHasse() {
  const [kind, setKind] = useState<Kind>('divisors');
  const [n, setN] = useState(12);
  const [k, setK] = useState(3);
  const [words, setWords] = useState<string[]>(START_WORDS);
  const [size, setSize] = useState(5);
  const [pairs, setPairs] = useState<Pair[]>(START_PAIRS);
  const [mode, setMode] = useState<'add' | 'inspect'>('add');
  const [pending, setPending] = useState<number | null>(null);
  const [selected, setSelected] = useState<number[]>([]);
  const [message, setMessage] = useState<{ text: string; bad: boolean } | null>(null);
  const [fade, setFade] = useState(0);
  const [fading, setFading] = useState(false);

  const poset = useMemo(() => buildPoset(kind, { n, k, words, size, pairs }), [kind, n, k, words, size, pairs]);
  const layout = useMemo(() => hasseLayout(poset.leq)!, [poset]);
  const pts = useMemo(() => hassePoints(layout), [layout]);
  const count = poset.names.length;
  const height = pictureHeight(layout.rows.length);

  useAnimationLoop((dt) => {
    const next = Math.min(100, fade + dt * 70);
    setFade(next);
    if (next >= 100) setFading(false);
  }, fading);

  // Changing the poset clears whatever was picked in the old one.
  const changed = () => {
    setSelected([]);
    setPending(null);
    setMessage(null);
  };

  const covers = useMemo(() => new Set(layout.edges.map(([a, b]) => `${a}-${b}`)), [layout]);
  const implied = useMemo(() => {
    const out: [number, number][] = [];
    poset.leq.forEach((row, a) => row.forEach((x, b) => x && a !== b && !covers.has(`${a}-${b}`) && out.push([a, b])));
    return out;
  }, [poset, covers]);

  const sel = selected.filter((i) => i < count);
  const s = sel[0];
  const t = sel[1];
  const inDown = (x: number) => (sel.length === 1 ? poset.leq[x][s] : sel.length === 2 ? poset.leq[x][s] && poset.leq[x][t] : false);
  const inUp = (x: number) => (sel.length === 1 ? poset.leq[s][x] : sel.length === 2 ? poset.leq[s][x] && poset.leq[t][x] : false);

  const meet = sel.length === 2 ? boundSentence(poset, s, t, 'meet') : null;
  const join = sel.length === 2 ? boundSentence(poset, s, t, 'join') : null;
  const meetRes = useMemo(() => {
    if (sel.length !== 2) return null;
    return { meet: bound(poset.leq, s, t, 'meet'), join: bound(poset.leq, s, t, 'join') };
  }, [poset, sel.length, s, t]);

  const look = (i: number): NodeLook => {
    const base: NodeLook = { fill: INK.orderSoft, stroke: INK.order };
    if (pending === i) return { ...base, ring: INK.handle, ringDashed: true };
    if (sel.length === 0) return base;
    const L: NodeLook = { fill: INK.panel, stroke: INK.muted, opacity: 0.55 };
    if (inDown(i)) Object.assign(L, { fill: INK.aSoft, stroke: INK.a, opacity: 1 });
    if (inUp(i)) Object.assign(L, { fill: INK.bSoft, stroke: INK.b, opacity: 1 });
    if (sel.includes(i)) Object.assign(L, { fill: INK.resultSoft, stroke: INK.result, ring: INK.result, opacity: 1 });
    if (meetRes) {
      for (const which of ['meet', 'join'] as const) {
        const r = meetRes[which];
        if (r.value === i) Object.assign(L, { ring: INK.good, ringDashed: false, badge: which, badgeColour: INK.good, opacity: 1 });
        else if (r.value === null && r.candidates.includes(i)) Object.assign(L, { ring: INK.bad, ringDashed: true, badge: `${which}?`, badgeColour: INK.bad, opacity: 1 });
      }
    }
    return L;
  };

  const edgeColour = (a: number, b: number): { colour: string; opacity: number } => {
    if (sel.length === 0) return { colour: INK.order, opacity: 1 };
    if (inDown(a) && inDown(b)) return { colour: INK.a, opacity: 1 };
    if (inUp(a) && inUp(b)) return { colour: INK.b, opacity: 1 };
    return { colour: INK.order, opacity: 0.3 };
  };

  const hasseEdgesLook: EdgeLook[] = layout.edges.map(([a, b]) => ({ a, b, ...edgeColour(a, b), width: 2.4 }));
  const fadeOpacity = 1 - fade / 100;
  const allEdges: EdgeLook[] = [
    ...implied.map(([a, b]) => {
      const dl = layout.level[b] - layout.level[a];
      const side = (a + b) % 2 === 0 ? 1 : -1;
      return { a, b, colour: INK.arrow, width: 1.4, opacity: 0.85 * fadeOpacity, bow: side * (12 + 8 * (dl - 1)), head: true };
    }),
    ...layout.edges.map(([a, b]) => ({ a, b, ...edgeColour(a, b), width: 2.4, head: true })),
  ];
  const loops: LoopLook[] = poset.names.map((_, a) => ({ a, colour: INK.arrow, opacity: 0.85 * fadeOpacity }));

  const tap = (i: number) => {
    setMessage(null);
    if (kind === 'custom' && mode === 'add') {
      if (pending === null) return setPending(i);
      if (pending === i) return setPending(null);
      const [a, b] = [pending, i];
      setPending(null);
      const [na, nb] = [poset.names[a], poset.names[b]];
      if (poset.leq[b][a]) {
        setMessage({ text: `${nb} is already below ${na}, so “${na} before ${nb}” would make a cycle: antisymmetry forbids it.`, bad: true });
        return;
      }
      if (poset.leq[a][b]) {
        setMessage({ text: `${na} ≤ ${nb} is already there${pairs.some(([x, y]) => x === a && y === b) ? '' : ': transitivity implies it'}.`, bad: false });
        return;
      }
      setPairs((ps) => [...ps, [a, b]]);
      changed();
      return;
    }
    setSelected((cur) => (cur.includes(i) ? cur.filter((x) => x !== i) : [...cur, i].slice(-2)));
  };

  const nodeLabel = (i: number) => {
    const nm = poset.names[i];
    if (kind === 'custom' && mode === 'add') return pending === null ? `${nm}: pick as the element that comes first` : pending === i ? `${nm}: cancel the pick` : `${nm}: add ${poset.names[pending]} before ${nm}`;
    return `${nm}${sel.includes(i) ? ', selected' : ''}: ${sel.includes(i) ? 'deselect' : 'select'}`;
  };

  const downList = sel.length === 1 ? poset.names.filter((_, x) => poset.leq[x][s]) : [];
  const upList = sel.length === 1 ? poset.names.filter((_, x) => poset.leq[s][x]) : [];
  const description = `Covering pairs: ${layout.edges.map(([a, b]) => `${poset.names[a]} below ${poset.names[b]}`).join(', ') || 'none'}.`;

  return (
    <DemoFrame embedId="hasse-diagrams">
      <div className="grid gap-4 p-3 md:grid-cols-2 md:p-4">
        <div className="space-y-1.5">
          <div className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Every pair of ≤</div>
          <PosetPicture
            names={poset.names}
            x={pts.x}
            y={pts.y}
            edges={allEdges}
            loops={loops}
            look={look}
            onTap={tap}
            nodeLabel={nodeLabel}
            ariaLabel="The whole relation, with loops and implied pairs"
            height={height}
          />
        </div>
        <div className="space-y-1.5">
          <div className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">The Hasse diagram: covering pairs only</div>
          <PosetPicture
            names={poset.names}
            x={pts.x}
            y={pts.y}
            edges={hasseEdgesLook}
            look={look}
            onTap={tap}
            nodeLabel={nodeLabel}
            ariaLabel="The Hasse diagram"
            height={height}
            description={description}
          />
        </div>
      </div>
      <DemoControls>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={String(count + implied.length + layout.edges.length)} label="pairs a ≤ b in the relation" />
          <DemoStat value={String(count)} label="loops a ≤ a (reflexive)" />
          <DemoStat value={String(implied.length)} label="pairs transitivity implies" />
          <DemoStat value={String(layout.edges.length)} label="covering pairs: the Hasse edges" />
        </div>
        <div className="flex flex-wrap items-end gap-3">
          <LabeledSlider
            className="min-w-[14rem] flex-1"
            label="Remove what transitivity implies"
            value={Math.round(fade)}
            displayValue={`${Math.round(fade)}%`}
            min={0}
            max={100}
            step={5}
            onValueChange={(v) => {
              setFading(false);
              setFade(v);
            }}
          />
          <ActionButton
            onClick={() => {
              if (fade >= 100) setFade(0);
              else setFading(true);
            }}
          >
            {fade >= 100 ? 'Bring them back' : 'Fade them out'}
          </ActionButton>
        </div>

        <OptionGroup
          aria-label="Which partial order"
          options={KIND_OPTIONS}
          value={kind}
          onValueChange={(v) => {
            setKind(v);
            changed();
          }}
        />
        {kind === 'divisors' && (
          <div className="flex flex-wrap items-end gap-3">
            <LabeledSlider
              className="min-w-[12rem] flex-1"
              label="n (divisors of n, ordered by “divides”)"
              aria-label="n"
              value={n}
              min={1}
              max={120}
              onValueChange={(v) => {
                setN(v);
                changed();
              }}
            />
            {PRESETS.map((p) => (
              <ActionButton
                key={p}
                onClick={() => {
                  setN(p);
                  changed();
                }}
                primary={n === p}
              >
                {p}
              </ActionButton>
            ))}
          </div>
        )}
        {kind === 'subsets' && (
          <OptionGroup
            aria-label="Size of the set"
            options={[0, 1, 2, 3, 4].map((v) => ({ value: v, label: v === 0 ? 'subsets of ∅' : `subsets of {${'abcd'.slice(0, v).split('').join(', ')}}` }))}
            value={k}
            onValueChange={(v) => {
              setK(v);
              changed();
            }}
          />
        )}
        {kind === 'words' && (
          <div className="space-y-1">
            <div className="text-xs text-muted-foreground">Tap words to put them in or take them out (ε is the empty word):</div>
            <div className="flex flex-wrap gap-1.5">
              {ALL_WORDS.map((w) => {
                const on = words.includes(w);
                return (
                  <button
                    key={w || 'empty'}
                    type="button"
                    aria-pressed={on}
                    aria-label={`${w === '' ? 'the empty word' : w}: ${on ? 'remove' : 'add'}`}
                    disabled={on && words.length === 1}
                    onClick={() => {
                      setWords((ws) => (on ? ws.filter((x) => x !== w) : [...ws, w]));
                      changed();
                    }}
                    className="min-w-[2.5rem] rounded-md border px-2 py-1 font-mono text-sm disabled:opacity-50"
                    style={on ? { background: INK.orderSoft, borderColor: INK.order, color: INK.text } : { color: INK.muted }}
                  >
                    {w === '' ? 'ε' : w}
                  </button>
                );
              })}
            </div>
          </div>
        )}
        {kind === 'custom' && (
          <div className="space-y-2">
            <OptionGroup
              aria-label="What tapping does"
              options={[
                { value: 'add' as const, label: 'Tap to add pairs' },
                { value: 'inspect' as const, label: 'Tap to inspect' },
              ]}
              value={mode}
              onValueChange={(v) => {
                setMode(v);
                changed();
              }}
            />
            {mode === 'add' && (
              <PairEditor
                n={size}
                onSize={(m) => {
                  setPending(null);
                  setSize(m);
                  setPairs((ps) => keepPairs(ps, m));
                  changed();
                }}
                pairs={pairs}
                onRemove={(idx) => {
                  setPairs((ps) => ps.filter((_, j) => j !== idx));
                  changed();
                }}
                onClear={() => {
                  setPairs([]);
                  changed();
                }}
                names={poset.names}
                pending={pending}
              />
            )}
          </div>
        )}

        {message && <DemoCallout tone={message.bad ? 'rose' : undefined}>{message.text}</DemoCallout>}
        <DemoCallout tone={sel.length === 2 && (!meet?.ok || !join?.ok) ? 'rose' : undefined}>
          {sel.length === 0 && (kind === 'custom' && mode === 'add' ? 'Switch to “Tap to inspect” to explore the order you built.' : 'Tap an element to light up everything below and above it. Tap a second element for their meet and join.')}
          {sel.length === 1 && (
            <span>
              <strong style={{ color: INK.a }}>Below {poset.names[s]}:</strong> {joinList(downList)} ({downList.length}).{' '}
              <strong style={{ color: INK.b }}>Above {poset.names[s]}:</strong> {joinList(upList)} ({upList.length}).
            </span>
          )}
          {sel.length === 2 && meet && join && (
            <span>
              <span style={{ color: meet.ok ? INK.good : INK.bad }}>{meet.text}</span>
              <br />
              <span style={{ color: join.ok ? INK.good : INK.bad }}>{join.text}</span>
            </span>
          )}
        </DemoCallout>
        <Legend>
          <Key colour={INK.order}>covering pair (Hasse edge)</Key>
          <Key colour={INK.arrow}>implied pair or loop</Key>
          <Key colour={INK.a}>below the selection</Key>
          <Key colour={INK.b}>above it</Key>
          <Key colour={INK.good}>meet and join</Key>
          <Key colour={INK.bad} dashed>
            competing bounds
          </Key>
        </Legend>
        <DemoNote>
          Bigger elements sit higher: a ≤ b means b is reached from a by going up. An element covers another when it is above it with nothing in between, and those
          covering pairs are all the Hasse diagram draws.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}

