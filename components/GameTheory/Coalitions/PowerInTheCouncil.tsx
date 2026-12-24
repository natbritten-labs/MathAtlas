'use client';

import React, { useDeferredValue, useMemo, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { votingPower } from '@/lib/game-theory/coalitions';
import { COUNCIL } from '@/lib/game-theory/data/council';
import { Axes, Board, Caption, Key, PixelSvg, linear, percent } from '../shared/Kit';
import { INK } from '../shared/palette';

const N = COUNCIL.length;
type Measure = 'shapley' | 'swing';

/** Voting power in the Council of the European Union, counted over all 134 million ways to vote. */
export function PowerInTheCouncil() {
  const [year, setYear] = useState<1 | 2>(1);
  const [members, setMembers] = useState(15);
  const [people, setPeople] = useState(65);
  const [measure, setMeasure] = useState<Measure>('shapley');
  const [who, setWho] = useState(0);
  const rule = useDeferredValue(useMemo(() => ({ year, members, people }), [year, members, people]));
  const { share, power } = useMemo(() => {
    const weights = COUNCIL.map((c) => c[rule.year]);
    const total = weights.reduce((s, w) => s + w, 0);
    // 24 in favour is enough whatever their size, because blocking takes at least four members.
    return { share: weights.map((w) => w / total), power: votingPower({ weights, members: rule.members, weight: (rule.people / 100) * total, enough: Math.max(rule.members, N - 3) }) };
  }, [rule]);
  const swings = power.swing.reduce((s, v) => s + v, 0);
  const of = (i: number) => (measure === 'shapley' ? power.shapley[i] : power.swing[i] / swings);
  const [name] = COUNCIL[who];
  const real = members === 15 && people === 65;

  return (
    <DemoFrame>
      <Board>
        <PixelSvg height={(w) => Math.min(340, w * 0.95)} label={`Power against population for ${N} countries. ${name}: ${percent(share[who])} of the people, ${percent(of(who))} of the power.`}>
          {(w, h) => {
            const box = { left: 40, right: w - 14, top: 26, bottom: h - 34 };
            const x = linear(0, 0.2, box.left, box.right);
            const y = linear(0, 0.2, box.bottom, box.top);
            const named = [0, 1, 2, 3, 4, 5, N - 1];
            return (
              <>
                <Axes box={box} x={x} y={y} xTicks={[0, 0.05, 0.1, 0.15, 0.2]} yTicks={[0, 0.05, 0.1, 0.15, 0.2]} xLabel="share of the population" yLabel="share of the voting power" formatX={(v) => `${Math.round(v * 100)}%`} formatY={(v) => `${Math.round(v * 100)}%`} />
                <line x1={x(0)} y1={y(0)} x2={x(0.2)} y2={y(0.2)} stroke={INK.dim} strokeDasharray="4 5" />
                {share.map((s, i) => <circle key={i} cx={x(s)} cy={y(Math.min(0.2, of(i)))} r={i === who ? 8 : 4.5} fill={i === who ? INK.solved : of(i) > s ? INK.good : INK.other} onClick={() => setWho(i)} style={{ cursor: 'pointer' }} />)}
                {named.map((i) => {
                  if (i === who) return null;
                  const px = x(share[i]);
                  const py = y(Math.min(0.2, of(i)));
                  // The smallest countries crowd the diagonal, so Malta's name goes above them and Romania's on the open side.
                  if (i === N - 1) return <text key={i} x={px} y={py - 22} fontSize={11} fill={INK.dim}>{COUNCIL[i][0]}</text>;
                  if (i === 5) return <text key={i} x={px - 4} y={py - 10} textAnchor="end" fontSize={11} fill={INK.dim}>{COUNCIL[i][0]}</text>;
                  return <text key={i} x={px} y={py + (of(i) > share[i] ? -9 : 17)} textAnchor="middle" fontSize={11} fill={INK.dim}>{COUNCIL[i][0]}</text>;
                })}
                <text x={x(share[who]) + (who > 5 ? 11 : 0)} y={y(Math.min(0.2, of(who))) + (who > 5 ? -9 : -12)} textAnchor={who > 5 ? 'start' : share[who] > 0.15 ? 'end' : 'middle'} fontSize={13} fontWeight={700} fill={INK.solved}>{name}</text>
              </>
            );
          }}
        </PixelSvg>
        <Key items={[[INK.good, 'more power than population'], [INK.other, 'less power than population'], [INK.dim, 'dashed: equal shares']]} />
        <label className="block text-xs" style={{ color: INK.dim }}>
          Country
          <select aria-label="Country" value={who} onChange={(e) => setWho(Number(e.target.value))} className="ml-2 rounded px-2 py-1.5 text-base sm:text-sm" style={{ background: INK.panel, color: INK.text, border: `1px solid ${INK.faint}` }}>{COUNCIL.map((c, i) => <option key={c[0]} value={i}>{c[0]}</option>)}</select>
        </label>
        <Caption>A proposal passes with {members} of {N} countries that hold {people}% of the people, or with at least {Math.max(members, N - 3)} countries whatever their size.</Caption>
      </Board>
      <DemoControls>
        <div className="flex flex-wrap gap-3">
          <OptionGroup aria-label="Population figures" value={year} onValueChange={setYear} options={[{ value: 1, label: 'Figures for 2026' }, { value: 2, label: 'Figures for 2027' }]} />
          <OptionGroup aria-label="Measure" value={measure} onValueChange={setMeasure} options={[{ value: 'shapley', label: 'Shapley–Shubik' }, { value: 'swing', label: 'Penrose–Banzhaf' }]} />
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <LabeledSlider label="Countries needed" value={members} min={1} max={N} onValueChange={setMembers} />
          <LabeledSlider label="Share of the population needed" value={people} displayValue={`${people}%`} min={0} max={100} onValueChange={setPeople} />
        </div>
        <ActionButton disabled={real} onClick={() => { setMembers(15); setPeople(65); }}>Back to the real rule</ActionButton>
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={percent(share[who])} label={`of the people live in ${name}`} />
          <DemoStat value={percent(of(who))} label="of the power on this measure" tone="amber" />
          <DemoStat value={percent(power.passing)} label="of all possible votes would pass" />
        </div>
        <DemoCallout tone="amber">
          {of(who) > share[who] * 1.02 ? `${name} has more say than its population alone would suggest.` : of(who) < share[who] * 0.98 ? `${name} has less say than its share of the population.` : `${name} has about as much say as its share of the population.`}{' '}
          {members === N ? 'When every country must agree, each has the same power, whatever its size.' : people === 0 ? 'With no population test, only the number of countries counts and all have the same power.' : `If everybody else tossed a coin, ${name} would decide the result ${percent(power.swing[who])} of the time.`}{' '}
          {measure === 'swing' ? 'The two measures disagree, sometimes by a lot, because they average over different things.' : ''}
        </DemoCallout>
        <DemoNote>Power means being the vote that turns a failure into a success. Both measures treat every combination of countries as equally plausible, so they describe the rule and not real politics, where countries bargain and mostly agree. Populations: Council Decisions (EU, Euratom) 2025/2427 for 2026 and 2026/2607 for 2027. © European Union.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
