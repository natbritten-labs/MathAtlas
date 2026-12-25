'use client';

import React, { useMemo, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { formulasUpTo, proofDepths, tableOf, type RuleBook } from '@/lib/logic/catalog';
import { show } from '@/lib/logic/formula';
import { Board, Caption, INK, Key, PixelSvg, plural } from '../shared/kit';

const SIZE = 6;
const TRUE = 15;
/** Columns from never true to always true, by how many rows are true. */
const ORDER = Array.from({ length: 16 }, (_, i) => i).sort((a, b) => count(a) - count(b) || a - b);
function count(t: number): number {
  return [0, 1, 2, 3].filter((i) => (t >> i) & 1).length;
}

export function CompletenessExplorerDemo() {
  const all = useMemo(() => formulasUpTo(SIZE).map((f) => ({ f, t: tableOf(f), text: show(f) })), []);
  const [book, setBook] = useState<RuleBook>('usual');
  const [deep, setDeep] = useState(2);
  const [pick, setPick] = useState<number | null>(null);
  const depths = useMemo(() => proofDepths(all.map((x) => x.f), book), [all, book]);
  const most = Math.max(...depths.filter(Number.isFinite));
  const columns = useMemo(() => ORDER.map((t) => all.flatMap((x, i) => (x.t === t ? [i] : []))), [all]);
  const lit = (i: number) => depths[i] <= deep;
  const theorems = all.flatMap((x, i) => (lit(i) ? [i] : []));
  const truths = columns[15].length;
  const wrong = theorems.filter((i) => all[i].t !== TRUE).length;
  const missing = columns[15].filter((i) => !lit(i)).length;
  const never = columns[15].filter((i) => !Number.isFinite(depths[i])).length;
  const step = (list: readonly number[]) => setPick(list.length ? list[(list.indexOf(pick ?? -1) + 1) % list.length] : null);
  const at = pick === null ? null : all[pick];
  const sick = columns.slice(0, 15).flat().filter(lit);
  return (
    <DemoFrame>
      <Board>
        <Caption>Every formula in <em>p</em> and <em>q</em> with at most {SIZE} signs, {all.length.toLocaleString('en-US')} in all. Those with the same truth table share a column. Press a dot.</Caption>
        <PixelSvg height={(w) => (w < 560 ? 420 : 380)} label={`${theorems.length} formulas proved, ${truths} always true, ${wrong} proved though not always true`}>
          {(w, h) => {
            const cw = w / 16;
            const per = Math.max(3, Math.floor((cw - 3) / 7.5));
            const rows = Math.ceil(Math.max(...columns.map((c) => c.length)) / per);
            const s = Math.min((cw - 3) / per, (h - 78) / rows);
            const r = Math.max(1.6, s * 0.4);
            const X = (c: number, k: number) => c * cw + cw / 2 + ((k % per) - (per - 1) / 2) * s;
            const Y = (k: number) => h - 72 - (Math.floor(k / per) + 0.5) * s;
            const hit = (e: React.MouseEvent<SVGRectElement>) => {
              const box = e.currentTarget.ownerSVGElement!.getBoundingClientRect();
              const x = ((e.clientX - box.left) / (box.width || 1)) * w;
              const y = ((e.clientY - box.top) / (box.height || 1)) * h;
              const c = Math.max(0, Math.min(15, Math.floor(x / cw)));
              let best = -1;
              let near = Infinity;
              columns[c].forEach((_, k) => {
                const d = Math.hypot(X(c, k) - x, Y(k) - y);
                if (d < near) [near, best] = [d, k];
              });
              if (best >= 0) setPick(columns[c][best]);
            };
            return (
              <>
                <rect x={15 * cw + 1} y={0} width={cw - 2} height={h - 70} fill="rgba(76,201,240,0.13)" rx={4} />
                {columns.map((col, c) => (
                  <g key={c}>
                    {col.map((i, k) => {
                      const on = lit(i);
                      const [x, y] = [X(c, k), Y(k)];
                      return on && c < 15 ? <path key={i} d={`M${x - r},${y - r}l${2 * r},${2 * r}m0,${-2 * r}l${-2 * r},${2 * r}`} stroke={INK.bad} strokeWidth={2} /> : <circle key={i} cx={x} cy={y} r={on ? r * 1.1 : r * 0.72} fill={on ? INK.good : INK.slate} opacity={on ? 1 : 0.4} />;
                    })}
                    {[3, 2, 1, 0].map((b, j) => <text key={b} x={(c + 0.5) * cw} y={h - 53 + j * 14} textAnchor="middle" fontSize={12} fontWeight={700} fontFamily="ui-monospace, monospace" fill={(ORDER[c] >> b) & 1 ? INK.yes : INK.no}>{(ORDER[c] >> b) & 1 ? 'T' : 'F'}</text>)}
                  </g>
                ))}
                {pick !== null && at && (() => {
                  const c = ORDER.indexOf(at.t);
                  const k = columns[c].indexOf(pick);
                  return <circle cx={X(c, k)} cy={Y(k)} r={r + 5} fill="none" stroke={INK.picked} strokeWidth={3} />;
                })()}
                <rect width={w} height={h} fill="transparent" onClick={hit} className="cursor-pointer" />
              </>
            );
          }}
        </PixelSvg>
        <Key items={[[INK.good, '● proved'], ...(wrong ? [[INK.bad, '✕ proved, though not always true'] as const] : []), [INK.slate, 'not proved so far'], [INK.yes, 'shaded: the always true column']]} />
        <p className="min-h-12 rounded-lg p-3 text-sm" style={{ background: INK.panel }}>
          {at ? <><span className="font-mono text-base">{at.text}</span> {at.t === TRUE ? 'is always true' : at.t === 0 ? 'is never true' : 'is sometimes false'}. {Number.isFinite(depths[pick!]) ? `Its shortest proof is ${depths[pick!]} deep.` : book === 'usual' ? 'No proof of it exists.' : 'These rules never prove it.'}</> : 'No formula picked.'}
        </p>
      </Board>
      <DemoControls>
        <LabeledSlider label="Allow truth trees up to this deep" value={deep} min={0} max={5} step={1} onValueChange={setDeep} displayValue={plural(deep, 'step')} />
        <OptionGroup aria-label="Rules" value={book} onValueChange={(b) => setBook(b as RuleBook)} options={[{ value: 'usual', label: 'The usual rules' }, { value: 'missing', label: 'One rule missing' }, { value: 'wrong', label: 'One rule wrong' }]} />
        <div className="flex flex-wrap gap-2">
          <ActionButton disabled={!theorems.length} onClick={() => step(theorems)}>Next proved formula</ActionButton>
          <ActionButton disabled={!missing} onClick={() => step(columns[15].filter((i) => !lit(i)))}>Next truth without a proof</ActionButton>
          {sick.length > 0 && <ActionButton onClick={() => step(sick)}>Next false theorem</ActionButton>}
        </div>
        <div className="grid grid-cols-3 gap-4">
          <DemoStat value={truths} label="always true" />
          <DemoStat value={theorems.length - wrong} label="of these, proved" />
          <DemoStat value={wrong} label="proved, but not always true" />
        </div>
        <DemoCallout tone={wrong ? 'rose' : !missing ? 'emerald' : undefined}>
          {book === 'wrong' ? (wrong ? <>With the wrong rule, “or” is taken apart as if it were “and”. Now {plural(wrong, 'formula that can be false gets', 'formulas that can be false get')} a proof. These rules are not sound, and a proof no longer means anything.</> : <>One rule is wrong: “or” is taken apart as if it were “and”. At this depth, no damage shows yet.</>) : book === 'missing' ? <>Without a rule for “not (A or B)”, nothing false is proved. But {never} of the {truths} truths stay dark at any depth. These rules are sound and not complete.</> : missing ? <>{deep === 0 ? 'With no steps at all, nothing can be proved.' : `${truths - missing} of ${truths} truths have a proof this deep.`} Only the shaded column ever lights up. Allow deeper trees.</> : <>The whole shaded column is lit, and nothing else is. For these formulas, provable and always true are the same. No proof here needs to be more than {most} deep.</>}
        </DemoCallout>
        <DemoNote>The rows of each truth table are listed from top to bottom: both true, only <em>p</em>, only <em>q</em>, neither. Depths are exact, found by trying every order of the rules.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
