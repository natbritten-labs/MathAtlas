'use client';

import React, { useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, OptionGroup } from '@/components/shared/DemoControls';
import { isPrime, primeFactorization } from '@/lib/number-theory/primes';
import { Board, Factors, PixelSvg, Reading, Readings, TextField, count } from '../shared/Kit';
import { INK, alpha, piece } from '../shared/palette';

interface Tree { n: number; kids?: [Tree, Tree] }
const PRESETS = ['720', '5040', '9699690', '1048576', '999999'];
const read = (s: string) => (/^\d{1,9}$/.test(s.trim()) && Number(s) > 1 ? Number(s) : null);

/** The ways to split n in two, as the smaller factor. */
const splits = (n: number): number[] => {
  const out: number[] = [];
  for (let d = 2; d * d <= n; d++) if (n % d === 0) out.push(d);
  return out;
};
const leaves = (t: Tree): number[] => (t.kids ? t.kids.flatMap(leaves) : [t.n]);
const depth = (t: Tree): number => (t.kids ? 1 + Math.max(...t.kids.map(depth)) : 0);
/** Split every leaf, choosing which factor by `pick` from 0 to 1. */
const grow = (n: number, pick: () => number): Tree => {
  const s = splits(n);
  if (!s.length) return { n };
  const d = s[Math.min(s.length - 1, Math.floor(pick() * s.length))];
  return { n, kids: [grow(d, pick), grow(n / d, pick)] };
};
const replace = (t: Tree, path: string, by: (t: Tree) => Tree): Tree => (path === '' ? by(t) : { ...t, kids: t.kids!.map((k, i) => (String(i) === path[0] ? replace(k, path.slice(1), by) : k)) as [Tree, Tree] });
const find = (t: Tree, path: string): Tree => [...path].reduce((v, i) => v.kids![Number(i)], t);

function Drawing({ tree, colour, open, onOpen, label }: { tree: Tree; colour: (p: number) => string; open?: string | null; onOpen?: (path: string) => void; label: string }) {
  const rows = depth(tree);
  return (
    <PixelSvg height={(w) => Math.max(110, (rows + 1) * (w < 420 ? 50 : 56))} label={label}>
      {(w, h) => {
        const all = leaves(tree).length;
        const shapes: React.ReactNode[] = [];
        const step = (h - 44) / Math.max(1, rows);
        const draw = (t: Tree, path: string, from: number, level: number): number => {
          const size = leaves(t).length;
          const x = ((from + size / 2) / all) * w;
          const y = 22 + level * step;
          if (t.kids) {
            const mid = draw(t.kids[0], `${path}0`, from, level + 1);
            const end = draw(t.kids[1], `${path}1`, from + leaves(t.kids[0]).length, level + 1);
            for (const [i, cx] of [mid, end].entries()) {
              const kid = t.kids[i];
              shapes.unshift(<path key={`${path}${i}-line`} d={`M${x},${y}C${x},${y + step * 0.6} ${cx},${y + step * 0.4} ${cx},${y + step}`} fill="none" stroke={kid.kids || !isPrime(kid.n) ? INK.faint : colour(kid.n)} strokeWidth={2} />);
            }
          }
          const prime = isPrime(t.n);
          const s = String(t.n);
          const r = Math.max(prime ? 15 : 13, s.length * 4.2 + 6);
          const live = !prime && onOpen;
          shapes.push(
            <g key={path} onClick={live ? () => onOpen(path) : undefined} className={live ? 'cursor-pointer' : undefined}>
              <rect x={x - r} y={y - 15} width={2 * r} height={30} rx={15} fill={prime ? colour(t.n) : INK.background} stroke={open === path ? INK.white : prime ? 'none' : INK.axis} strokeWidth={open === path ? 2.5 : 1.2} />
              <text x={x} y={y + 4.5} textAnchor="middle" fontSize={13} fontWeight={600} fontFamily="ui-monospace, monospace" fill={prime ? INK.background : INK.text}>{s}</text>
            </g>,
          );
          return x;
        };
        draw(tree, '', 0, 0);
        return <g>{shapes}</g>;
      }}
    </PixelSvg>
  );
}

/** Split a number any way you like; the primes at the bottom never change. */
export function SplitItYourWay() {
  const [typed, setTyped] = useState('720');
  const [mine, setMine] = useState<Tree>({ n: 720, kids: [{ n: 24 }, { n: 30 }] });
  const [theirs, setTheirs] = useState<Tree>(() => grow(720, () => 0));
  const [open, setOpen] = useState<string | null>('0');
  const seed = React.useRef(3);
  const random = () => (seed.current = (seed.current * 16807) % 2147483647) / 2147483647;
  const n = mine.n;
  const primes = primeFactorization(n).factors;
  const colour = (p: number) => piece(primes.findIndex((f) => f.prime === p));
  const ends = leaves(mine);
  const finished = ends.every(isPrime);
  const load = (s: string) => {
    setTyped(s);
    const v = read(s);
    if (!v || primeFactorization(v).factors.reduce((t, f) => t + f.exponent, 0) > 24) return;
    setMine({ n: v });
    setTheirs(grow(v, random));
    setOpen(isPrime(v) ? null : '');
  };
  const choose = (d: number) => {
    if (open === null) return;
    const v = find(mine, open).n;
    const next = replace(mine, open, () => ({ n: v, kids: [{ n: d }, { n: v / d }] }));
    setMine(next);
    // Move on to whichever piece still needs splitting.
    const look = (t: Tree, path: string): string | null => (t.kids ? (look(t.kids[0], `${path}0`) ?? look(t.kids[1], `${path}1`)) : isPrime(t.n) ? null : path);
    setOpen(look(next, ''));
  };
  const here = open === null ? null : find(mine, open);
  const ways = here ? splits(here.n) : [];
  const tally = (t: Tree) => primeFactorization(t.n).factors.map((f) => ({ p: f.prime, e: leaves(t).filter((v) => v === f.prime).length })).filter((f) => f.e);

  return (
    <DemoFrame>
      <Board>
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-2">
            <p className="text-xs" style={{ color: INK.dim }}>Yours. Touch a number in outline to split it.</p>
            <Drawing tree={mine} colour={colour} open={open} onOpen={setOpen} label={`Your factor tree of ${n}, now ending in ${ends.join(', ')}`} />
          </div>
          <div className="space-y-2">
            <p className="text-xs" style={{ color: INK.dim }}>Somebody else’s, split at random</p>
            <Drawing tree={theirs} colour={colour} label={`Another factor tree of ${n}, ending in ${leaves(theirs).join(', ')}`} />
          </div>
        </div>
        {here && (
          <div className="rounded p-2" style={{ background: alpha(INK.prime, 0.1) }}>
            <p className="mb-2 text-xs">Split {count(here.n)} into</p>
            <div className="flex max-h-32 flex-wrap gap-1.5 overflow-y-auto">
              {ways.map((d) => <ActionButton key={d} onClick={() => choose(d)}>{count(d)} × {count(here.n / d)}</ActionButton>)}
            </div>
          </div>
        )}
        <Readings>
          <Reading name="Your primes"><Factors of={tally(mine)} /></Reading>
          <Reading name="Their primes"><Factors of={tally(theirs)} /></Reading>
          <Reading name="Your pieces">{ends.length}</Reading>
          <Reading name="Their pieces">{leaves(theirs).length}</Reading>
        </Readings>
      </Board>
      <DemoControls>
        <div className="grid gap-3 sm:grid-cols-[12rem_1fr] sm:items-end">
          <TextField label="A whole number" value={typed} maxLength={9} onChange={load} error={read(typed) === null ? 'type a whole number of up to 9 digits, at least 2' : read(typed) !== n ? 'that one has more than 24 prime factors' : null} />
          <OptionGroup aria-label="Numbers to try" value={typed} options={PRESETS.map((v) => ({ value: v, label: count(Number(v)) }))} onValueChange={load} />
        </div>
        <div className="flex flex-wrap gap-2">
          <ActionButton onClick={() => { setMine({ n }); setOpen(isPrime(n) ? null : ''); }}>Start mine again</ActionButton>
          <ActionButton onClick={() => setTheirs(grow(n, random))} disabled={isPrime(n)}>Let them split differently</ActionButton>
        </div>
        <DemoCallout tone={finished ? 'emerald' : undefined}>
          {isPrime(n)
            ? `${count(n)} is prime, so there is nothing to split.`
            : finished
              ? 'You have only primes left, and they are the same primes as in the other tree, each the same number of times. No choice you make can change that.'
              : `Not finished: ${ends.filter((v) => !isPrime(v)).map(count).join(' and ')} can still be split.`}
        </DemoCallout>
        <DemoNote>Primes are filled in, each with its own colour. Whole numbers of up to nine digits.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
