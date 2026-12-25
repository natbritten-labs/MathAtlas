'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { TextField } from '@/components/Goldbach/shared/Plot';
import { hunt, itemsFor, largest, MOST_ITEMS, relationText, type Suspect, valuesOf } from '@/lib/schanuel/hunter';
import type { Num } from '@/lib/schanuel/tower';
import { bigText, Board, Chips, DemoCallout, DemoControls, DemoFrame, DemoNote, Key, LabeledSlider, OptionGroup, pathThrough, Plot, readExact, Stat, Verdict, withMath } from '../shared/Kit';
import { INK } from '../shared/palette';

const SETS = [
  { label: 'e and π, degree 2', text: 'e, pi', degree: 2 },
  { label: '√2 + √3', text: 'sqrt(2)+sqrt(3)', degree: 4 },
  { label: 'four logarithms', text: 'log(2), log(3), log(5), log(720)', degree: 0 },
  { label: 'e^(π√163)', text: '1, e^(pi*sqrt(163))', degree: 0 },
  { label: 'e^π and π', text: 'e^pi, pi, 1', degree: 0 },
  { label: 'e and π, degree 4', text: 'e, pi', degree: 4 },
];
const [STEP, MOST] = [5, 150];
const lengthOf = (n: bigint) => (n > BigInt(0) ? String(n).length : 0);

/** Look for whole numbers that make a sum vanish, with as many digits as you like, and check what comes out. */
export function RelationHunter() {
  const [text, setText] = useState(SETS[0].text);
  const [degree, setDegree] = useState(SETS[0].degree);
  const [digits, setDigits] = useState(30);
  const read = useMemo(() => {
    const nums: Num[] = [];
    const parts = text.split(',').map((s) => s.trim()).filter(Boolean);
    if (!parts.length) return { error: 'Type at least one number', items: null };
    if (parts.length > 6) return { error: 'Use six numbers at most', items: null };
    for (const p of parts) {
      const r = readExact(p);
      if (!r.num) return { error: `${p}: ${r.error.replace(/\.$/, '')}`, items: null };
      nums.push(r.num);
    }
    const items = itemsFor(nums, degree);
    if (items.length > MOST_ITEMS) return { error: `That makes more than ${MOST_ITEMS} products. Lower the degree`, items: null };
    if (items.length < 2) return { error: 'Type a second number, or choose a degree', items: null };
    try {
      return { error: null, items, at: valuesOf(items) };
    } catch {
      return { error: 'One of these numbers is too large to work with', items: null };
    }
  }, [text, degree]);
  const now = useMemo(() => (read.items ? hunt(read.items, read.at!, digits) : null), [read, digits]);
  // The whole curve is filled in a little at a time.
  const [curve, setCurve] = useState<{ of: unknown; at: Suspect[] }>({ of: null, at: [] });
  useEffect(() => {
    if (!read.items) return;
    let timer = 0;
    const at: Suspect[] = [];
    const go = () => {
      const start = performance.now();
      while (at.length * STEP < MOST && performance.now() - start < 12) at.push(hunt(read.items!, read.at!, (at.length + 1) * STEP));
      setCurve({ of: read, at: [...at] });
      if (at.length * STEP < MOST) timer = window.setTimeout(go, 16);
    };
    timer = window.setTimeout(go, 60);
    return () => window.clearTimeout(timer);
  }, [read]);
  const drawn = curve.of === read ? curve.at : [];
  const top = Math.max(6, ...drawn.map((s) => lengthOf(largest(s.relation)))) * 1.08;
  const size = now ? largest(now.relation) : BigInt(0);
  const bound = now ? now.atLeast : BigInt(0);
  // The bound is for the length of the vector; the largest entry is at least that over the root of the count.
  const entry = now && read.items ? bound / BigInt(Math.ceil(Math.sqrt(read.items.length))) : BigInt(0);
  return (
    <DemoFrame>
      <Board>
        <div className="flex min-h-28 flex-col justify-center rounded-lg border-2 p-3 text-center" style={{ borderColor: !now ? INK.faint : now.verdict === 'true' ? INK.good : INK.bad, background: INK.panel }}>
          {now && read.items ? (
            <>
              <p className="text-sm font-semibold leading-relaxed [overflow-wrap:anywhere] sm:text-base" style={{ color: INK.text }}>{withMath(relationText(now.relation, read.items, (n) => bigText(n, 4)))}</p>
              <p className="mt-2 text-lg font-bold" style={{ color: now.verdict === 'true' ? INK.good : now.verdict === 'false' ? INK.bad : INK.slate }}>
                {now.verdict === 'true' ? '= 0, exactly' : now.verdict === 'false' ? <span>≈ {withMath(`10^${now.power! < 0 ? '−' : ''}${Math.abs(now.power!)}`)}, not 0</span> : 'too close to call'}
              </p>
            </>
          ) : <p style={{ color: INK.dim }}>Waiting for numbers.</p>}
        </div>
        <Plot height={230} label="Digits used against the number of digits in the best whole numbers found" x={[0, MOST]} y={[0, top]} xLabel="decimal digits used" yLabel="digits in the largest coefficient">
          {(s) => (
            <g>
              <path d={pathThrough(drawn.map((d): [number, number] => [s.x(d.digits), s.y(lengthOf(d.atLeast))]))} fill="none" stroke={INK.slate} strokeWidth={2} strokeDasharray="5 4" />
              <path d={pathThrough(drawn.map((d): [number, number] => [s.x(d.digits), s.y(lengthOf(largest(d.relation)))]))} fill="none" stroke={INK.path} strokeWidth={2.5} />
              {drawn.map((d) => <circle key={d.digits} cx={s.x(d.digits)} cy={s.y(lengthOf(largest(d.relation)))} r={3.4} fill={d.verdict === 'true' ? INK.good : INK.bad} />)}
              {now && <circle cx={s.x(digits)} cy={s.y(Math.min(top, lengthOf(size)))} r={8} fill="none" stroke={INK.input} strokeWidth={3} />}
            </g>
          )}
        </Plot>
        <Key items={[[INK.good, 'a true relation'], [INK.bad, 'a false alarm'], [INK.slate, 'nothing smaller exists']]} />
      </Board>
      <DemoControls>
        <Chips label="Hunts to try" options={SETS.map((s, i) => ({ value: i, label: s.label }))} value={SETS.findIndex((s) => s.text === text && s.degree === degree)} onPick={(i) => (setText(SETS[i].text), setDegree(SETS[i].degree))} />
        <TextField label="Numbers, separated by commas" value={text} maxLength={110} onChange={setText} error={read.error} />
        <OptionGroup aria-label="What to look for" value={degree} onValueChange={setDegree} options={[{ value: 0, label: 'a plain sum' }, ...[1, 2, 3, 4].map((d) => ({ value: d, label: `degree ${d}` }))]} />
        <LabeledSlider label="Decimal digits used" value={digits} min={STEP} max={MOST} step={STEP} onValueChange={setDigits} />
        {now && <Stat value={entry > BigInt(1) ? bigText(entry, 5) : 'no bound yet'} label="proved: every true relation has a coefficient at least this large" />}
        <DemoCallout>
          {!now ? (
            <>Fix the list to start the hunt.</>
          ) : now.verdict === 'true' ? (
            <><Verdict good>A true relation.</Verdict> The page has checked it with exact forms, so it is a proof and not a guess. On the chart the curve goes flat: more digits lead back to the same whole numbers.</>
          ) : now.verdict === 'false' ? (
            <><Verdict good={false}>A false alarm.</Verdict> These are the best whole numbers for {digits} digits, but the sum is not 0. {size > BigInt(1000) ? 'Coefficients this large can make almost anything look like 0.' : 'With so few digits, even small coefficients come close.'} Watch them grow as you add digits.</>
          ) : (
            <><Verdict good={null}>Undecided.</Verdict> The sum is 0 to more than 200 digits, but the page has no exact reason for it.</>
          )}
        </DemoCallout>
        <DemoNote>The hunt uses the LLL algorithm of Arjen Lenstra, Hendrik Lenstra and László Lovász (1982) in whole-number arithmetic. It gives a suspect and a bound at once. The bound is proved, but it always leaves larger numbers open.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
