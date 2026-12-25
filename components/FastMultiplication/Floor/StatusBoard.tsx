'use client';

import React, { useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, OptionGroup } from '@/components/shared/DemoControls';
import { FLOOR, MATHVET_107, NINE_QUARTERS_UPPER, OUTSIDE_PROOFS, STANDING_TEXT, TOLEDO_CHECK } from '@/lib/fast-multiplication/records';
import { Board, Caption, Key, PixelSvg, linear } from '../shared/Kit';
import { INK } from '../shared/palette';

type View = 'refereed' | 'upper' | 'both';
const RANGES: Record<View, { low: number; high: number; text: string }> = {
  refereed: { low: 2, high: 2.371339, text: 'Refereed results only: 2 ≤ ω ≤ 2.371339.' },
  upper: { low: 2, high: 2.25, text: 'Adding the upper-bound claim of 2 October, backed by four independent proofs: 2 ≤ ω ≤ 9/4.' },
  both: { low: 2.25, high: 2.25, text: 'Adding the floor claim of 24 November as well: ω = 9/4 exactly.' },
};

const LINK = 'underline decoration-dotted hover:decoration-solid';

/** The two halves of "ω = 9/4", with the evidence for each kept apart, and what we know under each level of trust. */
export function StatusBoard() {
  const [view, setView] = useState<View>('upper');
  const range = RANGES[view];
  return (
    <DemoFrame>
      <Board>
        <Caption>Where ω can be, depending on which results you accept.</Caption>
        <PixelSvg height={90} label={range.text}>
          {(w) => {
            const x = linear(2, 3, 16, w - 16);
            return (
              <>
                <line x1={x(2)} x2={x(3)} y1={40} y2={40} stroke={INK.axis} />
                {[2, 2.25, 2.5, 2.75, 3].map((t) => (
                  <g key={t}>
                    <line x1={x(t)} x2={x(t)} y1={35} y2={45} stroke={INK.axis} />
                    <text x={x(t)} y={64} fontSize={11} textAnchor="middle" fill={INK.dim}>{t}</text>
                  </g>
                ))}
                <rect x={x(range.low) - 3} y={30} width={Math.max(6, x(range.high) - x(range.low) + 6)} height={20} rx={10} fill={INK.product} opacity={0.85} />
                <text x={x(2.807)} y={22} fontSize={11} textAnchor="middle" fill={INK.dim}>Strassen</text>
                <line x1={x(2.807)} x2={x(2.807)} y1={26} y2={45} stroke={INK.add} strokeDasharray="3 3" />
              </>
            );
          }}
        </PixelSvg>
        <Key items={[[INK.product, 'where ω can be']]} />
        <div className="grid gap-3 text-xs sm:grid-cols-2">
          <section className="space-y-1 rounded p-2" style={{ background: INK.panel }}>
            <h4 className="font-semibold" style={{ color: INK.c }}>ω ≤ 9/4: the upper bound</h4>
            <p>OpenAI, 2 October 2026, over the complex numbers. <a className={LINK} href={NINE_QUARTERS_UPPER} target="_blank" rel="noreferrer">Paper</a></p>
            <p>
              Lean proof: yes, re-run in October 2026 by MathVet, an independent reviewer, which judged that it states the claim in full. <a className={LINK} href={MATHVET_107} target="_blank" rel="noreferrer">Review</a>
            </p>
            <p>Independent proofs: {OUTSIDE_PROOFS.length}, from {OUTSIDE_PROOFS.map((p) => p.who).join('; ')}.</p>
            <p>Refereed: not yet.</p>
            <p style={{ color: INK.dim }}>{STANDING_TEXT['lean-rechecked']}.</p>
          </section>
          <section className="space-y-1 rounded p-2" style={{ background: INK.panel }}>
            <h4 className="font-semibold" style={{ color: INK.b }}>ω ≥ 9/4: the floor</h4>
            <p>OpenAI, {FLOOR.date}, over every field. <a className={LINK} href={FLOOR.source} target="_blank" rel="noreferrer">Paper</a></p>
            <p>Lean proof: of the exponent, for programs without division (and that allowing division changes nothing); the explicit count of n<sup>9/4</sup>/2 gates is not formalized.</p>
            <p>
              Outside check: one, by Carlos Toledo on {FLOOR.checkDate}, which certified the Lean proof against its formal statement. <a className={LINK} href={TOLEDO_CHECK} target="_blank" rel="noreferrer">Report</a>
            </p>
            <p>Independent proofs: none yet.</p>
            <p>Refereed: not yet.</p>
          </section>
        </div>
      </Board>
      <DemoControls>
        <OptionGroup
          aria-label="Which results to accept"
          value={view}
          onValueChange={setView}
          options={[
            { value: 'refereed', label: 'Refereed only' },
            { value: 'upper', label: 'Plus the upper bound' },
            { value: 'both', label: 'Plus both claims' },
          ]}
        />
        <DemoCallout>{range.text}</DemoCallout>
        <DemoNote>
          The floor has weaker support than the upper bound. Its outside check covers the formal model of computation the Lean statement uses, had no human review, and was run by AI agents, one of them an OpenAI model. The upper bound has
          been proved again from scratch by four separate teams.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
