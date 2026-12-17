'use client';

import React from 'react';
import { layoutNet, literalValue, switchClosed, switches as switchesOf, type Inputs, type SpLayout, type SwitchNet } from '@/lib/computers/switches';
import { INK } from '../shared/palette';

/**
 * Draws a series–parallel switch network laid out by layoutNet, at `unit` pixels per cell with its
 * top-left at (x0, y0). Each switch is a channel between its terminals with a control plate on
 * the left, labelled with its input: closed switches have a solid channel, open ones a broken one.
 * The path that conducts is drawn in `litColour`; p-type switches get a bubble on the plate.
 */

export const NET_FONT = 12;

export function netSize(net: SwitchNet) {
  const l = layoutNet(net);
  return { width: l.width, height: l.height, layout: l };
}

export function NetDrawing({
  net,
  layout,
  inputs,
  lit,
  litColour,
  unit,
  x0,
  y0,
  relay = false,
}: {
  net: SwitchNet;
  layout?: SpLayout;
  inputs: Inputs;
  /** Ids of nodes on the conducting path (see pathNodes); empty when nothing should be lit. */
  lit: ReadonlySet<string>;
  litColour: string;
  unit: number;
  x0: number;
  y0: number;
  /** Draw relay contacts (a hinged blade) rather than transistors. */
  relay?: boolean;
}) {
  const l = layout ?? layoutNet(net);
  const byId = new Map(switchesOf(net).map((s) => [s.id, s]));
  const X = (v: number) => x0 + v * unit;
  const Y = (v: number) => y0 + v * unit;
  return (
    <g fontFamily="ui-monospace, monospace">
      {l.wires.map((w, k) => {
        const on = w.lit.some((id) => lit.has(id));
        return <line key={k} x1={X(w.x1)} y1={Y(w.y1)} x2={X(w.x2)} y2={Y(w.y2)} stroke={on ? litColour : INK.zero} strokeWidth={on ? 2.6 : 1.6} strokeLinecap="round" />;
      })}
      {l.switches.map((p) => {
        const s = byId.get(p.id)!;
        const closed = switchClosed(s, inputs);
        const onPath = lit.has(s.id);
        const colour = onPath ? litColour : closed ? INK.machine : INK.zero;
        const cx = X(p.x + 0.5);
        const top = Y(p.y);
        const bot = Y(p.y + 1);
        const a = top + unit * 0.28;
        const b = bot - unit * 0.28;
        const v = literalValue(s.literal, inputs);
        const name = `${s.literal.name}${s.literal.negated ? '′' : ''}`;
        const labelColour = v ? INK.one : INK.dim;
        const sw = onPath ? 2.6 : 1.8;
        // The gate lead runs left from the plate (past the bubble on a p-type) to the input's name.
        const leadEnd = cx - unit * 0.12 - (s.type === 'p' ? 7 : 0) - Math.max(7, unit * 0.14);
        return (
          <g key={s.id}>
            <line x1={cx} y1={top} x2={cx} y2={a} stroke={colour} strokeWidth={sw} />
            <line x1={cx} y1={b} x2={cx} y2={bot} stroke={colour} strokeWidth={sw} />
            {relay ? (
              <>
                <circle cx={cx} cy={a} r={2.5} fill={colour} />
                <circle cx={cx} cy={b} r={2.5} fill={colour} />
                {closed ? (
                  <line x1={cx} y1={a} x2={cx} y2={b} stroke={colour} strokeWidth={sw + 0.6} />
                ) : (
                  <line x1={cx} y1={a} x2={cx + (b - a) * 0.55} y2={b - (b - a) * 0.15} stroke={colour} strokeWidth={sw + 0.6} />
                )}
                <text x={cx - 8} y={(a + b) / 2 + 4} textAnchor="end" fontSize={NET_FONT} fill={labelColour}>
                  {name}
                </text>
              </>
            ) : (
              <>
                <line x1={cx} y1={a} x2={cx} y2={b} stroke={colour} strokeWidth={sw} strokeDasharray={closed ? undefined : '3 4'} opacity={closed ? 1 : 0.7} />
                <line x1={cx - unit * 0.12} y1={a + 2} x2={cx - unit * 0.12} y2={b - 2} stroke={labelColour} strokeWidth={2} />
                {s.type === 'p' && <circle cx={cx - unit * 0.12 - 4} cy={(a + b) / 2} r={3.2} fill={INK.background} stroke={labelColour} strokeWidth={1.4} />}
                <line x1={cx - unit * 0.12 - (s.type === 'p' ? 7 : 0)} y1={(a + b) / 2} x2={leadEnd} y2={(a + b) / 2} stroke={labelColour} strokeWidth={1.4} />
                <text x={leadEnd - 3} y={(a + b) / 2 + 4} textAnchor="end" fontSize={NET_FONT} fill={labelColour}>
                  {name}
                </text>
              </>
            )}
          </g>
        );
      })}
    </g>
  );
}
