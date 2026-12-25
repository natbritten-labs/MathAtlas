'use client';

import React, { useMemo, useRef, useState } from 'react';
import { ActionButton, DemoControls, DemoFrame, DemoStat, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { ALPHABETS, codeBook, randomCode, type Rule, type SlotKind } from '@/lib/combinatorics/words';
import { full, log10Big } from '@/lib/combinatorics/exact';
import { makeRng } from '@/lib/combinatorics/random';
import { DemoCallout, INK, Stage, TextField, WRAP_STAT, Words, count, pressable } from '../shared/kit';

const KINDS: SlotKind[] = ['letter', 'digit', 'vowel', 'either'];
const KIND_NAME: Record<SlotKind, string> = { letter: 'A–Z', digit: '0–9', vowel: 'vowel', either: 'any' };
const START: SlotKind[] = ['letter', 'letter', 'digit', 'digit', 'digit', 'letter', 'letter'];
const ROW = 34;

const time = (n: bigint): string => {
  const s = 10 ** log10Big(n);
  const units: [number, string][] = [[31557600e9, 'billion years'], [31557600e6, 'million years'], [31557600, 'years'], [86400, 'days'], [3600, 'hours'], [60, 'minutes']];
  const u = units.find(([size]) => s >= 2 * size);
  const v = u ? s / u[0] : s;
  return `${v < 10 ? +v.toFixed(1) : count(Math.round(Math.min(v, 1e15)))} ${u ? u[1] : v === 1 ? 'second' : 'seconds'}`;
};

/** A lock of letter wheels whose settings are the entries of an enormous sorted list. */
export function CountingRestrictionsDemo() {
  const [slots, setSlots] = useState<SlotKind[]>(START);
  const [rule, setRule] = useState<Rule>('different');
  const book = useMemo(() => codeBook(slots, rule), [slots, rule]);
  const [place, setPlace] = useState(() => codeBook(START, 'different').rank('MU314ZA') ?? BigInt(0));
  const [typed, setTyped] = useState('');
  const rng = useRef(makeRng(41));
  const [one, zero] = [BigInt(1), BigInt(0)];
  const k = place < zero ? zero : place >= book.total ? (book.total > zero ? book.total - one : zero) : place;
  const code = book.at(k);

  const change = (nextSlots: SlotKind[], nextRule: Rule) => {
    const next = codeBook(nextSlots, nextRule);
    setSlots(nextSlots);
    setRule(nextRule);
    // Stay at the same fraction of the way through the list.
    setPlace(book.total > zero ? (k * next.total) / book.total : zero);
    setTyped('');
  };
  /** The nearest listed code when wheel i shows c: the other wheels keep their characters where the rule lets them. */
  const setWheel = (i: number, c: string) => {
    const wanted = code.slice(0, i) + c + code.slice(i + 1);
    let r = book.rank(wanted);
    if (r === null) {
      // First code in the list that starts the same way as far as wheel i.
      let [lo, hi] = [zero, book.total];
      const target = wanted.slice(0, i + 1);
      while (lo < hi) {
        const mid = (lo + hi) / BigInt(2);
        if (book.at(mid).slice(0, i + 1) < target) lo = mid + one;
        else hi = mid;
      }
      r = lo < book.total && book.at(lo).slice(0, i + 1) === target ? lo : null;
    }
    if (r !== null) setPlace(r);
    return r !== null;
  };
  const spin = (i: number, by: number) => {
    const wheel = ALPHABETS[slots[i]];
    let j = wheel.indexOf(code[i]);
    for (let t = 0; t < wheel.length; t++) {
      j = (j + Math.sign(by) + wheel.length) % wheel.length;
      if (setWheel(i, wheel[j])) return;
    }
  };
  const look = typed.toUpperCase().replace(/\s/g, '');
  const found = look.length === slots.length ? book.rank(look) : null;
  const error = !look || found !== null ? null : look.length !== slots.length ? `a code here has ${slots.length} characters, and this has ${look.length}` : 'this code is not in the list: a character does not fit its place, or breaks the rule';
  const step = (by: bigint) => setPlace((k + by + book.total) % book.total);
  const near = [-3, -2, -1, 0, 1, 2, 3].map((d) => k + BigInt(d)).filter((r) => r >= zero && r < book.total);
  const share = book.total > one ? Number((k * BigInt(1000)) / (book.total - one)) : 0;
  const layout = (w: number) => {
    const wheel = Math.min(68, (w - 20) / slots.length);
    return { wheel, left: (w - wheel * slots.length) / 2 };
  };
  const width = useRef(640);

  return (
    <DemoFrame>
      <Stage<{ i: number; y: number }>
        height={5 * ROW + 34}
        label="A row of wheels, one for each character of the code. Drag a wheel up or down to turn it."
        drag={{
          start: (x, y) => {
            const { wheel, left } = layout(width.current);
            const i = Math.floor((x - left) / wheel);
            return i >= 0 && i < slots.length && code ? { i, y } : null;
          },
          move: (_, y, s) => {
            const by = Math.trunc((s.y - y) / ROW);
            if (!by) return;
            s.y -= by * ROW;
            spin(s.i, by);
          },
        }}
      >
        {(w) => {
          width.current = w;
          const { wheel, left } = layout(w);
          const mid = 26 + 2.5 * ROW;
          return (
            <>
              <rect x={left - 4} y={mid - ROW / 2} width={wheel * slots.length + 8} height={ROW} rx={8} fill={INK.mainSoft} stroke={INK.main} strokeWidth={1.5} />
              {slots.map((kind, i) => {
                const chars = ALPHABETS[kind];
                const here = code ? chars.indexOf(code[i]) : 0;
                const x = left + (i + 0.5) * wheel;
                return (
                  <g key={i} {...(code ? pressable(`Wheel ${i + 1} shows ${code[i]}. Up and down arrows turn it.`, () => {}, { onKey: (key) => (key === 'ArrowUp' ? (spin(i, -1), true) : key === 'ArrowDown' ? (spin(i, 1), true) : false) }) : {})} style={{ cursor: 'ns-resize' }}>
                    <rect x={x - wheel / 2 + 2} y={26} width={wheel - 4} height={5 * ROW} rx={8} fill="transparent" stroke={INK.grid} />
                    <Words x={x} y={13} size={11} colour={INK.dim}>{book.factors ? `×${book.factors[i]}` : KIND_NAME[kind]}</Words>
                    {[-2, -1, 0, 1, 2].map((d) => {
                      const c = chars[(((here + d) % chars.length) + chars.length) % chars.length];
                      const free = d === 0 || (code !== '' && book.rank(code.slice(0, i) + c + code.slice(i + 1)) !== null);
                      if (!code) return d ? null : <Words key={d} x={x} y={mid} size={20} colour={INK.warn}>×</Words>;
                      return (
                        <g key={d} opacity={d === 0 ? 1 : Math.abs(d) === 1 ? 0.8 : 0.45}>
                          <Words x={x} y={mid + d * ROW} size={d === 0 ? 24 : 17} bold={d === 0} colour={d === 0 ? INK.text : free ? INK.dim : INK.warn} halo={false}>{c}</Words>
                          {!free && <line x1={x - 9} x2={x + 9} y1={mid + d * ROW} y2={mid + d * ROW} stroke={INK.warn} strokeWidth={1.5} />}
                        </g>
                      );
                    })}
                  </g>
                );
              })}
            </>
          );
        }}
      </Stage>
      <div className="grid gap-x-6 gap-y-1 px-4 pb-4 font-mono text-sm tabular-nums" style={{ background: INK.background, color: INK.dim }}>
        {near.map((r) => (
          <button key={String(r)} type="button" onClick={() => setPlace(r)} className="mx-auto grid w-full max-w-80 grid-cols-[1fr_auto] gap-4 rounded px-2 py-0.5 text-left hover:bg-white/10" style={r === k ? { background: INK.mainSoft, color: INK.text } : undefined} aria-label={`Entry ${full(r + one)}: ${book.at(r)}`} aria-current={r === k}>
            <span className="truncate text-right">{full(r + one)}.</span>
            <span className="tracking-widest">{book.at(r)}</span>
          </button>
        ))}
      </div>
      <DemoControls>
        <LabeledSlider label="Open the list at" displayValue={`${(share / 10).toFixed(1)}% of the way`} value={share} min={0} max={1000} disabled={book.total <= one} onValueChange={(v) => setPlace(((book.total - one) * BigInt(v)) / BigInt(1000))} />
        <div className="flex flex-wrap items-center gap-2">
          <ActionButton onClick={() => step(-one)} disabled={!code}>Previous</ActionButton>
          <ActionButton onClick={() => step(one)} disabled={!code}>Next</ActionButton>
          <ActionButton onClick={() => setPlace(book.rank(randomCode(book, rng.current)) ?? zero)} disabled={!code}>Any page</ActionButton>
        </div>
        <TextField label={`Find a code of ${slots.length === 1 ? 'one character' : `${slots.length} characters`}`} value={typed} onChange={(t) => {
          setTyped(t);
          const r = book.rank(t.toUpperCase().replace(/\s/g, ''));
          if (r !== null) setPlace(r);
        }} error={error} maxLength={12} />
        <OptionGroup aria-label="Rule" value={rule} onValueChange={(r) => change(slots, r)} options={[{ value: 'none', label: 'Anything goes' }, { value: 'neighbours', label: 'Neighbours differ' }, { value: 'different', label: 'All different' }, { value: 'rising', label: 'Rising (0–9, then A–Z)' }]} />
        <div className="flex flex-wrap items-end gap-2">
          {slots.map((s, i) => (
            <label key={i} className="text-xs text-muted-foreground">
              {i + 1}
              <select className="mt-1 block rounded-md border bg-background px-1.5 py-1 text-base text-foreground sm:text-sm" value={s} aria-label={`What wheel ${i + 1} holds`} onChange={(e) => change(slots.map((v, j) => (j === i ? (e.target.value as SlotKind) : v)), rule)}>
                {KINDS.map((v) => <option key={v} value={v}>{KIND_NAME[v]}</option>)}
              </select>
            </label>
          ))}
          <ActionButton onClick={() => change([...slots, 'digit'], rule)} disabled={slots.length === 8}>Add a wheel</ActionButton>
          <ActionButton onClick={() => change(slots.slice(0, -1), rule)} disabled={slots.length === 1}>Remove one</ActionButton>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <DemoStat value={full(book.total)} label="codes in the list" className={WRAP_STAT} />
          <DemoStat value={time(book.total)} label="to read it aloud at one code a second" tone="cyan" />
        </div>
        <DemoCallout>
          {!code
            ? 'No code can keep this rule: some wheel has nothing left to show. Loosen the rule or change a wheel.'
            : book.factors
              ? `Each wheel has a fixed number of choices once the ones before it are set, so the product rule counts the list: ${book.factors.join(' × ')} = ${full(book.total)}. The page you are reading was never stored. It was worked out from its number alone.`
              : `How many choices a wheel has depends on what the wheels before it show, so no single product works. The count is still exact: it adds up the possibilities wheel by wheel, remembering only what the rule needs.`}
        </DemoCallout>
      </DemoControls>
    </DemoFrame>
  );
}
