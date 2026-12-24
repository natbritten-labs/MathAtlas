'use client';

import React, { useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { core3, objections, shapley } from '@/lib/game-theory/coalitions';
import { Board, DragSvg, Key, Panels, TriangleFrame, list, makeTriangle, plain } from '../shared/Kit';
import { INK, TRIO } from '../shared/palette';
import { LETTERS, TRIOS, groupName, type TrioName } from '../shared/worth';

/** Divisions of what three people make together, and the ones that no group would walk away from. */
export function CanAnyoneObject() {
  const [name, setName] = useState<TrioName>('band');
  const [worth, setWorth] = useState<readonly number[]>(TRIOS.band.worth);
  const [mix, setMix] = useState([0.6, 0.25, 0.15]);
  const all = worth[7];
  const shares = mix.map((v) => v * all);
  // Whole-number rounding of a drag should not raise an objection by a hair.
  const against = objections(worth, shares).filter((o) => o.gain > 0.05).sort((a, b) => b.gain - a.gain);
  const core = core3(worth);
  const fair = shapley(worth);
  const inCore = core.length > 0 && objections(worth, fair).length === 0;
  const drawable = fair.every((v) => v >= -1e-9);
  const put = (p: number[]) => {
    const r = p.map((v) => Math.round(v * 100) / 100);
    setMix([r[0], r[1], Math.max(0, 1 - r[0] - r[1])]);
  };

  return (
    <DemoFrame>
      <Board>
        <Panels>
          <DragSvg height={(w) => Math.min(320, w * 0.95)} label={`Division: ${shares.map((v, i) => `${LETTERS[i]} ${plain(v, 1)}`).join(', ')}.`} onDrag={(px, py, w, h) => put(makeTriangle(w, h).read(px, py))} onNudge={(r, u) => {
            const t = Math.min(1, Math.max(0, mix[0] + 0.01 * u));
            const c = Math.min(1 - t, Math.max(0, mix[2] + 0.01 * r - 0.005 * u));
            put([t, 1 - t - c, c]);
          }}>
            {(w, h) => {
              const t = makeTriangle(w, h);
              const at = t.point(mix);
              const spots = core.map((c) => t.point(c.map((v) => v / all)));
              const centre = t.point(fair.map((v) => v / all));
              return (
                <>
                  <TriangleFrame t={t} names={LETTERS.map((l) => `all to ${l}`)} colours={TRIO} />
                  {spots.length > 2 && <path d={`M${spots.join('L')}Z`} fill={INK.good} fillOpacity={0.35} stroke={INK.good} strokeWidth={2} />}
                  {spots.length === 2 && <path d={`M${spots.join('L')}`} stroke={INK.good} strokeWidth={5} />}
                  {spots.length === 1 && <circle cx={spots[0][0]} cy={spots[0][1]} r={7} fill={INK.good} />}
                  {drawable && <circle cx={centre[0]} cy={centre[1]} r={6} fill={INK.solved} />}
                  <circle cx={at[0]} cy={at[1]} r={10} fill="none" stroke={against.length ? INK.bad : INK.text} strokeWidth={3.5} />
                </>
              );
            }}
          </DragSvg>
          <div className="space-y-2 text-xs">
            {[1, 2, 4, 3, 5, 6].map((s) => {
              const have = shares.reduce((t, v, p) => t + ((s >> p) & 1 ? v : 0), 0);
              const upset = against.some((o) => o.group === s);
              return <div key={s} className="flex justify-between gap-2 rounded px-2 py-1" style={{ background: upset ? 'rgba(251, 113, 133, 0.22)' : INK.panel }}><span>{groupName(s)}</span><span>gets {plain(have, 1)}, could make {plain(worth[s])}{upset ? ': walks out' : ''}</span></div>;
            })}
          </div>
        </Panels>
        <Key items={[[INK.good, core.length ? 'the core: nobody can object' : 'the core is empty here'], [INK.solved, 'Shapley value'], [against.length ? INK.bad : INK.text, 'ring: your division']]} />
      </Board>
      <DemoControls>
        <OptionGroup aria-label="Situation" value={name} onValueChange={(n) => { setName(n); setWorth(TRIOS[n].worth); }} options={(Object.keys(TRIOS) as TrioName[]).map((k) => ({ value: k, label: TRIOS[k].name }))} />
        <LabeledSlider label="What any pair could make, all three raised or lowered together" aria-label="Shift the worth of every pair" value={worth[6]} min={0} max={100} step={5} onValueChange={(v) => setWorth(worth.map((u, k) => ([3, 5, 6].includes(k) ? Math.min(150, Math.max(0, TRIOS[name].worth[k] + v - TRIOS[name].worth[6])) : u)))} />
        <div className="flex flex-wrap gap-2">
          <ActionButton onClick={() => put(fair.map((v) => v / all))} disabled={!drawable}>Go to the Shapley value</ActionButton>
          <ActionButton disabled={core.length === 0} onClick={() => setMix([0, 1, 2].map((k) => core.reduce((s, c) => s + c[k], 0) / core.length / all))}>Go to the middle of the core</ActionButton>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <DemoStat value={shares.map((v) => plain(v, 0)).join(' / ')} label="A / B / C" />
          <DemoStat value={against.length} label="groups would do better alone" tone={against.length ? 'rose' : 'emerald'} />
        </div>
        <DemoCallout tone={against.length ? 'rose' : 'emerald'}>
          {against.length ? `${groupName(against[0].group)} would gain ${plain(against[0].gain, 1)} by leaving. ` : 'No person and no pair can do better alone. This division is in the core. '}
          {core.length === 0
            ? 'Wherever you put the ring, some group can object. The core is empty, so every agreement here can be undone by a better offer to two of the three.'
            : core.length === 1
              ? `Only one division survives every objection: ${LETTERS.map((l, i) => `${l} gets ${plain(core[0][i], 1)}`).join(', ')}.`
              : ''}{' '}
          {core.length > 0 && !inCore ? 'The Shapley value lies outside the core: a fair average need not be stable.' : core.length > 1 ? 'Here the Shapley value lies inside the core.' : ''}
        </DemoCallout>
        <DemoNote>{list(LETTERS.map((l, i) => `${l} ${name === 'gloves' ? '' : 'is the '}${TRIOS[name].who[i]}`))}. The core is a test of stability and says nothing about fairness; the Shapley value is the reverse.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
