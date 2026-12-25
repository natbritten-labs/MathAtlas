'use client';

import React, { useMemo, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider } from '@/components/shared/DemoControls';
import { ALPHABET, Q, checkProofCode, codeOfSymbol, decodeSymbols, encodeProof, proveSum } from '@/lib/logic/godel';
import { show } from '@/lib/logic/formula';
import { Board, Caption, INK, plural } from '../shared/kit';

const BREAK = '99';
const chop = (digits: string): string[] => {
  const out = [''];
  for (let i = 0; i < digits.length; i += 2) {
    const pair = digits.slice(i, i + 2);
    if (pair === BREAK) out.push('');
    else out[out.length - 1] += pair;
  }
  return out;
};

export function ProofNumber() {
  const [a, setA] = useState(1);
  const [b, setB] = useState(1);
  const good = useMemo(() => String(encodeProof(proveSum(a, b))), [a, b]);
  const [changed, setChanged] = useState<string | null>(null);
  const digits = changed ?? good;
  const [pick, setPick] = useState<{ line: number; at: number } | null>(null);
  const [open, setOpen] = useState(false);
  const verdict = useMemo(() => checkProofCode(digits), [digits]);
  const rows = useMemo(() => chop(digits), [digits]);
  const start = (i: number) => rows.slice(0, i).reduce((s, r) => s + r.length + 2, 0);
  const firstBad = verdict.lines.findIndex((l) => !l.ok);
  const reset = (f: () => void) => {
    f();
    setChanged(null);
    setPick(null);
  };
  const put = (pair: string) => {
    if (!pick) return;
    const at = start(pick.line) + pick.at;
    setChanged(digits.slice(0, at) + pair + digits.slice(at + 2));
  };
  const strike = (i: number) => {
    const next = rows.filter((_, j) => j !== i).join(BREAK);
    setChanged(next);
    setPick(null);
  };
  return (
    <DemoFrame>
      <Board>
        <Caption>One number, cut into lines at every 99. Below the digits is what they say. Press a pair of digits to change it.</Caption>
        <ol className="max-h-[30rem] space-y-1.5 overflow-y-auto pr-1" tabIndex={0} aria-label="The proof, line by line">
          {rows.map((r, i) => {
            const v = verdict.lines[i];
            const syms = decodeSymbols(r || '0');
            return (
              <li key={i} className="rounded-lg px-2 py-1.5" style={{ background: v.ok ? INK.panel : 'rgba(251,113,133,0.16)', borderLeft: `4px solid ${v.ok ? INK.good : INK.bad}` }}>
                <div className="flex flex-wrap gap-y-1">
                  {(r.match(/.{1,2}/g) ?? []).map((pair, k) => {
                    const mine = pick?.line === i && pick.at === 2 * k;
                    return (
                      <button key={k} type="button" aria-pressed={mine} aria-label={`Line ${i + 1}, digits ${pair}, ${syms[k] ?? 'no sign'}`} onClick={() => setPick(mine ? null : { line: i, at: 2 * k })} className="flex min-w-[1.4rem] flex-col items-center rounded hover:bg-white/15" style={{ background: mine ? 'rgba(253,224,71,0.3)' : undefined }}>
                        <span className="font-mono text-[11px] leading-4" style={{ color: syms[k] === null ? INK.bad : INK.yes }}>{pair}</span>
                        <span className="font-mono text-base leading-5">{syms[k] ?? '?'}</span>
                      </button>
                    );
                  })}
                </div>
                <p className="mt-1 text-xs" style={{ color: v.ok ? INK.dim : INK.bad }}>{i + 1}. {v.ok ? `✓ ${v.why}` : `✕ ${v.why}`}</p>
              </li>
            );
          })}
        </ol>
        {pick && (
          <div className="space-y-2 rounded-lg p-3" style={{ background: INK.panel }}>
            <Caption>Put another sign there</Caption>
            <div className="flex flex-wrap gap-1">
              {ALPHABET.slice(0, 31).map((s) => <button key={s} type="button" onClick={() => put(String(codeOfSymbol(s)))} className="min-h-9 min-w-9 rounded border border-white/25 font-mono hover:bg-white/10" aria-label={`Put ${s}`}>{s}</button>)}
              <button type="button" onClick={() => strike(pick.line)} disabled={rows.length < 2} className="min-h-9 rounded border border-white/25 px-2 text-sm hover:bg-white/10 disabled:opacity-40">Strike out line {pick.line + 1}</button>
            </div>
          </div>
        )}
      </Board>
      <DemoControls>
        <div className="grid gap-4 sm:grid-cols-2">
          <LabeledSlider label="First number" value={a} min={0} max={4} step={1} onValueChange={(v) => reset(() => setA(v))} displayValue={String(a)} />
          <LabeledSlider label="Second number" value={b} min={0} max={4} step={1} onValueChange={(v) => reset(() => setB(v))} displayValue={String(b)} />
        </div>
        <div className="flex flex-wrap gap-2">
          <ActionButton onClick={() => { const at = start(rows.length - 1) + rows[rows.length - 1].length - 6; setChanged(digits.slice(0, at) + '11' + digits.slice(at + 2)); setPick(null); }}>Spoil the last line</ActionButton>
          <ActionButton disabled={!changed} onClick={() => reset(() => {})}>Put it right again</ActionButton>
          <ActionButton aria-expanded={open} onClick={() => setOpen(!open)}>{open ? 'Hide' : 'Show'} the axioms</ActionButton>
        </div>
        {open && <ul className="grid gap-1 rounded-lg border p-3 text-sm sm:grid-cols-2">{Q.map((x) => <li key={x.name}><span className="mr-2 text-xs text-muted-foreground">{x.name}</span><span className="font-mono">{show(x.f)}</span></li>)}</ul>}
        <div className="grid grid-cols-3 gap-4">
          <DemoStat value={digits.length.toLocaleString('en-US')} label="digits in the number" />
          <DemoStat value={rows.length} label="lines" />
          <DemoStat value={verdict.ok ? 'yes' : 'no'} label="is it a proof?" />
        </div>
        <DemoCallout tone={verdict.ok ? 'emerald' : 'rose'}>
          {verdict.ok && verdict.proves ? <>This number is a proof of <span className="font-mono">{show(verdict.proves)}</span>{changed ? ', the statement on its last line' : `, that is, ${a} + ${b} = ${a + b}`}. Nobody had to understand anything to see that. It was a calculation on digits.</> : <>This number is not a proof. The first fault is in {`line ${firstBad + 1}`}{verdict.lines.filter((l) => !l.ok).length > 1 ? `, and ${plural(verdict.lines.filter((l) => !l.ok).length - 1, 'later line fails', 'later lines fail')} too` : ''}. Every whole number is either a proof or not, and the check always ends.</>}
        </DemoCallout>
        <DemoNote>S(x) is the number after x, so S(S(0)) is 2. A line must be an axiom of Q, a case of a “for all”, a law of equality, or follow from two lines above it. This checker knows only the logic that such sums need.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
