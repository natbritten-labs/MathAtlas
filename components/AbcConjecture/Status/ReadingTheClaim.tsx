'use client';

import React, { useMemo, useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { claimedBoundExcludes, claimedConstantLogs, STATEMENT_FILES } from '@/lib/abc/status';
import { RECORD_TRIPLES } from '@/lib/abc/records';
import { grouped, ln } from '@/lib/abc/bigint';
import { INK } from '../shared/canvas';

/**
 * The 41 statements released on 7 December 2026, read file by file, and what the explicit abc among
 * them says about real triples. A switch goes from the first release, where every theorem ends in
 * `sorry`, to the proofs released by 12 December and re-checked by 16 December.
 */

type Release = 'statements' | 'proofs';

const RELEASES = [
  { value: 'statements' as const, label: '7 December: statements' },
  { value: 'proofs' as const, label: '16 December: proofs checked' },
];

type Theme = 'all' | 'abc' | 'mordell' | 'vojta' | 'approximation' | 'other';

const THEMES = [
  { value: 'all' as const, label: 'All' },
  { value: 'abc' as const, label: 'abc and Szpiro' },
  { value: 'mordell' as const, label: 'Mordell and Faltings' },
  { value: 'vojta' as const, label: 'Vojta and Bombieri–Lang' },
  { value: 'approximation' as const, label: 'Roth and subspace' },
  { value: 'other' as const, label: 'Other' },
];

function themeOf(name: string): Exclude<Theme, 'all'> {
  if (/^Abc|Szpiro/.test(name)) return 'abc';
  if (/Mordell|Faltings|Shafarevich|Torsion|SerreUniformity|LangSilverman/.test(name)) return 'mordell';
  if (/Vojta|BombieriLang|HeightConjecture|BogomolovMiyaokaYau/.test(name)) return 'vojta';
  if (/Roth|Ridout|Subspace|FourTerm/.test(name)) return 'approximation';
  return 'other';
}

/** Split CamelCase for reading. */
function spaced(name: string): string {
  return name.replace(/([a-z])([A-Z])/g, '$1 $2');
}

export function ReadingTheClaim() {
  const [theme, setTheme] = useState<Theme>('abc');
  const [release, setRelease] = useState<Release>('proofs');
  const [n, setN] = useState(0);
  const proved = release === 'proofs';
  const [selected, setSelected] = useState('AbcInequalityRationals');
  const files = STATEMENT_FILES.filter(([name]) => theme === 'all' || themeOf(name) === theme);
  const maxLines = Math.max(...STATEMENT_FILES.map((f) => f[1]));
  const totalLines = STATEMENT_FILES.reduce((s, f) => s + f[1], 0);
  const totalSorry = STATEMENT_FILES.reduce((s, f) => s + f[2], 0);

  const { epsilon, log2log2log2K } = claimedConstantLogs(n);
  // K = 2^(2^(2^t)) has about 2^(2^t)·log₁₀2 digits, i.e. 10^(2^t·log₁₀2 + log₁₀log₁₀2) digits.
  const log10Digits = 2 ** log2log2log2K * Math.LOG10E * Math.LN2 + Math.log10(Math.log10(2));
  const exp10 = Math.floor(Math.log10(log10Digits));
  const mant = log10Digits / 10 ** exp10;

  const top = RECORD_TRIPLES[0];
  const recordCheck = useMemo(() => {
    let excluded = 0;
    for (const r of RECORD_TRIPLES) if (claimedBoundExcludes(ln(r.c) / Math.LN2, ln(r.rad) / Math.LN2, n)) excluded++;
    return excluded;
  }, [n]);
  const slack = (1 + epsilon) * (ln(top.rad) / Math.LN2) - ln(top.c) / Math.LN2;

  return (
    <DemoFrame>
      <DemoControls className="border-b border-t-0">
        <OptionGroup aria-label="Release" options={RELEASES} value={release} onValueChange={setRelease} />
        <OptionGroup aria-label="Theme" options={THEMES} value={theme} onValueChange={setTheme} />
      </DemoControls>
      <div className="grid gap-4 p-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
        <div>
          <div className="mb-2 text-xs text-muted-foreground">
            {files.length} of {STATEMENT_FILES.length} statement files, bar length = lines of Lean in the statement
          </div>
          <ul className="max-h-[320px] space-y-1 overflow-y-auto pr-1">
            {files.map(([name, lines, sorry]) => (
              <li key={name}>
                <button
                  type="button"
                  onClick={() => setSelected(name)}
                  aria-pressed={selected === name}
                  className={`flex w-full items-center gap-2 rounded px-1.5 py-1 text-left text-xs ${selected === name ? 'bg-primary/15' : 'hover:bg-primary/5'}`}
                >
                  <span className="w-40 shrink-0 truncate font-mono sm:w-48" title={name}>
                    {name}
                  </span>
                  <span className="h-2 rounded" style={{ width: `${Math.max(2, (lines / maxLines) * 100)}%`, maxWidth: '40%', backgroundColor: INK.c }} />
                  <span className="ml-auto shrink-0 font-mono text-muted-foreground">{lines}</span>
                  <span className="shrink-0 rounded px-1 font-mono text-[10px] text-slate-950" style={{ backgroundColor: proved ? '#34d399' : INK.rad }}>
                    {proved ? 'proof checked' : `sorry ×${sorry}`}
                  </span>
                </button>
              </li>
            ))}
          </ul>
          <p className="mt-2 text-xs text-muted-foreground">
            Selected: <span className="font-mono text-foreground">{spaced(selected)}</span>.{' '}
            {proved ? (
              'A Lean proof of this statement has been released, and passed every independent check.'
            ) : (
              <>
                Each file ends <code className="rounded bg-muted px-1">theorem statement : Statement := sorry</code>, where sorry stands in for a missing proof.
              </>
            )}
          </p>
        </div>
        <div className="space-y-3">
          <div className="grid grid-cols-2 gap-3">
            <DemoStat value={STATEMENT_FILES.length} label="statements announced" />
            <DemoStat value={grouped(totalLines)} label="lines of statements and definitions" />
            <DemoStat
              value={`${proved ? STATEMENT_FILES.length : STATEMENT_FILES.length - totalSorry} of ${STATEMENT_FILES.length}`}
              label="statements with a checked proof"
              tone={proved ? 'emerald' : 'rose'}
            />
            <DemoStat value={proved ? '14.6 million' : '0'} label="lines of proof released" tone={proved ? 'emerald' : 'rose'} />
          </div>
          <div className="rounded-lg border p-3 text-sm">
            <div className="font-semibold text-foreground">The explicit abc in AbcInequalityRationals</div>
            <p className="mt-1 text-xs text-foreground/80">
              For every n ≥ 0 and every coprime a + b = c: c ≤ K · rad(abc)<sup>1 + 1/(n+1)</sup>, with K = 2<sup>2<sup>2<sup>12n + 90</sup></sup></sup>.
            </p>
            <LabeledSlider label="n" value={n} min={0} max={20} step={1} displayValue={`n = ${n}, ε = ${epsilon.toFixed(3)}`} onValueChange={(v) => setN(Math.round(v))} className="mt-2" />
            <div className="mt-2 grid grid-cols-2 gap-3">
              <DemoStat value={`2^${log2log2log2K}`} label="log₂ log₂ K" />
              <DemoStat value={`10^(${mant.toFixed(2)}×10^${exp10})`} label="digits in K, roughly" />
            </div>
          </div>
        </div>
      </div>
      <DemoControls>
        <DemoCallout tone="violet">
          {`This is an effective abc: a computer could in principle list every triple of quality above 1 + ε. But K is so large that the bound rules out ${recordCheck} of the 241 known good triples, and no triple that could ever be written down. ${slack >= 0 ? `For Reyssat’s triple rad(abc)^(1 + ε) is already larger than c, by ${slack.toFixed(1)} powers of 2, before K is even used.` : `For Reyssat’s triple rad(abc)^(1 + ε) falls short of c by ${(-slack).toFixed(1)} powers of 2, and K makes that up with an unimaginable margin.`} ${proved ? 'Lean accepts its proof; mathematicians have not yet refereed it.' : 'On 7 December this was a statement without a proof.'}`}
        </DemoCallout>
        <DemoNote>
          Read from the archive statements_only.tar.gz downloaded from alpo.ge on 8 December 2026: 41 files, 7,424 lines, one sorry each. The proofs
          were received on 12 December, and Andrew Sutherland’s checks of all 41 finished by 16 December: 448 checks, all passed. The proof line count adds up separate
          projects, and files used in several are counted each time. Whether the formal statements say what is intended is a question the checks do not settle.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
