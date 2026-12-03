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
  INK,
  clear,
  drawAxes,
  drawFunction,
  drawPoint,
  drawScreenText,
  useAnimationFrame,
  useCanvas,
} from '@/components/Calculus/shared/plot';
import { formatNumber } from '@/lib/calculus/expr';
import { fillRate, heightForVolume, volumeTable } from '@/lib/calculus/relatedRates';
import { drawGaps, inPanel, stackPanels } from '@/components/Calculus/Differential/Derivative/panels';

/**
 * Water poured at a constant rate Q into vessels of different shapes. The
 * volume grows steadily, but the depth does not: a thin layer dh at the
 * surface holds A(h)·dh of water, so dV/dt = A(h)·dh/dt and the level rises
 * at dh/dt = Q/A(h). Wide places slow it down, narrow necks make it race.
 * The vessel is drawn in side profile with the surface cross-section
 * highlighted; h(t) and dh/dt are plotted beside it.
 */

/** vessel height in cm */
const H = 40;

type VesselId = 'cylinder' | 'cone' | 'sphere' | 'hourglass' | 'vase';

const VESSELS: Record<VesselId, { label: string; r: (h: number) => number; formula: string }> = {
  cylinder: { label: 'Cylinder', r: () => 14, formula: 'r = 14' },
  cone: { label: 'Cone', r: (h) => (22 * h) / H, formula: 'r = 0.55h' },
  sphere: { label: 'Sphere', r: (h) => Math.sqrt(Math.max(0, h * (H - h))), formula: 'r = √(h(40 − h))' },
  hourglass: { label: 'Hourglass', r: (h) => 4 + 18 * (2 * h / H - 1) ** 2, formula: 'r = 4 + 18(h/20 − 1)²' },
  vase: {
    label: 'Vase',
    r: (h) => {
      const u = h / H;
      return 6 + 14 * Math.exp(-(((u - 0.3) / 0.2) ** 2)) + 60 * Math.max(0, u - 0.7) ** 2;
    },
    formula: 'a bulb, a neck and a lip',
  },
};

const fmt = (v: number, d = 3) => (Number.isFinite(v) ? formatNumber(v, d).replace('-', '−') : '∞');

export function FillingTank() {
  const [vesselId, setVesselId] = useState<VesselId>('vase');
  const [litres, setLitres] = useState(1.5);
  const [vol, setVol] = useState(0);
  const [playing, setPlaying] = useState(false);
  const clockRef = useRef(0);

  const vessel = VESSELS[vesselId];
  const Q = litres * 1000; // cm³ per second
  const m = useMemo(() => {
    const table = volumeTable(vessel.r, H, 1200);
    const total = table[table.length - 1];
    let rMax = 0;
    let rateMax = 0;
    for (let i = 0; i <= 400; i++) {
      const h = (H * i) / 400;
      rMax = Math.max(rMax, vessel.r(h));
      if (h > 0.04 * H) rateMax = Math.max(rateMax, 1 / (Math.PI * vessel.r(h) ** 2));
    }
    return { table, total, rMax, rateMax };
  }, [vessel]);

  const h = heightForVolume(m.table, H, vol);
  const r = vessel.r(h);
  const A = Math.PI * r * r;
  const rate = fillRate(vessel.r, h, Q);
  const t = vol / Q;
  const T = m.total / Q;
  const full = vol >= m.total - 1e-6;
  // is the vessel widening or narrowing at the surface?
  const dr = vessel.r(Math.min(H, h + 0.2)) - vessel.r(Math.max(0, h - 0.2));

  useAnimationFrame((dt) => {
    clockRef.current += dt;
    const next = vol + Q * dt;
    if (next >= m.total) {
      setVol(m.total);
      setPlaying(false);
    } else setVol(next);
  }, playing);

  // ------------------------------------------------------------ the vessel
  const { canvasRef: vesselRef } = useCanvas(
    (ctx, width, height) => {
      clear(ctx, { width, height });
      const k = Math.min((height - 80) / H, (width - 90) / (2 * m.rMax));
      const cx = width / 2 + 16;
      const bottom = height - 28;
      const X = (rr: number) => cx + rr * k;
      const Y = (hh: number) => bottom - hh * k;
      const N = 160;

      // height ruler
      ctx.fillStyle = INK.muted;
      ctx.strokeStyle = INK.muted;
      ctx.font = '10px ui-sans-serif, system-ui, sans-serif';
      ctx.textAlign = 'right';
      ctx.textBaseline = 'middle';
      const rx = X(-m.rMax) - 18;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(rx, Y(0));
      ctx.lineTo(rx, Y(H));
      for (let s = 0; s <= H; s += 5) {
        ctx.moveTo(rx - 4, Y(s));
        ctx.lineTo(rx, Y(s));
        ctx.fillText(String(s), rx - 6, Y(s));
      }
      ctx.stroke();
      ctx.textAlign = 'center';
      ctx.fillText('cm', rx, Y(H) - 12);

      // the water: the profile filled up to h
      if (h > 0) {
        const grad = ctx.createLinearGradient(0, Y(h), 0, Y(0));
        grad.addColorStop(0, 'rgba(56, 189, 248, 0.55)');
        grad.addColorStop(1, 'rgba(29, 78, 216, 0.8)');
        ctx.fillStyle = grad;
        ctx.beginPath();
        for (let i = 0; i <= N; i++) {
          const s = (h * i) / N;
          const px = X(vessel.r(s));
          if (i) ctx.lineTo(px, Y(s));
          else ctx.moveTo(px, Y(s));
        }
        for (let i = N; i >= 0; i--) {
          const s = (h * i) / N;
          ctx.lineTo(X(-vessel.r(s)), Y(s));
        }
        ctx.closePath();
        ctx.fill();
      }

      // the pouring stream
      if (playing && !full) {
        const wob = Math.sin(clockRef.current * 18) * 0.8;
        ctx.strokeStyle = 'rgba(125, 211, 252, 0.75)';
        ctx.lineWidth = 2 + litres * 1.5;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(cx + wob, 6);
        ctx.quadraticCurveTo(cx - wob, (6 + Y(h)) / 2, cx, Y(h));
        ctx.stroke();
      }

      // the glass
      ctx.strokeStyle = 'rgba(226, 232, 240, 0.75)';
      ctx.lineWidth = 2;
      ctx.lineJoin = 'round';
      ctx.beginPath();
      for (let i = 0; i <= N; i++) {
        const s = (H * i) / N;
        if (i) ctx.lineTo(X(-vessel.r(s)), Y(s));
        else ctx.moveTo(X(-vessel.r(s)), Y(s));
      }
      ctx.moveTo(X(-vessel.r(0)), Y(0));
      ctx.lineTo(X(vessel.r(0)), Y(0));
      for (let i = 0; i <= N; i++) {
        const s = (H * i) / N;
        ctx.lineTo(X(vessel.r(s)), Y(s));
      }
      ctx.stroke();
      // a soft reflection along the inside of the right wall
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.12)';
      ctx.lineWidth = 3;
      ctx.beginPath();
      for (let i = Math.round(N * 0.15); i <= Math.round(N * 0.85); i++) {
        const s = (H * i) / N;
        const px = X(vessel.r(s) * 0.82);
        if (i === Math.round(N * 0.15)) ctx.moveTo(px, Y(s));
        else ctx.lineTo(px, Y(s));
      }
      ctx.stroke();
      // the rim, seen slightly from above
      const rimR = vessel.r(H) * k;
      ctx.strokeStyle = 'rgba(226, 232, 240, 0.4)';
      ctx.lineWidth = 1.25;
      ctx.beginPath();
      ctx.ellipse(cx, Y(H), rimR, Math.max(1.5, rimR * 0.16), 0, 0, 2 * Math.PI);
      ctx.stroke();

      // the surface: the cross-section A(h) the next layer of water must cover
      if (h > 0 && r > 0) {
        const er = r * k;
        ctx.save();
        ctx.shadowColor = INK.highlight;
        ctx.shadowBlur = 12;
        ctx.fillStyle = 'rgba(253, 230, 138, 0.35)';
        ctx.strokeStyle = INK.highlight;
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.ellipse(cx, Y(h), er, Math.max(1.5, er * 0.16), 0, 0, 2 * Math.PI);
        ctx.fill();
        ctx.stroke();
        ctx.restore();
        // the radius at the surface
        ctx.strokeStyle = INK.highlight;
        ctx.setLineDash([3, 3]);
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(cx, Y(h));
        ctx.lineTo(X(r), Y(h));
        ctx.stroke();
        ctx.setLineDash([]);
        drawScreenText(ctx, `A = πr² = ${fmt(A, 4)} cm²`, Math.min(width - 6, X(r) + 10), Y(h), {
          color: INK.highlight, baseline: 'middle', align: X(r) + 150 > width ? 'right' : 'left',
        });
      }
      drawScreenText(ctx, `${vessel.label}: ${vessel.formula}`, 10, 8, { color: INK.text });
    },
    [vessel, m, h, r, A, playing, full, litres]
  );

  // ------------------------------------------------------------ the graphs
  const { canvasRef: plotRef } = useCanvas(
    (ctx, width, height) => {
      const hOf = (tt: number) => heightForVolume(m.table, H, Q * tt);
      const rateOf = (tt: number) => fillRate(vessel.r, hOf(tt), Q);
      const top = { xMin: 0, xMax: T * 1.03, yMin: -0.04 * H, yMax: H * 1.08 };
      const bottom = { xMin: 0, xMax: T * 1.03, yMin: 0, yMax: Q * m.rateMax * 1.15 };
      const panels = stackPanels([top, bottom], [1, 1], width, height, 10);
      clear(ctx, { width, height });
      drawGaps(ctx, panels, width);

      inPanel(ctx, panels[0], () => {
        const pv = panels[0].view;
        clear(ctx, pv);
        drawAxes(ctx, pv, { xLabel: 't (s)', yLabel: 'depth h (cm)' });
        drawFunction(ctx, pv, hOf, { color: 'rgba(56, 189, 248, 0.3)', width: 1.5, to: T });
        if (t > 0) drawFunction(ctx, pv, hOf, { color: INK.f, width: 2.5, to: t });
        drawPoint(ctx, pv, t, h, { color: INK.f, r: 5 });
        drawScreenText(ctx, 'h(t)', 10, 8, { color: INK.f });
      });

      inPanel(ctx, panels[1], () => {
        const pv = panels[1].view;
        clear(ctx, pv);
        drawAxes(ctx, pv, { xLabel: 't (s)', yLabel: 'dh/dt (cm/s)' });
        drawFunction(ctx, pv, rateOf, { color: 'rgba(244, 114, 182, 0.3)', width: 1.5, to: T });
        if (t > 0) drawFunction(ctx, pv, rateOf, { color: INK.df, width: 2.5, to: t });
        if (Number.isFinite(rate) && rate <= pv.yMax) drawPoint(ctx, pv, t, rate, { color: INK.df, r: 5 });
        drawScreenText(ctx, 'dh/dt = Q / A(h)', 10, 8, { color: INK.df });
      });
    },
    [m, vessel, Q, T, t, h, rate]
  );

  const shape =
    r === 0
      ? 'At the very bottom the vessel comes to a point, so A = 0 and the first drop shoots the level up.'
      : Math.abs(dr) < 0.02
        ? 'Here the vessel’s width is not changing, so neither is the rate.'
        : dr > 0
          ? 'The vessel widens above the surface, so each centimetre needs more water: the level is slowing down.'
          : 'The vessel narrows above the surface, so each centimetre needs less water: the level is speeding up.';

  return (
    <DemoFrame>
      <div className="grid grid-cols-1 md:grid-cols-2">
        <canvas
          ref={vesselRef}
          className="block h-[360px] w-full md:h-[420px]"
          role="img"
          aria-label={`A ${vessel.label.toLowerCase()} filled to depth ${fmt(h, 3)} cm, with surface area ${fmt(A, 4)} square centimetres`}
        />
        <canvas
          ref={plotRef}
          className="block h-[340px] w-full border-t border-white/10 md:h-[420px] md:border-l md:border-t-0"
          role="img"
          aria-label="Graphs of the water depth and its rate of rise against time"
        />
      </div>
      <DemoControls>
        <OptionGroup<VesselId>
          aria-label="Vessel shape"
          value={vesselId}
          onValueChange={(id) => {
            setVesselId(id);
            setVol(0);
            setPlaying(false);
          }}
          options={(Object.keys(VESSELS) as VesselId[]).map((id) => ({ value: id, label: VESSELS[id].label }))}
        />
        <div className="grid gap-3 sm:grid-cols-2">
          <LabeledSlider
            label="inflow Q (litres per second)"
            value={litres}
            min={0.25}
            max={4}
            step={0.05}
            onValueChange={setLitres}
            displayValue={fmt(litres, 3)}
          />
          <LabeledSlider
            label="water poured (litres)"
            value={vol / 1000}
            min={0}
            max={m.total / 1000}
            step={m.total / 1000 / 500}
            onValueChange={(v) => {
              setPlaying(false);
              setVol(v * 1000);
            }}
            displayValue={`${fmt(vol / 1000, 3)} of ${fmt(m.total / 1000, 3)}`}
          />
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={`${fmt(h, 3)} cm`} label="depth h" tone="cyan" />
          <DemoStat value={`${fmt(r, 3)} cm`} label="radius at the surface r(h)" tone="amber" />
          <DemoStat value={`${fmt(A, 4)} cm²`} label="surface area A(h)" tone="amber" />
          <DemoStat value={`${fmt(rate, 3)} cm/s`} label="dh/dt" tone="rose" />
        </div>
        <DemoCallout>
          <p>
            <span className="font-mono">
              dh/dt = Q/A(h) = {fmt(Q, 4)} cm³/s ÷ {fmt(A, 4)} cm² = <strong>{fmt(rate, 3)} cm/s</strong>
            </span>
            . {shape}
          </p>
        </DemoCallout>
        <div className="flex flex-wrap gap-2">
          <ActionButton
            primary
            onClick={() => {
              if (full) setVol(0);
              setPlaying((p) => !p);
            }}
          >
            {playing ? 'Pause' : full ? 'Pour again' : 'Pour'}
          </ActionButton>
          <ActionButton
            onClick={() => {
              setPlaying(false);
              setVol(0);
            }}
          >
            Empty
          </ActionButton>
        </div>
        <DemoNote>
          The vessels are solids of revolution 40 cm tall; 1 litre is 1000 cm³. The depth is found by inverting the
          volume V(h) = ∫₀ʰ π r(s)² ds, tabulated numerically. The rate plot is capped where the cone and sphere come to a
          point, because there A(h) → 0 and dh/dt → ∞ for an instant.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
