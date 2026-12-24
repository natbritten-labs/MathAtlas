'use client';

import React, { useMemo, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider, OptionGroup, ToggleButton } from '@/components/shared/DemoControls';
import { minutes, settle, type Road } from '@/lib/game-theory/roads';
import { Bars, Board, Caption, Key, Panels, PixelSvg, percent, plain, signed } from '../shared/Kit';
import { INK } from '../shared/palette';

const TOWNS = ['Home', 'North', 'South', 'Work'];
const NAMES = ['Home to North', 'North to Work', 'Home to South', 'South to Work', 'the shortcut'];
const FIRST: Road[] = [
  { from: 0, to: 1, fixed: 0, slope: 40 },
  { from: 1, to: 3, fixed: 45, slope: 0 },
  { from: 0, to: 2, fixed: 45, slope: 0 },
  { from: 2, to: 3, fixed: 0, slope: 40 },
  { from: 1, to: 2, fixed: 0, slope: 0 },
];

/** Four towns and five roads the reader can change, with traffic settling where nobody can save time. */
export function BuildARoad() {
  const [roads, setRoads] = useState(FIRST);
  const [open, setOpen] = useState(true);
  const [aim, setAim] = useState<'selfish' | 'best'>('selfish');
  const [road, setRoad] = useState(4);
  const used = useMemo(() => (open ? roads : roads.slice(0, 4)), [roads, open]);
  const { flow, selfish, best, closed } = useMemo(() => ({
    flow: settle(used, 3, aim)!,
    selfish: settle(used, 3, 'selfish')!,
    best: settle(used, 3, 'best')!,
    closed: settle(roads.slice(0, 4), 3, 'selfish')!,
  }), [used, roads, aim]);
  const change = (part: Partial<Road>) => setRoads(roads.map((r, i) => (i === road ? { ...r, ...part } : r)));
  const harm = selfish.average - closed.average;
  const routeName = (r: number[]) => ['Home', ...r.map((k) => TOWNS[used[k].to])].join(' → ');

  return (
    <DemoFrame>
      <Board>
        <PixelSvg height={270} label={`Average trip ${plain(flow.average, 1)} minutes.`}>
          {(w, h) => {
            const at = [[34, h / 2], [w / 2, 42], [w / 2, h - 42], [w - 34, h / 2]];
            return (
              <>
                {used.map((r, k) => {
                  const [p, q] = [at[r.from], at[r.to]];
                  const share = flow.load[k];
                  const mid = [p[0] + (q[0] - p[0]) * 0.5, p[1] + (q[1] - p[1]) * 0.5];
                  // Labels sit outside the diamond, and beside the shortcut.
                  const up = k === 0 || k === 1 ? -1 : 1;
                  const place = k === 4 ? [mid[0] + 18, mid[1] - 4] : [mid[0] + (k % 2 === 0 ? -8 : 8), mid[1] + up * (Math.abs(q[0] - p[0]) > 200 ? 28 : 14) + (up > 0 ? 8 : -8)];
                  const anchor = k === 4 ? 'start' : k % 2 === 0 ? 'end' : 'start';
                  const formula = `${r.fixed || !r.slope ? plain(r.fixed) : ''}${r.slope ? `${r.fixed ? ' + ' : ''}${plain(r.slope)} × share` : ''}`;
                  return (
                    <g key={k}>
                      <line x1={p[0]} y1={p[1]} x2={q[0]} y2={q[1]} stroke={k === road ? INK.solved : INK.axis} strokeWidth={2} />
                      {share > 1e-6 && <line x1={p[0]} y1={p[1]} x2={q[0]} y2={q[1]} stroke={k === 4 ? INK.bad : INK.you} strokeWidth={3 + 13 * share} opacity={0.6} strokeLinecap="round" />}
                      <text x={place[0]} y={place[1]} textAnchor={anchor} fontSize={12} fontWeight={700} fill={INK.text}>{plain(minutes(r, share), 1)} min</text>
                      <text x={place[0]} y={place[1] + 14} textAnchor={anchor} fontSize={11} fill={INK.dim}>{formula}</text>
                    </g>
                  );
                })}
                {at.map(([x, y], i) => <g key={i}><circle cx={x} cy={y} r={9} fill={INK.background} stroke={INK.text} strokeWidth={2} /><text x={x} y={i === 1 ? y - 16 : y + 25} textAnchor="middle" fontSize={12} fill={INK.text}>{TOWNS[i]}</text></g>)}
              </>
            );
          }}
        </PixelSvg>
        <Panels>
          <div className="space-y-1"><Caption>Share of drivers on each route</Caption><Bars rows={flow.routes.map((r, i) => ({ name: routeName(r), value: flow.share[i], colour: r.includes(4) ? INK.bad : INK.you, text: percent(flow.share[i]) }))} format={percent} /></div>
          <div className="space-y-1"><Caption>How long each route takes now</Caption>{flow.routes.map((r, i) => <div key={i} className="flex justify-between rounded px-2 py-1 text-xs" style={{ background: INK.panel }}><span>{routeName(r)}</span><span className="font-mono">{plain(flow.times[i], 1)} min</span></div>)}</div>
        </Panels>
        <Key items={[[INK.you, 'traffic: thicker means more'], [INK.bad, 'traffic on the shortcut'], [INK.solved, 'the road you are changing']]} />
      </Board>
      <DemoControls>
        <div className="flex flex-wrap gap-3">
          <ToggleButton pressed={open} onPressedChange={setOpen}>Shortcut open</ToggleButton>
          <OptionGroup aria-label="Who decides" value={aim} onValueChange={setAim} options={[{ value: 'selfish', label: 'Drivers choose' }, { value: 'best', label: 'A planner chooses' }]} />
        </div>
        <OptionGroup aria-label="Road to change" value={road} onValueChange={setRoad} options={NAMES.map((n, i) => ({ value: i, label: n }))} />
        <div className="grid gap-4 sm:grid-cols-2">
          <LabeledSlider label={`Minutes on ${NAMES[road]} when empty`} aria-label="Minutes when empty" value={roads[road].fixed} min={0} max={80} onValueChange={(fixed) => change({ fixed })} />
          <LabeledSlider label="Extra minutes if everybody uses it" value={roads[road].slope} min={0} max={80} onValueChange={(slope) => change({ slope })} />
        </div>
        <ActionButton onClick={() => { setRoads(FIRST); setOpen(true); setAim('selfish'); }}>Back to the first map</ActionButton>
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={`${plain(flow.average, 1)} min`} label="average trip now" tone="amber" />
          <DemoStat value={`${signed(harm, 1)} min`} label="what opening the shortcut does when drivers choose" tone={harm > 0.05 ? 'rose' : 'emerald'} />
          <DemoStat value={best.average > 0 ? plain(selfish.average / best.average) : '1'} label="price of anarchy: drivers’ choice ÷ planner’s" />
        </div>
        <DemoCallout tone={harm > 0.05 ? 'rose' : harm < -0.05 ? 'emerald' : undefined}>
          {harm > 0.05
            ? `Opening the shortcut makes everybody’s trip ${plain(harm, 1)} minutes longer. No driver is foolish: for each of them the shortcut is the quicker choice given what the rest do. Close it and nobody can be tempted.`
            : harm < -0.05
              ? `Here the shortcut does what roads are supposed to do and saves ${plain(-harm, 1)} minutes.`
              : 'With these roads the shortcut makes no difference to the average trip when drivers choose.'}{' '}
          {aim !== 'best' ? '' : selfish.average - best.average > 0.05 ? 'The planner’s picture is the lowest possible average. Some drivers in it could save time by switching, so it would not last without a toll or a rule.' : 'Here the planner can do no better than the drivers do by themselves.'}
        </DemoCallout>
        <DemoNote>Dietrich Braess described the paradox in 1968. Drivers are treated as a smooth flow, and the page moves traffic between routes until none in use is slower than another. With travel times that are straight lines like these, the price of anarchy can never exceed 4/3 on any network (Roughgarden and Tardos, 2002).</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
