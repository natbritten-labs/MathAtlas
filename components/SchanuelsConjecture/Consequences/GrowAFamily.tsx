'use client';

import React, { useMemo, useState } from 'react';
import { SvgMathText } from '@/components/shared/MathText';
import { alreadyIn, type Family, join, knownBefore, NO_FAMILY } from '@/lib/schanuel/machine';
import { type Atom, atomText, exp, isAlgebraic, log, make, mul, type Num, numText } from '@/lib/schanuel/tower';
import { A1 } from '@/lib/schanuel/algebraic';
import { rat } from '@/lib/schanuel/rational';
import { ActionButton, Board, Caption, DemoCallout, DemoControls, DemoFrame, DemoNote, readExact, Stat, Verdict, withMath } from '../shared/Kit';
import { INK } from '../shared/palette';

const LIMIT = 14;
const start = ['e', 'pi'].reduce<Family>((f, s) => join(f, readExact(s).num!) as Family, NO_FAMILY);
/** A family that has already grown a little, so that the picture has something to show. */
const grown = ['e^e', 'log(pi)', 'e^pi'].reduce<Family[]>((past, s) => [...past, join(past[past.length - 1], readExact(s).num!) as Family], [start]);
const both = start.atoms.map((a) => a.id);
const numOf = (a: Atom): Num => make([{ c: A1, m: [[a, rat(1)]] }]);
const insideOf = (a: Atom): Atom[] => a.of?.terms.flatMap((t) => t.m.map(([x]) => x)) ?? [];
const depth = (a: Atom): number => (insideOf(a).length ? 1 + Math.max(...insideOf(a).map(depth)) : 0);
/** Try a step that may leave the numbers this page can write. */
const attempt = (make: () => Num): Num | null => {
  try {
    return make();
  } catch {
    return null;
  }
};

/** Start with e and π, and keep taking powers and logarithms. Every new number that joins is free of all the others. */
export function GrowAFamily() {
  const [past, setPast] = useState<Family[]>(grown);
  const [picked, setPicked] = useState<string[]>(both);
  const [message, setMessage] = useState<string | null>(null);
  const now = past[past.length - 1];
  const chosen = picked.map((id) => now.atoms.find((a) => a.id === id)).filter((a): a is Atom => !!a);
  const newest = past.length > 1 ? now.atoms.filter((a) => !past[past.length - 2].atoms.some((b) => b.id === a.id)).map((a) => a.id) : [];
  const steps = useMemo(() => {
    const [a, b] = chosen.map(numOf);
    const list = !a ? [] : !b ? [attempt(() => exp(a)), attempt(() => log(a))] : [attempt(() => exp(mul(b, log(a)))), attempt(() => exp(mul(a, log(b)))), attempt(() => exp(mul(a, b)))];
    return list.filter((x): x is Num => !!x && !isAlgebraic(x) && !alreadyIn(now, x) && numText(x).length <= 26);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [picked.join(), now]);
  const rows: Atom[][] = [];
  for (const a of now.atoms) (rows[depth(a)] ??= []).push(a);
  const filled = rows.filter((r) => r?.length);
  // Long rows are split so that labels keep their room on a phone.
  const lines = filled.flatMap((r) => Array.from({ length: Math.ceil(r.length / 4) }, (_, k) => r.slice(4 * k, 4 * k + 4)));
  const [W, gap] = [360, 82];
  const H = Math.max(3, lines.length) * gap + 10;
  const spot = new Map(lines.flatMap((r, k) => r.map((a, i) => [a.id, { x: (W * (i + 0.5)) / r.length + (r.length === 1 && lines.length > 2 ? (k % 2 ? 45 : -45) : 0), y: H - 45 - k * gap }] as const)));
  const press = (id: string) => (setMessage(null), setPicked(picked.includes(id) ? picked.filter((p) => p !== id) : [...picked.slice(-1), id]));
  const before = knownBefore(now.atoms);
  return (
    <DemoFrame>
      <Board>
        <Caption>Pick one or two numbers, then make a new one from them.</Caption>
        <div className="mx-auto w-full max-w-lg">
          <svg viewBox={`0 0 ${W} ${H}`} className="block w-full" role="group" aria-label={`A family of ${now.atoms.length} numbers`}>
            {now.atoms.flatMap((a) => insideOf(a).map((b) => {
              const [p, q] = [spot.get(a.id), spot.get(b.id)];
              return p && q ? <line key={`${a.id}${b.id}`} x1={p.x} y1={p.y} x2={q.x} y2={q.y} stroke={INK.slate} strokeWidth={1.5} opacity={0.6} /> : null;
            }))}
            {now.atoms.map((a) => {
              const p = spot.get(a.id)!;
              const [on, fresh] = [picked.includes(a.id), newest.includes(a.id)];
              const t = atomText(a);
              const w = Math.min(84, Math.max(44, 16 + 7.4 * t.replace(/[()^]/g, '').length));
              return (
                <g key={a.id} role="button" tabIndex={0} aria-pressed={on} aria-label={t} style={{ cursor: 'pointer' }} onClick={() => press(a.id)} onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    press(a.id);
                  }
                }}>
                  <rect x={p.x - w / 2} y={p.y - 22} width={w} height={44} rx={22} fill={on ? INK.input : '#1c1a2b'} stroke={fresh ? INK.good : INK.free} strokeWidth={fresh ? 3 : 1.8} />
                  <text x={p.x} y={p.y + 5} textAnchor="middle" fontSize={t.length > 11 ? 11.5 : 15} fontWeight={600} fill={on ? INK.background : INK.free}><SvgMathText>{t}</SvgMathText></text>
                </g>
              );
            })}
          </svg>
        </div>
      </Board>
      <DemoControls>
        <div className="flex flex-wrap gap-2">
          {steps.map((x) => (
            <ActionButton key={x.key} disabled={now.atoms.length >= LIMIT} onClick={() => {
              const next = join(now, x);
              if (typeof next === 'string') return setMessage(next);
              setMessage(null);
              setPast([...past, next]);
            }}>Make {withMath(numText(x))}</ActionButton>
          ))}
          {!steps.length && <p className="text-sm text-muted-foreground">{chosen.length ? 'Nothing new can be made from this choice here.' : 'Pick a number in the picture.'}</p>}
        </div>
        <div className="flex flex-wrap gap-2">
          <ActionButton disabled={past.length < 2} onClick={() => (setPast(past.slice(0, -1)), setMessage(null))}>Undo</ActionButton>
          <ActionButton disabled={past.length < 2} onClick={() => (setPast([start]), setPicked(both), setMessage(null))}>Start again</ActionButton>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <Stat value={`${now.atoms.length}`} label="free of each other, if the conjecture is true" />
          <Stat value={`${before}`} label="of them covered by one older theorem" />
        </div>
        <DemoCallout>
          {message ? (
            <><Verdict good={null}>No new member.</Verdict> {withMath(message)}.</>
          ) : now.atoms.length >= LIMIT ? (
            <>The picture is full, but the family could go on growing forever.</>
          ) : past.length === 1 ? (
            <>Start with <i>e</i> and π, which the conjecture makes free of each other. No refereed theorem says even that much.</>
          ) : (
            <><Verdict good>{withMath(newest.map((id) => atomText(now.atoms.find((a) => a.id === id)!)).join(' and '))} joined.</Verdict> Each new member was checked by applying the conjecture to a list of {now.list.length} numbers. If the conjecture is true, no polynomial with whole-number coefficients links any of these {now.atoms.length}.</>
          )}
        </DemoCallout>
        <DemoNote>Lines show which number was used to make which. The machine refuses a number when it cannot prove that it is new. The second figure counts only the older theorems that the machine knows, taken one at a time.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
