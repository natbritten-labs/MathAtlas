'use client';

import React from 'react';
import { layoutNet, pathNodes, stageValue, type CmosStage, type Inputs, type StageValue } from '@/lib/computers/switches';
import { INK } from '../shared/palette';
import { NetDrawing, NET_FONT } from './NetDrawing';

/**
 * One static CMOS stage: the supply rail on top, the p-type pull-up network, the output node, the
 * n-type pull-down network and ground. The pull-up path, when it conducts, is drawn in yellow (the
 * output is connected to the supply, a 1); the pull-down path in blue (connected to ground, a 0).
 */

const PULL_UP = INK.one;
const PULL_DOWN = INK.selected;

const stageColour = (v: StageValue) => (v === 1 ? INK.one : v === 0 ? INK.zero : v === 'Z' ? INK.unknown : INK.fault);
export const stageText = (v: StageValue) => (v === 'Z' ? 'floating' : v === 'short' ? 'short' : String(v));

const TOP = 26;
const GAP = 0.7;
const BOTTOM = 30;

/** Width and height, in cells and pixels, of a stage drawn at `unit` pixels per cell. */
export function stageGeometry(stage: CmosStage, unit: number) {
  const up = layoutNet(stage.pullUp);
  const down = layoutNet(stage.pullDown);
  const cells = Math.max(up.width, down.width);
  return { up, down, cells, height: TOP + (up.height + GAP + down.height) * unit + BOTTOM };
}

/**
 * Where a stage drawn in `width` pixels from `x0` puts its networks' left edge, its output node
 * (height in pixels from the top of the stage) and the output lead's end.
 */
export function stagePlacement(stage: CmosStage, x0: number, width: number, unit: number) {
  const g = stageGeometry(stage, unit);
  const netsWidth = g.cells * unit;
  const left = x0 + Math.max(8, (width - 70 - netsWidth) / 2 + 16);
  const cx = left + netsWidth / 2;
  const outX = Math.min(x0 + width - 44, cx + netsWidth / 2 + 30);
  return { g, netsWidth, left, cx, outX, nodeY: TOP + (g.up.height + GAP / 2) * unit };
}

export function CmosStageDrawing({
  stage,
  inputs,
  x0,
  width,
  unit,
  y0 = 0,
  outputLabel,
}: {
  stage: CmosStage;
  inputs: Inputs;
  x0: number;
  /** Horizontal room in pixels, including the output lead on the right. */
  width: number;
  unit: number;
  /** Vertical offset in pixels, to line output nodes up across stages. */
  y0?: number;
  outputLabel: string;
}) {
  const { g, netsWidth, left, cx, outX, nodeY } = stagePlacement(stage, x0, width, unit);
  const v = stageValue(stage, inputs);
  const litUp = v === 1 || v === 'short' ? pathNodes(stage.pullUp, inputs) : new Set<string>();
  const litDown = v === 0 || v === 'short' ? pathNodes(stage.pullDown, inputs) : new Set<string>();
  const upX = left + (netsWidth - g.up.width * unit) / 2;
  const downX = left + (netsWidth - g.down.width * unit) / 2;
  const upY = TOP;
  const downY = TOP + (g.up.height + GAP) * unit;
  const groundY = downY + g.down.height * unit;
  const outColour = stageColour(v);
  const upLit = litUp.has(stage.pullUp.id);
  const downLit = litDown.has(stage.pullDown.id);
  return (
    <g fontFamily="ui-monospace, monospace" transform={y0 ? `translate(0 ${y0})` : undefined}>
      {/* Supply rail */}
      <line x1={cx - Math.max(30, netsWidth / 2)} x2={cx + Math.max(30, netsWidth / 2)} y1={upY - 10} y2={upY - 10} stroke={INK.one} strokeWidth={2} />
      <text x={cx + Math.max(30, netsWidth / 2) + 4} y={upY - 6} fontSize={11} fill={INK.one}>
        supply
      </text>
      <line x1={cx} x2={cx} y1={upY - 10} y2={upY} stroke={upLit ? PULL_UP : INK.zero} strokeWidth={upLit ? 2.6 : 1.6} />
      <NetDrawing net={stage.pullUp} layout={g.up} inputs={inputs} lit={litUp} litColour={v === 'short' ? INK.fault : PULL_UP} unit={unit} x0={upX} y0={upY} />
      {/* Output node */}
      <line x1={cx} x2={cx} y1={upY + g.up.height * unit} y2={downY} stroke={outColour} strokeWidth={2.2} />
      <line x1={cx} x2={outX} y1={nodeY} y2={nodeY} stroke={outColour} strokeWidth={2.2} />
      <circle cx={cx} cy={nodeY} r={3} fill={outColour} />
      <circle cx={outX + 10} cy={nodeY} r={10} fill={v === 1 ? INK.one : INK.panel} stroke={outColour} strokeWidth={2} />
      <text x={outX + 10} y={nodeY - 16} textAnchor="middle" fontSize={NET_FONT} fill={INK.text}>
        {outputLabel}
      </text>
      <text x={outX + 10} y={nodeY + 26} textAnchor="middle" fontSize={NET_FONT} fill={outColour}>
        {stageText(v)}
      </text>
      <NetDrawing net={stage.pullDown} layout={g.down} inputs={inputs} lit={litDown} litColour={v === 'short' ? INK.fault : PULL_DOWN} unit={unit} x0={downX} y0={downY} />
      {/* Ground */}
      <line x1={cx} x2={cx} y1={groundY} y2={groundY + 8} stroke={downLit ? PULL_DOWN : INK.zero} strokeWidth={downLit ? 2.6 : 1.6} />
      {[0, 1, 2].map((k) => (
        <line key={k} x1={cx - 14 + k * 5} x2={cx + 14 - k * 5} y1={groundY + 8 + k * 5} y2={groundY + 8 + k * 5} stroke={PULL_DOWN} strokeWidth={1.6} />
      ))}
      <text x={cx + 20} y={groundY + 16} fontSize={11} fill={PULL_DOWN}>
        ground
      </text>
    </g>
  );
}
