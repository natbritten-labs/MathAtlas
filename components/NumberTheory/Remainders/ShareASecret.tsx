'use client';

import React, { useMemo, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, LabeledSlider } from '@/components/shared/DemoControls';
import { openShares, shareSecret } from '@/lib/number-theory/remainders';
import { Board, Caption, Key, PixelSvg, Reading, Readings, TextField, count, plural } from '../shared/Kit';
import { INK, alpha, piece } from '../shared/palette';

const PRIME = BigInt(10007);
const NAMES = ['Ada', 'Bo', 'Chen', 'Dita', 'Emre', 'Fola', 'Gus'];

/** Split a code among several people so that any few of them can rebuild it and fewer learn nothing. */
export function ShareASecret() {
  const [typed, setTyped] = useState('4242');
  const [people, setPeople] = useState(5);
  const [need, setNeed] = useState(3);
  const [seed, setSeed] = useState(11);
  const [here, setHere] = useState<number[]>([0, 3]);
  const good = /^\d{1,4}$/.test(typed);
  const [secret, setSecret] = useState(4242);
  const scheme = useMemo(() => {
    let s = seed * 7919 + 1;
    return shareSecret(BigInt(secret), PRIME, people, need, () => (s = (s * 16807) % 2147483647) / 2147483647);
  }, [secret, people, need, seed]);
  const who = here.filter((i) => i < people);
  const result = openShares(scheme, who);
  const type = (t: string) => { setTyped(t); if (/^\d{1,4}$/.test(t)) setSecret(Number(t)); };
  // For too few people: how many hidden numbers agree with every remainder at the table.
  const spread = useMemo(() => {
    if (result.certain) return null;
    const low = scheme.moduli.slice(0, need).reduce((a, b) => a * b, BigInt(1));
    return low / result.modulus;
  }, [result, scheme, need]);
  const cells = 40;
  const lit = Math.min(cells - 1, Math.floor((secret / 10007) * cells));
  return (
    <DemoFrame>
      <Board>
        <Caption>Touch people to bring them to the table. Each knows one remainder.</Caption>
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
          {scheme.shares.map((share, i) => {
            const on = who.includes(i);
            return (
              <button key={i} type="button" aria-pressed={on} onClick={() => setHere((v) => (v.includes(i) ? v.filter((k) => k !== i) : [...v, i].sort()))} className="min-h-16 rounded-lg p-2 text-left focus-visible:outline-2 focus-visible:outline-yellow-300" style={{ background: on ? alpha(piece(i), 0.22) : INK.panel, border: `2px solid ${on ? piece(i) : 'transparent'}` }}>
                <span className="block text-sm font-semibold" style={{ color: piece(i) }}>{NAMES[i]}{on ? ' ✓' : ''}</span>
                <span className="block font-mono text-[11px] leading-tight [overflow-wrap:anywhere]">remainder {on ? share.toString() : '•••'}</span>
                <span className="block font-mono text-[11px] leading-tight [overflow-wrap:anywhere]" style={{ color: INK.dim }}>on a clock of {scheme.moduli[i].toString()}</span>
              </button>
            );
          })}
        </div>
        <Caption>What the table knows about the code, 0000 to 9999</Caption>
        <PixelSvg height={58} label={result.certain ? `The code is ${result.secret}` : 'Every code is still possible'}>
          {(w) => Array.from({ length: cells }, (_, i) => {
            const on = result.certain ? i === lit : true;
            return <rect key={i} x={(i * w) / cells + 1} y={on ? 6 : 44} width={w / cells - 2} height={on ? 46 : 8} rx={2} fill={result.certain ? (on ? INK.good : INK.panel) : alpha(INK.other, 0.5)} />;
          })}
        </PixelSvg>
        <Key items={result.certain ? [[INK.good, 'the only code that fits']] : [[alpha(INK.other, 0.6), 'still possible, all equally']]} />
        <Readings>
          <Reading name="At the table">{who.length} of {people}</Reading>
          <Reading name="Needed">{need}</Reading>
          <Reading name="Code" colour={result.certain ? INK.good : INK.bad}>{result.certain ? result.secret.toString().padStart(4, '0') : 'no idea'}</Reading>
          <Reading name="Hidden numbers that fit">{result.certain ? 'one' : `about 10^${(spread ?? BigInt(1)).toString().length - 1}`}</Reading>
        </Readings>
      </Board>
      <DemoControls>
        <div className="grid gap-4 sm:grid-cols-3">
          <TextField label="The code, up to four digits" value={typed} maxLength={6} onChange={type} error={good ? null : 'type one to four digits'} />
          <LabeledSlider label="People" value={people} min={2} max={7} onValueChange={(v) => { setPeople(v); setNeed((k) => Math.min(k, v)); }} />
          <LabeledSlider label="How many must agree" value={need} min={2} max={people} onValueChange={setNeed} />
        </div>
        <ActionButton onClick={() => setSeed((s) => s + 1)}>Hand out new shares</ActionButton>
        <DemoCallout tone={result.certain ? 'emerald' : undefined}>
          {result.certain
            ? `${plural(who.length, 'remainder')} fix the hidden number, and its remainder on division by ${count(Number(PRIME))} is the code: ${secret}.${who.length > need ? ' One could stay at home.' : ''}`
            : who.length === 0
              ? 'Nobody is at the table yet.'
              : `${plural(who.length, 'person', 'people')} cannot open it. The hidden number could be any of an enormous list spaced ${result.modulus.toString().length} digits apart, and that list gives every four-digit code almost equally often. ${plural(need - who.length, 'more person', 'more people')} would settle it.`}
        </DemoCallout>
        <DemoNote>The dealer adds a random multiple of {PRIME.toString()} to the code and hands out remainders of the total. Charles Asmuth and John Bloom published this method in 1983. Shares here are random for show only: a real system would use a secure source of randomness.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
