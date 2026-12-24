'use client';

import React, { useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { CRC_POLYNOMIALS, divide, remainderOf, withCrc } from '@/lib/codes/crc';
import { Board, Cells, Key, PixelSvg, plural } from '../shared/Kit';
import { INK } from '../shared/palette';

const CHOICES = CRC_POLYNOMIALS.filter((p) => p.id !== 'crc8');

/** A CRC worked out as long division without carrying, then used to check a received word. */
export function LongDivision() {
  const [message, setMessage] = useState([1, 1, 0, 1, 0, 0, 1, 1, 1, 0]);
  const [id, setId] = useState<string>('crc3');
  const [step, setStep] = useState(99);
  const [hits, setHits] = useState<ReadonlySet<number>>(new Set());
  const poly = CHOICES.find((p) => p.id === id)!;
  const divisor = Array.from(poly.bits, Number);
  const r = divisor.length - 1;
  const { start, steps, remainder } = divide(message, divisor);
  const upTo = Math.min(step, steps.length);
  const sent = withCrc(message, divisor);
  const got = sent.map((b, i) => (hits.has(i) ? b ^ 1 : b));
  const check = remainderOf(got, divisor);
  const passes = check.every((b) => b === 0);
  const total = start.length;

  return (
    <DemoFrame>
      <Board>
        <div>
          <p className="mb-1 text-xs" style={{ color: INK.dim }}>Message. Press a bit to change it.</p>
          <Cells label="Message bits" size={28} cells={message.map((b, i) => ({ text: b, colour: INK.data, label: `Message bit ${i + 1}: ${b}. Press to change.` }))} onPick={(i) => { setMessage((m) => m.map((b, j) => (i === j ? b ^ 1 : b))); setHits(new Set()); }} />
        </div>
        <PixelSvg height={34 + upTo * 38 + 10} label={`Division of ${message.join('')} followed by ${r} zeros by ${poly.bits}, ${upTo} of ${steps.length} subtractions done.`}>
          {(w) => {
            const cell = Math.min(26, w / total);
            const x = (i: number) => (i + 0.5) * cell;
            const row = (bits: readonly number[], y: number, from: number, done: boolean) =>
              bits.map((b, i) => (i < from ? null : <text key={i} x={x(i)} y={y} textAnchor="middle" fontSize={15} fontFamily="monospace" fill={done && i >= message.length ? INK.check : i >= message.length ? INK.dim : INK.data}>{b}</text>));
            const finished = upTo === steps.length;
            return (
              <>
                {row(start, 20, 0, finished && steps.length === 0)}
                {steps.slice(0, upTo).map((s, k) => {
                  const y = 38 + k * 38;
                  const next = steps[k + 1]?.at ?? message.length;
                  return (
                    <g key={k}>
                      {divisor.map((b, j) => <text key={j} x={x(s.at + j)} y={y} textAnchor="middle" fontSize={15} fontFamily="monospace" fill={INK.text}>{b}</text>)}
                      <line x1={x(s.at) - cell / 2} x2={x(s.at + r) + cell / 2} y1={y + 5} y2={y + 5} stroke={INK.faint} />
                      {row(s.row, y + 20, k === upTo - 1 && !finished ? Math.min(next, s.at + 1) : next, finished && k === upTo - 1)}
                    </g>
                  );
                })}
              </>
            );
          }}
        </PixelSvg>
        <div>
          <p className="mb-1 text-xs" style={{ color: INK.dim }}>What is sent: the message and its remainder. Press bits to damage them.</p>
          <Cells label="Transmitted word" size={28} cells={got.map((b, i) => ({ text: b, colour: i < message.length ? INK.data : INK.check, fill: hits.has(i) ? INK.hit : undefined, label: `Place ${i + 1}: ${b}${hits.has(i) ? ', flipped' : ''}. Press to flip.` }))} onPick={(i) => setHits((old) => { const next = new Set(old); if (!next.delete(i)) next.add(i); return next; })} />
        </div>
        <Key items={[[INK.data, 'message'], [INK.text, 'the divisor, taken away wherever the leading bit is 1'], [INK.check, 'remainder'], [INK.hit, 'flipped']]} />
      </Board>
      <DemoControls>
        <OptionGroup aria-label="Divisor" value={id} onValueChange={(v) => { setId(v); setHits(new Set()); setStep(99); }} options={CHOICES.map((p) => ({ value: p.id, label: `${p.name}: ${p.bits}` }))} />
        <LabeledSlider label="Subtractions done" value={upTo} displayValue={`${upTo} of ${steps.length}`} min={0} max={Math.max(1, steps.length)} disabled={steps.length === 0} onValueChange={(v) => setStep(v >= steps.length ? 99 : v)} />
        <div className="flex flex-wrap gap-2">
          <ActionButton onClick={() => setHits(new Set([4]))}>Flip one bit</ActionButton>
          <ActionButton onClick={() => setHits(new Set(divisor.flatMap((b, j) => (b ? [2 + j] : []))))}>Flip where the divisor has ones</ActionButton>
          <ActionButton onClick={() => setHits(new Set())}>Undo all damage</ActionButton>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <DemoStat value={remainder.join('')} label="remainder sent as the checksum" tone="amber" />
          <DemoStat value={check.join('')} label="remainder the receiver finds" tone={passes ? 'emerald' : 'rose'} />
        </div>
        <DemoCallout tone={hits.size === 0 ? 'emerald' : passes ? 'amber' : 'rose'}>
          {hits.size === 0
            ? 'With its own remainder attached, the word divides exactly. The receiver does the same division and expects nothing left over.'
            : passes
              ? `${plural(hits.size, 'bit')} flipped, and it still divides exactly. The damage was itself a multiple of the divisor, which is the one thing a checksum of this kind can never see.`
              : `The division leaves ${check.join('')}, so the receiver knows the word is damaged and asks for it again. It makes no attempt to say where.`}
        </DemoCallout>
        <DemoNote>{poly.bits} stands for {poly.use}. Subtraction here is done bit by bit with no borrowing, so 1 − 1 = 0 and 0 − 1 = 1, which is the same as addition.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
