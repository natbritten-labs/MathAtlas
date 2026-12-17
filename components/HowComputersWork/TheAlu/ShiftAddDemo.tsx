'use client';

import React, { useMemo, useRef, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, OptionGroup } from '@/components/shared/DemoControls';
import { useLoop } from '@/components/CollatzConjecture/shared/chart';
import { shiftAndAdd } from '@/lib/computers/alu';
import { bin, bitsOf } from '@/lib/computers/bits';
import { BitCells } from '../shared/BitCells';
import { INK } from '../shared/palette';

/**
 * Multiplication by shifting and adding, one step at a time. Each step looks at one bit of the
 * multiplier, from the right; if it is 1, the multiplicand shifted left by that bit's position is
 * added to the running product. It is long multiplication in base 2, where every row is either
 * the multiplicand or zero.
 */

type Bits = 4 | 8;

export function ShiftAddDemo() {
  const [bits, setBits] = useState<Bits>(4);
  const [a, setA] = useState(BigInt(13));
  const [b, setB] = useState(BigInt(11));
  const [step, setStep] = useState(-1);
  const [running, setRunning] = useState(false);
  const [clock, setClock] = useState(0);
  const ref = useRef<HTMLDivElement>(null);
  const steps = useMemo(() => shiftAndAdd(a, b, bits), [a, b, bits]);
  const width = 2 * bits;
  const done = step >= bits - 1;
  const product = step < 0 ? BigInt(0) : steps[step].product;
  const adds = steps.slice(0, step + 1).filter((s) => s.bit === 1).length;
  const ones = steps.filter((s) => s.bit === 1).length;

  useLoop(ref, running, (dt) => {
    const next = clock + dt;
    if (next < 0.7) {
      setClock(next);
      return;
    }
    setClock(0);
    if (step >= bits - 1) setRunning(false);
    else setStep(step + 1);
  });

  const reset = () => {
    setStep(-1);
    setRunning(false);
  };
  const flip = (v: bigint, i: number) => v ^ (BigInt(1) << BigInt(bits - 1 - i));

  let callout: React.ReactNode;
  if (step < 0)
    callout = (
      <>
        {a.toString()} × {b.toString()}: the running product starts at 0. Each step examines one bit of the multiplier {bin(b, bits)}, starting from the right. Press Step.
      </>
    );
  else {
    const s = steps[step];
    callout = (
      <>
        Step {step + 1}: bit {step} of the multiplier is <strong style={{ color: s.bit ? INK.one : undefined }}>{s.bit}</strong>,{' '}
        {s.bit ? (
          <>
            so add {a.toString()} shifted left {step} place{step === 1 ? '' : 's'}, which is {a.toString()} × {2 ** step} = {s.addend.toString()}.
          </>
        ) : (
          'so add nothing; only the shift moves on.'
        )}{' '}
        Running product: <strong>{s.product.toString()}</strong>.{' '}
        {done
          ? `Done: ${a} × ${b} = ${s.product}, using ${ones} addition${ones === 1 ? '' : 's'}, one per 1 bit of the multiplier. The product needs up to ${width} bits.`
          : ''}
      </>
    );
  }

  return (
    <DemoFrame>
      <div ref={ref} className="overflow-x-auto p-3" style={{ background: INK.background }}>
        <table className="mx-auto font-mono text-sm" style={{ color: INK.text }}>
          <tbody>
            <tr>
              <td className="pr-3 text-right text-[11px]" style={{ color: INK.dim }}>
                multiplicand
              </td>
              <td className="text-right tracking-[0.2em]">{bin(a, bits).padStart(width, ' ')}</td>
              <td className="pl-3 text-[11px]" style={{ color: INK.dim }}>
                {a.toString()}
              </td>
            </tr>
            <tr>
              <td className="pr-3 text-right text-[11px]" style={{ color: INK.dim }}>
                × multiplier
              </td>
              <td className="text-right tracking-[0.2em]">
                {' '.repeat(bits)}
                {bitsOf(b, bits).map((x, k) => {
                  const pos = bits - 1 - k;
                  return (
                    <span key={k} style={{ color: pos === step ? INK.machine : x ? INK.one : INK.dim, textDecoration: pos === step ? 'underline' : undefined }}>
                      {x}
                    </span>
                  );
                })}
              </td>
              <td className="pl-3 text-[11px]" style={{ color: INK.dim }}>
                {b.toString()}
              </td>
            </tr>
            {steps.map((s) => {
              const shown = s.step <= step;
              const current = s.step === step;
              const text = s.bit ? bin(s.addend, width).replace(/^0+(?=.)/, (m) => ' '.repeat(m.length)) : ' '.repeat(width - bits - s.step) + '0'.repeat(bits) + ' '.repeat(s.step);
              return (
                <tr key={s.step} style={{ opacity: shown ? 1 : 0.25, background: current ? 'rgba(192, 132, 252, 0.16)' : undefined }}>
                  <td className="pr-3 text-right text-[11px]" style={{ color: INK.dim }}>
                    bit {s.step}: {s.bit ? `+ ${a} × ${2 ** s.step}` : '+ 0'}
                  </td>
                  <td className="text-right tracking-[0.2em]" style={{ color: s.bit ? INK.one : INK.dim }}>
                    {text}
                  </td>
                  <td className="pl-3 text-[11px]" style={{ color: INK.dim }}>
                    {shown ? s.addend.toString() : ''}
                  </td>
                </tr>
              );
            })}
            <tr style={{ borderTop: `1px solid ${INK.axis}` }}>
              <td className="pr-3 text-right text-[11px]" style={{ color: INK.dim }}>
                product
              </td>
              <td className="text-right font-bold tracking-[0.2em]" style={{ color: INK.machine }}>
                {bin(product, width)}
              </td>
              <td className="pl-3 text-[11px]" style={{ color: INK.machine }}>
                {product.toString()}
              </td>
            </tr>
          </tbody>
        </table>
      </div>
      <DemoControls>
        <OptionGroup<Bits>
          aria-label="Word size"
          value={bits}
          onValueChange={(k) => {
            setBits(k);
            setA(k === 4 ? BigInt(13) : BigInt(200));
            setB(k === 4 ? BigInt(11) : BigInt(57));
            reset();
          }}
          options={[
            { value: 4, label: '4 × 4 bits' },
            { value: 8, label: '8 × 8 bits' },
          ]}
        />
        <div className="space-y-1">
          <span className="text-xs text-muted-foreground">Multiplicand = {a.toString()}</span>
          <BitCells
            bits={bitsOf(a, bits)}
            onToggle={(i) => {
              setA(flip(a, i));
              reset();
            }}
            label="Multiplicand"
            size="sm"
          />
          <span className="text-xs text-muted-foreground">Multiplier = {b.toString()}</span>
          <BitCells
            bits={bitsOf(b, bits)}
            onToggle={(i) => {
              setB(flip(b, i));
              reset();
            }}
            label="Multiplier"
            size="sm"
          />
        </div>
        <div className="flex flex-wrap gap-2">
          <ActionButton primary disabled={done} onClick={() => setStep((s) => Math.min(bits - 1, s + 1))}>
            Step
          </ActionButton>
          <ActionButton
            disabled={done}
            onClick={() => {
              setClock(0);
              setRunning(true);
            }}
          >
            Run
          </ActionButton>
          <ActionButton onClick={reset}>Reset</ActionButton>
          <ActionButton
            onClick={() => {
              setA(b);
              setB(a);
              reset();
            }}
          >
            Swap the factors
          </ActionButton>
        </div>
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={`${step + 1} / ${bits}`} label="steps taken" />
          <DemoStat value={`${adds} / ${ones}`} label="additions so far / in all" />
          <DemoStat value={product.toString()} label="running product" />
        </div>
        <DemoCallout>{callout}</DemoCallout>
        <DemoNote>
          Rows in yellow are the multiplicand shifted into place; grey rows of zeros are skipped additions. Swapping the factors can change how many additions are needed, but never
          the answer.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
