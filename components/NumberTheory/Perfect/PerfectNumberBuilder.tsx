'use client';

import React, { useMemo, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, LabeledSlider } from '@/components/shared/DemoControls';
import { MERSENNE_EXPONENTS, lucasLehmer } from '@/lib/number-theory/aliquot';
import { showBig } from '@/lib/number-theory/big';
import { sieveOfEratosthenes } from '@/lib/number-theory/primes';
import { Board, Caption, Key, PixelSvg, Reading, Readings, Stage, clamp, count } from '../shared/Kit';
import { INK, alpha } from '../shared/palette';

const ONE = BigInt(1);
const EXPONENTS = sieveOfEratosthenes(1300).slice(1);
const KNOWN = new Set<number>(MERSENNE_EXPONENTS);

/** Lucas and Lehmer's test as a picture in binary, and the perfect number each success builds. */
export function PerfectNumberBuilder() {
  const [i, setI] = useState(EXPONENTS.indexOf(61));
  const p = EXPONENTS[i];
  const chain = useMemo(() => lucasLehmer(p), [p]);
  const prime = chain[chain.length - 1] === BigInt(0);
  const mersenne = (ONE << BigInt(p)) - ONE;
  const perfect = mersenne << BigInt(p - 1);
  // One pixel per binary digit, one row per step.
  const picture = useMemo(() => {
    const canvas = document.createElement('canvas');
    canvas.width = p;
    canvas.height = p - 1;
    const ctx = canvas.getContext('2d');
    if (!ctx) return null;
    const image = ctx.createImageData(p, p - 1);
    chain.forEach((v, row) => {
      const bits = v.toString(2).padStart(p, '0');
      for (let x = 0; x < p; x++) {
        const k = 4 * (row * p + x);
        const on = bits[x] === '1';
        const last = row === chain.length - 1;
        image.data.set(on ? (last ? [251, 113, 133, 255] : [251, 191, 36, 255]) : last ? [16, 70, 60, 255] : [18, 18, 40, 255], k);
      }
    });
    ctx.putImageData(image, 0, 0);
    return canvas;
  }, [chain, p]);
  const next = () => { const j = EXPONENTS.findIndex((q, k) => k > i && KNOWN.has(q)); setI(j < 0 ? EXPONENTS.indexOf(3) : j); };
  const digits = (q: number) => Math.floor(q * Math.log10(2)) + 1;
  return (
    <DemoFrame>
      <Board>
        <Caption>Start with 4. Square, take away 2, keep the remainder on division by {`2^${p} − 1`}. Each row is one result in binary, and the last row decides.</Caption>
        <Stage
          height="clamp(280px, 50vw, 420px)"
          label={`${p - 1} rows of ${p} binary digits. The last row is ${prime ? 'all zeros' : 'not zero'}.`}
          deps={[picture]}
          draw={(ctx, w, h) => {
            if (!picture) return;
            ctx.imageSmoothingEnabled = p > w;
            ctx.drawImage(picture, 0, 0, w, h - 14);
            // The last row again, tall enough to see at any size.
            ctx.drawImage(picture, 0, p - 2, p, 1, 0, h - 10, w, 10);
          }}
        />
        <Key items={[[INK.prime, 'binary digit 1'], ['#10463c', 'last row, digit 0'], [INK.bad, 'last row, digit 1']]} />
        <Readings>
          <Reading name={`2^${p} − 1`} colour={prime ? INK.good : INK.bad}>{prime ? 'prime' : 'composite'}</Reading>
          <Reading name="Its digits">{digits(p)}</Reading>
          <Reading name="Squarings used">{p - 2}</Reading>
          <Reading name={prime ? 'Perfect number, digits' : 'Perfect number'}>{prime ? perfect.toString().length : 'none from this one'}</Reading>
        </Readings>
        {prime && (
          <div className="space-y-1 rounded-lg p-3" style={{ background: INK.panel }}>
            <Caption>{`2^${p - 1} × (2^${p} − 1)`}, which equals the sum of its smaller divisors</Caption>
            <p className="font-mono text-sm [overflow-wrap:anywhere]" style={{ color: INK.good }}>{showBig(perfect, 60)}</p>
            <p className="font-mono text-[11px] leading-tight [overflow-wrap:anywhere]">In binary: {p <= 61 ? <><span style={{ color: INK.prime }}>{'1'.repeat(p)}</span><span style={{ color: INK.dim }}>{'0'.repeat(p - 1)}</span></> : `${p} ones, then ${p - 1} zeros`}</p>
          </div>
        )}
        <Caption>All {MERSENNE_EXPONENTS.length} known Mersenne primes, by the number of digits. Each step along is ten times as many digits.</Caption>
        <PixelSvg height={64} label={`${MERSENNE_EXPONENTS.length} known Mersenne primes`}>
          {(w) => {
            const x = (q: number) => 10 + (Math.log10(digits(q)) / 7.7) * (w - 20);
            return (
              <>
                <line x1={10} x2={w - 10} y1={24} y2={24} stroke={INK.axis} />
                {[0, 1, 2, 3, 4, 5, 6, 7].map((e) => <React.Fragment key={e}><line x1={x(10 ** e / Math.log10(2))} x2={x(10 ** e / Math.log10(2))} y1={24} y2={34} stroke={INK.axis} /><text x={10 + (e / 7.7) * (w - 20)} y={48} fontSize={11} textAnchor={e ? 'middle' : 'start'} fill={INK.dim}>{['1', '10', '100', '1k', '10k', '100k', '1M', '10M'][e]}</text></React.Fragment>)}
                {MERSENNE_EXPONENTS.map((q) => <circle key={q} cx={x(q)} cy={24} r={q === p ? 8 : 4.5} fill={q === p ? INK.white : alpha(INK.prime, 0.8)} stroke={INK.background} />)}
              </>
            );
          }}
        </PixelSvg>
      </Board>
      <DemoControls>
        <LabeledSlider label="Exponent p, a prime" value={i} displayValue={p} min={0} max={EXPONENTS.length - 1} onValueChange={(v) => setI(clamp(v, 0, EXPONENTS.length - 1))} />
        <div className="flex flex-wrap gap-2">
          <ActionButton primary onClick={next}>Next exponent that works</ActionButton>
          <ActionButton onClick={() => setI((v) => Math.min(EXPONENTS.length - 1, v + 1))} disabled={i === EXPONENTS.length - 1}>Next prime</ActionButton>
        </div>
        <DemoCallout tone={prime ? 'emerald' : 'rose'}>
          {prime
            ? `The last row is empty, so 2^${p} − 1 is prime, and Euclid’s recipe turns it into a perfect number.`
            : `The last row is not empty, so 2^${p} − 1 is composite. The test says so without finding any factor.`}
        </DemoCallout>
        <DemoNote>The largest known prime is 2<sup>136,279,841</sup> − 1, with {count(digits(136279841))} digits. Luke Durant found it on 12 October 2024 with the volunteer project GIMPS. List retrieved from mersenne.org on 25 December 2026. By that day every exponent below 84,535,393 had been checked twice. Above it, others may still turn up between those listed.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
