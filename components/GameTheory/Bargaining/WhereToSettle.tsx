'use client';

import React, { useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider } from '@/components/shared/DemoControls';
import { equalGains, frontier, nashDeal, possible, proportionalDeal, type Deals } from '@/lib/game-theory/bargaining';
import { Board, DragSvg, Key, linear, pathThrough, plain } from '../shared/Kit';
import { INK } from '../shared/palette';

/** Nash's solution on a frontier the reader bends, with a fallback point the reader drags. */
export function WhereToSettle() {
  const [bend, setBend] = useState(16);
  const [units, setUnits] = useState(10);
  // The fallback is held in the first units, so that a change of units moves nothing real.
  const [stay, setStay] = useState<[number, number]>([1, 3]);
  const d: Deals = { a: 10, b: units, bend: bend / 10 };
  const real: [number, number] = [stay[0], (stay[1] * units) / 10];
  const ok = possible(d, real);
  const nash = ok ? nashDeal(d, real) : real;
  const other = ok ? [{ at: proportionalDeal(d, real), colour: INK.third }, { at: equalGains(d, real), colour: INK.good }] : [];
  const put = (u: number, v: number) => {
    const p: [number, number] = [Math.min(9.5, Math.max(0, Math.round(u * 4) / 4)), Math.min(9.5, Math.max(0, Math.round(v * 4) / 4))];
    if (possible({ a: 10, b: 10, bend: bend / 10 }, p)) setStay(p);
  };
  const top = 20;

  return (
    <DemoFrame>
      <Board>
        <DragSvg
          height={(w) => Math.min(360, w)}
          label={`With no deal you get ${plain(real[0])} and they get ${plain(real[1])}. Nash’s deal is ${plain(nash[0])} and ${plain(nash[1])}.`}
          onDrag={(px, py, w, h) => put(((px - 34) / (w - 48)) * 10.5, (((h - 36 - py) / (h - 62)) * (units > 10 ? top : 10.5) * 10) / units)}
          onNudge={(r, u) => put(stay[0] + r / 4, stay[1] + u / 4)}
        >
          {(w, h) => {
            const high = units > 10 ? top : 10.5;
            const x = linear(0, 10.5, 34, w - 14);
            const y = linear(0, high, h - 36, 26);
            const line = Array.from({ length: 81 }, (_, i) => (i / 80) * 10).map((u): [number, number] => [x(u), y(frontier(d, u))]);
            const product = (nash[0] - real[0]) * (nash[1] - real[1]);
            const curve = Array.from({ length: 60 }, (_, i) => real[0] + 0.05 + (i / 59) * (10.4 - real[0])).map((u) => [u, real[1] + product / (u - real[0])] as const).filter((p) => p[1] <= high);
            return (
              <>
                <path d={`${pathThrough(line)}L${x(0)},${y(0)}Z`} fill={INK.panel} stroke={INK.text} strokeWidth={2} />
                <path d={`M${x(real[0])},${y(frontier(d, real[0]))}V${y(real[1])}H${x(10)}`} fill="none" stroke={INK.dim} strokeDasharray="4 5" />
                {curve.length > 1 && <path d={pathThrough(curve.map((p) => [x(p[0]), y(p[1])]))} fill="none" stroke={INK.solved} strokeWidth={1.5} strokeDasharray="6 4" />}
                {[0, 5, 10].map((v) => <text key={v} x={x(v)} y={h - 20} textAnchor="middle" fontSize={11} fill={INK.dim}>{v}</text>)}
                {[0, units / 2, units].map((v) => <text key={v} x={29} y={y(v) + 4} textAnchor="end" fontSize={11} fill={INK.dim}>{plain(v, 1)}</text>)}
                <text x={(34 + w - 14) / 2} y={h - 4} textAnchor="middle" fontSize={12} fill={INK.you}>worth to you</text>
                <text x={34} y={15} fontSize={12} fill={INK.other}>worth to them</text>
                {other.map((o) => <circle key={o.colour} cx={x(o.at[0])} cy={y(o.at[1])} r={o.colour === INK.third ? 10 : 5.5} fill={o.colour} />)}
                <circle cx={x(nash[0])} cy={y(nash[1])} r={6} fill={INK.solved} />
                <circle cx={x(real[0])} cy={y(real[1])} r={9} fill="none" stroke={INK.bad} strokeWidth={3.5} />
              </>
            );
          }}
        </DragSvg>
        <Key items={[[INK.bad, 'ring: what each gets if talks fail (drag it)'], [INK.solved, 'Nash’s deal: the largest product of gains'], [INK.third, 'gains in proportion to each one’s best hope'], [INK.good, 'equal gains']]} />
      </Board>
      <DemoControls>
        <div className="grid gap-4 sm:grid-cols-2">
          <LabeledSlider label="Bend of the frontier" value={bend} displayValue={bend === 10 ? 'straight' : plain(bend / 10)} min={10} max={40} onValueChange={(v) => { setBend(v); if (!possible({ a: 10, b: 10, bend: v / 10 }, stay)) setStay([1, 3]); }} />
          <LabeledSlider label="Units for their side: the most they could get counts as" value={units} min={5} max={20} onValueChange={setUnits} />
        </div>
        <div className="grid grid-cols-2 gap-3">
          <DemoStat value={`${plain(nash[0])} and ${plain(nash[1])}`} label="Nash’s deal: you and them" tone="amber" />
          <DemoStat value={`${plain(nash[0] - real[0])} × ${plain(nash[1] - real[1])}`} label="gains over no deal, multiplied" />
        </div>
        <DemoCallout tone="amber">
          {stay[0] > stay[1] + 1 ? 'You can afford to walk away more easily than they can, and the deal leans your way.' : stay[1] > stay[0] + 1 ? 'They can afford to walk away more easily than you can, and the deal leans their way.' : 'Neither side is much better placed if talks fail.'}{' '}
          {units !== 10
            ? `Counting their side in other units moved the green dot: “equal gains” depends on how you measure. Nash’s deal is the same real agreement as before, ${plain(nash[0])} for you.`
            : 'Change the units for their side and see which of the three dots stays with the same agreement.'}
        </DemoCallout>
        <DemoNote>John Nash showed in 1950 that only one rule satisfies four conditions: leave nothing on the table, treat equal players equally, ignore the units, and ignore options that were not chosen. The violet rule, by Ehud Kalai and Meir Smorodinsky (1975), gives up the last condition. These are answers to “what would be a reasonable deal”, not forecasts.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
