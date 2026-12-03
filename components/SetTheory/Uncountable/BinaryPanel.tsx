'use client';

import React, { useMemo, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoNote, DemoStat, OptionGroup } from '@/components/shared/DemoControls';
import { binaryPoint, binaryTwin, bisection, subsetMembers, type TailedBits } from '@/lib/set-theory/diagonal';
import { INK, disc, label, useCanvas } from '../shared/canvas';
import { Key, Legend } from '../shared/ui';

/**
 * Demo 3, third tab: one object, three faces. An infinite binary sequence b₀ b₁ b₂ … is the subset
 * {i : bᵢ = 1} of ℕ and the point 0.b₀b₁b₂… of [0, 1]. The reader toggles the first 16 digits and
 * chooses the endless tail (0s or 1s); the picture shows the nested halves that pin the point down.
 * Sequences ending 0111… and 1000… give the same point: the map to [0, 1] is two-to-one on a
 * countable set (fixed in the Schröder–Bernstein lesson).
 */

const L = 16;
const H = 230;
const MARGIN = 24;
const LEVELS = 8;

const START: TailedBits = { bits: [1, 0, 1, 1, 0, 1, 0, 0, 1, 0, 0, 0, 0, 1, 1, 0], tail: 0 };

function seqString({ bits, tail }: TailedBits): string {
  return `${bits.join('')}${String(tail).repeat(3)}…`;
}

export function BinaryPanel() {
  const [seq, setSeq] = useState<TailedBits>(START);
  const steps = useMemo(() => bisection(seq.bits), [seq.bits]);
  const [p, q] = binaryPoint(seq);
  const value = p / q;
  const twin = binaryTwin(seq);
  const subset = subsetMembers(seq);

  const ref = useCanvas(
    (ctx, width) => {
      const left = MARGIN;
      const right = width - MARGIN;
      const px = (v: number) => left + v * (right - left);
      const top = 30;
      const rowH = 18;

      for (let k = 0; k <= LEVELS; k++) {
        const [lo, hi] = steps[k];
        const y = top + k * rowH;
        ctx.fillStyle = k === 0 ? INK.universeSoft : INK.resultSoft;
        ctx.fillRect(px(lo), y, Math.max(1.5, px(hi) - px(lo)), rowH - 5);
        if (k > 0) {
          // The half that was thrown away.
          const thrownLo = seq.bits[k - 1] ? lo - (hi - lo) : hi;
          ctx.strokeStyle = INK.grid;
          ctx.strokeRect(px(thrownLo), y + 0.5, px(thrownLo + (hi - lo)) - px(thrownLo), rowH - 6);
          label(ctx, String(seq.bits[k - 1]), px(lo) + (px(hi) - px(lo)) / 2, y + 10, INK.text, 'center');
        }
      }
      label(ctx, `the first ${LEVELS} digits, each halving the interval`, left, 18, INK.muted, 'left');

      const axisY = top + (LEVELS + 1) * rowH + 18;
      ctx.strokeStyle = INK.b;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(px(0), axisY);
      ctx.lineTo(px(1), axisY);
      ctx.stroke();
      for (const t of [0, 0.25, 0.5, 0.75, 1]) {
        ctx.strokeStyle = INK.axis;
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(px(t), axisY - 4);
        ctx.lineTo(px(t), axisY + 4);
        ctx.stroke();
        label(ctx, t === 0 ? '0' : t === 1 ? '1' : t === 0.5 ? '1/2' : t === 0.25 ? '1/4' : '3/4', px(t), axisY + 18, INK.muted, 'center');
      }
      ctx.strokeStyle = INK.result;
      ctx.setLineDash([3, 3]);
      ctx.beginPath();
      ctx.moveTo(px(value), top);
      ctx.lineTo(px(value), axisY);
      ctx.stroke();
      ctx.setLineDash([]);
      disc(ctx, px(value), axisY, 6, twin ? INK.missed : INK.result);
    },
    [seq, value],
  );

  const flip = (i: number) => setSeq((s) => ({ ...s, bits: s.bits.map((b, j) => (j === i ? 1 - b : b)) }));

  return (
    <>
      <div className="space-y-2 border-b p-3">
        <div className="flex flex-wrap items-center gap-1" role="group" aria-label="The first 16 digits of the sequence">
          <span className="mr-1 font-mono text-sm text-muted-foreground">0.</span>
          {seq.bits.map((b, i) => (
            <button
              key={i}
              type="button"
              onClick={() => flip(i)}
              aria-pressed={b === 1}
              aria-label={`Digit ${i}: ${b}. ${b ? `${i} is in the subset` : `${i} is not in the subset`}. Press to change.`}
              className="flex h-8 w-6 flex-col items-center justify-center rounded font-mono text-sm"
              style={{ background: b ? INK.resultSoft : 'rgba(100, 116, 139, 0.12)', color: b ? INK.text : INK.dim }}
            >
              {b}
            </button>
          ))}
          <span className="ml-1 font-mono text-sm text-muted-foreground">
            {String(seq.tail).repeat(3)}…
          </span>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <OptionGroup
            aria-label="What comes after the 16 digits"
            options={[
              { value: 0, label: 'then 0s for ever' },
              { value: 1, label: 'then 1s for ever' },
            ]}
            value={seq.tail}
            onValueChange={(t) => setSeq((s) => ({ ...s, tail: t as 0 | 1 }))}
          />
          <ActionButton onClick={() => setSeq({ bits: [1, ...new Array(L - 1).fill(0)], tail: 0 })}>1000…</ActionButton>
          <ActionButton onClick={() => setSeq({ bits: [0, ...new Array(L - 1).fill(1)], tail: 1 })}>0111…</ActionButton>
        </div>
      </div>
      <div style={{ background: INK.background }}>
        <canvas
          ref={ref}
          className="block w-full"
          style={{ height: H }}
          role="img"
          aria-label={`Nested halves of [0, 1] closing in on the point ${p}/${q}, about ${value.toFixed(6)}.`}
        />
      </div>
      <DemoControls>
        <DemoCallout tone={twin ? 'orange' : undefined}>
          {twin
            ? `This point, ${p}/${q}, has a second binary expansion, ${seqString(twin)}: two different sequences, and two different subsets of ℕ, land on one point. Only fractions with a power of 2 below do this, and there are countably many, so it does not change the size; the Schröder–Bernstein lesson removes the problem properly.`
            : `The sequence, the subset and the point determine each other: digit i is 1 exactly when i is in the subset, and the digits pick a half of the interval, again and again.`}
        </DemoCallout>
        {twin && (
          <ActionButton onClick={() => setSeq(twin)}>Switch to the other expansion</ActionButton>
        )}
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <DemoStat value={seqString(seq)} label="the binary sequence" />
          <DemoStat
            value={
              subset.length === 0 && seq.tail === 0
                ? '∅'
                : `{${subset.join(', ')}${seq.tail ? `${subset.length ? ', ' : ''}${L}, ${L + 1}, …` : ''}}`
            }
            label="the subset of ℕ"
          />
          <DemoStat value={`${p}/${q} ≈ ${value.toFixed(6)}`} label="the point of [0, 1]" />
        </div>
        <Legend>
          <Key colour={INK.result}>the half kept at each digit, and the point</Key>
          <Key colour={INK.missed}>a point with two expansions</Key>
        </Legend>
        <DemoNote>
          Digits are numbered from 0, so digit i answers “is i in the subset?” and is worth 2⁻ⁱ⁻¹ as a binary fraction. Sequences are infinite, so after the 16 digits
          you choose an endless tail; a tail of 1s puts every number from {L} on into the subset.
        </DemoNote>
      </DemoControls>
    </>
  );
}
