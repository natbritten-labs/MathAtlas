'use client';

import React, { useMemo, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, OptionGroup, ToggleButton } from '@/components/shared/DemoControls';
import { at, letters, read, show, type Formula } from '@/lib/logic/formula';
import { LAWS, LOB, modalDepth, trueAt, validOn, type ModalModel } from '@/lib/logic/kripke';
import { WorldGraph } from '../shared/WorldGraph';
import { Board, Caption, FormulaField, FormulaText, INK, Key, Panels, Presets, plural, useFormula } from '../shared/kit';

const MOST = 5;
const NAMES = ['1', '2', '3', '4', '5'];
const refuse = (f: Formula) => (letters(f).length > 3 ? 'at most three letters fit here' : modalDepth(f) > 5 ? 'at most five boxes and diamonds inside each other' : null);
const grid = (n: number, on: (i: number, j: number) => boolean) => Array.from({ length: n }, (_, i) => Array.from({ length: n }, (_x, j) => on(i, j)));
const FRAMES: Record<string, ModalModel> = {
  'a one-way street': { size: 3, sees: grid(3, (i, j) => j === i + 1), true: [new Set(), new Set(['p']), new Set()] },
  time: { size: 4, sees: grid(4, (i, j) => j > i), true: [new Set(), new Set(), new Set(['p']), new Set(['p'])] },
  knowledge: { size: 4, sees: grid(4, (i, j) => (i < 2) === (j < 2)), true: [new Set(['p']), new Set(['p']), new Set(['p']), new Set()] },
  'one lost world': { size: 3, sees: grid(3, (i, j) => i !== 2 && j !== 0), true: [new Set(['p']), new Set(['p']), new Set()] },
};
const READ = {
  must: ['must be so', 'can be so'],
  known: ['is known', 'is not ruled out'],
  always: ['will always be so', 'will be so at some time'],
  provable: ['is provable', 'is not refutable'],
} as const;

export function DrawnWorlds() {
  const [m, setM] = useState<ModalModel>(FRAMES['a one-way street']);
  const [pick, setPick] = useState<number | null>(0);
  const [mode, setMode] = useState<'arrows' | 'look'>('look');
  const [reading, setReading] = useState<keyof typeof READ>('must');
  const [tale, setTale] = useState<string | null>(null);
  const input = useFormula('□p → p', 'modal', refuse);
  const f = input.formula;
  const names = letters(f).length ? letters(f) : ['p'];
  const holds = Array.from({ length: m.size }, (_, i) => trueAt(f, m, i));
  const laws = useMemo(() => [...LAWS.map((l) => ({ ...l, ok: validOn(read(l.formula, 'modal'), m).valid, shaped: l.test(m) }))], [m]);
  const lob = useMemo(() => validOn(read(LOB, 'modal'), m).valid, [m]);
  const everywhere = useMemo(() => validOn(f, m), [f, m]);
  const change = (d: Partial<ModalModel>) => {
    setM({ ...m, ...d });
    setTale(null);
  };
  const press = (i: number) => {
    if (mode === 'arrows' && pick !== null) {
      change({ sees: m.sees.map((r, a) => r.map((x, b) => (a === pick && b === i ? !x : x))) });
      return;
    }
    setPick(i);
  };
  const here = pick !== null && pick < m.size ? pick : null;
  const resize = (n: number) => {
    setM({ size: n, sees: grid(n, (i, j) => m.sees[i]?.[j] ?? false), true: Array.from({ length: n }, (_, i) => m.true[i] ?? new Set<string>()) });
    setPick(here !== null && here < n ? here : 0);
    setTale(null);
  };
  const breakIt = () => {
    if (everywhere.valid) return setTale('valid');
    setM({ ...m, true: everywhere.true });
    setPick(everywhere.world);
    setTale('broken');
  };
  const pairs = m.sees.flatMap((r, i) => r.flatMap((x, j) => (x ? [[i, j] as const] : [])));
  const seen = here === null ? [] : m.sees[here].flatMap((x, j) => (x ? [j + 1] : []));
  return (
    <DemoFrame>
      <Board>
        <Caption>{mode === 'arrows' ? `Press a world to join it to world ${(here ?? 0) + 1}, or to cut the arrow. Press world ${(here ?? 0) + 1} itself for a loop.` : 'Press a world to stand in it. An arrow leads to each world that is possible from there.'}</Caption>
        <WorldGraph world={{ size: m.size, names: NAMES.slice(0, m.size), labels: m.true.map((s) => names.filter((p) => s.has(p)).join(' ')), arrows: [{ name: 'possible', pairs }], marks: holds }} onPress={press} picked={here} height={330} label="Possible worlds" />
        <p className="rounded-lg p-3 text-lg" style={{ background: INK.panel }}><FormulaText f={f} ink={(p) => (here !== null && trueAt(at(f, p), m, here) ? INK.yes : INK.no)} /></p>
        <Key items={[[INK.yes, '✓ the formula is true there'], [INK.no, '✕ false there (dashed)'], [INK.picked, 'where you stand, and the letters true in each world']]} />
        <Panels>
          <div className="text-sm">
            <p>{here === null ? 'Pick a world.' : seen.length ? <>From world {here + 1}, {plural(seen.length, 'world is', 'worlds are')} possible: {seen.join(', ')}.</> : <>From world {here + 1}, nothing is possible. So every □ is true here, even □⊥, and every ◇ is false.</>}</p>
            <p className="mt-2" style={{ color: INK.dim }}>□A: A holds in every world an arrow leads to. ◇A: it holds in at least one of them.</p>
          </div>
          <div className="flex flex-wrap items-start gap-2">
            {here !== null && names.map((p) => <ToggleButton key={p} pressed={m.true[here].has(p)} onPressedChange={() => change({ true: m.true.map((s, i) => { if (i !== here) return s; const t = new Set(s); if (!t.delete(p)) t.add(p); return t; }) })}>{p} in world {here + 1}</ToggleButton>)}
          </div>
        </Panels>
      </Board>
      <DemoControls>
        <div className="flex flex-wrap items-center gap-2">
          <OptionGroup aria-label="What a press does" value={mode} onValueChange={(v) => { setMode(v as 'arrows' | 'look'); if (here === null) setPick(0); }} options={[{ value: 'look', label: 'Move around' }, { value: 'arrows', label: 'Draw arrows from here' }]} />
          <ActionButton disabled={m.size >= MOST} onClick={() => resize(m.size + 1)}>Add a world</ActionButton>
          <ActionButton disabled={m.size <= 1} onClick={() => resize(m.size - 1)}>Remove world {m.size}</ActionButton>
        </div>
        <FormulaField label="A formula with □ and ◇" input={input} language="modal" />
        <Presets items={[['□p → p'], ['◇p'], ['□◇p → ◇□p'], ['□(p → q) → (□p → □q)'], [LOB]]} onPick={(t) => { input.setText(t); setTale(null); }} />
        <Presets label="Worlds" items={Object.keys(FRAMES).map((k) => [k] as const)} onPick={(k) => { setM(FRAMES[k]); setPick(0); setTale(null); }} />
        <div className="grid gap-2 sm:grid-cols-2">
          {laws.map((l) => (
            <button key={l.id} type="button" onClick={() => { input.setText(l.formula); setTale(null); }} className="flex min-h-11 items-center gap-3 rounded-lg border px-3 py-1.5 text-left text-sm hover:bg-accent">
              <span className={`w-5 text-lg font-bold ${l.ok ? 'text-sky-700 dark:text-sky-300' : 'text-orange-700 dark:text-orange-300'}`} aria-label={l.ok ? 'holds' : 'can fail'}>{l.ok ? '✓' : '✕'}</span>
              <span><span className="font-mono">{l.formula}</span><span className="block text-xs text-muted-foreground">{l.shape}: {l.shaped ? 'yes' : 'no'}</span></span>
            </button>
          ))}
          <button type="button" onClick={() => { input.setText(LOB); setTale(null); }} className="flex min-h-11 items-center gap-3 rounded-lg border px-3 py-1.5 text-left text-sm hover:bg-accent">
            <span className={`w-5 text-lg font-bold ${lob ? 'text-sky-700 dark:text-sky-300' : 'text-orange-700 dark:text-orange-300'}`} aria-label={lob ? 'holds' : 'can fail'}>{lob ? '✓' : '✕'}</span>
            <span><span className="font-mono">{LOB}</span><span className="block text-xs text-muted-foreground">two steps in one, and no way round: {lob ? 'yes' : 'no'}</span></span>
          </button>
        </div>
        <OptionGroup aria-label="Read the box as" value={reading} onValueChange={(v) => setReading(v as keyof typeof READ)} options={[{ value: 'must', label: 'must' }, { value: 'known', label: 'known' }, { value: 'always', label: 'always' }, { value: 'provable', label: 'provable' }]} />
        <ActionButton primary onClick={breakIt}>Try every way to break {show(f)} here</ActionButton>
        <DemoCallout tone={tale === 'broken' ? 'rose' : tale === 'valid' ? 'emerald' : undefined}>
          {tale === 'broken' ? <>With these arrows the formula is not a law. Look at world {(here ?? 0) + 1}: the letters now sit so that it fails there.</> : tale === 'valid' ? <>With these arrows it is a law. However you spread the letters over the worlds, it is true in every one.</> : <>Read □p as “p {READ[reading][0]}” and ◇p as “p {READ[reading][1]}”. {reading === 'must' ? 'Is what must be so, so? Only if every world counts itself as possible.' : reading === 'known' ? 'What is known is true, so each world should have a loop.' : reading === 'always' ? 'What will always be so will always be so later on too: that needs arrows that can be joined up.' : 'Now □p → p is no longer a law, and the last formula in the list is. That is the logic of proofs about proofs.'}</>}
        </DemoCallout>
        <DemoNote>Each law is tested here by trying every way to spread the letters. The shape next to it is tested separately. The two always agree.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
