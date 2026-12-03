'use client';

import React, { useMemo, useRef, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoNote, DemoStat, LabeledSlider, OptionGroup, ToggleButton } from '@/components/shared/DemoControls';
import { fixed } from '@/components/QFT/Vacuum/plot';
import { makeRng } from '@/lib/mechanics/numerics';
import { countText } from '@/lib/thermo/counting';
import { countForce, listLatticeChains, lnLatticeChains, randomLatticeChain, type LatticeChain } from '@/lib/thermo/free-energy';
import { useVisible } from '../Gas/shared';
import { useDrag } from '../SecondLaw/shared';
import { INK, disc, drawAxes, label, makePlot, useAnimationLoop, useCanvas } from '../shared/canvas';
import { Key, Legend, clamp } from '../shared/ui';
import { kTpN } from './shared';

/** A chain on a lattice, with every shape of a given length drawn at once and counted. */

const SIZES = [
  { value: 6, label: '6 links' },
  { value: 40, label: '40 links' },
];
const SHOWN = 400;
const KELVIN = 300;
const LN10 = Math.LN10;

const DX = [0, 0, -1, 1];
const DY = [1, -1, 0, 0];

export function CountPanel() {
  const [n, setN] = useState(6);
  const [y, setY] = useState(0);
  const [pick, setPick] = useState(0);
  const [running, setRunning] = useState(true);
  const [visible, watch] = useVisible();
  const clock = useRef(0);

  const chains = useMemo<LatticeChain[]>(() => {
    if (n <= 6) return listLatticeChains(n, y);
    const rng = makeRng(100 + y);
    return Array.from({ length: y === n ? 1 : SHOWN }, () => randomLatticeChain(n, y, rng));
  }, [n, y]);

  useAnimationLoop((dt) => {
    clock.current += dt;
    if (clock.current < 0.35) return;
    clock.current = 0;
    setPick((p) => p + 1);
  }, running && visible);

  const ln = lnLatticeChains(n, y);
  const ratio = y < n ? Math.exp(countForce(n, y)) : NaN;
  const force = y < n ? countForce(n, y) * kTpN(KELVIN) : NaN;
  const share = ln - n * Math.log(4);

  // A slack chain may climb half its length above the bar.
  const layout = (w: number, h: number) => ({ cx: w / 2, top: 14 + (h - 34) / 3, unit: (h - 34) / (1.5 * n) });
  const webRef = useCanvas(
    (ctx, w, h) => {
      const { cx, top, unit } = layout(w, h);
      ctx.fillStyle = INK.grid;
      if (unit > 10) {
        for (let gx = -Math.floor(cx / unit); gx * unit <= w; gx++) for (let gy = -Math.ceil(n / 2); gy <= n; gy++) ctx.fillRect(cx + gx * unit - 1, top + gy * unit - 1, 2, 2);
      }
      const trace = (chain: LatticeChain) => {
        let px = 0;
        let py = 0;
        ctx.beginPath();
        ctx.moveTo(cx, top);
        for (const d of chain) {
          px += DX[d];
          py += DY[d];
          ctx.lineTo(cx + px * unit, top + py * unit);
        }
        ctx.stroke();
        return [cx + px * unit, top + py * unit] as const;
      };
      ctx.lineWidth = 1.5;
      ctx.lineJoin = 'round';
      ctx.strokeStyle = INK.entropy;
      ctx.globalAlpha = clamp(10 / chains.length, 0.035, 0.9);
      chains.forEach(trace);
      ctx.globalAlpha = 1;
      ctx.strokeStyle = INK.text;
      ctx.lineWidth = 2.75;
      const [ex, ey] = trace(chains[pick % chains.length]);
      disc(ctx, ex, ey, 6, INK.text);
      ctx.fillStyle = INK.axis;
      ctx.fillRect(cx - 60, top - 7, 120, 6);
      ctx.strokeStyle = INK.work;
      ctx.lineWidth = 2;
      ctx.setLineDash([6, 4]);
      ctx.beginPath();
      ctx.moveTo(10, top + y * unit);
      ctx.lineTo(w - 10, top + y * unit);
      ctx.stroke();
      ctx.setLineDash([]);
      label(ctx, 'drag this', w - 14, top + y * unit + (y > n / 2 ? -11 : 11), INK.work, 'right');
    },
    [chains, pick, n, y],
  );
  const drag = useDrag((_, py) => {
    const el = webRef.current;
    if (!el) return;
    const { top, unit } = layout(el.clientWidth, el.clientHeight);
    setY(Math.round(clamp((py - top) / unit, 0, n)));
  });

  const small = n <= 6;
  const barsRef = useCanvas(
    (ctx, w, h) => {
      const value = (k: number) => (small ? Math.exp(lnLatticeChains(n, k)) : lnLatticeChains(n, k) / LN10);
      const top = small ? 1000 : 25;
      const plot = makePlot(w, h, [-0.5, n + 0.5], [0, top], { left: 54, right: 14, top: 14, bottom: 38 });
      drawAxes(ctx, plot, small ? [0, 1, 2, 3, 4, 5, 6] : [0, 10, 20, 30, 40], small ? [0, 250, 500, 750, 1000] : [0, 5, 10, 15, 20, 25], {
        xLabel: 'distance between the ends, links',
        yLabel: small ? 'number of shapes' : 'its power of ten',
      });
      for (let k = 0; k <= n; k++) {
        const x = plot.x(k);
        const bw = Math.max(2, (plot.width / (n + 1)) * 0.7);
        const py = plot.y(value(k));
        ctx.fillStyle = k === y ? INK.work : INK.entropy;
        ctx.globalAlpha = k === y ? 1 : 0.6;
        ctx.fillRect(x - bw / 2, py, bw, plot.top + plot.height - py + (k === y ? 2 : 0));
        ctx.globalAlpha = 1;
        if (small) label(ctx, String(Math.round(value(k))), x, py - 9, k === y ? INK.work : INK.text, 'center');
      }
    },
    [n, y],
  );
  const barDrag = useDrag((px) => {
    const el = barsRef.current;
    if (!el) return;
    const plot = makePlot(el.clientWidth, el.clientHeight, [-0.5, n + 0.5], [0, 1], { left: 54, right: 14, top: 14, bottom: 38 });
    setY(Math.round(clamp(plot.xInv(px), 0, n)));
  });

  return (
    <div ref={watch}>
      <div className="grid md:grid-cols-2" style={{ background: INK.background }}>
        <canvas ref={webRef} className="h-[330px] w-full cursor-ns-resize touch-none" role="img" aria-label={`Shapes of a chain of ${n} links whose ends are ${y} apart, laid over one another`} {...drag} />
        <canvas ref={barsRef} className="h-[260px] w-full cursor-ew-resize touch-pan-y md:h-[330px]" role="img" aria-label="Number of shapes for each distance between the ends" {...barDrag} />
      </div>
      <DemoControls>
        <div className="flex flex-wrap items-center gap-2">
          <OptionGroup
            options={SIZES}
            value={n}
            onValueChange={(v) => {
              setN(v);
              setY(Math.round((y / n) * v));
            }}
            aria-label="Length of the chain"
          />
          <ActionButton onClick={() => setY(0)}>Slack</ActionButton>
          <ActionButton onClick={() => setY(n)}>Taut</ActionButton>
          <ToggleButton pressed={running} onPressedChange={setRunning}>
            Flick through the shapes
          </ToggleButton>
        </div>
        <LabeledSlider label="Distance between the ends" value={y} displayValue={`${y} links`} min={0} max={n} onValueChange={setY} tone="amber" />
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={countText(ln / LN10)} label={`shapes with the ends ${y} apart`} tone="violet" />
          <DemoStat value={`${fixed(ln, 2)} k`} label="entropy, k ln of that" tone="violet" />
          <DemoStat value={y < n ? fixed(ratio, 2) : '—'} label="times as many shapes here as one link further out" />
          <DemoStat value={y < n ? `${fixed(force, 1)} pN` : '—'} label={`force that makes at ${KELVIN} K with links of 1 nm: kT ln of the ratio, per link`} tone="emerald" />
        </div>
        <DemoCallout>
          {y === n
            ? 'Taut, there is one shape: every link straight. Let go, and the chain is not pulled back by anything. It wanders among its shapes, and nearly all of them are short.'
            : y === 0
              ? `Slack, there are ${countText(ln / LN10)} shapes. That is ${fixed(100 * Math.exp(share), 1)}% of all the ways to lay ${n} links.`
              : `Each link further costs a factor of ${fixed(ratio, 2)} in shapes. A force of kT times the logarithm of that factor, per link, is just enough to make both lengths equally likely.`}
        </DemoCallout>
        <Legend>
          <Key colour={INK.entropy}>all the shapes{small ? '' : ` (${SHOWN} drawn at random)`}</Key>
          <Key colour={INK.text}>one of them</Key>
          <Key colour={INK.work}>where the end is</Key>
        </Legend>
        <DemoNote>
          Each link runs along the lattice in one of four directions, and may lie over another. The number of shapes with ends n apart along the pull is exactly the number of ways to choose N + n things out of 2N. The end may be anywhere
          along the dashed line. None of the shapes has more energy than another.
        </DemoNote>
      </DemoControls>
    </div>
  );
}
