'use client';

import React from 'react';
import { PixelSvg } from '@/components/CollatzConjecture/shared/chart';
import type { Implicant } from '@/lib/computers/boolean';
import type { Logic } from '@/lib/computers/logic';
import { INK, wireColour } from '../shared/palette';

/**
 * The canonical sum of products drawn the textbook way: each input runs down a vertical rail,
 * with an inverter feeding a second rail for its complement, and each AND gate taps the rails it
 * needs with a straight horizontal wire (a dot marks each tap). The OR gate is stretched to span
 * the AND gates, so every AND output runs straight across into it and no two wires share a run.
 * Gate ids follow sopCircuit: the inputs by name, `not_<name>`, `and<k>`, `or` and `Y`.
 */

const MONO = 'ui-monospace, monospace';

export function SopDiagram({
  names,
  terms,
  value,
  onToggle,
}: {
  names: readonly string[];
  /** Canonical terms: every variable appears in every term. */
  terms: readonly Implicant[];
  value: (id: string) => Logic;
  onToggle: (name: string) => void;
}) {
  const n = names.length;
  const m = terms.length;
  const rowH = n === 3 ? 46 : 40;
  const top = 92;
  const height = top + Math.max(1, m) * rowH;
  return (
    <PixelSvg height={height} label={`Canonical sum of products with ${m} AND gate${m === 1 ? '' : 's'}`}>
      {(w) => {
        const gap = Math.max(22, Math.min(36, w / 20));
        const railX = (k: number, positive: boolean) => 30 + k * 2 * gap + (positive ? 0 : gap);
        const railsRight = railX(n - 1, false);
        const lampX = Math.min(w - 36, railX(n - 1, false) + 320);
        const andW = 40;
        const andL = Math.min(railsRight + 24, lampX - 140);
        const andR = andL + andW;
        const orW = 44;
        const orL = andR + Math.max(18, (lampX - 12 - orW - andR) / 2);
        const rowY = (k: number) => top + rowH / 2 + k * rowH;
        const pinDy = (j: number) => (n === 3 ? (j - 1) * 14 : j === 0 ? -8 : 8);
        const sw = (v: Logic) => (v === 1 ? 2.6 : 1.8);
        const out = value('Y');
        const outY = m === 0 ? rowY(0) : (rowY(0) + rowY(m - 1)) / 2;
        const source = m === 0 ? null : m === 1 ? 'and0' : 'or';
        const srcV = source ? value(source) : 0;
        return (
          <g fontFamily={MONO}>
            {names.map((name, k) => {
              const v = value(name);
              const nv: Logic = v === 2 ? 2 : v === 1 ? 0 : 1;
              const xt = railX(k, true);
              const xc = railX(k, false);
              const on = v === 1;
              return (
                <g key={name}>
                  {/* The input's rail and, through an inverter, its complement's rail. */}
                  <line x1={xt} x2={xt} y1={28} y2={height - 4} stroke={wireColour(v)} strokeWidth={sw(v)} />
                  <path d={`M ${xt} 38 H ${xc} V 46`} fill="none" stroke={wireColour(v)} strokeWidth={sw(v)} />
                  <circle cx={xt} cy={38} r={2.6} fill={wireColour(v)} />
                  <path d={`M ${xc - 7} 46 H ${xc + 7} L ${xc} 60 Z`} fill={INK.panelLight} stroke={INK.machine} strokeWidth={1.6} />
                  <circle cx={xc} cy={63.5} r={3.4} fill={INK.panelLight} stroke={INK.machine} strokeWidth={1.6} />
                  <line x1={xc} x2={xc} y1={67} y2={height - 4} stroke={wireColour(nv)} strokeWidth={sw(nv)} />
                  <text x={xc + 6} y={82} fontSize={11} fill={INK.dim}>
                    {name}̄
                  </text>
                  {/* The switch, tappable; the buttons under the diagram do the same. */}
                  <g onClick={() => onToggle(name)} style={{ cursor: 'pointer' }} aria-label={`input ${name} is ${v}`}>
                    <rect x={xt - 20} y={4} width={40} height={24} fill="transparent" />
                    <rect x={xt - 17} y={6} width={34} height={20} rx={10} fill={on ? 'rgba(250, 204, 21, 0.25)' : INK.panel} stroke={wireColour(v)} strokeWidth={1.8} />
                    <text x={xt} y={20} textAnchor="middle" fontSize={12} fill={INK.text}>
                      {name}={v === 2 ? 'X' : v}
                    </text>
                  </g>
                </g>
              );
            })}
            {terms.map((t, k) => {
              const y = rowY(k);
              const id = `and${k}`;
              const v = value(id);
              const mid = andL + andW * 0.45;
              const h = n === 3 ? 40 : 28;
              return (
                <g key={id}>
                  {names.map((name, j) => {
                    const positive = ((t.value >> (n - 1 - j)) & 1) === 1;
                    const iv = value(name);
                    const lv: Logic = positive || iv === 2 ? iv : iv === 1 ? 0 : 1;
                    const x = railX(j, positive);
                    const py = y + pinDy(j);
                    return (
                      <g key={name}>
                        <line x1={x} x2={andL} y1={py} y2={py} stroke={wireColour(lv)} strokeWidth={sw(lv)} />
                        <circle cx={x} cy={py} r={2.6} fill={wireColour(lv)} />
                      </g>
                    );
                  })}
                  <path d={`M ${andL} ${y - h / 2} H ${mid} A ${andL + andW - mid} ${h / 2} 0 0 1 ${mid} ${y + h / 2} H ${andL} Z`} fill={INK.panelLight} stroke={v === 1 ? INK.one : INK.machine} strokeWidth={1.8} />
                  {m > 1 && <line x1={andR} x2={orL + 6} y1={y} y2={y} stroke={wireColour(v)} strokeWidth={sw(v)} />}
                </g>
              );
            })}
            {m > 1 && (
              <path
                d={(() => {
                  const t = rowY(0) - 16;
                  const b = rowY(m - 1) + 16;
                  const c = (t + b) / 2;
                  const r = orL + orW;
                  return `M ${orL} ${t} Q ${orL + orW * 0.55} ${t}, ${r} ${c} Q ${orL + orW * 0.55} ${b}, ${orL} ${b} Q ${orL + 10} ${c}, ${orL} ${t} Z`;
                })()}
                fill={INK.panelLight}
                stroke={INK.machine}
                strokeWidth={1.8}
              />
            )}
            {source ? (
              <line x1={m === 1 ? andR : orL + orW} x2={lampX - 11} y1={outY} y2={outY} stroke={wireColour(srcV)} strokeWidth={sw(srcV)} />
            ) : (
              <text x={lampX - 16} y={outY + 4} textAnchor="end" fontSize={11} fill={INK.dim}>
                constant 0
              </text>
            )}
            <circle cx={lampX} cy={outY} r={11} fill={out === 1 ? INK.one : INK.panel} stroke={wireColour(out)} strokeWidth={2} />
            {out === 1 && <circle cx={lampX} cy={outY} r={16} fill="none" stroke="rgba(250, 204, 21, 0.35)" strokeWidth={3} />}
            <text x={lampX + 18} y={outY + 4} fontSize={12} fill={INK.text}>
              Y
            </text>
          </g>
        );
      }}
    </PixelSvg>
  );
}
