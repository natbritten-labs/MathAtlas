'use client';

import React, { useMemo, useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { parseExpression, residueCounts, valuesUpTo } from '@/lib/number-theory/weave';
import { Board, Caption, Key, PixelSvg, Reading, Readings, TextField, clamp, list, plural } from '../shared/Kit';
import { INK, alpha } from '../shared/palette';

const PRESETS = [
  { value: 'x^2 + y^2', label: 'x² + y²', m: 4 }, { value: 'x^3 + y^3', label: 'x³ + y³', m: 9 }, { value: 'x^2 - 5y^2', label: 'x² − 5y²', m: 5 }, { value: 'x^2 + 7', label: 'x² + 7', m: 8 },
] as const;
const LIMIT = 119;
const REACH = 60;

/** Which numbers can a formula never equal? Look at its remainders. */
export function CongruenceClassExplorer() {
  const [typed, setTyped] = useState('x^2 + y^2');
  const [m, setM] = useState(4);
  const [picked, setPicked] = useState(25);
  const parsed = useMemo(() => parseExpression(typed), [typed]);
  const [kept, setKept] = useState(parsed);
  if (!('error' in parsed) && kept !== parsed) setKept(parsed);
  const f = 'error' in kept ? null : kept;
  const counts = useMemo(() => (f ? residueCounts(f, m) : []), [f, m]);
  const hits = useMemo(() => (f ? valuesUpTo(f, LIMIT, REACH) : new Map<number, [number, number]>()), [f]);
  const barred = counts.flatMap((c, r) => (c ? [] : [r]));
  const best = useMemo(() => {
    if (!f) return [];
    return Array.from({ length: 23 }, (_, i) => i + 2).map((k) => ({ k, share: residueCounts(f, k).filter((c) => !c).length / k })).sort((a, b) => b.share - a.share || a.k - b.k).slice(0, 3).filter((b) => b.share > 0);
  }, [f]);
  const state = (n: number) => (hits.has(n) ? 'hit' : counts[n % m] === 0 ? 'barred' : 'open');
  const s = state(picked);
  const cols = m > 12 ? m : m * Math.max(1, Math.round(15 / m));
  const show = (v: number) => (v < 0 ? `(−${-v})` : String(v));
  const at = hits.get(picked);
  const opened = Array.from({ length: LIMIT + 1 }, (_, n) => n).filter((n) => state(n) === 'open').length;
  return (
    <DemoFrame>
      <Board>
        <Caption>The numbers 0 to {LIMIT}, in rows of {cols}. Touch one.</Caption>
        <PixelSvg
          height={(w) => Math.ceil((LIMIT + 1) / cols) * clamp(w / cols, 0, 38)}
          label={`Numbers up to ${LIMIT} that ${typed} can and cannot equal, by remainder on division by ${m}`}
          className="select-none"
        >
          {(w) => {
            const z = clamp(w / cols, 0, 38);
            const x0 = (w - z * cols) / 2;
            return Array.from({ length: LIMIT + 1 }, (_, n) => {
              const [x, y] = [x0 + (n % cols) * z, Math.floor(n / cols) * z];
              const k = state(n);
              return (
                <g key={n} onClick={() => setPicked(n)} className="cursor-pointer">
                  <rect x={x + 1} y={y + 1} width={z - 2} height={z - 2} rx={4} fill={k === 'hit' ? INK.good : k === 'barred' ? alpha(INK.bad, 0.3) : INK.panel} stroke={n === picked ? INK.white : 'none'} strokeWidth={2} />
                  <text x={x + z / 2} y={y + z / 2 + 4} textAnchor="middle" fontSize={clamp(z * 0.42, 9, 14)} fontWeight={600} fontFamily="ui-monospace, monospace" fill={k === 'hit' ? INK.background : INK.text}>{n}</text>
                  {k === 'barred' && <line x1={x + 5} x2={x + z - 5} y1={y + z - 5} y2={y + 5} stroke={alpha(INK.bad, 0.7)} />}
                </g>
              );
            });
          }}
        </PixelSvg>
        <Key items={[[INK.good, 'found a solution'], [alpha(INK.bad, 0.6), 'ruled out by its remainder'], [INK.faint, 'neither']]} />
        <Readings>
          <Reading name={`Remainders mod ${m} that never occur`} colour={INK.bad}>{barred.length ? barred.slice(0, 8).join(', ') + (barred.length > 8 ? ' …' : '') : 'none'}</Reading>
          <Reading name="Numbers left undecided">{opened}</Reading>
          <Reading name="Clocks that rule out most">{best.length ? best.map((b) => b.k).join(', ') : 'none up to 24'}</Reading>
          <Reading name={`${picked} on this clock`}>{picked % m}</Reading>
        </Readings>
      </Board>
      <DemoControls>
        <div className="grid gap-3 sm:grid-cols-[14rem_1fr] sm:items-end">
          <TextField label="Formula in x and y" value={typed} maxLength={40} onChange={setTyped} error={'error' in parsed ? parsed.error : null} />
          <OptionGroup aria-label="Formulas to try" value={typed} options={PRESETS} onValueChange={(v) => { setTyped(v); setM(PRESETS.find((p) => p.value === v)!.m); }} />
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <LabeledSlider label="Hours on the clock" value={m} min={2} max={24} onValueChange={setM} />
          <LabeledSlider label="Number to look at" value={picked} min={0} max={LIMIT} onValueChange={setPicked} />
        </div>
        <DemoCallout tone={s === 'hit' ? 'emerald' : s === 'barred' ? 'rose' : undefined}>
          {s === 'hit' && at
            ? `${picked} works, with x = ${show(at[0])}${f?.usesY ? ` and y = ${show(at[1])}` : ''}.`
            : s === 'barred'
              ? `${picked} leaves ${picked % m} on division by ${m}, and the formula never does. That took ${plural(f?.usesY ? m * m : m, 'case')} to check, and it settles the question for all whole numbers x${f?.usesY ? ' and y' : ''}, however large.`
              : `The clock of ${m} does not rule out ${picked}, and the search with x${f?.usesY ? ' and y' : ''} from −${REACH} to ${REACH} found nothing. Try another clock.`}
        </DemoCallout>
        <DemoNote>{best.length ? `Of the clocks up to 24, ${list(best.map((b) => b.k))} rule${best.length === 1 ? 's' : ''} out the largest share here.` : 'No clock of up to 24 hours rules anything out here.'} Passing every clock does not promise a solution.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
