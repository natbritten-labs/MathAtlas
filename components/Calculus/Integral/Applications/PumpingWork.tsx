'use client';

import React, { useMemo, useState } from 'react';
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
  INK,
  clamp,
  clear,
  drawAxes,
  drawFunction,
  drawLabel,
  drawScreenText,
  drawSegment,
  makeView,
  useAnimationFrame,
  useCanvas,
  type PlotView,
} from '@/components/Calculus/shared/plot';
import {
  GRAVITY,
  TANKS,
  WATER_DENSITY,
  pumpingLayers,
  pumpingWork,
  springWork,
  type TankShape,
} from '@/lib/calculus/applications';

/**
 * Work as an integral. Water in a tank is cut into horizontal layers; the
 * layer at height y has volume A(y)Δy, weighs ρgA(y)Δy newtons, and must be
 * lifted (h − y) metres to the outlet, so W = ∫₀ᵈ ρg A(y)(h − y) dy. Press
 * Pump and the layers leave one at a time, top first, while a running tally
 * adds up the work. The second mode stretches a Hooke’s-law spring, where
 * the work ∫₀ˣ ks ds is the area of a triangle.
 */

const HEIGHT = 440;

type Mode = 'tank' | 'spring';

/** Trace the side view of a layer [y0, y1] of the tank, shifted up by `lift`. */
function layerPath(ctx: CanvasRenderingContext2D, view: PlotView, hw: (y: number) => number, y0: number, y1: number, lift: number) {
  const steps = 6;
  ctx.beginPath();
  for (let i = 0; i <= steps; i++) {
    const y = y0 + ((y1 - y0) * i) / steps;
    const px = view.sx(-hw(y));
    const py = view.sy(y + lift);
    if (i) ctx.lineTo(px, py);
    else ctx.moveTo(px, py);
  }
  for (let i = steps; i >= 0; i--) {
    const y = y0 + ((y1 - y0) * i) / steps;
    ctx.lineTo(view.sx(hw(y)), view.sy(y + lift));
  }
  ctx.closePath();
}

export function PumpingWork() {
  const [mode, setMode] = useState<Mode>('tank');
  const [shape, setShape] = useState<TankShape>('cylinder');
  const [depthFrac, setDepthFrac] = useState(1);
  const [spout, setSpout] = useState(0); // metres above the rim
  const [n, setN] = useState(10);
  const [progress, setProgress] = useState(0); // layers pumped, fractional
  const [playing, setPlaying] = useState(false);
  const [selected, setSelected] = useState(0); // layer index from the top, when not pumping
  const [k, setK] = useState(200);
  const [stretch, setStretch] = useState(0.4);

  const tank = TANKS[shape];
  const depth = Math.max(0.05, depthFrac * tank.height);
  const outlet = tank.height + spout;
  const layers = useMemo(() => pumpingLayers(tank, depth, outlet, n), [tank, depth, outlet, n]);
  const exact = useMemo(() => pumpingWork(tank, depth, outlet), [tank, depth, outlet]);
  const riemann = layers.reduce((s, l) => s + l.work, 0);

  // layers leave top first: order j = 0 is layer n − 1
  const pumping = playing || progress > 0;
  const current = pumping ? Math.min(n - 1, Math.floor(progress)) : selected;
  const phase = pumping ? (progress >= n ? 1 : progress - Math.floor(progress)) : 0;
  const RISE = 0.78; // fraction of each layer’s turn spent rising
  let tally = 0;
  for (let j = 0; j < Math.min(n, Math.floor(progress)); j++) tally += layers[n - 1 - j].work;
  if (pumping && progress < n) tally += layers[n - 1 - current].work * Math.min(1, phase / RISE);
  const hl = layers[n - 1 - clamp(current, 0, n - 1)];

  useAnimationFrame((dt) => {
    setProgress((p) => {
      const next = p + dt * Math.max(0.8, n / 9);
      if (next >= n) {
        setPlaying(false);
        return n;
      }
      return next;
    });
  }, playing && mode === 'tank');

  const maxDensity = useMemo(() => {
    let m = 0;
    for (let i = 0; i <= 100; i++) {
      const y = (depth * i) / 100;
      m = Math.max(m, (WATER_DENSITY * GRAVITY * tank.area(y) * (outlet - y)) / 1000);
    }
    return m || 1;
  }, [tank, depth, outlet]);

  const { canvasRef } = useCanvas(
    (ctx, width, height) => {
      clear(ctx, { width, height });
      if (mode === 'spring') {
        drawSpring(ctx, width, height, k, stretch, n);
        return;
      }
      const wide = width >= 560;
      const tankW = wide ? Math.round(width * 0.56) : width;
      const tankH = wide ? height : Math.round(height * 0.6);
      let maxHW = 0;
      for (let i = 0; i <= 40; i++) maxHW = Math.max(maxHW, tank.halfWidth((tank.height * i) / 40));
      const yMin = -0.35;
      const yMax = outlet + 0.7;
      const view = makeView({ xMin: -maxHW - 0.6, xMax: maxHW + 1.6, yMin, yMax }, tankW, tankH, { equal: true });

      ctx.save();
      ctx.beginPath();
      ctx.rect(0, 0, tankW, tankH);
      ctx.clip();
      // ground
      ctx.fillStyle = 'rgba(148, 163, 184, 0.10)';
      ctx.fillRect(0, view.sy(0), tankW, tankH - view.sy(0));
      // height ticks on the left
      ctx.fillStyle = INK.muted;
      ctx.font = '10px ui-sans-serif, system-ui, sans-serif';
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      for (let y = 0; y <= outlet + 1e-9; y += 0.5) {
        const py = view.sy(y);
        ctx.fillRect(4, py, 6, 1);
        if (Math.abs(y - Math.round(y)) < 1e-9) ctx.fillText(`${y} m`, 13, py);
      }

      // water still in the tank
      for (let i = 0; i < n; i++) {
        const j = n - 1 - i;
        const l = layers[i];
        const gone = pumping && (j < Math.floor(progress) || progress >= n);
        if (gone || (pumping && j === current)) continue;
        const isSel = !pumping && j === selected;
        layerPath(ctx, view, tank.halfWidth, l.y0, l.y1, 0);
        ctx.fillStyle = isSel ? 'rgba(253, 230, 138, 0.55)' : i % 2 ? 'rgba(56, 189, 248, 0.42)' : 'rgba(56, 189, 248, 0.32)';
        ctx.fill();
      }
      // the layer on its way out
      if (pumping && progress < n) {
        const l = hl;
        const rise = Math.min(1, phase / RISE);
        const lift = (outlet - l.y1 + 0.02) * (1 - (1 - rise) ** 2);
        const out = phase > RISE ? (phase - RISE) / (1 - RISE) : 0;
        ctx.save();
        ctx.globalAlpha = 1 - out;
        ctx.translate(out * (view.sx(maxHW + 1.4) - view.sx(0)), 0);
        layerPath(ctx, view, tank.halfWidth, l.y0, l.y1, lift);
        ctx.fillStyle = 'rgba(253, 230, 138, 0.75)';
        ctx.fill();
        ctx.restore();
        drawSegment(ctx, view, maxHW + 0.25, l.y, maxHW + 0.25, l.y + lift, { color: INK.highlight, width: 1.5, dash: [3, 3] });
      }
      // tank wall
      ctx.strokeStyle = INK.white;
      ctx.lineWidth = 2.25;
      ctx.beginPath();
      for (let i = 40; i >= 0; i--) {
        const y = (tank.height * i) / 40;
        const px = view.sx(-tank.halfWidth(y));
        if (i === 40) ctx.moveTo(px, view.sy(y));
        else ctx.lineTo(px, view.sy(y));
      }
      for (let i = 0; i <= 40; i++) {
        const y = (tank.height * i) / 40;
        ctx.lineTo(view.sx(tank.halfWidth(y)), view.sy(y));
      }
      ctx.stroke();
      // pipe and spout
      drawSegment(ctx, view, 0, 0.08, 0, outlet, { color: 'rgba(203, 213, 225, 0.7)', width: 3 });
      drawSegment(ctx, view, 0, outlet, maxHW + 1.3, outlet, { color: 'rgba(203, 213, 225, 0.7)', width: 3 });
      drawLabel(ctx, view, `outlet h = ${outlet.toFixed(2)} m`, maxHW + 1.3, outlet, { align: 'right', dx: 0, dy: -6, color: INK.text });
      // the highlighted layer’s lift
      if (!pumping) {
        drawSegment(ctx, view, maxHW + 0.25, hl.y, maxHW + 0.25, outlet, { color: INK.highlight, width: 1.5, dash: [3, 3] });
        drawLabel(ctx, view, `lift ${hl.lift.toFixed(2)} m`, maxHW + 0.25, (hl.y + outlet) / 2, { color: INK.highlight, dx: 5, dy: 0, baseline: 'middle' });
      }
      drawScreenText(ctx, `${tank.label}: ${tank.dims}`, 10, 8, { color: INK.text });
      ctx.restore();

      // ---- the integrand ρgA(y)(h − y), with y running up the side like the tank
      const ox = wide ? tankW : 0;
      const oy = wide ? 0 : tankH;
      const cw = width - ox;
      const ch = height - oy;
      ctx.save();
      ctx.translate(ox, oy);
      ctx.fillStyle = INK.panel;
      ctx.fillRect(0, 0, cw, ch);
      ctx.beginPath();
      ctx.rect(0, 0, cw, ch);
      ctx.clip();
      const chart = wide
        ? makeView({ xMin: -maxDensity * 0.08, xMax: maxDensity * 1.18, yMin, yMax }, cw, ch)
        : makeView({ xMin: -maxDensity * 0.08, xMax: maxDensity * 1.18, yMin: -depth * 0.12, yMax: depth * 1.18 }, cw, ch);
      drawAxes(ctx, chart, { xLabel: 'kJ per m', yLabel: 'y' });
      for (let i = 0; i < n; i++) {
        const l = layers[i];
        const j = n - 1 - i;
        const v = l.work / 1000 / (l.y1 - l.y0);
        const done = pumping && (j < Math.floor(progress) || progress >= n);
        const isCur = j === current && !(pumping && progress >= n);
        ctx.fillStyle = isCur ? 'rgba(253, 230, 138, 0.75)' : done ? 'rgba(129, 140, 248, 0.6)' : 'rgba(129, 140, 248, 0.22)';
        const x0 = chart.sx(0);
        const top = chart.sy(l.y1);
        ctx.fillRect(x0, top, chart.sx(v) - x0, chart.sy(l.y0) - top - 0.5);
      }
      // the curve x = ρgA(y)(h − y)/1000 traced up the y-axis
      ctx.strokeStyle = INK.f;
      ctx.lineWidth = 2;
      ctx.beginPath();
      for (let i = 0; i <= 120; i++) {
        const y = (depth * i) / 120;
        const v = (WATER_DENSITY * GRAVITY * tank.area(y) * (outlet - y)) / 1000;
        if (i) ctx.lineTo(chart.sx(v), chart.sy(y));
        else ctx.moveTo(chart.sx(v), chart.sy(y));
      }
      ctx.stroke();
      drawScreenText(ctx, 'ρg·A(y)·(h − y)', cw - 8, 8, { color: INK.f, align: 'right' });
      drawScreenText(ctx, 'bar area = work for that layer', cw - 8, 26, { color: INK.areaStrong, align: 'right', font: '11px ui-sans-serif, system-ui, sans-serif' });
      ctx.restore();
      ctx.strokeStyle = INK.gridStrong;
      ctx.beginPath();
      if (wide) {
        ctx.moveTo(tankW + 0.5, 0);
        ctx.lineTo(tankW + 0.5, height);
      } else {
        ctx.moveTo(0, tankH + 0.5);
        ctx.lineTo(width, tankH + 0.5);
      }
      ctx.stroke();
    },
    [mode, tank, depth, outlet, n, layers, progress, pumping, current, phase, selected, hl, maxDensity, k, stretch]
  );

  const kJ = (j: number) => `${(j / 1000).toFixed(1)} kJ`;

  return (
    <DemoFrame>
      <canvas
        ref={canvasRef}
        role="img"
        aria-label={
          mode === 'tank'
            ? `${tank.label} holding water ${depth.toFixed(2)} m deep, cut into ${n} layers, pumped to ${outlet.toFixed(2)} m`
            : `A spring with stiffness ${k} newtons per metre stretched ${stretch.toFixed(2)} m, and the force against stretch`
        }
        className="block w-full"
        style={{ height: HEIGHT }}
      />
      <DemoControls>
        <OptionGroup<Mode>
          aria-label="Mode"
          value={mode}
          onValueChange={(m) => {
            setMode(m);
            setPlaying(false);
          }}
          options={[
            { value: 'tank', label: 'Pump out a tank' },
            { value: 'spring', label: 'Stretch a spring' },
          ]}
        />
        {mode === 'tank' ? (
          <>
            <OptionGroup<TankShape>
              aria-label="Tank shape"
              value={shape}
              onValueChange={(s) => {
                setShape(s);
                setProgress(0);
                setPlaying(false);
              }}
              options={(Object.keys(TANKS) as TankShape[]).map((s) => ({ value: s, label: TANKS[s].label }))}
            />
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              <DemoStat value={kJ(tally)} label="work done so far" />
              <DemoStat value={kJ(riemann)} label={`${n} layers, ∑ ρgA(yᵢ)(h − yᵢ)Δy`} />
              <DemoStat value={kJ(exact)} label="exact ∫ ρgA(y)(h − y) dy" />
              <DemoStat value={`${(tank.area(hl.y)).toFixed(3)} m²`} label={`highlighted layer: ${tank.areaFormula}`} tone="amber" />
            </div>
            <DemoCallout>
              <span className="font-mono text-xs sm:text-sm">
                W = ∫<sub>0</sub><sup>{depth.toFixed(2)}</sup> 1000 · 9.8 · A(y) · ({outlet.toFixed(2)} − y) dy
              </span>
              <br />
              Layer {n - clamp(current, 0, n - 1)} from the bottom sits at y ≈ {hl.y.toFixed(2)} m. It holds{' '}
              {(hl.area * (hl.y1 - hl.y0)).toFixed(3)} m³ of water, weighing{' '}
              {((WATER_DENSITY * GRAVITY * hl.area * (hl.y1 - hl.y0)) / 1000).toFixed(2)} kN, lifted {hl.lift.toFixed(2)} m:{' '}
              {(hl.work / 1000).toFixed(2)} kJ. {pumping && progress >= n ? 'The tank is empty.' : 'Top layers are cheap; the deep ones cost the most per kilogram.'}
            </DemoCallout>
            <div className="grid gap-4 sm:grid-cols-3">
              <LabeledSlider
                label="Water depth"
                value={depthFrac}
                min={0.05}
                max={1}
                step={0.01}
                onValueChange={(v) => {
                  setDepthFrac(v);
                  setProgress(0);
                  setPlaying(false);
                }}
                displayValue={`${depth.toFixed(2)} m`}
              />
              <LabeledSlider
                label="Spout above the rim"
                value={spout}
                min={0}
                max={3}
                step={0.1}
                onValueChange={(v) => {
                  setSpout(v);
                  setProgress(0);
                  setPlaying(false);
                }}
                displayValue={`${spout.toFixed(1)} m`}
              />
              <LabeledSlider
                label="Layers N"
                value={n}
                min={1}
                max={40}
                onValueChange={(v) => {
                  setN(v);
                  setSelected((s) => Math.min(s, v - 1));
                  setProgress(0);
                  setPlaying(false);
                }}
              />
            </div>
            {!pumping && (
              <LabeledSlider
                label="Highlighted layer (from the top)"
                value={selected}
                min={0}
                max={n - 1}
                onValueChange={setSelected}
                displayValue={selected + 1}
              />
            )}
            <div className="flex flex-wrap gap-2">
              <ActionButton
                primary
                onClick={() => {
                  if (!playing && progress >= n) setProgress(0);
                  setPlaying((v) => !v);
                }}
              >
                {playing ? 'Pause' : progress > 0 && progress < n ? 'Resume' : 'Pump'}
              </ActionButton>
              <ActionButton
                onClick={() => {
                  setPlaying(false);
                  setProgress(0);
                }}
              >
                Refill
              </ActionButton>
            </div>
            <DemoNote>
              SI units throughout: ρ = 1000 kg/m³, g = 9.8 m/s², so a layer of volume V lifted d metres costs 9800·V·d
              joules. Each layer is lifted from its middle, which makes the layer sum a midpoint Riemann sum. The trough
              is drawn end-on; it runs 4 m into the page. Pipe friction and the water’s kinetic energy are ignored.
            </DemoNote>
          </>
        ) : (
          <>
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              <DemoStat value={`${(k * stretch).toFixed(1)} N`} label="force now, F = kx" />
              <DemoStat value={`${springWork(k, stretch).toFixed(2)} J`} label="work ∫₀ˣ ks ds = ½kx²" />
              <DemoStat value={`${midpointSpring(k, stretch, n).toFixed(2)} J`} label={`${n} midpoint strips`} />
              <DemoStat value={`${((k * stretch) / 2).toFixed(1)} N`} label="average force, ½kx" />
            </div>
            <DemoCallout>
              The force grows from 0 to kx = {(k * stretch).toFixed(1)} N as the spring stretches, so the work is the area of
              a triangle, half of force × distance: ½·{k}·{stretch.toFixed(2)}² = {springWork(k, stretch).toFixed(2)} J.
              Doubling the stretch quadruples the work. The midpoint strips are exact here, because F is a straight line.
            </DemoCallout>
            <div className="grid gap-4 sm:grid-cols-3">
              <LabeledSlider label="Stiffness k" value={k} min={20} max={400} step={10} onValueChange={setK} displayValue={`${k} N/m`} />
              <LabeledSlider label="Stretch x" value={stretch} min={0} max={0.6} step={0.01} onValueChange={setStretch} displayValue={`${stretch.toFixed(2)} m`} />
              <LabeledSlider label="Strips" value={n} min={1} max={40} onValueChange={setN} />
            </div>
            <DemoNote>Hooke’s law F = kx holds for small stretches; real springs stiffen or yield beyond that.</DemoNote>
          </>
        )}
      </DemoControls>
    </DemoFrame>
  );
}

/** ∑ k·(midpoint)·Δs over n strips of [0, x]. */
function midpointSpring(k: number, x: number, n: number): number {
  let s = 0;
  for (let i = 0; i < n; i++) s += k * ((i + 0.5) * (x / n)) * (x / n);
  return s;
}

/** The spring: a wall, a zigzag, a block; underneath, force against stretch with the work as an area. */
function drawSpring(ctx: CanvasRenderingContext2D, width: number, height: number, k: number, x: number, strips: number) {
  const topH = Math.round(height * 0.36);
  const L0 = 0.8;
  const view = makeView({ xMin: -0.15, xMax: L0 + 0.75, yMin: -0.3, yMax: 0.3 }, width, topH);
  // wall
  ctx.fillStyle = 'rgba(148, 163, 184, 0.3)';
  ctx.fillRect(view.sx(-0.15), view.sy(0.25), view.sx(0) - view.sx(-0.15), view.sy(-0.25) - view.sy(0.25));
  // rest position
  drawSegment(ctx, view, L0, -0.25, L0, 0.25, { color: INK.muted, dash: [4, 4], width: 1 });
  drawLabel(ctx, view, 'rest', L0, -0.25, { color: INK.muted, align: 'center', dx: 0, dy: 4, baseline: 'top' });
  // zigzag
  const end = L0 + x;
  const coils = 14;
  ctx.strokeStyle = INK.f;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(view.sx(0), view.sy(0));
  ctx.lineTo(view.sx(0.05), view.sy(0));
  for (let i = 0; i <= coils; i++) {
    const px = 0.05 + ((end - 0.1 - 0.05) * i) / coils;
    ctx.lineTo(view.sx(px), view.sy(i === 0 || i === coils ? 0 : i % 2 ? 0.1 : -0.1));
  }
  ctx.lineTo(view.sx(end), view.sy(0));
  ctx.stroke();
  // block
  ctx.fillStyle = INK.areaStrong;
  ctx.fillRect(view.sx(end), view.sy(0.14), view.sx(end + 0.16) - view.sx(end), view.sy(-0.14) - view.sy(0.14));
  // force arrow (the spring pulls back; we pull forward)
  const arrowLen = Math.min(0.5, (k * x) / 400);
  if (arrowLen > 0.005) {
    drawSegment(ctx, view, end + 0.16, 0, end + 0.16 + arrowLen, 0, { color: INK.df, width: 2.5 });
    drawLabel(ctx, view, `F = ${(k * x).toFixed(0)} N`, end + 0.16 + arrowLen, 0, { color: INK.df, dx: 4, dy: -4 });
  }
  drawLabel(ctx, view, `x = ${x.toFixed(2)} m`, (L0 + end) / 2, 0.22, { color: INK.text, align: 'center', dx: 0 });

  // force–stretch graph
  ctx.save();
  ctx.translate(0, topH);
  const h = height - topH;
  ctx.fillStyle = INK.panel;
  ctx.fillRect(0, 0, width, h);
  const fMax = 400 * 0.6;
  const chart = makeView({ xMin: -0.04, xMax: 0.66, yMin: -fMax * 0.08, yMax: fMax * 1.08 }, width, h);
  drawAxes(ctx, chart, { xLabel: 'stretch s (m)', yLabel: 'force (N)' });
  // midpoint strips
  const ds = x / strips;
  for (let i = 0; i < strips && x > 0; i++) {
    const s0 = i * ds;
    const fm = k * (s0 + ds / 2);
    ctx.fillStyle = i % 2 ? 'rgba(129, 140, 248, 0.38)' : 'rgba(129, 140, 248, 0.28)';
    ctx.fillRect(chart.sx(s0), chart.sy(fm), chart.sx(s0 + ds) - chart.sx(s0), chart.sy(0) - chart.sy(fm));
  }
  // the triangle
  ctx.strokeStyle = INK.highlight;
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(chart.sx(0), chart.sy(0));
  ctx.lineTo(chart.sx(x), chart.sy(k * x));
  ctx.lineTo(chart.sx(x), chart.sy(0));
  ctx.closePath();
  ctx.stroke();
  drawFunction(ctx, chart, (s) => k * s, { from: 0, to: 0.6, color: INK.f, width: 2 });
  drawLabel(ctx, chart, 'F = ks', 0.6, k * 0.6, { color: INK.f, align: 'right', dx: -6, dy: -6 });
  if (x > 0.05) drawLabel(ctx, chart, `½kx² = ${springWork(k, x).toFixed(2)} J`, (2 * x) / 3, (k * x) / 3, { color: INK.white, align: 'center', dx: 0, dy: 0, baseline: 'middle' });
  ctx.restore();
  ctx.strokeStyle = INK.gridStrong;
  ctx.beginPath();
  ctx.moveTo(0, topH + 0.5);
  ctx.lineTo(width, topH + 0.5);
  ctx.stroke();
}
