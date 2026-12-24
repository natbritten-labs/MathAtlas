'use client';

import React, { useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { additions, orders, shapley } from '@/lib/game-theory/coalitions';
import { Board, Caption, plain, signed } from '../shared/Kit';
import { INK, TRIO } from '../shared/palette';
import { LETTERS, TRIOS, groupName, type TrioName } from '../shared/worth';

/** The Shapley value as an average over every order in which three people could turn up. */
export function OrdersOfArrival() {
  const [name, setName] = useState<TrioName>('band');
  const [worth, setWorth] = useState<readonly number[]>(TRIOS.band.worth);
  const [row, setRow] = useState(0);
  const all = orders(3).sort((a, b) => a.join('').localeCompare(b.join('')));
  const shares = shapley(worth);
  const order = all[row];
  const adds = additions(worth, order);
  const before = order.map((_, k) => worth[order.slice(0, k).reduce((s, p) => s | (1 << p), 0)]);

  return (
    <DemoFrame>
      <Board>
        <Caption>{TRIOS[name].story} {LETTERS.map((l, i) => `${l}: ${TRIOS[name].who[i]}`).join('; ')}.</Caption>
        <table className="w-full table-fixed text-center text-sm">
          <thead><tr className="text-xs" style={{ color: INK.dim }}><th scope="col" className="w-[34%] pb-1 text-left font-normal">order of arrival</th>{LETTERS.map((l, i) => <th key={l} scope="col" className="pb-1 font-semibold" style={{ color: TRIO[i] }}>{l} adds</th>)}</tr></thead>
          <tbody>
            {all.map((o, k) => {
              const a = additions(worth, o);
              return (
                <tr key={k} style={{ background: k === row ? 'rgba(253, 224, 71, 0.18)' : k % 2 ? INK.panel : 'transparent' }}>
                  <th scope="row" className="p-0 text-left font-normal"><button type="button" aria-pressed={k === row} className="min-h-9 w-full rounded px-2 text-left focus-visible:outline-2 focus-visible:outline-yellow-300" onClick={() => setRow(k)}>{o.map((p, i) => <span key={p}>{i > 0 && <span style={{ color: INK.dim }}>, </span>}<span className="font-semibold" style={{ color: TRIO[p] }}>{LETTERS[p]}</span></span>)}</button></th>
                  {a.map((v, i) => <td key={i} className="font-mono tabular-nums">{plain(v)}</td>)}
                </tr>
              );
            })}
            <tr style={{ borderTop: `2px solid ${INK.solved}` }}><th scope="row" className="px-2 py-1.5 text-left text-xs font-semibold" style={{ color: INK.solved }}>average</th>{shares.map((v, i) => <td key={i} className="font-mono font-bold tabular-nums" style={{ color: INK.solved }}>{plain(v, 1)}</td>)}</tr>
          </tbody>
        </table>
      </Board>
      <DemoControls>
        <OptionGroup aria-label="Situation" value={name} onValueChange={(n) => { setName(n); setWorth(TRIOS[n].worth); }} options={(Object.keys(TRIOS) as TrioName[]).map((k) => ({ value: k, label: TRIOS[k].name }))} />
        <div className="grid gap-3 sm:grid-cols-2">
          {[1, 2, 4, 3, 5, 6, 7].map((s) => <LabeledSlider key={s} label={`Worth of ${s === 7 ? 'all three' : `${groupName(s)}${s === 1 || s === 2 || s === 4 ? ' alone' : ''}`}`} value={worth[s]} min={0} max={150} step={5} onValueChange={(v) => setWorth(worth.map((u, k) => (k === s ? v : u)))} />)}
        </div>
        <div className="grid grid-cols-3 gap-3">
          {LETTERS.map((l, i) => <DemoStat key={l} value={plain(shares[i], 1)} label={`Shapley value of ${l}`} />)}
        </div>
        <DemoCallout tone="amber">
          In the marked order {LETTERS[order[0]]} comes first and brings {plain(adds[order[0]])}. {LETTERS[order[1]]} joins and the worth goes from {plain(before[1])} to {plain(before[2])}, a change of {signed(adds[order[1]])}. {LETTERS[order[2]]} completes the group and changes it by {signed(adds[order[2]])}. No order deserves more weight than another, so average all six. The averages always add up to {plain(worth[7])}.
        </DemoCallout>
        <DemoNote>Lloyd Shapley proved in 1953 that this is the only division that hands out everything, treats people who add the same alike, gives nothing to someone who never adds anything, and adds up correctly when two such situations are combined.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
