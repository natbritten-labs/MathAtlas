'use client';

import React, { useMemo, useState } from 'react';
import { trawl } from '@/lib/schanuel/coincidences';
import { Board, Caption, DemoCallout, DemoControls, DemoFrame, DemoNote, Key, OptionGroup, Plot, pretty, small, Stat, whole, withMath } from '../shared/Kit';
import { INK } from '../shared/palette';

const superscript = (v: number) => `10${[...String(Math.abs(Math.round(v)))].map((d) => '⁰¹²³⁴⁵⁶⁷⁸⁹'[+d]).reduce((s, d) => s + d, v < 0 ? '⁻' : '')}`;

/** Near misses made from e, π, 2 and 3, against what luck would give. */
export function HuntACoincidence() {
  const [leaves, setLeaves] = useState(3);
  const [pick, setPick] = useState(0);
  const t = useMemo(() => trawl(leaves), [leaves]);
  const list = t.closest;
  const c = list[Math.min(pick, list.length - 1)];
  const luck = (k: number) => k / (2 * t.count);
  const points = list.map((x, k) => [Math.log10(k + 1), Math.log10(x.gap)] as const);
  const low = Math.floor(Math.min(...points.map((p) => p[1]), Math.log10(luck(1))));
  const right = Math.log10(Math.max(2, list.length));
  const ratio = c.gap / luck(Math.min(pick, list.length - 1) + 1);
  return (
    <DemoFrame>
      <Board>
        <Plot
          height={280}
          label={`The ${list.length} closest calls among ${t.count} values, against the closeness that luck predicts`}
          x={[0, right]}
          y={[low, 0]}
          xLabel="place in the ranking"
          yLabel="distance to a whole number"
          xTicks={[0, Math.log10(2), Math.log10(5), 1, Math.log10(20), Math.log10(40)].filter((v) => v <= right + 1e-9)}
          yTicks={Array.from({ length: 1 - low }, (_, k) => low + k)}
          formatX={(v) => String(Math.round(10 ** v))}
          formatY={superscript}
        >
          {(s) => (
            <g>
              <line x1={s.x(0)} y1={s.y(Math.log10(luck(1)))} x2={s.x(right)} y2={s.y(Math.log10(luck(list.length)))} stroke={INK.slate} strokeWidth={2} strokeDasharray="6 5" />
              {points.map(([a, b], k) => <circle key={k} cx={s.x(a)} cy={s.y(b)} r={k === pick ? 7 : 4} fill={k === pick ? INK.path : INK.free} />)}
            </g>
          )}
        </Plot>
        <Key items={[[INK.free, 'the closest calls'], [INK.slate, 'what luck predicts']]} />
        <Caption>The closest calls, best first. Press one.</Caption>
        <div className="grid gap-1 sm:grid-cols-2">
          {list.slice(0, 10).map((x, k) => (
            <button key={x.source} type="button" aria-pressed={k === pick} onClick={() => setPick(k)} className="flex min-h-9 items-center justify-between gap-3 rounded px-2 text-left text-sm" style={{ background: k === pick ? 'rgba(253,224,71,0.16)' : INK.panel }}>
              <span>{withMath(pretty(x.source))}</span>
              <span className="font-mono tabular-nums" style={{ color: INK.free }}>{x.value.toFixed(6)}</span>
            </button>
          ))}
        </div>
      </Board>
      <DemoControls>
        <OptionGroup aria-label="Symbols allowed" value={leaves} onValueChange={(n) => { setLeaves(n); setPick(0); }} options={[2, 3, 4].map((n) => ({ value: n, label: `${n} symbols` }))} />
        <div className="grid grid-cols-2 gap-3">
          <Stat value={whole(t.count)} label="different values tried" />
          <Stat value={small(c.gap)} label="how far this one misses" />
        </div>
        <DemoCallout>
          {withMath(pretty(c.source))} = {c.value.toFixed(8)}…, which misses {whole(Math.round(c.value))} by {withMath(small(c.gap))}. With {whole(t.count)} values thrown down at random you would expect number {pick + 1} on the list to miss by about {withMath(small(luck(pick + 1)))}. {ratio < 0.2 ? 'This one comes much closer than that.' : ratio > 5 ? 'So this is worse than luck.' : 'So this is about as close as luck would bring it.'}
        </DemoCallout>
        <DemoNote>The values use {leaves} symbols chosen from e, π, 2 and 3, with +, −, ×, ÷ and powers. {t.trivial ? `Left out: ${t.trivial === 1 ? 'one value that is' : `${t.trivial} values that are`} whole because the letters cancel, like e ÷ e.` : ''}</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
