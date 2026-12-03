'use client';

import React, { useMemo, useState } from 'react';
import { ActionButton, DemoCallout, LabeledSlider, OptionGroup, ToggleButton } from '@/components/shared/DemoControls';
import { MathText } from '@/components/shared/MathText';
import { classify, type PartialFunction } from '@/lib/set-theory/functions';
import { complement, formatSet, fullMask, has } from '@/lib/set-theory/finite';
import { imageMask, intersectionCheck, preimageMask } from '@/lib/set-theory/composition';
import { freshSeed, randomInt, seededRng } from '@/lib/crypto/random';
import { ArrowDiagram, defaultNames } from '../shared/ArrowDiagram';
import { INK, SERIES } from '../shared/canvas';
import { Key, Legend } from '../shared/ui';
import { SubsetDiagram, type DiscMark } from './SubsetDiagram';

/**
 * Demo 2, second tab, "Images and inverse images": tap elements of A to choose S and see f(S); tap
 * elements of B to choose V and see f⁻¹(V), which exists for every function; and compare f(S ∩ T)
 * with f(S) ∩ f(T), equal for an injective f and strictly smaller when two inputs from S and T
 * collide (the colliding pair is ringed).
 */

type Mode = 'image' | 'preimage' | 'law';

/** S is shown in the result colour; the second subset T in a series colour that means nothing else here. */
const S_COLOUR = INK.result;
const T_COLOUR = SERIES[2];

interface Preset {
  label: string;
  n: number;
  m: number;
  f: number[];
}

const PRESETS: Preset[] = [
  { label: 'Not injective', n: 5, m: 4, f: [0, 1, 1, 3, 2] },
  { label: 'Injective', n: 3, m: 5, f: [1, 4, 2] },
  { label: 'Constant', n: 4, m: 3, f: [1, 1, 1, 1] },
];

export function ImagesPanel() {
  const [n, setN] = useState(5);
  const [m, setM] = useState(4);
  const [f, setFRaw] = useState<PartialFunction>(PRESETS[0].f);
  const [mode, setMode] = useState<Mode>('law');
  const [s, setS] = useState(0b00011); // {1, 2}
  const [t, setT] = useState(0b01100); // {3, 4}
  const [v, setV] = useState(0b0010); // {b}
  const [editingT, setEditingT] = useState(false);
  const [editArrows, setEditArrows] = useState(false);

  const setF = (next: PartialFunction) => setFRaw(next);
  const resize = (nn: number, mm: number) => {
    setFRaw((old) => Array.from({ length: nn }, (_, i) => {
      const y = old[i];
      return y !== null && y !== undefined && y < mm ? y : mm > 0 ? i % mm : null;
    }));
    setS((x) => x & fullMask(nn));
    setT((x) => x & fullMask(nn));
    setV((x) => x & fullMask(mm));
    setN(nn);
    setM(mm);
  };
  const shuffle = () => {
    if (m === 0) return;
    const rng = seededRng(freshSeed());
    setFRaw(Array.from({ length: n }, () => randomInt(rng, m)));
  };

  const aNames = useMemo(() => defaultNames(0, n), [n]);
  const bNames = useMemo(() => defaultNames(1, m), [m]);
  const cls = useMemo(() => classify(f, m), [f, m]);

  const fS = imageMask(f, s);
  const fT = imageMask(f, t);
  const pre = preimageMask(f, v);
  const law = useMemo(() => intersectionCheck(f, s, t), [f, s, t]);
  const fmtA = (x: number) => formatSet(x, aNames);
  const fmtB = (x: number) => formatSet(x, bNames);

  let aMarks: DiscMark[];
  let bMarks: DiscMark[];
  let arrowColour: (i: number) => string;
  if (mode === 'image') {
    aMarks = aNames.map((_, i) => ({ filled: has(s, i) }));
    bMarks = bNames.map((_, y) => ({ filled: has(fS, y) }));
    arrowColour = (i) => (has(s, i) ? INK.result : INK.arrow);
  } else if (mode === 'preimage') {
    aMarks = aNames.map((_, i) => ({ filled: has(pre, i) }));
    bMarks = bNames.map((_, y) => ({ filled: has(v, y), ring: has(v, y) && !has(imageMask(f, fullMask(n)), y) ? INK.missed : null }));
    arrowColour = (i) => (has(pre, i) ? INK.result : INK.arrow);
  } else {
    const w = law.witness;
    aMarks = aNames.map((_, i) => ({
      filled: has(s & t, i),
      dots: [has(s, i) ? S_COLOUR : null, has(t, i) ? T_COLOUR : null].filter((d): d is string => !!d),
      ring: w && (w.s === i || w.t === i) ? INK.bad : null,
    }));
    bMarks = bNames.map((_, y) => ({
      filled: has(law.imageOfIntersection, y),
      dots: [has(fS, y) ? S_COLOUR : null, has(fT, y) ? T_COLOUR : null].filter((d): d is string => !!d),
      ring: w && w.target === y ? INK.bad : null,
    }));
    arrowColour = (i) => (w && (w.s === i || w.t === i) ? INK.bad : has(s & t, i) ? INK.result : INK.arrow);
  }

  const tapA = (i: number) => {
    if (mode === 'image') setS((x) => x ^ (1 << i));
    else if (mode === 'law') (editingT ? setT : setS)((x) => x ^ (1 << i));
  };
  const tapB = (y: number) => setV((x) => x ^ (1 << y));

  const describeA = (i: number) => {
    const inS = has(s, i);
    const inT = has(t, i);
    if (mode === 'image') return `${aNames[i]}: ${inS ? 'in S' : 'not in S'}; press to ${inS ? 'remove it from' : 'add it to'} S`;
    const set = editingT ? 'T' : 'S';
    const inIt = editingT ? inT : inS;
    return `${aNames[i]}: ${inS ? 'in S' : 'not in S'}, ${inT ? 'in T' : 'not in T'}; press to ${inIt ? 'remove it from' : 'add it to'} ${set}`;
  };
  const describeB = (y: number) => `${bNames[y]}: ${has(v, y) ? 'in V' : 'not in V'}; press to ${has(v, y) ? 'remove it from' : 'add it to'} V`;

  return (
    <div className="space-y-4">
      <OptionGroup<Mode>
        aria-label="What to show"
        value={mode}
        onValueChange={setMode}
        options={[
          { value: 'image', label: 'Image f(S)' },
          { value: 'preimage', label: 'Inverse image f⁻¹(V)' },
          { value: 'law', label: 'f(S ∩ T) against f(S) ∩ f(T)' },
        ]}
      />
      <div className="grid gap-4 md:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
        <div className="mx-auto w-full max-w-sm">
          {editArrows ? (
            <ArrowDiagram n={n} m={m} value={f} onChange={setF} highlight="auto" ariaLabel="Redraw the arrows of f" />
          ) : (
            <SubsetDiagram
              f={f}
              m={m}
              aNames={aNames}
              bNames={bNames}
              aMarks={aMarks}
              bMarks={bMarks}
              arrowColour={arrowColour}
              onTapA={mode === 'preimage' ? undefined : tapA}
              onTapB={mode === 'preimage' ? tapB : undefined}
              describeA={describeA}
              describeB={describeB}
              ariaLabel={mode === 'preimage' ? 'Press elements of B to choose V' : 'Press elements of A to choose the subsets'}
            />
          )}
        </div>
        <div className="space-y-3" aria-live="polite">
          {mode === 'image' && (
            <>
              <Readout rows={[['S', fmtA(s)], ['f(S)', fmtB(fS)], ['f⁻¹(f(S))', fmtA(preimageMask(f, fS))]]} />
              <DemoCallout>{imageNote(f, s, fS, aNames)}</DemoCallout>
            </>
          )}
          {mode === 'preimage' && (
            <>
              <Readout
                rows={[
                  ['V', fmtB(v)],
                  ['f⁻¹(V)', fmtA(pre)],
                  ['f⁻¹(B ∖ V)', fmtA(preimageMask(f, complement(v, m)))],
                  ['f(f⁻¹(V))', fmtB(imageMask(f, pre))],
                ]}
              />
              <DemoCallout>
                {`f⁻¹(V) is every input whose arrow lands in V. It needs no inverse function: ${
                  cls.bijective ? 'here f is a bijection, so it is also the image of V under f⁻¹' : 'this f has no inverse, yet f⁻¹(V) makes sense'
                }. ${
                  cls.total
                    ? 'The complement of f⁻¹(V) is f⁻¹(B ∖ V)'
                    : `${cls.undrawn.map((i) => aNames[i]).join(', ')} ${cls.undrawn.length === 1 ? 'has' : 'have'} no arrow yet, so ${cls.undrawn.length === 1 ? 'it lies' : 'they lie'} in neither f⁻¹(V) nor f⁻¹(B ∖ V): once every input has an arrow, the two are complements`
                }${
                  imageMask(f, pre) !== v ? `; and f(f⁻¹(V)) is smaller than V, because nothing reaches ${fmtB(v & ~imageMask(f, pre))}` : ''
                }.`}
              </DemoCallout>
            </>
          )}
          {mode === 'law' && (
            <>
              <Readout
                rows={[
                  ['S', fmtA(s)],
                  ['T', fmtA(t)],
                  ['f(S ∪ T)', fmtB(law.imageOfUnion)],
                  ['f(S) ∪ f(T)', fmtB(law.unionOfImages)],
                  ['f(S ∩ T)', fmtB(law.imageOfIntersection)],
                  ['f(S) ∩ f(T)', fmtB(law.intersectionOfImages)],
                ]}
              />
              <DemoCallout tone={law.equal ? 'emerald' : 'rose'}>
                {law.witness
                  ? `f(S ∩ T) ⊂ f(S) ∩ f(T), strictly: ${bNames[law.witness.target]} is reached from ${aNames[law.witness.s]} in S and from ${aNames[law.witness.t]} in T, but from nothing in both. Unions always match.`
                  : cls.injective
                    ? 'f(S ∩ T) = f(S) ∩ f(T): f is injective, so a target reached from S and from T is reached by one input, which lies in both. Unions always match.'
                    : cls.collision
                      ? 'Equal for these S and T. f is not injective, so some choice of S and T makes them differ: put two inputs that share a target one in S and one in T.'
                      : 'Equal for these S and T. No two arrows share a target, so they stay equal for every S and T.'}
              </DemoCallout>
            </>
          )}
        </div>
      </div>
      {mode === 'law' && (
        <OptionGroup<'S' | 'T'>
          aria-label="Pressing an element of A changes"
          value={editingT ? 'T' : 'S'}
          onValueChange={(x) => setEditingT(x === 'T')}
          options={[
            { value: 'S', label: 'Pressing A changes S', tone: 'blue' },
            { value: 'T', label: 'Pressing A changes T', tone: 'emerald' },
          ]}
        />
      )}
      <div className="grid gap-4 sm:grid-cols-2">
        <LabeledSlider label="Size of A" value={n} min={0} max={6} onValueChange={(x) => resize(x, m)} tone="cyan" />
        <LabeledSlider label="Size of B" value={m} min={1} max={6} onValueChange={(x) => resize(n, x)} tone="amber" />
      </div>
      <div className="flex flex-wrap gap-2">
        {PRESETS.map((p) => (
          <ActionButton
            key={p.label}
            onClick={() => {
              setN(p.n);
              setM(p.m);
              setFRaw(p.f);
              setS((x) => x & fullMask(p.n));
              setT((x) => x & fullMask(p.n));
              setV((x) => x & fullMask(p.m));
            }}
          >
            {p.label}
          </ActionButton>
        ))}
        <ActionButton onClick={shuffle}>Shuffle f</ActionButton>
        <ToggleButton pressed={editArrows} onPressedChange={setEditArrows}>
          {editArrows ? 'Done redrawing' : 'Redraw the arrows'}
        </ToggleButton>
      </div>
      {mode === 'law' ? (
        <Legend>
          <Key colour={S_COLOUR}>dot: in S, or in f(S)</Key>
          <Key colour={T_COLOUR}>dot: in T, or in f(T)</Key>
          <Key colour={INK.result}>filled: S ∩ T and f(S ∩ T)</Key>
          <Key colour={INK.bad}>the collision that makes them differ</Key>
        </Legend>
      ) : (
        <Legend>
          <Key colour={INK.result}>{mode === 'image' ? 'S, its arrows and f(S)' : 'V, the arrows into it and f⁻¹(V)'}</Key>
          {mode === 'preimage' && <Key colour={INK.missed}>in V, but nothing reaches it</Key>}
        </Legend>
      )}
    </div>
  );
}

function Readout({ rows }: { rows: readonly (readonly [string, string])[] }) {
  return (
    <dl className="grid grid-cols-[auto_minmax(0,1fr)] gap-x-3 gap-y-1 rounded-lg border bg-muted/30 p-3 font-mono text-sm">
      {rows.map(([k, val]) => (
        <React.Fragment key={k}>
          <dt className="text-muted-foreground">
            <MathText>{k}</MathText>
          </dt>
          <dd className="break-words">{val}</dd>
        </React.Fragment>
      ))}
    </dl>
  );
}

function imageNote(f: PartialFunction, s: number, fS: number, names: readonly string[]): string {
  if (!s) return 'S is empty, so f(S) is empty: no arrows to follow.';
  const back = preimageMask(f, fS);
  const lost = s & ~back;
  if (lost) {
    const lostNames = [...names.keys()].filter((k) => has(lost, k)).map((k) => names[k]);
    return `f(S) collects the targets of the arrows from S. ${lostNames.join(', ')} ${lostNames.length === 1 ? 'has' : 'have'} no arrow yet, so f⁻¹(f(S)) leaves ${lostNames.length === 1 ? 'it' : 'them'} out and is not even as big as S. Once every input has an arrow, f⁻¹(f(S)) always contains S.`;
  }
  const extra = back & ~s;
  if (extra) {
    const i = [...names.keys()].find((k) => has(extra, k))!;
    return `f(S) collects the targets of the arrows from S. Going back, f⁻¹(f(S)) is bigger than S: it picks up ${names[i]}, whose arrow lands in f(S) too. For an injective f they would be equal.`;
  }
  return 'f(S) collects the targets of the arrows from S. Here f⁻¹(f(S)) = S: no input outside S lands in f(S).';
}
