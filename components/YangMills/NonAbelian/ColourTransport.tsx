'use client';

import { useMemo, useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoStat, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { act3, distance3, mul3, su3Link, type Mat3 } from '@/lib/yang-mills/su3';
import { arrowHead, Stage } from '../shared/Chart';
import { C } from '../shared/palette';

const QUARK = ['#f87171', '#4ade80', '#60a5fa'];
const QUARK_NAMES = ['red', 'green', 'blue'];
const GENERATORS = Array.from({ length: 8 }, (_, i) => ({ value: i, label: `λ_${i + 1}` }));

const link = (g: number, angle: number): Mat3 => su3Link(Array.from({ length: 8 }, (_, i) => (i === g ? angle : 0)));
const shares = (v: number[]) => [0, 1, 2].map((i) => v[2 * i] ** 2 + v[2 * i + 1] ** 2);

/** Carry a red quark along two routes between the same corners, through the same two gluon fields. */
export function ColourTransport() {
  const [first, setFirst] = useState(0);
  const [second, setSecond] = useState(5);
  const [angleA, setAngleA] = useState(120);
  const [angleB, setAngleB] = useState(120);
  const A = useMemo(() => link(first, (angleA * Math.PI) / 180), [first, angleA]);
  const B = useMemo(() => link(second, (angleB * Math.PI) / 180), [second, angleB]);
  const start = [1, 0, 0, 0, 0, 0];
  const viaRight = [start, act3(A, start), act3(mul3(B, A), start)];
  const viaUp = [start, act3(B, start), act3(mul3(A, B), start)];
  const gap = distance3(mul3(A, B), mul3(B, A));
  const generatorsCommute = distance3(mul3(link(first, 1), link(second, 1)), mul3(link(second, 1), link(first, 1))) < 1e-9;
  const seen = Math.max(...shares(viaRight[2]).map((s, i) => Math.abs(s - shares(viaUp[2])[i])));

  return (
    <DemoFrame>
      <Stage height={330} label="Two routes across a square, with the colour of the quark at each corner shown as a pie">
        {(w, h) => {
          const s = Math.min(w * 0.46, 250);
          const x0 = (w - s) / 2;
          const x1 = x0 + s;
          const y0 = h - 62;
          const y1 = 62;
          const pie = (x: number, y: number, v: number[], r: number, text: string, below: boolean) => {
            let a = -Math.PI / 2;
            return (
              <g>
                <circle cx={x} cy={y} r={r + 3} fill={C.background} stroke={C.text} />
                {shares(v).map((p, i) => {
                  const from = a;
                  a += 2 * Math.PI * Math.min(p, 0.99999);
                  if (p < 1e-4) return null;
                  return <path key={i} d={`M${x},${y}L${x + r * Math.cos(from)},${y + r * Math.sin(from)}A${r},${r} 0 ${p > 0.5 ? 1 : 0} 1 ${x + r * Math.cos(a)},${y + r * Math.sin(a)}Z`} fill={QUARK[i]} />;
                })}
                <text x={x} y={below ? y + r + 20 : y - r - 10} textAnchor="middle" fontSize={12} fill={C.text}>{text}</text>
              </g>
            );
          };
          const route = (ax: number, ay: number, bx: number, by: number, colour: string, name: string) => {
            const a = Math.atan2(by - ay, bx - ax);
            const horizontal = Math.abs(by - ay) < 1;
            return (
              <g>
                <line x1={ax} y1={ay} x2={bx} y2={by} stroke={colour} strokeWidth={4} />
                <path d={arrowHead(ax + (bx - ax) * 0.58, ay + (by - ay) * 0.58, a, 13)} fill={colour} />
                <text x={(ax + bx) / 2 + (horizontal ? 0 : ax > w / 2 ? 14 : -14)} y={(ay + by) / 2 + (horizontal ? (ay > h / 2 ? 22 : -12) : 4)} fontSize={13} textAnchor={horizontal ? 'middle' : ax > w / 2 ? 'start' : 'end'} fill={C.text}>{name}</text>
              </g>
            );
          };
          return (
            <>
              {route(x0, y0, x1, y0, C.gauge, 'A')}
              {route(x1, y0, x1, y1 + 16, C.gauge, 'B')}
              {route(x0, y0, x0, y1, C.open, 'B')}
              {route(x0, y1, x1 - 34, y1, C.open, 'A')}
              {pie(x0, y0, start, 20, 'start', true)}
              {pie(x1, y0, viaRight[1], 20, 'A first', true)}
              {pie(x0, y1, viaUp[1], 20, 'B first', false)}
              {pie(x1 + 18, y1 + 4, viaRight[2], 19, '', false)}
              {pie(x1 - 26, y1 - 12, viaUp[2], 19, 'both', false)}
            </>
          );
        }}
      </Stage>
      <DemoControls>
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-2">
            <p className="text-xs text-muted-foreground">Generator of field A</p>
            <OptionGroup aria-label="Generator of field A" options={GENERATORS} value={first} onValueChange={setFirst} />
            <LabeledSlider label="Strength of A" value={angleA} displayValue={`${angleA}°`} min={0} max={360} step={10} onValueChange={setAngleA} />
          </div>
          <div className="space-y-2">
            <p className="text-xs text-muted-foreground">Generator of field B</p>
            <OptionGroup aria-label="Generator of field B" options={GENERATORS} value={second} onValueChange={setSecond} />
            <LabeledSlider label="Strength of B" value={angleB} displayValue={`${angleB}°`} min={0} max={360} step={10} onValueChange={setAngleB} />
          </div>
        </div>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <DemoStat value={shares(viaRight[2]).map((p) => `${Math.round(100 * p)}%`).join(' ')} label={`${QUARK_NAMES.join(', ')} after A then B (orange route)`} />
          <DemoStat value={shares(viaUp[2]).map((p) => `${Math.round(100 * p)}%`).join(' ')} label={`${QUARK_NAMES.join(', ')} after B then A (violet route)`} tone="violet" />
          <DemoStat value={gap < 1e-9 ? '0' : gap.toFixed(3)} label="largest entry of AB − BA" tone={gap < 1e-9 ? 'emerald' : 'rose'} />
        </div>
        <DemoCallout>
          {generatorsCommute ? (
            <><strong>λ<sub>{first + 1}</sub> and λ<sub>{second + 1}</sub> commute.</strong> The order makes no difference, and these two fields behave like two separate kinds of light. SU(3) has only two independent generators that commute with each other.</>
          ) : gap < 1e-9 ? (
            <><strong>These particular matrices commute.</strong> At this strength one of them is a multiple of the identity on what matters. Move either slider.</>
          ) : seen < 0.005 ? (
            <><strong>The pies match but the matrices do not.</strong> The two routes differ in phase, or in what they would do to a green or blue quark. Interference would show it.</>
          ) : (
            <><strong>Same two fields, same two corners, different colour.</strong> A quark that started red arrives with different mixtures depending on the route. So “red at this point” and “red at that point” can only be compared along a path.</>
          )}
        </DemoCallout>
      </DemoControls>
    </DemoFrame>
  );
}
