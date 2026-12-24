'use client';

import React, { useMemo, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider } from '@/components/shared/DemoControls';
import { namedGraph } from '@/lib/coloring-plane/jobs';
import { PAPER_PLACEMENT, spindleAt, squeezed } from '@/lib/coloring-plane/palettes';
import { Board, Key, Plane, type View } from '../shared/Kit';
import { INK, PAINTS } from '../shared/palette';

const EDGES = namedGraph('spindle').edges;
/** The exact center is one unit from the whole circle, so it is closed to both colors too. */
const inside = ([x, y]: readonly [number, number]) => (x === 0 && y === 0) || (Math.hypot(x, y) < 2 && squeezed(x, y) > 0);

/** Two outside colors share the unit circle in six equal arcs. The shaded region is closed to both, and a spindle fits in it. */
export function HideTheSpindle() {
  const [move, setMove] = useState({ dx: -0.9, dy: 0, deg: 0 });
  const corners = useMemo(() => spindleAt(move.dx, move.dy, (move.deg * Math.PI) / 180), [move]);
  const caught = corners.filter(inside).length;
  const [probe, setProbe] = useState<[number, number]>([0.95, 0.62]);
  const r = Math.hypot(...probe);
  const open = Math.acos(r / 2);
  const mid = Math.atan2(probe[1], probe[0]);
  // From the center any two points of the circle will do: show one of each color.
  const seen: [number, number][] = (r ? [mid + open, mid - open] : [Math.PI / 6, Math.PI / 2]).map((a) => [Math.cos(a), Math.sin(a)]);
  const outsider = ([x, y]: readonly [number, number]) => (Math.sin(3 * Math.atan2(y, x)) > 0 ? 3 : 4);
  const both = inside(probe);
  const paint = (ctx: CanvasRenderingContext2D, v: View) => {
    ctx.fillStyle = 'rgba(52,211,153,0.28)';
    for (let py = 0; py < v.h; py++) for (let px = 0; px < v.w; px++) if (inside([(px + 0.5 - v.x(0)) / v.unit, (v.y(0) - py - 0.5) / v.unit])) ctx.fillRect(px, py, 1, 1);
  };
  return (
    <DemoFrame>
      <Board>
        <Plane height={390} span={[4.15, 4.15]} label={`The region closed to both outside colors, with ${caught} of the spindle’s seven points inside it`} paint={paint} onPoint={(x, y) => { if (Math.hypot(x, y) < 1.98) setProbe([x, y]); }}>
          {(v) => (
            <g>
              {Array.from({ length: 6 }, (_, i) => {
                const p = (k: number) => `${v.x(Math.cos((k * Math.PI) / 3))},${v.y(Math.sin((k * Math.PI) / 3))}`;
                return <path key={i} d={`M${p(i)}A${v.unit},${v.unit} 0 0 0 ${p(i + 1)}`} fill="none" stroke={PAINTS[i % 2 ? 4 : 3]} strokeWidth={7} />;
              })}
              {EDGES.map(([a, b], i) => <line key={i} x1={v.x(corners[a][0])} y1={v.y(corners[a][1])} x2={v.x(corners[b][0])} y2={v.y(corners[b][1])} stroke={INK.text} strokeWidth={1.8} />)}
              {corners.map(([x, y], i) => <circle key={i} cx={v.x(x)} cy={v.y(y)} r={7} fill={inside([x, y]) ? INK.good : INK.bad} stroke={INK.background} strokeWidth={2} />)}
              {seen.map((q, i) => (
                <g key={i}>
                  <line x1={v.x(probe[0])} y1={v.y(probe[1])} x2={v.x(q[0])} y2={v.y(q[1])} stroke={PAINTS[2]} strokeWidth={2} strokeDasharray="5 4" />
                  <circle cx={v.x(q[0])} cy={v.y(q[1])} r={6.5} fill={PAINTS[outsider(q)]} stroke={INK.picked} strokeWidth={2} />
                </g>
              ))}
              <rect x={v.x(probe[0]) - 6} y={v.y(probe[1]) - 6} width={12} height={12} fill={PAINTS[2]} stroke={INK.background} strokeWidth={2} />
            </g>
          )}
        </Plane>
        <Key items={[[PAINTS[3], 'arcs of outside color 4'], [PAINTS[4], 'arcs of outside color 5'], ['rgba(52,211,153,0.45)', 'closed to both'], [PAINTS[2], 'your test point']]} />
      </Board>
      <DemoControls>
        <LabeledSlider label="Slide the spindle across" value={Math.round(move.dx * 1000) / 1000} min={-2} max={2} step={0.001} displayValue={move.dx.toFixed(2)} onValueChange={(dx) => setMove({ ...move, dx })} />
        <LabeledSlider label="Slide it up and down" value={Math.round(move.dy * 1000) / 1000} min={-2} max={2} step={0.001} displayValue={move.dy.toFixed(2)} onValueChange={(dy) => setMove({ ...move, dy })} />
        <LabeledSlider label="Turn it" value={Math.round(move.deg * 10) / 10} min={-180} max={180} step={0.1} displayValue={`${move.deg.toFixed(1)}°`} onValueChange={(deg) => setMove({ ...move, deg })} />
        <div className="grid gap-3 sm:grid-cols-2">
          <LabeledSlider label="Test point across" value={Math.round(probe[0] * 100) / 100} min={-1.4} max={1.4} step={0.01} onValueChange={(x) => setProbe([x, Math.max(-1.4, Math.min(1.4, probe[1]))])} />
          <LabeledSlider label="Test point up and down" value={Math.round(probe[1] * 100) / 100} min={-1.4} max={1.4} step={0.01} onValueChange={(y) => setProbe([Math.max(-1.4, Math.min(1.4, probe[0])), y])} />
        </div>
        <ActionButton primary onClick={() => setMove({ dx: PAPER_PLACEMENT.dx, dy: PAPER_PLACEMENT.dy, deg: (PAPER_PLACEMENT.angle * 180) / Math.PI })}>Show a place where it fits</ActionButton>
        <DemoStat value={`${caught} of 7`} label="spindle points in the shaded region" />
        <DemoCallout tone={caught === 7 ? 'amber' : undefined}>
          {caught === 7
            ? <>All seven are in. In this region only colors 1, 2 and 3 are left, and a spindle needs four. So this arrangement of arcs cannot be part of any five-coloring.</>
            : both
              ? <>Your test point is one unit from a point of color 4 and one unit from a point of color 5, so it can be neither. That is what the shading means. Can you slide the whole spindle into the shaded part?</>
              : <>The two points of the circle one unit from your test point both have color {outsider(seen[0]) + 1}, so it is not closed to both. Move it into the shaded part and compare.</>}
        </DemoCallout>
        <DemoNote>The placement is the one certified in section 8 of the manuscript, checked here point by point. Some of the points clear the edge of the region by very little.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
