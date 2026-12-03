'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ActionButton,
  DemoCallout,
  DemoControls,
  DemoFrame,
  DemoNote,
  DemoStat,
  LabeledSlider,
} from '@/components/shared/DemoControls';
import { discountWeights, effectiveHorizon } from '@/lib/rl/returns';
import {
  INK,
  SERIES,
  disc,
  drawAxes,
  label,
  makePlot,
  pointerPos,
  superscript,
  useCanvas,
  useTrainingLoop,
  type Plot,
} from '../shared/canvas';
import { GridworldCanvas, type GridLayout } from '../shared/GridworldCanvas';
import { BRIDGE_DEFAULTS, bridgeRoute, gammaFromSlider, sliderFromGamma, type Route } from './worlds';

/**
 * The Discount Factor: the bridge world solved live. Turn γ, slip and the
 * step reward and the optimal policy (value iteration, then greedy) is
 * recomputed on every change; the most likely path from the start shows
 * whether the agent risks the bridge or walks around. A phase map over
 * (slip, γ) shows where the decision flips, and a strip chart shows the
 * discount weights γᵗ with the effective horizon 1 / (1 − γ).
 */

const ROUTE_COLOUR: Record<Route, string> = {
  bridge: SERIES[2],
  around: SERIES[0],
  nowhere: '#475569',
};

const ROUTE_TEXT: Record<Route, string> = {
  bridge: 'takes the bridge',
  around: 'goes around',
  nowhere: 'goes nowhere',
};

const SLIP_MAX = 0.4;
const U_MAX = 3;
const MAP_COLS = 41; // slip 0, 0.01, …, 0.4
const MAP_ROWS = 31; // log₁₀ H = 0, 0.1, …, 3
const BRIDGE_STEPS = 6;
const DETOUR_STEPS = 10;
const STRIP_T = 60;

const ROUTE_CODE: Record<Route, number> = { bridge: 1, around: 2, nowhere: 3 };
const CODE_ROUTE: Route[] = ['nowhere', 'bridge', 'around', 'nowhere'];

function fmtGamma(g: number): string {
  if (g === 0) return '0';
  if (g >= 0.995) return g.toFixed(3);
  return g.toFixed(2);
}

function signed(v: number, digits = 2): string {
  return (v < 0 ? '−' : '') + Math.abs(v).toFixed(digits);
}

const GAMMA_TICKS: [number, string][] = [
  [0, '0'],
  [Math.log10(2), '0.5'],
  [1, '0.9'],
  [2, '0.99'],
  [3, '0.999'],
];

export function DiscountDial() {
  const [u, setU] = useState(sliderFromGamma(BRIDGE_DEFAULTS.gamma));
  const [slip, setSlip] = useState(BRIDGE_DEFAULTS.slip);
  const [stepReward, setStepReward] = useState(BRIDGE_DEFAULTS.stepReward);
  const gamma = gammaFromSlider(u);

  const analysis = useMemo(() => bridgeRoute(gamma, slip, stepReward), [gamma, slip, stepReward]);
  const { spec, V, policy, path, route, iterations } = analysis;
  const H = effectiveHorizon(gamma);

  // ---- phase map over (slip, γ), filled progressively for the current step reward
  const mapRef = useRef<Uint8Array>(new Uint8Array(MAP_COLS * MAP_ROWS));
  const mapNextRef = useRef(0);
  const [mapTick, setMapTick] = useState(0);
  const [mapRunning, setMapRunning] = useState(true);

  useEffect(() => {
    mapRef.current = new Uint8Array(MAP_COLS * MAP_ROWS);
    mapNextRef.current = 0;
    setMapRunning(true);
    setMapTick((t) => t + 1);
  }, [stepReward]);

  useTrainingLoop(
    (budget) => {
      const t0 = performance.now();
      const map = mapRef.current;
      while (mapNextRef.current < map.length && performance.now() - t0 < budget) {
        const k = mapNextRef.current++;
        const col = k % MAP_COLS;
        const row = Math.floor(k / MAP_COLS);
        const s = (col / (MAP_COLS - 1)) * SLIP_MAX;
        const g = gammaFromSlider((row / (MAP_ROWS - 1)) * U_MAX);
        map[k] = ROUTE_CODE[bridgeRoute(g, s, stepReward).route];
      }
      setMapTick((t) => t + 1);
      return mapNextRef.current < map.length;
    },
    mapRunning,
    { budgetMs: 8, onDone: () => setMapRunning(false) }
  );

  const mapPlotRef = useRef<Plot | null>(null);
  const mapRef2 = useCanvas(
    (ctx, w, h) => {
      const plot = makePlot(w, h, [0, SLIP_MAX], [0, U_MAX], { left: 48, right: 12, top: 26, bottom: 38 });
      mapPlotRef.current = plot;
      const map = mapRef.current;
      const cw = plot.width / (MAP_COLS - 1);
      const ch = plot.height / (MAP_ROWS - 1);
      for (let k = 0; k < map.length; k++) {
        if (!map[k]) continue;
        const col = k % MAP_COLS;
        const row = Math.floor(k / MAP_COLS);
        const x = plot.x((col / (MAP_COLS - 1)) * SLIP_MAX) - cw / 2;
        const y = plot.y((row / (MAP_ROWS - 1)) * U_MAX) - ch / 2;
        ctx.fillStyle = ROUTE_COLOUR[CODE_ROUTE[map[k]]];
        ctx.globalAlpha = 0.55;
        ctx.fillRect(Math.max(plot.left, x), Math.max(plot.top, y), cw + 0.5, ch + 0.5);
      }
      ctx.globalAlpha = 1;
      drawAxes(
        ctx,
        plot,
        [0, 0.1, 0.2, 0.3, 0.4],
        GAMMA_TICKS.map((t) => t[0]),
        {
          xLabel: 'slip probability',
          fmtX: (v) => v.toFixed(1),
          fmtY: (v) => GAMMA_TICKS.find((t) => Math.abs(t[0] - v) < 1e-9)?.[1] ?? '',
        }
      );
      label(ctx, 'γ', 10, plot.top + plot.height / 2, INK.text);
      // crosshair
      const px = plot.x(slip);
      const py = plot.y(u);
      ctx.strokeStyle = INK.policy;
      ctx.lineWidth = 1;
      ctx.setLineDash([3, 3]);
      ctx.beginPath();
      ctx.moveTo(px, plot.top);
      ctx.lineTo(px, plot.top + plot.height);
      ctx.moveTo(plot.left, py);
      ctx.lineTo(plot.left + plot.width, py);
      ctx.stroke();
      ctx.setLineDash([]);
      disc(ctx, px, py, 7, INK.background);
      disc(ctx, px, py, 5, ROUTE_COLOUR[route]);
      ctx.strokeStyle = INK.policy;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(px, py, 7, 0, 2 * Math.PI);
      ctx.stroke();
      // legend
      let lx = plot.left;
      for (const r of ['bridge', 'around', 'nowhere'] as Route[]) {
        ctx.fillStyle = ROUTE_COLOUR[r];
        ctx.fillRect(lx, 8, 10, 10);
        label(ctx, ROUTE_TEXT[r], lx + 14, 13, INK.dim);
        lx += ctx.measureText(ROUTE_TEXT[r]).width + 30;
      }
      const done = mapNextRef.current / mapRef.current.length;
      if (done < 1) label(ctx, `solving ${Math.round(done * 100)}%`, plot.left + plot.width - 4, plot.top + 10, INK.dim, 'right');
    },
    [mapTick, slip, u, route]
  );

  const dragMap = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const plot = mapPlotRef.current;
    if (!plot) return;
    const [px, py] = pointerPos(e);
    const sx = Math.max(0, Math.min(SLIP_MAX, plot.xInv(px)));
    const uy = Math.max(0, Math.min(U_MAX, ((plot.top + plot.height - py) / plot.height) * U_MAX));
    setSlip(Math.round(sx * 100) / 100);
    setU(Math.round(uy * 100) / 100);
  };

  // ---- discount-weight strip chart
  const weights = useMemo(() => discountWeights(gamma, STRIP_T), [gamma]);
  const stripRef = useCanvas(
    (ctx, w, h) => {
      const plot = makePlot(w, h, [-0.5, STRIP_T + 0.5], [0, 1.05], { left: 48, right: 16, top: 14, bottom: 34 });
      drawAxes(ctx, plot, [0, 10, 20, 30, 40, 50, 60], [0, 0.5, 1], {
        xLabel: 'steps into the future, t',
        fmtY: (v) => v.toFixed(1),
      });
      label(ctx, 'γᵗ', 12, plot.top + plot.height / 2, INK.text);
      const bw = Math.max(1, (plot.width / (STRIP_T + 1)) * 0.7);
      for (let t = 0; t <= STRIP_T; t++) {
        const x = plot.x(t);
        const y = plot.y(weights[t]);
        let colour = 'rgba(226, 232, 240, 0.45)';
        if (t === BRIDGE_STEPS) colour = ROUTE_COLOUR.bridge;
        else if (t === DETOUR_STEPS) colour = ROUTE_COLOUR.around;
        else if (t === 20) colour = INK.agent;
        ctx.fillStyle = colour;
        ctx.fillRect(x - bw / 2, y, bw, plot.y(0) - y);
      }
      // effective horizon
      if (H <= STRIP_T) {
        const x = plot.x(H);
        ctx.strokeStyle = INK.truth;
        ctx.setLineDash([5, 4]);
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(x, plot.top);
        ctx.lineTo(x, plot.top + plot.height);
        ctx.stroke();
        ctx.setLineDash([]);
        label(ctx, `horizon 1/(1 − γ) = ${H.toFixed(H < 10 ? 1 : 0)}`, x + 5, plot.top + 10, INK.truth);
      } else {
        label(ctx, `horizon 1/(1 − γ) = ${H.toFixed(0)} →`, plot.left + plot.width - 4, plot.top + 10, INK.truth, 'right');
      }
      label(ctx, `bridge arrives (t = ${BRIDGE_STEPS})`, plot.x(BRIDGE_STEPS) + 4, plot.y(Math.max(weights[BRIDGE_STEPS], 0.02)) - 22, ROUTE_COLOUR.bridge);
      label(ctx, `detour arrives (t = ${DETOUR_STEPS})`, plot.x(DETOUR_STEPS) + 4, plot.y(Math.max(weights[DETOUR_STEPS], 0.02)) - 8, ROUTE_COLOUR.around);
    },
    [weights, H]
  );

  // ---- most likely path and route annotation over the grid
  const overlay = (ctx: CanvasRenderingContext2D, L: GridLayout) => {
    if (path.length > 1) {
      ctx.save();
      ctx.strokeStyle = ROUTE_COLOUR[route];
      ctx.lineWidth = Math.max(3, L.cell * 0.09);
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.globalAlpha = 0.9;
      ctx.setLineDash(route === 'nowhere' ? [6, 6] : []);
      ctx.beginPath();
      path.forEach((s, i) => {
        const [x, y] = L.center(s);
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      });
      ctx.stroke();
      ctx.restore();
      for (const s of path) {
        const [x, y] = L.center(s);
        disc(ctx, x, y, Math.max(2.5, L.cell * 0.06), ROUTE_COLOUR[route]);
      }
    }
    const [sx, sy] = L.center(path[0]);
    disc(ctx, sx, sy, L.cell * 0.2, INK.agent);
    // Annotation above the top row of the world.
    const text =
      route === 'bridge'
        ? `takes the bridge: ${BRIDGE_STEPS} steps, one slip from a pit`
        : route === 'around'
          ? `goes around: ${DETOUR_STEPS} steps, away from the pits`
          : 'goes nowhere: the goal is too far away to matter';
    label(ctx, text, L.ox + (L.cell * spec.width) / 2, L.oy + L.cell * 0.5, ROUTE_COLOUR[route], 'center', 'bold 13px ui-sans-serif, system-ui');
  };

  const g20 = gamma ** 20;
  const vStart = V[path[0]];
  const pBridge = (1 - slip / 2) ** BRIDGE_STEPS;

  return (
    <DemoFrame>
      <div className="grid bg-[#0a0a1a] md:grid-cols-[3fr_2fr]">
        <GridworldCanvas
          spec={spec}
          height={300}
          values={V}
          valueScale={1}
          showNumbers
          policy={policy}
          overlay={overlay}
          deps={[path, route]}
        />
        <canvas
          ref={mapRef2}
          className="block w-full cursor-crosshair touch-none"
          style={{ height: 300 }}
          onPointerDown={(e) => {
            e.currentTarget.setPointerCapture(e.pointerId);
            dragMap(e);
          }}
          onPointerMove={(e) => {
            if (e.buttons) dragMap(e);
          }}
          role="img"
          aria-label="Phase map of the optimal route over slip probability and discount factor. Click to choose settings."
        />
        <canvas ref={stripRef} className="block w-full md:col-span-2" style={{ height: 150 }} role="img" aria-label="Discount weights gamma to the t" />
      </div>
      <DemoControls>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
          <DemoStat value={fmtGamma(gamma)} label="discount γ" />
          <DemoStat value={Number.isFinite(H) ? H.toFixed(H < 10 ? 1 : 0) : '∞'} label="effective horizon 1/(1 − γ)" />
          <DemoStat value={signed(vStart)} label="V*(start)" />
          <DemoStat value={ROUTE_TEXT[route]} label="optimal route" />
          <DemoStat value={iterations} label="value-iteration sweeps" />
        </div>
        <DemoCallout>
          A reward 20 steps away is worth γ²⁰ = {g20 < 0.005 && g20 > 0 ? g20.toExponential(1) : g20.toFixed(2)} now. The
          goal is worth γ{superscript(BRIDGE_STEPS)} = {(gamma ** BRIDGE_STEPS).toFixed(2)} via the bridge and γ
          {superscript(DETOUR_STEPS)} = {(gamma ** DETOUR_STEPS).toFixed(2)} via the detour, but the bridge walker survives
          its {BRIDGE_STEPS} steps beside the pits only with probability about {pBridge.toFixed(2)}.{' '}
          {route === 'bridge' && 'Here the time saved is worth the risk.'}
          {route === 'around' && 'Here the risk outweighs the time saved.'}
          {route === 'nowhere' && 'With so short a horizon, no route home is worth starting.'}
        </DemoCallout>
        <div className="grid gap-4 sm:grid-cols-3">
          <LabeledSlider
            label="Discount γ"
            value={u}
            min={0}
            max={U_MAX}
            step={0.01}
            displayValue={fmtGamma(gamma)}
            onValueChange={setU}
          />
          <LabeledSlider
            label="Slip probability"
            value={slip}
            min={0}
            max={SLIP_MAX}
            step={0.01}
            displayValue={slip.toFixed(2)}
            onValueChange={setSlip}
          />
          <LabeledSlider
            label="Step reward"
            value={stepReward}
            min={-0.2}
            max={0}
            step={0.01}
            displayValue={signed(stepReward)}
            onValueChange={setStepReward}
          />
        </div>
        <div className="flex flex-wrap gap-2">
          <ActionButton onClick={() => setU(0)}>Myopic: γ = 0</ActionButton>
          <ActionButton
            onClick={() => {
              setU(sliderFromGamma(BRIDGE_DEFAULTS.gamma));
              setSlip(BRIDGE_DEFAULTS.slip);
              setStepReward(BRIDGE_DEFAULTS.stepReward);
            }}
          >
            Defaults
          </ActionButton>
          <ActionButton onClick={() => setU(2)}>Far-sighted: γ = 0.99</ActionButton>
          <ActionButton onClick={() => setSlip(0.3)}>Icy: slip 0.3</ActionButton>
        </div>
        <DemoNote>
          Cells are coloured by the optimal value V* (emerald good, rose bad) with the greedy policy’s arrows; the thick
          line is the most likely path from the start. The map on the right solves the world for every slip and γ at
          the current step reward: amber where the agent takes the bridge, sky where it goes around, grey where it never
          heads for the goal. Click or drag on it to jump there. The γ slider moves evenly in log horizon.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
