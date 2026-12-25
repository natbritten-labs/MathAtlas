'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, ToggleButton } from '@/components/shared/DemoControls';
import { freeVars, read, show, signature, size, type Formula } from '@/lib/logic/formula';
import { truth, type World } from '@/lib/logic/model';
import { useJob } from '../shared/useJob';
import { Board, Caption, FormulaField, INK, Key, Panels, PixelSvg, Presets, plural, useFormula } from '../shared/kit';
import { WorldGraph } from '../shared/WorldGraph';

const AXIOMS = [
  { id: 'loops', name: 'every loop', text: '∀x R(x, x)' },
  { id: 'none', name: 'no loop', text: '∀x ¬R(x, x)' },
  { id: 'back', name: 'both ways', text: '∀x∀y (R(x, y) → R(y, x))' },
  { id: 'steps', name: 'two steps make one', text: '∀x∀y∀z (R(x, y) ∧ R(y, z) → R(x, z))' },
  { id: 'out', name: 'a way out', text: '∀x∃y R(x, y)' },
  { id: 'linked', name: 'all linked', text: '∀x∀y (x = y ∨ R(x, y) ∨ R(y, x))' },
] as const;
const FORMULAS = Object.fromEntries(AXIOMS.map((a) => [a.id, read(a.text)])) as Record<string, Formula>;
const WORLDS: World[] = Array.from({ length: 512 }, (_, m) => ({ size: 3, holds: (_p, [x, y]) => ((m >> (3 * x + y)) & 1) === 1 }));
const refuse = (f: Formula): string | null => {
  const s = signature([f]);
  if ('error' in s) return s.error;
  if (freeVars(f).size) return `${[...freeVars(f)][0]} is loose: bind it with ∀ or ∃`;
  if (s.functions.size) return 'names and functions have no meaning in these pictures';
  if ([...s.predicates].some(([p, n]) => p !== '=' && (p !== 'R' || n !== 2))) return 'use only R(x, y) and x = y';
  return size(f) > 60 ? 'that is longer than fits here' : null;
};

export function ModelsTheoriesDemo() {
  const [on, setOn] = useState<ReadonlySet<string>>(new Set(['back', 'steps']));
  const claim = useFormula('∀x R(x, x)', 'first-order', refuse);
  const [pick, setPick] = useState(0);
  const job = useJob('prove');
  const axioms = AXIOMS.filter((a) => on.has(a.id));
  const kept = useMemo(() => WORLDS.map((w) => [...on].every((id) => truth(FORMULAS[id], w))), [on]);
  const good = useMemo(() => WORLDS.map((w) => truth(claim.formula, w)), [claim.formula]);
  const models = kept.flatMap((k, i) => (k ? [i] : []));
  const against = models.filter((i) => !good[i]);
  const key = `${axioms.map((a) => a.id)}|${show(claim.formula)}`;
  const { start } = job;
  // Ask the prover only when no picture is a counterexample.
  const worth = against.length === 0;
  useEffect(() => {
    if (!worth) return;
    const t = setTimeout(() => start(key, { hyps: AXIOMS.filter((a) => on.has(a.id)).map((a) => [a.id, FORMULAS[a.id]] as const), goal: claim.formula, classical: true }), 250);
    return () => clearTimeout(t);
  }, [key, worth, on, claim.formula, start]);
  const proof = worth && job.state?.key === key ? job.state : null;
  const press = (id: string) => {
    const s = new Set(on);
    if (!s.delete(id)) s.add(id);
    setOn(s);
  };
  const walk = (list: readonly number[]) => setPick(list.find((i) => i > pick) ?? list[0] ?? pick);
  const chosen = WORLDS[pick];
  const pairs = [0, 1, 2].flatMap((x) => [0, 1, 2].flatMap((y) => (chosen.holds('R', [x, y]) ? [[x, y] as const] : [])));
  return (
    <DemoFrame>
      <Board>
        <Caption>All 512 ways to draw arrows among three things. Each picture is a grid: row to column. The axioms you switch on put out every picture that breaks them.</Caption>
        <PixelSvg height={(w) => (w / (w < 560 ? 16 : 32)) * (w < 560 ? 32 : 16)} label={`${models.length} of 512 pictures satisfy the axioms, and the claim fails in ${against.length} of them`}>
          {(w, h) => {
            const cols = w < 560 ? 16 : 32;
            const s = w / cols;
            const p = Math.max(2, Math.floor((s - 4) / 3));
            const path = (list: readonly number[]) => list.map((i) => {
              const [x0, y0] = [(i % cols) * s + (s - 3 * p) / 2, Math.floor(i / cols) * s + (s - 3 * p) / 2];
              return [0, 1, 2, 3, 4, 5, 6, 7, 8].filter((b) => (i >> b) & 1).map((b) => `M${x0 + (b % 3) * p},${y0 + Math.floor(b / 3) * p}h${p - 0.6}v${p - 0.6}h${0.6 - p}z`).join('');
            }).join('');
            const plate = (list: readonly number[]) => list.map((i) => `M${(i % cols) * s + 1},${Math.floor(i / cols) * s + 1}h${s - 2}v${s - 2}h${2 - s}z`).join('');
            const fine = models.filter((i) => good[i]);
            const out = WORLDS.flatMap((_, i) => (kept[i] ? [] : [i]));
            const choose = (e: React.MouseEvent<SVGSVGElement | SVGRectElement>) => {
              const box = e.currentTarget.getBoundingClientRect();
              const c = Math.floor(((e.clientX - box.left) / (box.width || 1)) * cols);
              const r = Math.floor(((e.clientY - box.top) / (box.height || 1)) * (512 / cols));
              setPick(Math.max(0, Math.min(511, r * cols + c)) || 0);
            };
            const keys = (e: React.KeyboardEvent) => {
              const d = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -cols, ArrowDown: cols }[e.key];
              if (!d) return;
              e.preventDefault();
              setPick(Math.max(0, Math.min(511, pick + d)));
            };
            return (
              <>
                <path d={path(out)} fill={INK.slate} opacity={0.2} />
                <path d={plate(fine)} fill="#0d3547" />
                <path d={plate(against)} fill="#4a2f14" stroke={INK.no} strokeWidth={1} />
                <path d={path(fine)} fill={INK.yes} />
                <path d={path(against)} fill={INK.no} />
                <rect x={(pick % cols) * s} y={Math.floor(pick / cols) * s} width={s} height={s} fill="none" stroke={INK.picked} strokeWidth={2.5} rx={2} />
                <rect width={w} height={h} fill="transparent" role="button" tabIndex={0} aria-label={`Picture ${pick + 1} of 512, ${kept[pick] ? 'allowed by the axioms' : 'ruled out'}. Arrow keys move.`} data-keyboard-scope onClick={choose} onKeyDown={keys} className="cursor-pointer focus-visible:outline-2 focus-visible:outline-yellow-300" />
              </>
            );
          }}
        </PixelSvg>
        <Key items={[[INK.yes, 'axioms and claim true'], [INK.no, 'outlined: axioms true, claim false'], [INK.slate, 'ruled out by an axiom']]} />
        <Panels>
          <WorldGraph world={{ size: 3, names: ['1', '2', '3'], labels: ['', '', ''], arrows: [{ name: 'R', pairs }] }} height={220} label="The picked picture" />
          <div className="space-y-2 self-center text-sm">
            <p>{kept[pick] ? 'This picture obeys your axioms.' : <>This picture breaks {plural([...on].filter((id) => !truth(FORMULAS[id], chosen)).length, 'axiom')}: {AXIOMS.filter((a) => on.has(a.id) && !truth(FORMULAS[a.id], chosen)).map((a) => a.name).join(', ')}.</>}</p>
            <p>The claim is <strong style={{ color: good[pick] ? INK.yes : INK.no }}>{good[pick] ? 'true' : 'false'}</strong> in it.</p>
            <div className="flex flex-wrap gap-2">
              <ActionButton disabled={!models.length} onClick={() => walk(models)}>Next allowed picture</ActionButton>
              <ActionButton disabled={!against.length} onClick={() => walk(against)}>Next counterexample</ActionButton>
            </div>
          </div>
        </Panels>
      </Board>
      <DemoControls>
        <div className="flex flex-wrap gap-2">
          {AXIOMS.map((a) => <ToggleButton key={a.id} pressed={on.has(a.id)} onPressedChange={() => press(a.id)} title={a.text}>{a.name}</ToggleButton>)}
        </div>
        <p className="font-mono text-xs text-muted-foreground">{axioms.length ? axioms.map((a) => a.text).join(',  ') : 'no axioms'}</p>
        <FormulaField label="A claim about R. Does it follow?" input={claim} language="first-order" />
        <Presets items={[['∀x R(x, x)'], ['∀x (∃y R(x, y) → R(x, x))'], ['∀x∀y (R(x, y) → ¬R(y, x))'], ['∃x∀y (x = y ∨ R(x, y))']]} onPick={claim.setText} />
        <div className="grid grid-cols-2 gap-4">
          <DemoStat value={models.length} label="pictures left by the axioms" />
          <DemoStat value={against.length} label="of them make the claim false" />
        </div>
        <DemoCallout tone={against.length ? 'rose' : proof?.value?.status === 'proved' ? 'emerald' : undefined}>
          {!models.length ? <>These axioms allow no picture of three things. {proof?.value?.status === 'proved' ? 'The prover found that the claim follows, as anything does from a contradiction.' : 'They may still allow a larger or a smaller world.'}</> : against.length ? <>The claim does not follow. {plural(against.length, 'picture obeys', 'pictures obey')} the axioms and {against.length === 1 ? 'breaks' : 'break'} the claim. So no proof exists, and nobody needs to look for one.</> : proof?.value?.status === 'proved' ? <>True in every picture that is left, and the prover has found a proof. So the claim holds in all worlds that obey the axioms, of any size, and not just in these with three things.</> : proof && proof.status !== 'running' ? <>True in every picture that is left, but the prover found no proof within its budget. It may be true only for three things. These pictures cannot tell.</> : <>True in every picture that is left. The prover is looking for a proof …</>}
        </DemoCallout>
        <DemoNote>A failing picture is a certificate that no proof exists. A proof is a certificate that no failing picture exists. Completeness says that one of the two is always there, although the world may have to be larger than three things.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
