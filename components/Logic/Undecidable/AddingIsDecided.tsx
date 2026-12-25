'use client';

import React, { useMemo, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider } from '@/components/shared/DemoControls';
import { freeVars, not, show, size, type Formula } from '@/lib/logic/formula';
import { NotLinear, TooManyStates, accepts, machineFor, witness, type Decision, type Machine } from '@/lib/logic/presburger';
import { WorldGraph, type Drawn } from '../shared/WorldGraph';
import { Board, Caption, FormulaField, INK, Key, Panels, PixelSvg, Presets, plural, useFormula } from '../shared/kit';

const build = (f: Formula): { ok: true; d: Decision } | { ok: false; why: string } => {
  try {
    return { ok: true, d: machineFor(f) };
  } catch (e) {
    if (e instanceof NotLinear) return { ok: false, why: e.message };
    if (e instanceof TooManyStates) return { ok: false, why: 'the machine for this grew beyond 4,000 states, which is the limit of the page' };
    throw e;
  }
};
const refuse = (f: Formula): string | null => {
  if (size(f) > 60) return 'that is longer than fits here';
  if (freeVars(f).size > 2) return 'at most two letters may be left free';
  const b = build(f);
  return b.ok ? null : b.why;
};
const bits = (n: number) => (n ? [...n.toString(2)].reverse().map(Number) : []);
/** The states passed through, and the letters read, ones first. */
function trace(m: Machine, values: readonly number[]): { states: number[]; letters: number[] } {
  const bs = values.map(bits);
  const len = Math.max(0, ...bs.map((b) => b.length));
  const states = [0];
  const letters: number[] = [];
  for (let i = 0; i < len; i++) {
    const a = bs.reduce((s, b, j) => s + ((b[i] ?? 0) << j), 0);
    letters.push(a);
    states.push(m.next[states[i] * (1 << m.tracks.length) + a]);
  }
  return { states, letters };
}

export function AddingIsDecided() {
  const input = useFormula('∃y∃z x = 3·y + 5·z', 'first-order', refuse);
  const made = useMemo(() => build(input.formula), [input.formula]);
  const d = (made as { d: Decision }).d;
  const m = d.machine;
  const free = useMemo(() => [...freeVars(input.formula)].sort(), [input.formula]);
  const [value, setValue] = useState<Record<string, number>>({ x: 7, y: 5 });
  const last = free.length === 1 ? 63 : 31;
  const at = free.map((v) => Math.min(last, value[v] ?? 6));
  const run = useMemo(() => trace(m, m.tracks.map((t) => Math.min(last, value[t] ?? 6))), [m, value, last]);
  const yes = accepts(m, Object.fromEntries(free.map((v, i) => [v, at[i]])));
  const first = useMemo(() => witness(m), [m]);
  const missing = useMemo(() => witness(machineFor(not(input.formula)).machine), [input.formula]);
  const S = m.accept.length;
  const w = 1 << m.tracks.length;
  const pick = (v: string, n: number) => setValue({ ...value, [v]: Math.max(0, Math.min(63, n)) });
  const shown = (x: Record<string, number> | null) => x !== null && free.every((v) => (x[v] ?? 0) <= last);
  const go = (x: Record<string, number> | null) => x && setValue({ ...value, ...Object.fromEntries(free.map((v) => [v, x[v] ?? 0])) });
  const graph: Drawn | null = S > 9 || !m.tracks.length ? null : {
    size: S,
    names: Array.from({ length: S }, (_, i) => String(i)),
    labels: Array.from({ length: S }, () => ''),
    marks: Array.from({ length: S }, (_, i) => m.accept[i] === 1),
    arrows: m.tracks.length === 1 ? [0, 1].map((b) => ({ name: String(b), pairs: Array.from({ length: S }, (_, i) => [i, m.next[i * w + b]] as const) })) : [{ name: 'any', pairs: Array.from({ length: S }, (_, i) => [...new Set(Array.from({ length: w }, (_x, a) => m.next[i * w + a]))].map((j) => [i, j] as const)).flat() }],
  };
  return (
    <DemoFrame>
      <Board>
        {free.length === 0 ? (
          <div className="flex min-h-40 flex-col items-center justify-center gap-2 rounded-lg text-center" style={{ background: INK.panel }}>
            <p className="font-mono">{show(input.formula)}</p>
            <p className="text-4xl font-bold" style={{ color: yes ? INK.yes : INK.no }}>{yes ? 'true' : 'false'}</p>
            <p className="text-sm" style={{ color: INK.dim }}>settled for all whole numbers at once</p>
          </div>
        ) : free.length === 1 ? (
          <div>
            <Caption>Numbers from 0 to 63. The filled ones make the formula true. Press one.</Caption>
            <PixelSvg height={(wd) => (wd < 560 ? 8 : 4) * (wd / (wd < 560 ? 8 : 16)) * 0.8 + 6} label={`Solutions among 0 to 63 for ${free[0]}`}>
              {(wd) => {
                const cols = wd < 560 ? 8 : 16;
                const s = wd / cols;
                return Array.from({ length: 64 }, (_, n) => {
                  const on = accepts(m, { [free[0]]: n });
                  return (
                    <g key={n} role="button" tabIndex={0} aria-label={`${n}: ${on ? 'true' : 'false'}`} className="cursor-pointer focus:outline-none focus-visible:[outline:2px_solid_#fde047]" onClick={() => pick(free[0], n)} onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); pick(free[0], n); } }}>
                      <rect x={(n % cols) * s + 2} y={Math.floor(n / cols) * s * 0.8 + 2} width={s - 4} height={s * 0.8 - 4} rx={5} fill={on ? INK.yes : '#1b2436'} stroke={n === at[0] ? INK.picked : 'transparent'} strokeWidth={3} />
                      <text x={(n % cols) * s + s / 2} y={Math.floor(n / cols) * s * 0.8 + s * 0.4 + 5} textAnchor="middle" fontSize={14} fontWeight={700} fill={on ? INK.background : INK.dim}>{n}</text>
                    </g>
                  );
                });
              }}
            </PixelSvg>
          </div>
        ) : (
          <div>
            <Caption>{free[1]} ↑, and {free[0]} runs along the bottom. Filled squares make the formula true. Press one.</Caption>
            <PixelSvg height={(wd) => Math.min(wd, 460)} label={`Solutions for ${free[0]} and ${free[1]} from 0 to 31`}>
              {(wd, h) => {
                const N = 32;
                const s = Math.min((wd - 28) / N, (h - 24) / N);
                const x0 = (wd - s * N - 28) / 2 + 28;
                const cells: string[] = [];
                for (let x = 0; x < N; x++) for (let y = 0; y < N; y++) if (accepts(m, { [free[0]]: x, [free[1]]: y })) cells.push(`M${x0 + x * s + 0.5},${(N - 1 - y) * s + 0.5}h${s - 1}v${s - 1}h${1 - s}z`);
                const hit = (e: React.MouseEvent<SVGRectElement>) => {
                  const b = e.currentTarget.getBoundingClientRect();
                  const x = Math.floor(((e.clientX - b.left) / (b.width || 1)) * N);
                  const y = N - 1 - Math.floor(((e.clientY - b.top) / (b.height || 1)) * N);
                  setValue({ ...value, [free[0]]: Math.max(0, Math.min(31, x)) || 0, [free[1]]: Math.max(0, Math.min(31, y)) || 0 });
                };
                return (
                  <>
                    <rect x={x0} y={0} width={s * N} height={s * N} fill="#1b2436" />
                    <path d={cells.join('')} fill={INK.yes} />
                    <rect x={x0 + Math.min(31, at[0]) * s} y={(31 - Math.min(31, at[1])) * s} width={s} height={s} fill="none" stroke={INK.picked} strokeWidth={3} />
                    {[0, 10, 20, 30].map((t) => <React.Fragment key={t}><text x={x0 + (t + 0.5) * s} y={s * N + 16} textAnchor="middle" fontSize={12} fill={INK.dim}>{t}</text><text x={x0 - 6} y={(N - t - 0.5) * s + 4} textAnchor="end" fontSize={12} fill={INK.dim}>{t}</text></React.Fragment>)}
                    <rect x={x0} y={0} width={s * N} height={s * N} fill="transparent" onClick={hit} className="cursor-pointer" />
                  </>
                );
              }}
            </PixelSvg>
          </div>
        )}
        {free.length > 0 && (
          <Panels>
            <div>
              <Caption>The machine that knows the answer. It reads the number in binary, last digit first, and starts in state 0. A tick marks the states that say yes.</Caption>
              {graph ? <WorldGraph world={graph} picked={run.states[run.states.length - 1]} height={270} label="The machine" /> : <p className="mt-2 rounded-lg p-3 text-sm" style={{ background: INK.panel }}>{m.tracks.length ? `It has ${S} states, too many to draw here.` : 'It has one state and nothing to read.'}</p>}
              {graph && m.tracks.length === 1 && <Key items={[[INK.yes, 'solid arrow: reads 0'], [INK.pink, 'dashed arrow: reads 1']]} />}
            </div>
            <div className="space-y-2 text-sm">
              <Caption>Reading {free.map((v, i) => `${v} = ${at[i]}`).join(', ')}</Caption>
              <ol className="flex flex-wrap items-center gap-1.5 font-mono">
                <li className="rounded px-2 py-1" style={{ background: INK.panel }}>state 0</li>
                {run.letters.map((a, i) => <li key={i} className="flex items-center gap-1.5"><span style={{ color: INK.picked }}>{m.tracks.map((_, j) => (a >> j) & 1).join('/')} →</span><span className="rounded px-2 py-1" style={{ background: INK.panel }}>{run.states[i + 1]}</span></li>)}
              </ol>
              <p>It stops in state {run.states[run.states.length - 1]}, which says <strong style={{ color: yes ? INK.yes : INK.no }}>{yes ? 'yes' : 'no'}</strong>.</p>
            </div>
          </Panels>
        )}
      </Board>
      <DemoControls>
        <FormulaField label="A claim about whole numbers from 0 up, with + only" input={input} language="first-order" signs={['∀', '∃', '¬', '∧', '∨', '→', '(', ')', '=', '<', '≤', '·', '+']} />
        <Presets items={[['∃y∃z x = 3·y + 5·z', 'coins of 3 and 5'], ['∃w∀x (w < x → ∃y∃z x = 3·y + 5·z)', 'all large sums can be paid'], ['∃z (x + y = 3·z)', 'sums in the table of 3'], ['x + y < 20 ∧ x < 2·y'], ['∀x∃y (x = y + y ∨ x = y + y + 1)', 'even or odd'], ['∃x∀y y ≤ x', 'a largest number'], ['x · y = 12']]} onPick={input.setText} />
        {free.length > 0 && <div className="grid gap-4 sm:grid-cols-2">{free.map((v, i) => <LabeledSlider key={v} label={`${v} =`} value={at[i]} min={0} max={last} step={1} onValueChange={(n) => pick(v, n)} displayValue={String(at[i])} />)}</div>}
        {free.length > 0 && <div className="flex flex-wrap gap-2"><ActionButton disabled={!shown(first)} onClick={() => go(first)}>Show where it is true</ActionButton><ActionButton disabled={!shown(missing)} onClick={() => go(missing)}>Show where it is false</ActionButton></div>}
        <div className="grid grid-cols-2 gap-4">
          <DemoStat value={S} label={S === 1 ? 'state in the machine' : 'states in the machine'} />
          <DemoStat value={Math.max(...d.stages.map((s) => s.states))} label="states in the largest machine on the way" />
        </div>
        <DemoCallout tone={input.error?.startsWith('two unknowns') ? 'rose' : free.length ? undefined : yes ? 'emerald' : 'rose'}>
          {input.error?.startsWith('two unknowns') ? <>Here is the border. Multiply two unknowns, and no machine of this kind exists. In fact no program can then settle every sentence.</> : free.length ? <>{first === null ? 'Nothing makes it true, among all whole numbers.' : missing === null ? 'Every whole number makes it true.' : `At ${free.map((v, i) => `${v} = ${at[i]}`).join(' and ')} it is ${yes ? 'true' : 'false'}.`} The page did not try numbers one by one. It built a machine with {plural(S, 'state')} that is right about all of them.</> : <>The sentence speaks about infinitely many numbers, and yet the page is certain. It built a machine for each part, and looked at whether the last one says yes.</>}
        </DemoCallout>
        <DemoNote>“And”, “or” and “not” combine machines. “There is” lets a machine guess digits. J. Richard Büchi introduced this method in 1960. Numbers in the formula may go up to 200.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
