'use client';

import React, { useRef, useState } from 'react';
import { DemoCallout, DemoControls, DemoNote, DemoStat, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { fixed } from '@/components/QFT/Vacuum/plot';
import { coupleEngines } from '@/lib/thermo/cycles';
import { INK, disc, drawAxes, label, makePlot, pointerPos, useCanvas } from '../shared/canvas';
import { Key, Legend, clamp } from '../shared/ui';
import { fillPath, flow, line, useFrames, useRedraw } from './shared';

/**
 * Carnot's argument. An engine drives a second one backwards between the same
 * two reservoirs; if the forward one is the better, heat climbs from cold to
 * hot with nothing else changed.
 */

const HEAT = 100; // joules taken by the forward engine
const LO = 0.1;
const HI = 0.9;
const TICKS = [0.2, 0.4, 0.6, 0.8];

type Forward = 'claimed' | 'carnot';

export function CoupledPanel() {
  const [carnot, setCarnot] = useState(0.5);
  const [claimed, setClaimed] = useState(0.65);
  const [forward, setForward] = useState<Forward>('claimed');
  const [tick, redraw] = useRedraw();
  const phase = useRef(0);
  useFrames((dt) => {
    phase.current = (phase.current + dt * 1.2) % 1000;
    redraw();
  }, true);

  const pair =
    forward === 'claimed' ? coupleEngines(claimed, carnot, HEAT) : coupleEngines(carnot, claimed, HEAT);
  const equal = Math.abs(carnot - claimed) < 1e-9;

  const pictureRef = useCanvas(
    (ctx, width, height) => {
      const top = 34;
      const bottom = height - 34;
      const bar = 44;
      ctx.fillStyle = INK.hotSoft;
      ctx.fillRect(10, top - 24, width - 20, bar);
      ctx.fillStyle = INK.coldSoft;
      ctx.fillRect(10, bottom + 24 - bar, width - 20, bar);
      label(ctx, 'hot reservoir', 20, top - 2, INK.hot);
      label(ctx, 'cold reservoir', 20, bottom + 2, INK.cold);
      const mid = (top + bottom) / 2;
      const ax = width * 0.25;
      const bx = width * 0.62;
      const r = Math.min(30, width * 0.08);
      const size = (q: number) => clamp(Math.abs(q) * 0.16, 0, 34);
      const p = phase.current;
      const hotY = top + bar - 24;
      const coldY = bottom + 24 - bar;
      flow(ctx, ax, hotY, ax, mid - r, size(pair.forward.fromHot), INK.hot, p);
      flow(ctx, ax, mid + r, ax, coldY, size(pair.forward.toCold), INK.cold, p);
      flow(ctx, ax + r, mid, bx - r, mid, size(pair.work), INK.work, p);
      flow(ctx, bx, coldY, bx, mid + r, size(pair.backward.fromCold), INK.cold, p);
      flow(ctx, bx, mid - r, bx, hotY, size(pair.backward.toHot), INK.hot, p);
      for (const [x, name, backwards] of [
        [ax, forward === 'claimed' ? 'claimed engine' : 'Carnot engine', false],
        [bx, forward === 'claimed' ? 'Carnot engine' : 'claimed engine', true],
      ] as [number, string, boolean][]) {
        disc(ctx, x, mid, r, '#1e293b');
        ctx.strokeStyle = name === 'claimed engine' ? INK.other : INK.exact;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(x, mid, r, 0, 2 * Math.PI);
        ctx.stroke();
        // A spoke that turns the way the engine does.
        const a = (backwards ? -1 : 1) * p * 3;
        line(ctx, x, mid, x + r * 0.75 * Math.cos(a), mid + r * 0.75 * Math.sin(a), INK.work, 3);
        label(ctx, name, backwards ? x + 18 : x - 14, mid + r + 8, INK.text, backwards ? 'left' : 'right');
        if (backwards) label(ctx, 'run backwards', x + 18, mid + r + 22, INK.dim);
      }
      label(ctx, `${fixed(pair.forward.fromHot, 0)} J`, ax + 22, (hotY + mid - r) / 2, INK.hot);
      label(ctx, `${fixed(pair.forward.toCold, 0)} J`, ax - 22, (coldY + mid + r) / 2 + 20, INK.cold, 'right');
      label(ctx, `work ${fixed(pair.work, 0)} J`, (ax + bx) / 2, mid - 24, INK.work, 'center');
      label(ctx, `${fixed(pair.backward.toHot, 0)} J`, bx + 24, (hotY + mid - r) / 2, INK.hot);
      label(ctx, `${fixed(pair.backward.fromCold, 0)} J`, bx + 24, (coldY + mid + r) / 2 + 20, INK.cold);
      // What the pair does as a whole.
      const x = width - 34;
      const net = pair.coldToHot;
      if (pair.forbidden) flow(ctx, x, coldY, x, hotY, clamp(net * 0.25, 5, 34), '#ef4444', p);
      else if (!equal) flow(ctx, x, hotY, x, coldY, clamp(-net * 0.25, 5, 34), INK.measured, p);
      label(ctx, equal ? 'nothing' : `${fixed(Math.abs(net), 0)} J`, x, mid, pair.forbidden ? '#ef4444' : INK.text, 'center');
      label(ctx, 'overall', x, top - 2, INK.text, 'center');
    },
    [tick, carnot, claimed, forward],
  );

  const mapPlot = (width: number, height: number) =>
    makePlot(width, height, [0, 1], [0, 1], { left: 60, right: 12, top: 14, bottom: 38 });
  const mapRef = useCanvas(
    (ctx, width, height) => {
      const plot = mapPlot(width, height);
      const corner = (x: number, y: number): [number, number] => [plot.x(x), plot.y(y)];
      // The side on which heat climbs depends on which engine runs forwards.
      const better = forward === 'claimed';
      fillPath(ctx, [corner(0, 0), corner(1, 1), better ? corner(0, 1) : corner(1, 0)], 'rgba(239, 68, 68, 0.22)');
      drawAxes(ctx, plot, TICKS, TICKS, {
        xLabel: 'Carnot engine’s efficiency',
        yLabel: 'claimed efficiency',
        fmtX: (v) => `${Math.round(100 * v)}%`,
        fmtY: (v) => `${Math.round(100 * v)}%`,
      });
      line(ctx, ...corner(0, 0), ...corner(1, 1), INK.exact, 1.75, [6, 4]);
      const [tx, ty] = better ? [0.3, 0.78] : [0.72, 0.22];
      label(ctx, 'heat climbs', plot.x(tx), plot.y(ty) - 8, '#f87171', 'center');
      label(ctx, 'for nothing', plot.x(tx), plot.y(ty) + 8, '#f87171', 'center');
      disc(ctx, plot.x(carnot), plot.y(claimed), 7, pair.forbidden ? '#ef4444' : INK.other);
      label(ctx, 'drag', plot.x(carnot) + 11, plot.y(claimed) - 10, INK.dim);
    },
    [carnot, claimed, forward],
  );
  const dragging = useRef(false);
  const move = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const [px, py] = pointerPos(e);
    const plot = mapPlot(e.currentTarget.clientWidth, e.currentTarget.clientHeight);
    const snap = (v: number) => Math.round(clamp(v, LO, HI) * 100) / 100;
    setCarnot(snap(plot.xInv(px)));
    setClaimed(snap((plot.top + plot.height - py) / plot.height));
  };

  return (
    <div>
      <div className="grid lg:grid-cols-[3fr_2fr]" style={{ background: INK.background }}>
        <canvas
          ref={pictureRef}
          className="h-[300px] w-full"
          role="img"
          aria-label={`Two engines between a hot and a cold reservoir; overall ${fixed(Math.abs(pair.coldToHot), 0)} joules go from ${pair.forbidden ? 'cold to hot' : 'hot to cold'}`}
        />
        <canvas
          ref={mapRef}
          className="h-[280px] w-full cursor-grab touch-none lg:h-[300px]"
          role="img"
          aria-label="The two efficiencies as a point in a square; drag it. The region where heat would climb from cold to hot is shaded red"
          onPointerDown={(e) => {
            e.currentTarget.setPointerCapture(e.pointerId);
            dragging.current = true;
            move(e);
          }}
          onPointerMove={(e) => {
            if (dragging.current) move(e);
          }}
          onPointerUp={() => {
            dragging.current = false;
          }}
          onPointerCancel={() => {
            dragging.current = false;
          }}
        />
      </div>
      <DemoControls>
        <OptionGroup
          options={[
            { value: 'claimed' as const, label: 'Claimed engine drives a Carnot engine backwards' },
            { value: 'carnot' as const, label: 'Carnot engine drives the claimed one backwards' },
          ]}
          value={forward}
          onValueChange={setForward}
          aria-label="Which engine runs forwards"
          itemClassName="h-auto whitespace-normal py-1"
        />
        <div className="grid gap-4 sm:grid-cols-2">
          <LabeledSlider
            label="Claimed engine’s efficiency"
            value={claimed}
            displayValue={`${fixed(100 * claimed, 0)}%`}
            min={LO}
            max={HI}
            step={0.01}
            onValueChange={setClaimed}
          />
          <LabeledSlider
            label="Carnot engine’s efficiency, 1 − T_c/T_h"
            value={carnot}
            displayValue={`${fixed(100 * carnot, 0)}%`}
            min={LO}
            max={HI}
            step={0.01}
            tone="teal"
            onValueChange={setCarnot}
          />
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={`${fixed(pair.work, 1)} J`} label="work passed between them, none left over" tone="amber" />
          <DemoStat
            value={`${fixed(Math.abs(pair.coldToHot), 1)} J`}
            label={equal ? 'overall: nothing happens' : pair.forbidden ? 'overall, from cold to hot' : 'overall, from hot to cold'}
            alarming={pair.forbidden}
          />
          <DemoStat value={`${fixed(pair.backward.toHot - pair.forward.fromHot, 1)} J`} label="gained by the hot reservoir" tone="rose" />
          <DemoStat value={`${fixed(pair.forward.toCold - pair.backward.fromCold, 1)} J`} label="gained by the cold reservoir" tone="blue" />
        </div>
        <DemoCallout tone={pair.forbidden ? 'rose' : undefined}>
          {pair.forbidden
            ? forward === 'claimed'
              ? `The books balance, so energy is conserved. But the only lasting effect is that ${fixed(pair.coldToHot, 0)} J has gone from cold to hot by itself, like a refrigerator with no plug. Nobody has ever seen that, so the claim is false.`
              : 'Heat climbs again. A worse engine is allowed to exist, but it cannot run exactly backwards like this: it must lose something on the way that cannot be undone. Only an engine as good as Carnot’s is reversible.'
            : equal
              ? 'Equal efficiencies: each exactly undoes the other, and the world is left as it was. This is what reversible means.'
              : forward === 'claimed'
                ? 'The claimed engine is the poorer one, and overall some heat simply runs down from hot to cold. That happens by itself all the time.'
                : 'Overall, heat runs from hot to cold, so this pairing breaks nothing. Swap the engines to see the trouble with the claim.'}
        </DemoCallout>
        <Legend>
          <Key colour={INK.hot}>heat at the hot side</Key>
          <Key colour={INK.cold}>heat at the cold side</Key>
          <Key colour={INK.work}>work</Key>
          <Key colour="#ef4444">the impossible region (Clausius)</Key>
        </Legend>
        <DemoNote>
          The forward engine takes {HEAT} J from the hot reservoir in each cycle. The argument uses nothing about steam or gas, only
          that heat does not go from cold to hot with no other change. So every reversible engine between the same two temperatures has the same
          efficiency, and no engine has a higher one.
        </DemoNote>
      </DemoControls>
    </div>
  );
}
