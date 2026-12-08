'use client';

import React, { useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, OptionGroup } from '@/components/shared/DemoControls';
import { PROOF_CHAIN, type Reading } from '@/lib/abc/iut';

/**
 * The chain from inter-universal Teichmüller theory to abc, link by link, as each party reads it.
 * The parties agree on every link but one.
 */

const READINGS = [
  { value: 'kyoto' as const, label: 'Mochizuki' },
  { value: 'scholze-stix' as const, label: 'Scholze–Stix' },
  { value: 'lana' as const, label: 'LANA (2026)' },
];

const STATUS_STYLE: Record<string, { colour: string; text: string }> = {
  'not disputed': { colour: '#34d399', text: 'not the disputed link' },
  holds: { colour: '#fbbf24', text: 'holds, says Mochizuki' },
  gap: { colour: '#fb7185', text: 'a gap, say Scholze and Stix' },
  unclear: { colour: '#a78bfa', text: 'not yet reconstructed, says LANA' },
};

export function ProofChain() {
  const [reading, setReading] = useState<Reading>('kyoto');
  const [selected, setSelected] = useState('cor-312');
  const step = PROOF_CHAIN.find((s) => s.id === selected) ?? PROOF_CHAIN[0];
  const agreed = PROOF_CHAIN.filter((s) => Object.values(s.status).every((v) => v === 'not disputed')).length;

  return (
    <DemoFrame>
      <DemoControls className="border-b border-t-0">
        <OptionGroup aria-label="Whose reading" options={READINGS} value={reading} onValueChange={setReading} />
      </DemoControls>
      <div className="grid gap-4 p-4 md:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
        <ol className="space-y-2">
          {PROOF_CHAIN.map((s, i) => {
            const st = STATUS_STYLE[s.status[reading]];
            const isSel = s.id === selected;
            return (
              <li key={s.id}>
                <button
                  type="button"
                  onClick={() => setSelected(s.id)}
                  className={`w-full rounded-lg border p-3 text-left text-sm transition-colors ${isSel ? 'border-primary bg-primary/10' : 'hover:border-primary/40'}`}
                  aria-pressed={isSel}
                >
                  <div className="flex items-start justify-between gap-2">
                    <span className="font-medium text-foreground">
                      {i + 1}. {s.label}
                    </span>
                    <span className="shrink-0 rounded px-1.5 py-0.5 text-[10px] font-semibold text-slate-950" style={{ backgroundColor: st.colour }}>
                      {st.text}
                    </span>
                  </div>
                </button>
                {i < PROOF_CHAIN.length - 1 && <div className="ml-5 h-2 border-l-2 border-dashed border-border" aria-hidden="true" />}
              </li>
            );
          })}
        </ol>
        <div className="rounded-lg border p-3 text-sm">
          <div className="font-semibold text-foreground">{step.label}</div>
          <p className="mt-2 text-foreground/80">{step.detail}</p>
          <ul className="mt-3 space-y-1 text-xs">
            {READINGS.map((r) => (
              <li key={r.value}>
                <span className="mr-1 inline-block h-2 w-2 rounded-full" style={{ backgroundColor: STATUS_STYLE[step.status[r.value]].colour }} />
                <span className="text-muted-foreground">{r.label}:</span> {STATUS_STYLE[step.status[r.value]].text}
              </li>
            ))}
          </ul>
        </div>
      </div>
      <DemoControls>
        <DemoCallout tone="violet">
          {step.id === 'cor-312'
            ? `${agreed} of the ${PROOF_CHAIN.length} links are not where these parties locate the dispute; everything turns on this one. ${
                reading === 'kyoto'
                  ? 'Mochizuki holds that Corollary 3.12 follows from Theorem 3.11 once the theory’s distinctions are respected.'
                  : reading === 'scholze-stix'
                    ? 'Scholze and Stix hold that, once the copies of the real line are identified as they argue they may be, the inequality loses a factor of order ℓ² and says too little.'
                    : 'LANA locates the question in one compatibility between two constructions of the same object, which it has not been able to prove, and gives no verdict.'
              }`
            : `This link is not where the disagreement lies. ${step.id === 'szpiro' ? 'Passing from Szpiro’s inequality to abc is standard (see Szpiro and the Frey Curve).' : 'All the readings agree on what it says, if not on everything around it.'}`}
        </DemoCallout>
        <DemoNote>
          “Not the disputed link” means these parties’ objections do not target it; it does not mean the link has been independently checked. Kirti Joshi, for one, argues that Theorem 3.11 itself is not completely proved. Sources: Scholze and
          Stix (2018); Mochizuki’s replies (2018); Project LANA interim report (July 2026), §8–§10.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
