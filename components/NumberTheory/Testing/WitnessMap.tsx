'use client';

import React, { useMemo, useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, OptionGroup } from '@/components/shared/DemoControls';
import { PROVEN_LIMIT, gcdB, isPrimeB, millerRound, parseBig, powModB, showBig, splitEven } from '@/lib/number-theory/big';
import { Board, Caption, Key, Reading, Readings, Stage, TextField, clamp, count, plural } from '../shared/Kit';
import { INK, alpha } from '../shared/palette';

const ONE = BigInt(1);
const MOST = 1200;
const PRESETS = [
  { value: '561', label: '561' },
  { value: '2047', label: '2047' },
  { value: '3215031751', label: '3,215,031,751' },
  { value: '2^61-1', label: '2^61 − 1' },
  { value: '2^67-1', label: '2^67 − 1' },
  { value: '10^50+151', label: 'a 51-digit prime' },
];
type Fate = 'witness' | 'factor' | 'pass';

/** Every base cross-examines the same number: a picture of Miller and Rabin's test. */
export function WitnessMap() {
  const [typed, setTyped] = useState('561');
  const [n, setN] = useState(BigInt(561));
  const [test, setTest] = useState<'fermat' | 'miller'>('miller');
  const [base, setBase] = useState(50);
  const read = parseBig(typed, 60);
  const problem = 'error' in read ? read.error : read.value < BigInt(5) || !(read.value & ONE) ? 'use an odd number of at least 5' : null;
  const type = (t: string) => { setTyped(t); const r = parseBig(t, 60); if ('value' in r && r.value >= BigInt(5) && r.value & ONE) { setN(r.value); setBase((b) => (BigInt(b) < r.value ? b : 2)); } };
  const last = n - ONE > BigInt(MOST) ? MOST : Number(n - ONE);
  const all = BigInt(last) === n - ONE;
  const fates = useMemo(() => Array.from({ length: last }, (_, i): Fate => {
    const a = BigInt(i + 1);
    if (gcdB(a, n) !== ONE) return 'factor';
    return (test === 'fermat' ? powModB(a, n - ONE, n) !== ONE : millerRound(n, a).composite) ? 'witness' : 'pass';
  }), [n, last, test]);
  const prime = isPrimeB(n);
  const at = clamp(base, 1, last);
  const passes = fates.filter((f) => f === 'pass').length;
  const round = millerRound(n, BigInt(at));
  const { d, s } = splitEven(n);
  const colour = { witness: INK.bad, factor: INK.third, pass: INK.prime };
  const grid = (w: number) => { const per = Math.ceil(Math.sqrt(last * (w < 520 ? 1 : 2.4))); return { per, size: w / per, rows: Math.ceil(last / per) }; };
  return (
    <DemoFrame>
      <Board>
        <Caption>{all ? `Every base from 1 to ${count(last)}` : `The bases from 1 to ${count(last)}`}, asked whether {showBig(n)} is prime. Touch one.</Caption>
        <Stage
          height="clamp(310px, 41vw, 370px)"
          label={`${passes} of ${last} bases say prime. Base ${at} chosen.`}
          deps={[fates, at]}
          onDrag={(p) => { const { per, rows } = grid(p.w); const size = Math.min(p.w / per, p.h / rows); const [i, j] = [Math.floor(p.x / (p.w / per)), Math.floor(p.y / size)]; const a = j * per + i + 1; if (i >= 0 && i < per && j >= 0 && a >= 1 && a <= last) setBase(a); }}
          onNudge={(r, u) => setBase(clamp(at + r - u * 10, 1, last))}
          draw={(ctx, w, h) => {
            const { per, rows } = grid(w);
            const [cw, ch] = [w / per, Math.min(w / per, h / rows)];
            fates.forEach((f, i) => {
              const [x, y] = [(i % per) * cw, Math.floor(i / per) * ch];
              ctx.fillStyle = f === 'witness' ? alpha(INK.bad, 0.5) : colour[f];
              if (f === 'pass') ctx.fillRect(x + 0.5, y + 0.5, cw - 1, ch - 1);
              else if (f === 'factor') { ctx.beginPath(); ctx.arc(x + cw / 2, y + ch / 2, ch * 0.36, 0, 7); ctx.fill(); }
              else ctx.fillRect(x + cw * 0.3, y + ch * 0.3, cw * 0.4, ch * 0.4);
            });
            ctx.strokeStyle = INK.white;
            ctx.lineWidth = 2.5;
            ctx.strokeRect(((at - 1) % per) * cw, Math.floor((at - 1) / per) * ch, cw, ch);
          }}
        />
        <Key items={[[INK.prime, 'full square: finds nothing wrong'], [INK.bad, 'small square: proves it composite'], [INK.third, 'disc: shares a factor']]} />
        <div className="space-y-1 rounded-lg p-3" style={{ background: INK.panel }}>
          <p className="text-xs" style={{ color: INK.dim }}>Base {at}: raise it to the odd part {showBig(d, 22)}, then square {plural(s, 'time')}</p>
          <p className="font-mono text-sm leading-relaxed [overflow-wrap:anywhere]">
            {round.chain.slice(0, 12).map((v, i) => (
              <React.Fragment key={i}>{i > 0 && <span style={{ color: INK.dim }}> → </span>}<span style={{ color: v === ONE ? INK.good : v === n - ONE ? INK.prime : INK.text }}>{v === n - ONE ? '−1' : showBig(v, 22)}</span></React.Fragment>
            ))}
            {round.chain.length > 12 && ' → …'}
          </p>
          <p className="text-xs">
            {fates[at - 1] === 'factor'
              ? `${at} shares the factor ${showBig(gcdB(BigInt(at), n))} with the number, which settles it.`
              : round.composite
                ? round.strangeRoot !== null
                  ? <>A number that is neither 1 nor −1 squares to 1. No prime allows that, and it even gives a factor: {showBig(gcdB(round.strangeRoot - ONE, n))}.{test === 'fermat' && fates[at - 1] === 'pass' ? ' Fermat’s test alone looks only at the last 1 and is fooled.' : ''}</>
                  : 'The chain never reaches −1 and does not start at 1, so the number is composite. No factor is revealed.'
                : prime ? 'The chain behaves as it must for a prime.' : `The chain behaves as it would for a prime, so base ${at} is fooled.`}
          </p>
        </div>
        <Readings>
          <Reading name="The verdict" colour={prime ? INK.good : INK.bad}>{prime ? (n < PROVEN_LIMIT ? 'prime' : 'passes 13 bases') : 'composite'}</Reading>
          <Reading name="Bases that find nothing wrong">{count(passes)} of {count(last)}</Reading>
          <Reading name="As a share" colour={INK.prime}>{((100 * passes) / last).toFixed(passes && passes / last < 0.01 ? 2 : 1)}%</Reading>
          <Reading name="Promised limit if composite">{test === 'miller' ? '25%' : 'none'}</Reading>
        </Readings>
      </Board>
      <DemoControls>
        <OptionGroup aria-label="Numbers to test" value={typed} options={PRESETS} onValueChange={type} />
        <TextField label="Or type an odd number, up to 60 digits" value={typed} onChange={type} error={problem} />
        <OptionGroup aria-label="Which test" value={test} options={[{ value: 'miller', label: 'Miller and Rabin’s test' }, { value: 'fermat', label: 'Fermat’s test' }]} onValueChange={setTest} />
        <DemoCallout tone={prime ? 'emerald' : 'rose'}>
          {prime
            ? `Every base passes. ${n < PROVEN_LIMIT ? 'The bases 2 to 41 alone settle it: Sorenson and Webster proved that they never all fail together for a number this small.' : 'For a number of this size that is overwhelming evidence and not a proof.'}`
            : test === 'fermat'
              ? n === BigInt(561)
                ? 'Every base that shares no factor with 561 = 3 × 11 × 17 is fooled by Fermat’s test. Numbers like that are called Carmichael numbers. Now try Miller and Rabin’s test.'
                : `Fermat’s test asks only whether the base to the power n − 1 leaves 1. ${count(passes)} of these bases are fooled.`
              : `${count(passes)} of these bases are fooled. Michael Rabin proved that for an odd composite number above 9, no more than a quarter of all bases can be. Pick twenty at random and the chance that all are fooled is below one in a trillion.`}
        </DemoCallout>
        <DemoNote>3,215,031,751 fools 2, 3, 5 and 7 together, and is the only number below 25 billion that does. 2<sup>67</sup> − 1 was listed as prime by Mersenne; Frank Nelson Cole published its factors in 1903.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
