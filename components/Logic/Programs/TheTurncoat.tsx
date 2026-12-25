'use client';

import React, { useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, OptionGroup } from '@/components/shared/DemoControls';
import { TextField } from '@/components/Goldbach/shared/Plot';
import { probablyPrime } from '@/lib/logic/godel';
import { challenge, openDeal, type Deal } from '@/lib/logic/lambda';
import { Board, Caption, INK, PixelSvg } from '../shared/kit';

const B = BigInt;
const root = (n: bigint): bigint => {
  if (n < B(2)) return n;
  let x = B(Math.floor(Math.sqrt(Number(n))));
  for (let i = 0; i < 200; i++) {
    const y = (x + n / x) >> B(1);
    if (y === x || y === x + B(1)) return y * y <= n ? y : x;
    x = y;
  }
  return x;
};
interface Claim {
  name: string;
  a: string;
  good: (n: bigint) => boolean;
  why: (n: bigint) => string;
  known: string | null;
  note: string;
}
export const CLAIMS: Record<string, Claim> = {
  euler: { name: 'Euler’s primes', a: 'for some whole number n, n·n + n + 41 is not prime', good: (n) => n >= B(0) && !probablyPrime(n * n + n + B(41)), why: (n) => `it gives ${n * n + n + B(41)}, which is ${probablyPrime(n * n + n + B(41)) ? '' : 'not '}prime`, known: '40', note: 'For n from 0 to 39 the result is prime every time.' },
  square: { name: 'A shy square', a: 'for some n above 0, 991·n·n + 1 is a square', good: (n) => n > B(0) && root(B(991) * n * n + B(1)) ** B(2) === B(991) * n * n + B(1), why: (n) => { const v = B(991) * n * n + B(1); const r = root(v); return `${v} ${r * r === v ? `is ${r} squared` : 'is not a square'}`; }, known: '12055735790331359447442538767', note: 'The least such n has 29 digits. Trying numbers in turn would never have found it.' },
  goldbach: { name: 'Against Goldbach', a: 'some even number above 2 is not the sum of two primes', good: (n) => { if (n <= B(2) || n % B(2) !== B(0)) return false; for (let p = B(2); p + p <= n; p++) if (probablyPrime(p) && probablyPrime(n - p)) return false; return true; }, why: (n) => { if (n <= B(2) || n % B(2) !== B(0)) return 'that is not an even number above 2'; for (let p = B(2); p + p <= n; p++) if (probablyPrime(p) && probablyPrime(n - p)) return `it is ${p} + ${n - p}`; return 'no two primes give it'; }, known: null, note: 'Nobody has such a number, and nobody has a proof that there is none. The program was never asked which.' },
};

export function TheTurncoat() {
  const [id, setId] = useState('euler');
  const [deal, setDeal] = useState<Deal>(openDeal);
  const [tries, setTries] = useState<{ n: string; good: boolean }[]>([]);
  const [text, setText] = useState('7');
  const claim = CLAIMS[id];
  const clean = text.replace(/[\s,]/g, '');
  const error = /^\d{1,40}$/.test(clean) ? null : 'type a whole number of at most 40 digits';
  const pick = (k: string) => {
    setId(k);
    setDeal(openDeal());
    setTries([]);
    setText('7');
  };
  const offer = (t: string) => {
    const n = B(t);
    const good = claim.good(n);
    setTries([...tries.slice(-7), { n: t, good }]);
    setDeal(challenge(deal, t, good));
  };
  const over = deal.answer === 'yes';
  const last = tries[tries.length - 1];
  const short = (s: string) => (s.length > 9 ? `${s.slice(0, 5)}…` : s);
  return (
    <DemoFrame>
      <Board>
        <p className="text-sm">A is the claim: <strong>{claim.a}</strong>.</p>
        <PixelSvg height={250} label={over ? `The program went back in time and now answers A, with ${deal.evidence} as evidence` : `The program answers not A. ${tries.length} offers refused.`}>
          {(w, h) => {
            const x0 = 46;
            const y0 = h - 66;
            const gap = (w - x0 - 60) / Math.max(4, tries.length);
            const xe = x0 + gap * Math.max(tries.length, 1);
            return (
              <>
                <path d={`M${x0},${y0}H${over ? xe : w - 14}`} stroke={over ? INK.slate : INK.no} strokeWidth={5} strokeDasharray={over ? '6 6' : undefined} opacity={over ? 0.6 : 1} />
                <text x={x0 + 12} y={y0 + 40} fontSize={14} fontWeight={700} fill={over ? INK.dim : INK.no}>“Not A.”{over ? ' (undone)' : ''}</text>
                {over && (
                  <>
                    <path d={`M${xe},${y0 - 10}C${xe},${y0 - 105} ${x0},${y0 - 105} ${x0},${y0 - 20}`} fill="none" stroke={INK.picked} strokeWidth={4} />
                    <path d={`M${x0 - 8},${y0 - 30}l8,16l8,-16z`} fill={INK.picked} />
                    <text x={(x0 + xe) / 2} y={y0 - 88} textAnchor={xe - x0 < 140 ? 'start' : 'middle'} fontSize={13} fill={INK.picked} stroke={INK.background} strokeWidth={4} paintOrder="stroke">back to the saved moment</text>
                    <path d={`M${x0},${y0}C${x0 + 30},${y0} ${x0 + 20},40 ${x0 + 70},40H${w - 14}`} fill="none" stroke={INK.yes} strokeWidth={5} />
                    <text x={x0 + 76} y={28} fontSize={14} fontWeight={700} fill={INK.yes}>“A. Take {short(deal.evidence!)}.”</text>
                  </>
                )}
                {tries.map((t, i) => (
                  <g key={i} transform={`translate(${x0 + gap * (i + 1)},${y0})`}>
                    <circle r={11} fill={t.good ? INK.yes : '#1e293b'} stroke={t.good ? INK.yes : INK.no} strokeWidth={2} />
                    <text y={5} textAnchor="middle" fontSize={13} fontWeight={700} fill={t.good ? INK.background : INK.no}>{t.good ? '✓' : '✕'}</text>
                    {gap > 34 && <text y={-18} textAnchor="middle" fontSize={11} fill={INK.text} stroke={INK.background} strokeWidth={4} paintOrder="stroke">{short(t.n)}</text>}
                  </g>
                ))}
                <circle cx={x0} cy={y0} r={13} fill={INK.background} stroke={INK.picked} strokeWidth={3} />
                <path d={`M${x0 - 4},${y0 - 6}h8v12l-4,-4l-4,4z`} fill={INK.picked} />
                <text x={x0} y={y0 + 58} textAnchor="start" fontSize={12} fill={INK.dim} dx={-30}>the saved moment</text>
              </>
            );
          }}
        </PixelSvg>
        <Caption>Time runs along the line. The bookmark is the moment when the program had to answer.</Caption>
      </Board>
      <DemoControls>
        <OptionGroup aria-label="Claim" value={id} onValueChange={pick} options={Object.entries(CLAIMS).map(([k, c]) => ({ value: k, label: c.name }))} />
        <TextField label="Prove the program wrong: offer a number as evidence for A" value={text} onChange={setText} maxLength={52} error={error} />
        <div className="flex flex-wrap gap-2">
          <ActionButton primary disabled={over || !!error || (id === 'goldbach' && clean.length > 6)} onClick={() => offer(clean)}>Hand it over</ActionButton>
          {claim.known && <ActionButton disabled={over} onClick={() => { setText(claim.known!); offer(claim.known!); }}>Hand over one that works</ActionButton>}
          <ActionButton disabled={!tries.length} onClick={() => { setDeal(openDeal()); setTries([]); }}>Start again</ActionButton>
        </div>
        {id === 'goldbach' && clean.length > 6 && <DemoNote>For this claim the page checks numbers of up to six digits.</DemoNote>}
        <DemoCallout tone={over ? 'emerald' : undefined}>
          {over ? <>You proved it wrong: {claim.why(B(deal.evidence!))}. So the program jumps back to the moment when it had to answer. Now it says “A”, and it shows you your own number as evidence. Nobody can catch it.</> : last ? <>{last.n} does not prove A: {claim.why(B(last.n))}. So “not A” still stands.</> : <>You asked the program: A, or not A? It has no idea. It answers “not A” and keeps a bookmark. {claim.note}</>}
        </DemoCallout>
        <DemoNote>In programming languages such a jump is known as call/cc. It is what a proof by contradiction computes.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
