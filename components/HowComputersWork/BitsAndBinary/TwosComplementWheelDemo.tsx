'use client';

import React, { useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { PixelSvg } from '@/components/CollatzConjecture/shared/chart';
import { bin, fromTwos, negateSteps } from '@/lib/computers/bits';
import { patternOf, wheelAdd, type WheelMove } from '@/lib/computers/numbers';
import { INK } from '../shared/palette';
import { num } from '../shared/format';

/**
 * Two's complement on a wheel. The 2ⁿ bit patterns sit round a circle; read unsigned they run
 * 0 … 2ⁿ−1, read as two's complement the top half of the patterns means negative numbers. Adding
 * moves round the wheel; crossing the seam at the top is an unsigned carry, crossing the seam at
 * the bottom is signed overflow. Negating is inverting every bit and adding one.
 */

type Bits = 3 | 4 | 5;

type Last =
  | { kind: 'start' }
  | { kind: 'move'; move: WheelMove; k: number }
  | { kind: 'negate'; from: number; inverted: number; to: number };

const SEAM_U = INK.unknown;
const SEAM_S = INK.fault;

export function TwosComplementWheelDemo() {
  const [bits, setBits] = useState<Bits>(4);
  const [pattern, setPattern] = useState(0b0101);
  const [step, setStep] = useState(3);
  const [last, setLast] = useState<Last>({ kind: 'start' });
  const size = 2 ** bits;
  const half = size / 2;
  const signed = (p: number) => Number(fromTwos(p, bits));

  const add = (k: number) => {
    const move = wheelAdd(pattern, k, bits);
    setPattern(move.to);
    setLast({ kind: 'move', move, k });
  };
  const negate = () => {
    const { inverted, result } = negateSteps(BigInt(pattern), bits);
    setLast({ kind: 'negate', from: pattern, inverted: Number(inverted), to: Number(result) });
    setPattern(Number(result));
  };

  const s = signed(pattern);
  let callout: React.ReactNode;
  if (last.kind === 'start')
    callout = (
      <>
        The pointer is on {bin(pattern, bits)}. Read as an unsigned number that is {pattern}; read as two’s complement it is <strong>{num(s)}</strong>. Patterns starting with 1 are the
        negative half: the top bit is worth −{half} instead of +{half}.
      </>
    );
  else if (last.kind === 'move') {
    const { move, k } = last;
    const sFrom = signed(move.from);
    const sum = `${num(sFrom)} ${k < 0 ? '−' : '+'} ${Math.abs(k)}`;
    if (move.signedOverflow && move.unsignedWrap)
      callout = (
        <>
          That move went past both seams. The true signed answer, {sum} = {move.signedTrue}, is outside −{half} to {half - 1}, and the unsigned one, {move.unsignedTrue}, outside 0
          to {size - 1}: both readings are wrong.
        </>
      );
    else if (move.signedOverflow)
      callout = (
        <>
          <strong style={{ color: SEAM_S }}>Signed overflow.</strong> {sum} should be {move.signedTrue}, but {bits} bits only reach {k > 0 ? half - 1 : `−${half}`}, so the pointer
          crossed the rose seam and landed on {bin(move.to, bits)} = {num(signed(move.to))}. The unsigned reading, {move.from} {k < 0 ? '−' : '+'} {Math.abs(k)} = {move.to}, is fine.
        </>
      );
    else if (move.unsignedWrap)
      callout = (
        <>
          The pointer crossed the orange seam: as unsigned numbers {move.from} {k < 0 ? '−' : '+'} {Math.abs(k)} = {move.unsignedTrue} doesn’t fit, and a carry {k < 0 ? '(a borrow)' : ''}{' '}
          fell off the top. But the signed answer is exactly right: {sum} = <strong>{num(signed(move.to))}</strong>. That is why one adder serves both kinds of number.
        </>
      );
    else
      callout = (
        <>
          {sum} = <strong>{num(signed(move.to))}</strong>, pattern {bin(move.to, bits)}. No seam crossed, so the signed and unsigned readings are both right.
        </>
      );
  } else {
    const { from, inverted, to } = last;
    if (from === 0)
      callout = (
        <>
          Inverting 0 gives all ones, {bin(inverted, bits)}, which is −1; adding one carries out of the top and gives 0 again. Zero is its own negative, as it should be.
        </>
      );
    else if (from === half)
      callout = (
        <>
          <strong style={{ color: SEAM_S }}>−{half} has no partner.</strong> Inverting {bin(from, bits)} gives {bin(inverted, bits)} = {half - 1}, adding one gives {bin(to, bits)}:
          back to −{half}. There is one more negative number than positive, so negating the most negative one overflows.
        </>
      );
    else
      callout = (
        <>
          Negating {num(signed(from))}: invert every bit, {bin(from, bits)} → {bin(inverted, bits)} (that is {num(signed(inverted))}, one less than the answer), then add one →{' '}
          <strong>{bin(to, bits)}</strong> = {num(signed(to))}. The pattern and its negative add to 2<sup>{bits}</sup>, which wraps to 0.
        </>
      );
  }

  const mark = last.kind === 'negate' ? last.inverted : null;
  const trail = last.kind === 'move' ? last : null;

  return (
    <DemoFrame>
      <div className="p-3" style={{ background: INK.background }}>
        <PixelSvg height={(w) => Math.min(w, 420)} label={`A wheel of ${size} bit patterns, pointer at ${bin(pattern, bits)}`}>
          {(w, h) => {
            const cx = w / 2;
            const cy = h / 2;
            const R = Math.min(w, h) / 2 - (bits <= 4 ? 34 : 20);
            const angle = (p: number) => (p / size) * 2 * Math.PI - Math.PI / 2;
            const at = (p: number, r: number) => [cx + r * Math.cos(angle(p)), cy + r * Math.sin(angle(p))] as const;
            const seam = (p: number) => {
              const a = ((p - 0.5) / size) * 2 * Math.PI - Math.PI / 2;
              return [cx + (R - 46) * Math.cos(a), cy + (R - 46) * Math.sin(a), cx + (R + 14) * Math.cos(a), cy + (R + 14) * Math.sin(a)] as const;
            };
            const su = seam(0);
            const ss = seam(half);
            // Arc of the last move, inside the ring.
            let arc: string | null = null;
            if (trail && trail.k !== 0) {
              const steps = Math.min(Math.abs(trail.k), size * 2);
              const pts: string[] = [];
              for (let j = 0; j <= steps * 6; j++) {
                const p = trail.move.from + (Math.sign(trail.k) * j) / 6;
                const rr = R - 54 - (j / (steps * 6)) * 8;
                const a = (p / size) * 2 * Math.PI - Math.PI / 2;
                pts.push(`${(cx + rr * Math.cos(a)).toFixed(1)},${(cy + rr * Math.sin(a)).toFixed(1)}`);
              }
              arc = `M ${pts.join(' L ')}`;
            }
            const [px, py] = at(pattern, R - 38);
            return (
              <g fontFamily="ui-monospace, monospace">
                <circle cx={cx} cy={cy} r={R} fill="none" stroke={INK.grid} strokeWidth={1.5} />
                <line x1={su[0]} y1={su[1]} x2={su[2]} y2={su[3]} stroke={SEAM_U} strokeWidth={2.5} />
                <line x1={ss[0]} y1={ss[1]} x2={ss[2]} y2={ss[3]} stroke={SEAM_S} strokeWidth={2.5} />
                {arc && <path d={arc} fill="none" stroke={INK.machine} strokeWidth={2} strokeDasharray="4 3" />}
                {Array.from({ length: size }, (_, p) => {
                  const [x, y] = at(p, R);
                  const [lx, ly] = at(p, R + 22);
                  const [ix, iy] = at(p, R - 20);
                  const on = p === pattern;
                  const neg = p >= half;
                  return (
                    <g key={p}>
                      <circle cx={x} cy={y} r={on ? 7 : 4} fill={on ? INK.one : neg ? INK.machine : INK.zero} />
                      {p === mark && <circle cx={x} cy={y} r={10} fill="none" stroke={INK.selected} strokeDasharray="3 2" strokeWidth={1.5} />}
                      {bits <= 4 && (
                        <text x={lx} y={ly + 4} textAnchor="middle" fontSize={11} fill={on ? INK.one : INK.dim}>
                          {bin(p, bits)}
                        </text>
                      )}
                      <text x={ix} y={iy + 4} textAnchor="middle" fontSize={11} fontWeight={on ? 700 : 400} fill={on ? INK.one : neg ? INK.machine : INK.text}>
                        {num(signed(p))}
                      </text>
                    </g>
                  );
                })}
                <line x1={cx} y1={cy} x2={px} y2={py} stroke={INK.one} strokeWidth={2.5} />
                <circle cx={cx} cy={cy} r={4} fill={INK.one} />
                <text x={cx} y={cy + 24} textAnchor="middle" fontSize={15} fontWeight={700} fill={INK.one}>
                  {bin(pattern, bits)}
                </text>
                <text x={cx} y={cy + 42} textAnchor="middle" fontSize={11} fill={INK.dim}>
                  unsigned {pattern}
                </text>
              </g>
            );
          }}
        </PixelSvg>
      </div>
      <DemoControls>
        <OptionGroup<Bits>
          aria-label="Word size"
          value={bits}
          onValueChange={(b) => {
            setBits(b);
            setPattern(patternOf(Math.max(-(2 ** (b - 1)), Math.min(2 ** (b - 1) - 1, s)), b));
            setStep((k) => Math.max(-(2 ** b), Math.min(2 ** b, k)));
            setLast({ kind: 'start' });
          }}
          options={[3, 4, 5].map((b) => ({ value: b as Bits, label: `${b} bits` }))}
        />
        <div className="flex flex-wrap gap-2">
          <ActionButton onClick={() => add(1)}>+1</ActionButton>
          <ActionButton onClick={() => add(-1)}>−1</ActionButton>
          <ActionButton primary onClick={() => add(step)}>
            Add {step}
          </ActionButton>
          <ActionButton onClick={negate}>Negate (invert, add one)</ActionButton>
          <ActionButton
            onClick={() => {
              setPattern(size - 1);
              setLast({ kind: 'start' });
            }}
          >
            Go to −1
          </ActionButton>
        </div>
        <LabeledSlider label="Amount to add" value={step} min={-size} max={size} onValueChange={(k) => setStep(Math.round(k))} />
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={bin(pattern, bits)} label="bit pattern" />
          <DemoStat value={pattern} label="read unsigned" />
          <DemoStat value={num(s)} label="read as two’s complement" />
        </div>
        <DemoCallout>{callout}</DemoCallout>
        <DemoNote>
          Grey dots are the non-negative patterns and purple the negative ones. The orange seam at the top is where unsigned numbers wrap; the rose seam at the bottom is where signed
          numbers overflow. The dashed arc traces the last move.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
