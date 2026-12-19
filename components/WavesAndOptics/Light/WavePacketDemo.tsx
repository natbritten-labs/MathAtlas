'use client';

import React, { useRef, useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { groupVelocity, packet, phaseVelocity, type Dispersion } from '@/lib/waves/light';
import { CanvasBox, INK, Key, Legend, PlayButtons, disc, fmt, label, line, polyline, useCanvas, useRedraw, useSimLoop } from '../shared/kit';

/**
 * A packet of 41 sine waves, each moving at its own speed. The crests move at the phase velocity ω/k
 * and the packet at the group velocity dω/dk. Both are measured from the picture: the envelope's
 * peak is located on a grid, and one crest is followed from frame to frame.
 */

const KINDS: { value: Dispersion; label: string }[] = [
  { value: 'light', label: 'Light in empty space' },
  { value: 'deep-water', label: 'Deep water' },
  { value: 'plasma', label: 'Radio in a plasma' },
  { value: 'matter', label: 'Electron' },
];
const SPAN = 70;

export function WavePacketDemo() {
  const [kind, setKind] = useState<Dispersion>('deep-water');
  const [k0, setK0] = useState(2.5);
  const [sigma, setSigma] = useState(0.2);
  const [running, setRunning] = useState(true);
  const [tick, redraw] = useRedraw();
  const box = useRef<HTMLDivElement>(null);
  const t = useRef(0);

  const vg = groupVelocity(kind, k0);
  const vp = phaseVelocity(kind, k0);
  const x0 = -22;
  const END = 42 / Math.max(vg, 0.05);
  useSimLoop(
    (dt) => {
      t.current += (dt * END) / 9; // every packet crosses the picture in nine seconds
      if (t.current > END) t.current = 0;
      redraw();
    },
    running,
    box,
  );
  const reset = () => {
    t.current = 0;
    redraw();
  };

  // Measure the envelope's peak near where it should not be assumed to be: search the whole view.
  const peakAt = (time: number): number => {
    let best = -SPAN / 2;
    let value = -1;
    const h = 0.25;
    for (let x = -SPAN / 2; x <= SPAN / 2; x += h) {
      const e = packet(kind, k0, sigma, x - x0, time).envelope;
      if (e > value) {
        value = e;
        best = x;
      }
    }
    const f = (x: number) => packet(kind, k0, sigma, x - x0, time).envelope;
    const a = f(best - h);
    const c = f(best + h);
    const den = a - 2 * value + c;
    return best + (den !== 0 ? (0.5 * h * (a - c)) / den : 0);
  };
  const now = t.current;
  const measured = now > END * 0.15 ? (peakAt(now) - x0) / now : NaN;

  const ref = useCanvas(
    (ctx, width, height) => {
      const X = (x: number) => ((x + SPAN / 2) / SPAN) * width;
      const mid = height * 0.52;
      const amp = height * 0.34;
      line(ctx, 0, mid, width, mid, INK.grid, 1, [3, 4]);
      const wave: [number, number][] = [];
      const up: [number, number][] = [];
      const down: [number, number][] = [];
      const n = Math.max(420, Math.floor(width));
      for (let j = 0; j <= n; j++) {
        const x = -SPAN / 2 + (SPAN * j) / n;
        const p = packet(kind, k0, sigma, x - x0, now);
        wave.push([X(x), mid - p.value * amp]);
        if (j % 3 === 0) {
          up.push([X(x), mid - p.envelope * amp]);
          down.push([X(x), mid + p.envelope * amp]);
        }
      }
      polyline(ctx, up, INK.exact, 1.5, [5, 4]);
      polyline(ctx, down, INK.exact, 1.5, [5, 4]);
      polyline(ctx, wave, INK.wave, 2);
      const gx = x0 + vg * now;
      line(ctx, X(gx), 24, X(gx), height - 20, INK.measured, 1.5, [2, 3]);
      label(ctx, 'group', X(gx), 14, INK.measured, 'center');
      // Dots riding on crests, at the phase velocity; a new one starts whenever the last has left the packet.
      const spacing = (2 * Math.PI) / k0;
      const lead = x0 + vp * now;
      const shift = Math.round((gx - lead) / spacing);
      for (const s of [-2, 0, 2]) {
        const cx = lead + (shift + s) * spacing;
        disc(ctx, X(cx), mid - packet(kind, k0, sigma, cx - x0, now).value * amp, 4.5, INK.drive);
      }
      label(ctx, 'dots ride on crests', 8, height - 12, INK.drive);
    },
    [tick, kind, k0, sigma],
  );

  const ratio = vg / vp;
  return (
    <DemoFrame>
      <div ref={box}>
        <CanvasBox>
          <canvas ref={ref} className="h-[260px] w-full" role="img" aria-label="A packet of waves moving right, with its envelope and dots on its crests" />
        </CanvasBox>
      </div>
      <DemoControls>
        <OptionGroup
          options={KINDS}
          value={kind}
          onValueChange={(v) => {
            setKind(v);
            reset();
          }}
          aria-label="Kind of wave"
        />
        <PlayButtons running={running} onToggle={() => setRunning((r) => !r)} onReset={reset} resetLabel="Start again" />
        <div className="grid gap-4 sm:grid-cols-2">
          <LabeledSlider label="Central wavenumber k" value={k0} displayValue={fmt(k0, 2)} min={1.2} max={4} step={0.05} onValueChange={(v) => { setK0(v); reset(); }} />
          <LabeledSlider label="Spread of wavenumbers" value={sigma} displayValue={fmt(sigma, 2)} min={0.12} max={0.5} step={0.01} onValueChange={(v) => { setSigma(v); reset(); }} />
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={Number.isFinite(measured) ? fmt(measured, 3) : '…'} label="speed of the envelope’s peak, measured" tone="amber" />
          <DemoStat value={fmt(vg, 3)} label="group velocity dω/dk" tone="teal" />
          <DemoStat value={fmt(vp, 3)} label="crest speed ω/k" tone="rose" />
          <DemoStat value={fmt(ratio, 2)} label="group ÷ crest" />
        </div>
        <DemoCallout>
          {kind === 'light' ? (
            <>In empty space every colour travels at the same speed, so the packet keeps its shape and the crests stay where they are inside it. That is why the light of a distant exploding star arrives in all colours at once.</>
          ) : kind === 'deep-water' ? (
            <>In deep water ω = √(gk), so the group moves at half the speed of its crests. Crests appear at the back of the group, run through it, and vanish at the front. Throw a stone in a pond and look.</>
          ) : kind === 'plasma' ? (
            <>
              In a plasma, such as the upper atmosphere, the crests move faster than light in empty space (here {fmt(vp, 2)} against 1), and the group slower ({fmt(vg, 2)}). The energy and any message travel with the group, so nothing outruns light.
            </>
          ) : (
            <>For a quantum particle ω is proportional to k², so the packet moves at twice the speed of its crests. The group velocity is the speed of the particle, and the packet spreads as it goes.</>
          )}
        </DemoCallout>
        <Legend>
          <Key colour={INK.wave}>the wave</Key>
          <Key colour={INK.exact} dashed>
            envelope
          </Key>
          <Key colour={INK.measured} dashed>
            moving at dω/dk
          </Key>
        </Legend>
        <DemoNote>
          Sums of 41 sines with a bell-shaped spread of wavenumbers, each moved by its own ω(k): k for light, 2√k for deep water, √(4 + k²) for the plasma, 0.1k² for matter, in arbitrary units. The measured speed differs slightly from dω/dk when the spread is wide,
          because the packet changes shape.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
