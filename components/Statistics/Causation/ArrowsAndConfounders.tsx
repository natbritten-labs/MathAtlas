'use client';

import React, { useMemo, useRef, useState } from 'react';
import {
  ActionButton,
  DemoCallout,
  DemoControls,
  DemoFrame,
  DemoNote,
  DemoStat,
  LabeledSlider,
  OptionGroup,
} from '@/components/shared/DemoControls';
import {
  fitAmong,
  impliedCovariance,
  isAcyclic,
  observationalTwin,
  partialSlope,
  populationSlopes,
  selectRange,
  simpleSlope,
  simulateDiagram,
  totalEffect,
  type Diagram,
} from '@/lib/statistics/causation';
import { mean, quantile } from '@/lib/statistics/describe';
import { mulberry32 } from '@/lib/statistics/random';
import { INK, disc, drawAxes, drawCurve, label, makePlot, useCanvas } from '../shared/canvas';
import { clamp, count, fixed, mix, withAlpha } from './shared';
import { useHoldTouch } from '@/hooks/useTouchDrag';

/**
 * A causal diagram on X, Y and a third variable Z that the reader rewires,
 * with 2,000 cases drawn from it. The scatter shows Y against X coloured by
 * Z; the readouts compare three analyses with the effect that was built in.
 */

const POINTS = 2000;
const HEIGHT = 380;
const VIEW_W = 320;
const VIEW_H = 250;
const NODE_R = 25;
const Z_LOW = '#6366f1';
const Z_MID = '#2dd4bf';
const Z_HIGH = '#fde047';
const BAND_HALF_WIDTH = 7.5;

type XZ = 'none' | 'zx' | 'xz';
type YZ = 'none' | 'zy' | 'yz';
type PresetId = 'confounder' | 'mediator' | 'collider' | 'twin';
type Analysis = 'raw' | 'adjust' | 'top' | 'band';
type NodeId = 'x' | 'y' | 'z';
type Junction = 'fork' | 'chain' | 'collider' | 'reverse' | 'other';

interface Wiring {
  xy: boolean;
  xz: XZ;
  yz: YZ;
  sXY: number;
  sXZ: number;
  sYZ: number;
}

function toDiagram(w: Wiring, noise?: Diagram['noise']): Diagram {
  return {
    xy: w.xy ? w.sXY : 0,
    zx: w.xz === 'zx' ? w.sXZ : 0,
    xz: w.xz === 'xz' ? w.sXZ : 0,
    zy: w.yz === 'zy' ? w.sYZ : 0,
    yz: w.yz === 'yz' ? w.sYZ : 0,
    noise,
  };
}

const CONFOUNDER: Wiring = { xy: false, xz: 'zx', yz: 'zy', sXY: 0.5, sXZ: 0.9, sYZ: 0.9 };
const TWIN = observationalTwin(toDiagram(CONFOUNDER));

const PRESETS: Record<PresetId, { label: string; wiring: Wiring; names: Record<NodeId, string>; story: string }> = {
  confounder: {
    label: 'Confounder',
    wiring: CONFOUNDER,
    names: { x: 'ice-cream sales', y: 'drownings', z: 'hot weather' },
    story:
      'Hot weather (Z) sells ice cream (X) and sends people swimming, so drownings (Y) rise too. Ice cream does nothing to drownings, yet the two move together.',
  },
  mediator: {
    label: 'Mediator',
    wiring: { xy: false, xz: 'xz', yz: 'zy', sXY: 0.5, sXZ: 0.9, sYZ: 0.8 },
    names: { x: 'hours of revision', y: 'exam mark', z: 'what you know' },
    story:
      'Revision (X) raises the exam mark (Y) by way of what you know (Z). The whole effect of X travels through Z.',
  },
  collider: {
    label: 'Collider',
    wiring: { xy: false, xz: 'xz', yz: 'yz', sXY: 0.5, sXZ: 1, sYZ: 1 },
    names: { x: 'academic strength', y: 'sporting strength', z: 'admission score' },
    story:
      'A college scores applicants (Z) on academic strength (X) plus sporting strength (Y), which are unrelated among applicants. Choose “Only high Z” to look at the students it admits.',
  },
  twin: {
    label: 'Same scatter, X causes Y',
    wiring: { xy: true, xz: 'none', yz: 'none', sXY: TWIN.xy, sXZ: 0.9, sYZ: 0.9 },
    names: { x: 'ice-cream sales', y: 'drownings', z: 'hot weather' },
    story:
      'A different world in which ice cream really does cause drownings and the weather is irrelevant. Its scatter of X and Y has exactly the same distribution as the Confounder preset’s. Only the colours, which need Z, tell them apart.',
  },
};

const GENERIC: Record<NodeId, string> = { x: '', y: '', z: '' };

function junctionOf(d: Diagram): Junction {
  if (d.zx !== 0 && d.zy !== 0) return 'fork';
  if (d.xz !== 0 && d.zy !== 0) return 'chain';
  if (d.xz !== 0 && d.yz !== 0) return 'collider';
  if (d.yz !== 0 && d.zx !== 0) return 'reverse';
  return 'other';
}

function zColour(t: number): string {
  const u = clamp(t, 0, 1);
  return u < 0.5 ? mix(Z_LOW, Z_MID, 2 * u) : mix(Z_MID, Z_HIGH, 2 * u - 1);
}

const START_NODES: Record<NodeId, [number, number]> = { x: [58, 178], y: [262, 178], z: [160, 52] };

interface ArrowSpec {
  key: 'xy' | 'xz' | 'yz';
  from: NodeId;
  to: NodeId;
  strength: number;
  active: boolean;
}

export function ArrowsAndConfounders() {
  const [preset, setPreset] = useState<PresetId | 'custom'>('confounder');
  const [wiring, setWiring] = useState<Wiring>(CONFOUNDER);
  const [analysis, setAnalysis] = useState<Analysis>('raw');
  const [topPercent, setTopPercent] = useState(30);
  const [bandCentre, setBandCentre] = useState(50);
  const [seed, setSeed] = useState(3);
  const [nodes, setNodes] = useState(START_NODES);
  const [cycleNote, setCycleNote] = useState(false);
  const svgRef = useRef<SVGSVGElement>(null);
  const dragging = useRef<NodeId | null>(null);
  useHoldTouch(svgRef, () => dragging.current !== null);

  const diagram = useMemo(() => toDiagram(wiring, preset === 'twin' ? TWIN.noise : undefined), [wiring, preset]);
  const names = preset === 'custom' ? GENERIC : PRESETS[preset].names;
  const junction = junctionOf(diagram);
  const truth = totalEffect(diagram);
  const theory = useMemo(() => populationSlopes(diagram), [diagram]);
  const sample = useMemo(() => simulateDiagram(mulberry32(seed * 7919 + 11), diagram, POINTS), [diagram, seed]);
  const rawSlope = useMemo(() => simpleSlope(sample.x, sample.y), [sample]);
  const adjustedSlope = useMemo(() => partialSlope(sample.x, sample.y, sample.z), [sample]);

  const selecting = analysis === 'top' || analysis === 'band';
  const selection = useMemo(() => {
    if (analysis === 'top') {
      const lo = quantile(sample.z, 1 - topPercent / 100);
      return { lo, hi: Infinity };
    }
    if (analysis === 'band') {
      return {
        lo: quantile(sample.z, Math.max(0, bandCentre - BAND_HALF_WIDTH) / 100),
        hi: quantile(sample.z, Math.min(100, bandCentre + BAND_HALF_WIDTH) / 100),
      };
    }
    return { lo: -Infinity, hi: Infinity };
  }, [analysis, sample, topPercent, bandCentre]);
  const kept = useMemo(() => selectRange(sample.z, selection.lo, selection.hi), [sample, selection]);
  const selectedFit = useMemo(() => fitAmong(sample.x, sample.y, kept), [sample, kept]);

  // Five slices of Z, each with its own fitted line: what "holding Z fixed" looks like.
  const slices = useMemo(() => {
    return [0, 1, 2, 3, 4].map((k) => {
      const indices = selectRange(sample.z, quantile(sample.z, k / 5), quantile(sample.z, (k + 1) / 5));
      const xs = indices.map((i) => sample.x[i]);
      return {
        fit: fitAmong(sample.x, sample.y, indices),
        x0: quantile(xs, 0.08),
        x1: quantile(xs, 0.92),
        colour: zColour(k / 4),
      };
    });
  }, [sample]);

  const changeWiring = (patch: Partial<Wiring>, changed: 'xy' | 'xz' | 'yz' | 'strength') => {
    let next = { ...wiring, ...patch };
    let fixedCycle = false;
    if (!isAcyclic(toDiagram(next))) {
      // X → Y → Z → X would be a circle: drop an arrow the reader did not just set.
      next = changed === 'xy' ? { ...next, yz: 'none' } : { ...next, xy: false };
      fixedCycle = true;
    }
    setCycleNote(fixedCycle);
    setWiring(next);
    if (changed !== 'strength') setPreset('custom');
  };

  const choosePreset = (id: PresetId) => {
    setPreset(id);
    setWiring(PRESETS[id].wiring);
    setCycleNote(false);
  };

  const cov = useMemo(() => impliedCovariance(diagram), [diagram]);

  const canvasRef = useCanvas(
    (ctx, width) => {
      const rx = Math.max(3, Math.ceil(3.1 * Math.sqrt(cov[0][0])));
      const ry = Math.max(3, Math.ceil(3.1 * Math.sqrt(cov[1][1])));
      const sz = Math.sqrt(cov[2][2]);
      const plot = makePlot(width, HEIGHT, [-rx, rx], [-ry, ry], { left: 44, right: 12, top: 30, bottom: 40 });
      const ticks = (r: number) => {
        const step = r <= 4 ? 1 : 2;
        const top = Math.floor(r / step) * step;
        return Array.from({ length: (2 * top) / step + 1 }, (_, i) => -top + i * step);
      };
      drawAxes(ctx, plot, ticks(rx), ticks(ry), {
        xLabel: names.x ? `X: ${names.x}` : 'X',
        yLabel: names.y ? `Y: ${names.y}` : 'Y',
        fmtX: (v) => fixed(v, 0),
        fmtY: (v) => fixed(v, 0),
      });

      ctx.save();
      ctx.beginPath();
      ctx.rect(plot.left, plot.top, plot.width, plot.height);
      ctx.clip();
      const inside = new Uint8Array(POINTS);
      for (const i of kept) inside[i] = 1;
      for (let i = 0; i < POINTS; i++) {
        if (inside[i]) continue;
        disc(ctx, plot.x(sample.x[i]), plot.y(sample.y[i]), 1.6, 'rgba(148, 163, 184, 0.16)');
      }
      for (const i of kept) {
        disc(ctx, plot.x(sample.x[i]), plot.y(sample.y[i]), 1.9, zColour(0.5 + sample.z[i] / (4 * sz)));
      }
      ctx.restore();

      // the estimates
      const mx = mean(sample.x);
      const my = mean(sample.y);
      const through = (slope: number, cx: number, cy: number, x0 = -rx, x1 = rx): [number, number][] => [
        [x0, cy + slope * (x0 - cx)],
        [x1, cy + slope * (x1 - cx)],
      ];
      drawCurve(ctx, plot, through(rawSlope, mx, my), analysis === 'raw' ? INK.estimate : withAlpha(INK.estimate, 0.35), analysis === 'raw' ? 2.5 : 1.5);
      if (analysis === 'adjust') {
        for (const s of slices) {
          if (!Number.isFinite(s.fit.slope)) continue;
          drawCurve(ctx, plot, [
            [s.x0, s.fit.intercept + s.fit.slope * s.x0],
            [s.x1, s.fit.intercept + s.fit.slope * s.x1],
          ], INK.background, 5);
          drawCurve(ctx, plot, [
            [s.x0, s.fit.intercept + s.fit.slope * s.x0],
            [s.x1, s.fit.intercept + s.fit.slope * s.x1],
          ], s.colour, 2.5);
        }
      }
      if (selecting && Number.isFinite(selectedFit.slope)) {
        drawCurve(ctx, plot, through(selectedFit.slope, 0, selectedFit.intercept), INK.estimate, 2.5);
      }
      // the truth: what moving X by hand would do to Y
      drawCurve(ctx, plot, through(truth, 0, 0), INK.truth, 2, [6, 5]);

      label(ctx, `true effect of X on Y: ${fixed(truth)}`, plot.left + 6, 13, INK.truth);
      const shown =
        analysis === 'raw'
          ? `slope, everyone: ${fixed(rawSlope)}`
          : analysis === 'adjust'
            ? `slope adjusting for Z: ${fixed(adjustedSlope)}`
            : `slope among the ${count(kept.length)} kept: ${fixed(selectedFit.slope)}`;
      label(ctx, shown, plot.left + plot.width - 6, 13, INK.estimate, 'right');

      // colour key for Z
      const kw = 70;
      const kx = plot.left + plot.width - kw - 8;
      const ky = plot.top + plot.height - 14;
      for (let i = 0; i < kw; i++) {
        ctx.fillStyle = zColour(i / (kw - 1));
        ctx.fillRect(kx + i, ky, 1.5, 6);
      }
      label(ctx, 'low Z', kx - 5, ky + 3, INK.dim, 'right');
      label(ctx, 'high', kx + kw - 2, ky - 9, INK.dim, 'right');
    },
    [sample, kept, analysis, slices, selectedFit, truth, rawSlope, adjustedSlope, names, cov],
  );

  // --- the diagram ---
  const arrows: ArrowSpec[] = [
    { key: 'xy', from: 'x', to: 'y', strength: wiring.sXY, active: wiring.xy && wiring.sXY !== 0 },
    {
      key: 'xz',
      from: wiring.xz === 'xz' ? 'x' : 'z',
      to: wiring.xz === 'xz' ? 'z' : 'x',
      strength: wiring.sXZ,
      active: wiring.xz !== 'none' && wiring.sXZ !== 0,
    },
    {
      key: 'yz',
      from: wiring.yz === 'yz' ? 'y' : 'z',
      to: wiring.yz === 'yz' ? 'z' : 'y',
      strength: wiring.sYZ,
      active: wiring.yz !== 'none' && wiring.sYZ !== 0,
    },
  ];

  const cycleArrow = (key: ArrowSpec['key']) => {
    if (key === 'xy') changeWiring({ xy: !wiring.xy }, 'xy');
    else if (key === 'xz') changeWiring({ xz: wiring.xz === 'none' ? 'zx' : wiring.xz === 'zx' ? 'xz' : 'none' }, 'xz');
    else changeWiring({ yz: wiring.yz === 'none' ? 'zy' : wiring.yz === 'zy' ? 'yz' : 'none' }, 'yz');
  };

  const svgPoint = (e: React.PointerEvent): [number, number] | null => {
    const svg = svgRef.current;
    const matrix = svg?.getScreenCTM();
    if (!svg || !matrix) return null;
    const p = new DOMPoint(e.clientX, e.clientY).matrixTransform(matrix.inverse());
    return [clamp(p.x, NODE_R + 4, VIEW_W - NODE_R - 4), clamp(p.y, NODE_R + 4, VIEW_H - NODE_R - 22)];
  };

  const conditioned = analysis !== 'raw';
  const near = (a: number, b: number) => Math.abs(a - b) < 0.02;
  const rawRight = near(theory.raw, truth);
  const adjustedRight = near(theory.adjusted, truth);
  const selectedRight = Math.abs(selectedFit.slope - truth) < 0.1;

  const tableRows: { id: Junction; name: string; shape: string; advice: string }[] = [
    { id: 'fork', name: 'Confounder', shape: 'X ← Z → Y', advice: 'Adjust for Z. Without it the slope mixes the effect of X with the effect of Z.' },
    { id: 'chain', name: 'Mediator', shape: 'X → Z → Y', advice: 'Do not adjust for Z if you want the total effect of X. Adjusting leaves only the part that bypasses Z.' },
    { id: 'collider', name: 'Collider', shape: 'X → Z ← Y', advice: 'Do not adjust for Z, and beware of samples that were selected on it.' },
  ];

  return (
    <DemoFrame>
      <div className="grid md:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]" style={{ background: INK.background }}>
        <svg
          ref={svgRef}
          viewBox={`0 0 ${VIEW_W} ${VIEW_H}`}
          className="block h-[270px] w-full select-none md:h-[380px]"
          role="group"
          aria-label={`Causal diagram. ${arrows.filter((a) => a.active).map((a) => `${a.from.toUpperCase()} causes ${a.to.toUpperCase()} with strength ${fixed(a.strength, 1)}`).join('; ') || 'No arrows'}.`}
        >
          <defs>
            <linearGradient id="causation-z-ramp" x1="0" y1="1" x2="1" y2="0">
              <stop offset="0" stopColor={Z_LOW} />
              <stop offset="0.5" stopColor={Z_MID} />
              <stop offset="1" stopColor={Z_HIGH} />
            </linearGradient>
          </defs>
          {arrows.map((arrow) => {
            const [ax, ay] = nodes[arrow.from];
            const [bx, by] = nodes[arrow.to];
            const length = Math.hypot(bx - ax, by - ay) || 1;
            const ux = (bx - ax) / length;
            const uy = (by - ay) / length;
            const x0 = ax + ux * (NODE_R + 3);
            const y0 = ay + uy * (NODE_R + 3);
            const x1 = bx - ux * (NODE_R + 5);
            const y1 = by - uy * (NODE_R + 5);
            const head = 10;
            const widthPx = 1.5 + 2.5 * Math.min(1.2, Math.abs(arrow.strength));
            return (
              <g
                key={arrow.key}
                onClick={() => cycleArrow(arrow.key)}
                className="cursor-pointer"
                aria-hidden="true"
              >
                <line x1={x0} y1={y0} x2={x1} y2={y1} stroke="transparent" strokeWidth={22} />
                {arrow.active ? (
                  <>
                    <line
                      x1={x0}
                      y1={y0}
                      x2={x1 - ux * head * 0.8}
                      y2={y1 - uy * head * 0.8}
                      stroke={INK.truth}
                      strokeWidth={widthPx}
                      strokeLinecap="round"
                    />
                    <polygon
                      points={`${x1},${y1} ${x1 - ux * head - uy * head * 0.55},${y1 - uy * head + ux * head * 0.55} ${x1 - ux * head + uy * head * 0.55},${y1 - uy * head - ux * head * 0.55}`}
                      fill={INK.truth}
                    />
                    <text
                      x={(x0 + x1) / 2 - uy * 13}
                      y={(y0 + y1) / 2 + ux * 13 + 4}
                      textAnchor="middle"
                      fontSize={11}
                      fill={INK.dim}
                      stroke={INK.background}
                      strokeWidth={3}
                      paintOrder="stroke"
                    >
                      {fixed(arrow.strength, 2)}
                    </text>
                  </>
                ) : (
                  <line x1={x0} y1={y0} x2={x1} y2={y1} stroke={INK.muted} strokeWidth={1} strokeDasharray="3 5" opacity={0.6} />
                )}
              </g>
            );
          })}
          {(['x', 'y', 'z'] as NodeId[]).map((id) => {
            const [cx, cy] = nodes[id];
            const isZ = id === 'z';
            return (
              <g
                key={id}
                className="cursor-grab active:cursor-grabbing"
                onPointerDown={(e) => {
                  dragging.current = id;
                  e.currentTarget.setPointerCapture(e.pointerId);
                }}
                onPointerMove={(e) => {
                  if (dragging.current !== id) return;
                  const p = svgPoint(e);
                  if (p) setNodes((current) => ({ ...current, [id]: p }));
                }}
                onPointerUp={() => {
                  dragging.current = null;
                }}
                onPointerCancel={() => {
                  dragging.current = null;
                }}
              >
                {isZ && conditioned && (
                  <rect
                    x={cx - NODE_R - 6}
                    y={cy - NODE_R - 6}
                    width={2 * NODE_R + 12}
                    height={2 * NODE_R + 12}
                    rx={6}
                    fill="none"
                    stroke={INK.estimate}
                    strokeWidth={2}
                  />
                )}
                <circle
                  cx={cx}
                  cy={cy}
                  r={NODE_R}
                  fill={isZ ? 'url(#causation-z-ramp)' : '#0f172a'}
                  stroke={isZ ? Z_HIGH : INK.data}
                  strokeWidth={2}
                />
                <text
                  x={cx}
                  y={cy + 7}
                  textAnchor="middle"
                  fontSize={20}
                  fontWeight={700}
                  fill={isZ ? '#0a0a1a' : INK.text}
                >
                  {id.toUpperCase()}
                </text>
                {names[id] && (
                  <text
                    x={cx}
                    y={cy + NODE_R + 15}
                    textAnchor="middle"
                    fontSize={11}
                    fill={INK.dim}
                    stroke={INK.background}
                    strokeWidth={3}
                    paintOrder="stroke"
                  >
                    {names[id]}
                  </text>
                )}
              </g>
            );
          })}
          {conditioned && (
            <text x={VIEW_W / 2} y={VIEW_H - 6} textAnchor="middle" fontSize={11} fill={INK.estimate}>
              {analysis === 'adjust' ? 'boxed: Z is adjusted for' : 'boxed: the sample is selected on Z'}
            </text>
          )}
        </svg>
        <canvas
          ref={canvasRef}
          className="block w-full"
          style={{ height: HEIGHT }}
          role="img"
          aria-label={`Scatter of Y against X for ${count(POINTS)} simulated cases, coloured by Z. Built-in effect of X on Y ${fixed(truth)}; slope of Y on X ${fixed(rawSlope)}; slope after adjusting for Z ${fixed(adjustedSlope)}${selecting ? `; slope among the ${count(kept.length)} selected cases ${fixed(selectedFit.slope)}` : ''}.`}
        />
      </div>
      <DemoControls>
        <OptionGroup<PresetId | 'custom'>
          aria-label="Preset diagram"
          value={preset}
          onValueChange={(id) => id !== 'custom' && choosePreset(id)}
          options={(Object.keys(PRESETS) as PresetId[]).map((id) => ({ value: id, label: PRESETS[id].label }))}
        />
        <div className="grid gap-4 sm:grid-cols-3">
          <div className="space-y-2">
            <OptionGroup<XZ>
              aria-label="Arrow between Z and X"
              value={wiring.xz}
              onValueChange={(v) => changeWiring({ xz: v }, 'xz')}
              options={[
                { value: 'none', label: 'no arrow' },
                { value: 'zx', label: 'Z → X' },
                { value: 'xz', label: 'X → Z' },
              ]}
            />
            <LabeledSlider
              label="strength between Z and X"
              value={wiring.sXZ}
              displayValue={fixed(wiring.sXZ, 1)}
              min={-1.2}
              max={1.2}
              step={0.1}
              disabled={wiring.xz === 'none'}
              onValueChange={(v) => changeWiring({ sXZ: v }, 'strength')}
            />
          </div>
          <div className="space-y-2">
            <OptionGroup<YZ>
              aria-label="Arrow between Z and Y"
              value={wiring.yz}
              onValueChange={(v) => changeWiring({ yz: v }, 'yz')}
              options={[
                { value: 'none', label: 'no arrow' },
                { value: 'zy', label: 'Z → Y' },
                { value: 'yz', label: 'Y → Z' },
              ]}
            />
            <LabeledSlider
              label="strength between Z and Y"
              value={wiring.sYZ}
              displayValue={fixed(wiring.sYZ, 1)}
              min={-1.2}
              max={1.2}
              step={0.1}
              disabled={wiring.yz === 'none'}
              onValueChange={(v) => changeWiring({ sYZ: v }, 'strength')}
            />
          </div>
          <div className="space-y-2">
            <OptionGroup<'off' | 'on'>
              aria-label="Arrow from X to Y"
              value={wiring.xy ? 'on' : 'off'}
              onValueChange={(v) => changeWiring({ xy: v === 'on' }, 'xy')}
              options={[
                { value: 'off', label: 'no arrow' },
                { value: 'on', label: 'X → Y' },
              ]}
            />
            <LabeledSlider
              label="strength of X → Y"
              value={wiring.sXY}
              displayValue={fixed(wiring.sXY, 2)}
              min={-1.2}
              max={1.2}
              step={0.1}
              disabled={!wiring.xy}
              onValueChange={(v) => changeWiring({ sXY: v }, 'strength')}
            />
          </div>
        </div>
        <div className="grid gap-4 sm:grid-cols-[auto_1fr] sm:items-end">
          <OptionGroup<Analysis>
            aria-label="Analysis"
            value={analysis}
            onValueChange={setAnalysis}
            options={[
              { value: 'raw', label: 'Everyone' },
              { value: 'adjust', label: 'Adjust for Z' },
              { value: 'top', label: 'Only high Z' },
              { value: 'band', label: 'A thin slice of Z' },
            ]}
          />
          {analysis === 'top' && (
            <LabeledSlider
              label="keep the cases with the highest Z"
              value={topPercent}
              displayValue={`top ${topPercent}%`}
              min={5}
              max={100}
              step={5}
              onValueChange={setTopPercent}
              tone="amber"
            />
          )}
          {analysis === 'band' && (
            <LabeledSlider
              label="where the slice sits (percentile of Z)"
              value={bandCentre}
              displayValue={`${bandCentre}th percentile ± ${BAND_HALF_WIDTH}`}
              min={10}
              max={90}
              step={5}
              onValueChange={setBandCentre}
              tone="amber"
            />
          )}
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <ActionButton onClick={() => setSeed((s) => s + 1)}>New data</ActionButton>
          <ActionButton onClick={() => setNodes(START_NODES)}>Tidy the diagram</ActionButton>
        </div>

        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={fixed(truth)} label="true effect on Y of raising X by 1, built into the simulation" />
          <DemoStat value={fixed(rawSlope)} label="slope of Y on X using everyone" tone="amber" alarming={!rawRight} />
          <DemoStat
            value={fixed(adjustedSlope)}
            label="slope of Y on X after adjusting for Z (regression on both)"
            tone="amber"
            alarming={!adjustedRight}
          />
          <DemoStat
            value={selecting ? fixed(selectedFit.slope) : '—'}
            label={
              selecting
                ? `slope among the ${count(kept.length)} cases kept (correlation ${fixed(selectedFit.r)})`
                : 'slope within a selected part of Z (choose “Only high Z” or a slice)'
            }
            tone="amber"
            alarming={selecting && !selectedRight}
          />
        </div>

        <DemoCallout tone={cycleNote ? 'rose' : undefined}>
          {cycleNote && (
            <>
              That arrow would have closed a circle (X → Y → Z → X), so another arrow was removed: a causal diagram
              cannot loop back on itself.{' '}
            </>
          )}
          {preset !== 'custom' && <>{PRESETS[preset].story} </>}
          {junction === 'fork' && (
            <>
              Z is a common cause of X and Y. Using everyone gives {fixed(rawSlope)} where the truth is{' '}
              {fixed(truth)}; adjusting for Z, or looking within a thin slice of it, gives the truth back.
            </>
          )}
          {junction === 'chain' && (
            <>
              Z lies on the path from X to Y. Using everyone gives the total effect, {fixed(truth)}. Adjusting for Z
              gives {fixed(adjustedSlope)}, which is only the X → Y arrow that bypasses Z
              {diagram.xy === 0 ? ' (there is none here), so a real effect disappears.' : '.'}
            </>
          )}
          {junction === 'collider' && (
            <>
              Z is a common effect of X and Y. Using everyone gives the truth. Adjust for Z, or keep only the cases
              with high Z, and X and Y become {diagram.xz * diagram.yz > 0 ? 'negatively' : 'positively'} related{' '}
              {diagram.xy === 0 ? 'although neither affects the other' : 'beyond the real effect'}: among cases with
              the same Z, more of one cause has to go with less of the other.
            </>
          )}
          {junction === 'reverse' && (
            <>
              Here Y causes X, by way of Z. The correlation is real ({fixed(theory.correlation)}) and changing X would
              still do nothing to Y: the arrow points the other way.
            </>
          )}
          {junction === 'other' && (
            <>
              Z does not connect X and Y by two arrows here, so nothing is confounded: the slope using everyone
              estimates the built-in effect, {fixed(truth)}.
            </>
          )}
        </DemoCallout>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[440px] text-sm">
            <thead>
              <tr className="border-b text-left text-xs text-muted-foreground">
                <th className="py-1 pr-3 font-medium">Z is a</th>
                <th className="py-1 pr-3 font-medium">Shape</th>
                <th className="py-1 font-medium">What to do about Z</th>
              </tr>
            </thead>
            <tbody>
              {tableRows.map((row) => (
                <tr key={row.id} className={row.id === junction ? 'bg-primary/10' : undefined}>
                  <td className="py-1.5 pr-3 font-medium">{row.name}</td>
                  <td className="whitespace-nowrap py-1.5 pr-3 font-mono text-xs">{row.shape}</td>
                  <td className="py-1.5 text-muted-foreground">{row.advice}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <DemoNote>
          Everything here is simulated: {count(POINTS)} cases in which each variable is the sum of its causes times
          the arrow strengths, plus independent normal noise. Click a link in the diagram to change its arrow, or use
          the buttons; drag the circles to rearrange them. Dots are coloured by Z, from indigo (low) through teal to
          yellow (high); grey dots are cases an analysis has left out. The dashed white line is the truth: what
          moving X by hand would do to Y. Amber is the analyst’s fitted line, and under “Adjust for Z” the short
          coloured lines are fits within five equal slices of Z.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
