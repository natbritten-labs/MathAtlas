'use client';

import React, { useRef, useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { Chain, chainDispersion } from '@/lib/waves/coupled';
import { CanvasBox, INK, Key, Legend, PlayButtons, disc, drawAxes, drawCurve, fmt, label, line, makePlot, polyline, useCanvas, useRedraw, useSimLoop } from '../shared/kit';

/**
 * A long line of masses and springs carrying a pulse. A pulse many masses wide travels at
 * a√(K/m) without changing shape, as on a string; a pulse only a few masses wide is made of
 * short waves, which the chain carries more slowly, so it spreads out. The dispersion relation
 * ω(k) = 2√(K/m)|sin(ka/2)| shows why.
 */

const N = 240;
const SPEED = 30; // time units per second

export function ChainToWaveDemo() {
  const [width, setWidth] = useState(12);
  const [kind, setKind] = useState<'bump' | 'packet'>('bump');
  const [carrier, setCarrier] = useState(1.6);
  const [running, setRunning] = useState(true);
  const [tick, redraw] = useRedraw();
  const box = useRef<HTMLDivElement>(null);
  const chain = useRef<Chain | null>(null);
  const start = useRef({ index: 40, energy: 1 });

  const build = (w: number, k: 'bump' | 'packet', q: number) => {
    const c = new Chain(N, 1, 1);
    if (k === 'bump') c.bump(40, w, 1, true);
    else {
      // A wave packet: a carrier of wavenumber q under a Gaussian envelope, moving right at the group velocity.
      const vg = Math.cos(q / 2);
      const omega = chainDispersion(q, 1, 1);
      for (let i = 0; i < N; i++) {
        const env = Math.exp(-(((i - 50) / w) ** 2));
        c.u[i] = env * Math.cos(q * (i - 50));
        // d/dt of env(x − v_g t) cos(q x − ω t) at t = 0.
        const denv = env * ((2 * (i - 50)) / (w * w)) * vg;
        c.v[i] = denv * Math.cos(q * (i - 50)) + env * omega * Math.sin(q * (i - 50));
      }
    }
    chain.current = c;
    start.current = { index: c.peakIndex(), energy: c.energy() };
  };
  const setup = (w = width, k = kind, q = carrier) => {
    build(w, k, q);
    redraw();
  };
  if (!chain.current) build(width, kind, carrier);

  useSimLoop(
    (dt) => {
      const c = chain.current!;
      let budget = dt * SPEED;
      while (budget > 0) budget -= c.step(Math.min(0.4, budget));
      if (c.peakIndex() > N - 25 || c.t > 400) setup();
      redraw();
    },
    running,
    box,
  );

  const c = chain.current!;
  const travelled = c.peakIndex() - start.current.index;
  const measured = c.t > 5 ? travelled / c.t : NaN;
  const vg = kind === 'bump' ? 1 : Math.cos(carrier / 2);

  const ref = useCanvas(
    (ctx, w, h) => {
      const top = 90;
      const plot = { left: 10, width: w - 20 };
      const x = (i: number) => plot.left + (i / (N - 1)) * plot.width;
      const pts: [number, number][] = [];
      for (let i = 0; i < N; i++) pts.push([x(i), top - c.u[i] * 55]);
      line(ctx, plot.left, top, plot.left + plot.width, top, INK.grid);
      polyline(ctx, pts, INK.measured, 1);
      const every = w < 500 ? 2 : 1;
      for (let i = 0; i < N; i += every) disc(ctx, pts[i][0], pts[i][1], 2.2, INK.wave);
      label(ctx, `t = ${fmt(c.t, 0)}`, 14, 14, INK.dim);
      // Dispersion curve with the excited wavenumbers marked.
      const dp = makePlot(w, h, [0, Math.PI], [0, 2.1], { left: 44, right: 20, top: 170, bottom: 42 });
      drawAxes(ctx, dp, [0, Math.PI / 4, Math.PI / 2, (3 * Math.PI) / 4, Math.PI], [0, 1, 2], {
        xLabel: 'wavenumber k (radians per mass)',
        fmtX: (v) => (v === 0 ? '0' : `${fmt(v / Math.PI, 2)}π`),
      });
      const curve: [number, number][] = [];
      for (let j = 0; j <= 200; j++) {
        const k = (Math.PI * j) / 200;
        curve.push([k, chainDispersion(k, 1, 1)]);
      }
      drawCurve(ctx, dp, [[0, 0], [2.1, 2.1]], INK.exact, 1.5, [5, 4]);
      drawCurve(ctx, dp, curve, INK.wave, 2);
      const kc = kind === 'bump' ? 0 : carrier;
      const spread = Math.min(Math.PI, 2 / width);
      ctx.fillStyle = INK.waveSoft;
      ctx.fillRect(dp.x(Math.max(0, kc - spread)), dp.top, dp.x(Math.min(Math.PI, kc + spread)) - dp.x(Math.max(0, kc - spread)), dp.height);
      label(ctx, 'ω', dp.left - 30, dp.top + 6, INK.dim);
      label(ctx, 'string: ω = k', dp.x(1.75), dp.y(2.0), INK.exact, 'right');
    },
    [tick, kind, width, carrier],
  );

  return (
    <DemoFrame>
      <div ref={box}>
        <CanvasBox>
          <canvas ref={ref} className="h-[360px] w-full" role="img" aria-label={`A chain of ${N} masses carrying a ${kind === 'bump' ? 'pulse' : 'wave packet'}, and its dispersion curve`} />
        </CanvasBox>
      </div>
      <DemoControls>
        <OptionGroup
          options={[
            { value: 'bump', label: 'A single bump' },
            { value: 'packet', label: 'A packet of short waves' },
          ]}
          value={kind}
          onValueChange={(k) => {
            setKind(k);
            setup(width, k, carrier);
          }}
          aria-label="What to send down the chain"
        />
        <PlayButtons running={running} onToggle={() => setRunning((r) => !r)} onReset={() => setup()} resetLabel="Send again" />
        <div className="grid gap-4 sm:grid-cols-2">
          <LabeledSlider label="Width (masses)" value={width} displayValue={fmt(width, 0)} min={2} max={24} step={1} onValueChange={(v) => { setWidth(v); setup(v, kind, carrier); }} />
          {kind === 'packet' && (
            <LabeledSlider label="Wavenumber k" value={carrier} displayValue={`${fmt(carrier / Math.PI, 2)}π`} min={0.2} max={3} step={0.05} onValueChange={(v) => { setCarrier(v); setup(width, kind, v); }} />
          )}
        </div>
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={fmt(measured, 3)} label="peak speed, masses per unit time" tone="amber" />
          <DemoStat value={fmt(vg, 3)} label={kind === 'bump' ? 'a√(K/m): the string speed' : 'group velocity cos(k/2)'} tone="teal" />
          <DemoStat value={`${fmt((100 * c.energy()) / start.current.energy, 2)}%`} label="energy kept" tone="emerald" />
        </div>
        <DemoCallout>
          {kind === 'bump' ? (
            width >= 8 ? (
              <>
                A bump {width} masses wide is made of long waves, where the chain’s dispersion curve is the straight line of a string: it travels at one mass per unit time
                without changing shape. From far away the chain is a string. Make the bump narrow.
              </>
            ) : (
              <>
                A bump only {width} masses wide contains short waves, which the chain carries more slowly than long ones. The bump leaves a ripple behind it. The graininess of
                the chain shows once the wave is as short as the spacing.
              </>
            )
          ) : (
            <>
              A packet of waves with k = {fmt(carrier / Math.PI, 2)}π moves at the group velocity cos(k/2) = {fmt(vg, 2)}, the slope of the curve, not at ω/k. At k = π the
              neighbouring masses move opposite and the packet stops altogether.
            </>
          )}
        </DemoCallout>
        <Legend>
          <Key colour={INK.wave}>dispersion of the chain, ω = 2 sin(k/2)</Key>
          <Key colour={INK.exact} dashed>
            a continuous string
          </Key>
        </Legend>
        <DemoNote>
          {N} masses, each joined to its neighbours by springs, ends fixed; units with K/m = 1 and spacing 1. Stepped with velocity Verlet, which keeps the energy constant to a
          fraction of a percent. Displacements are along the chain and drawn at right angles to it.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
