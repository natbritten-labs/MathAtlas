'use client';

import React, { useRef, useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { CanvasBox, INK, Key, Legend, PlayButtons, disc, fmt, label, line, polyline, useCanvas, useRedraw, useSimLoop } from '../shared/kit';

/**
 * Two sinusoidal waves and their sum, point by point. Opposite directions with equal heights give
 * a standing wave with fixed nodes half a wavelength apart; unequal heights give a partly standing
 * wave. The same direction with slightly different wavelengths gives groups (beats in space).
 */

type Mode = 'opposite' | 'same';

export function TwoWavesDemo() {
  const [mode, setMode] = useState<Mode>('opposite');
  const [ratio, setRatio] = useState(1);
  const [lambda2, setLambda2] = useState(0.9);
  const [running, setRunning] = useState(true);
  const [tick, redraw] = useRedraw();
  const box = useRef<HTMLDivElement>(null);
  const time = useRef(0);

  useSimLoop(
    (dt) => {
      time.current += dt * 0.35;
      redraw();
    },
    running,
    box,
  );

  const L1 = 1;
  const L2 = mode === 'opposite' ? 1 : lambda2;
  const k1 = (2 * Math.PI) / L1;
  const k2 = (2 * Math.PI) / L2;
  // Same wave speed (1 per unit time) for both, so ω = k.
  const t = time.current;
  const w1 = (x: number) => Math.sin(k1 * x - k1 * t);
  const w2 = (x: number) => ratio * Math.sin(mode === 'opposite' ? k2 * x + k2 * t : k2 * x - k2 * t);
  const XMAX = mode === 'opposite' ? 3 : 12;

  const ref = useCanvas(
    (ctx, width, height) => {
      const left = 14;
      const right = width - 14;
      const X = (x: number) => left + (x / XMAX) * (right - left);
      const rows = [height * 0.17, height * 0.42, height * 0.75];
      const amp = height * 0.09;
      const n = Math.max(200, Math.floor(width));
      const curve = (f: (x: number) => number, y0: number, s: number) => {
        const pts: [number, number][] = [];
        for (let j = 0; j <= n; j++) {
          const x = (XMAX * j) / n;
          pts.push([X(x), y0 - f(x) * s]);
        }
        return pts;
      };
      for (const y of rows) line(ctx, left, y, right, y, INK.grid, 1, [3, 4]);
      polyline(ctx, curve(w1, rows[0], amp), INK.wave, 2);
      polyline(ctx, curve(w2, rows[1], amp), INK.other, 2);
      polyline(ctx, curve((x) => w1(x) + w2(x), rows[2], amp * 1.1), INK.measured, 2.5);
      label(ctx, mode === 'opposite' ? 'wave 1, moving right →' : 'wave 1 →', left + 2, rows[0] - amp - 10, INK.wave);
      label(ctx, mode === 'opposite' ? '← wave 2, moving left' : 'wave 2 →', left + 2, rows[1] - amp - 10, INK.other);
      label(ctx, 'their sum', left + 2, rows[2] - amp * 2.3 - 4, INK.measured);
      if (mode === 'opposite') {
        // Nodes of the standing part: sin(kx) = 0, every half wavelength.
        for (let x = 0; x <= XMAX + 1e-9; x += L1 / 2) disc(ctx, X(x), rows[2], 3.5, INK.exact);
        // Envelope: max and min of the sum over a cycle.
        const env = (x: number) => Math.hypot((1 + ratio) * Math.sin(k1 * x), (1 - ratio) * Math.cos(k1 * x));
        polyline(ctx, curve(env, rows[2], amp * 1.1), INK.exact, 1, [4, 4]);
        polyline(ctx, curve((x) => -env(x), rows[2], amp * 1.1), INK.exact, 1, [4, 4]);
      } else {
        // The phase difference (k₁ − k₂)(x − t) drifts along the line, so the height of the sum does too.
        const env = (x: number) => Math.sqrt(1 + ratio * ratio + 2 * ratio * Math.cos((k1 - k2) * (x - t)));
        polyline(ctx, curve(env, rows[2], amp * 1.1), INK.exact, 1, [4, 4]);
        polyline(ctx, curve((x) => -env(x), rows[2], amp * 1.1), INK.exact, 1, [4, 4]);
      }
    },
    [tick, mode, ratio, lambda2],
  );

  const swr = (1 + ratio) / Math.max(1e-9, Math.abs(1 - ratio));
  const groupLength = mode === 'same' ? 1 / Math.abs(1 / L1 - 1 / L2) : NaN;
  return (
    <DemoFrame>
      <div ref={box}>
        <CanvasBox>
          <canvas ref={ref} className="h-[300px] w-full" role="img" aria-label={`Two sine waves ${mode === 'opposite' ? 'moving in opposite directions' : 'moving the same way'} and their sum`} />
        </CanvasBox>
      </div>
      <DemoControls>
        <OptionGroup
          options={[
            { value: 'opposite', label: 'Opposite directions' },
            { value: 'same', label: 'Same direction, different wavelengths' },
          ]}
          value={mode}
          onValueChange={setMode}
          aria-label="How the waves move"
        />
        <PlayButtons running={running} onToggle={() => setRunning((r) => !r)} />
        <div className="grid gap-4 sm:grid-cols-2">
          <LabeledSlider label="Height of wave 2 ÷ wave 1" value={ratio} displayValue={fmt(ratio, 2)} min={0} max={1} step={0.01} onValueChange={setRatio} />
          {mode === 'same' && <LabeledSlider label="Wavelength of wave 2" value={lambda2} displayValue={fmt(lambda2, 2)} min={0.7} max={1} step={0.01} onValueChange={setLambda2} />}
        </div>
        <div className="grid grid-cols-2 gap-3">
          {mode === 'opposite' ? (
            <>
              <DemoStat value="0.50" label="node spacing ÷ wavelength" tone="teal" />
              <DemoStat value={ratio < 0.999 ? fmt(swr, 2) : '∞'} label="largest ÷ smallest swing (standing-wave ratio)" />
            </>
          ) : (
            <>
              <DemoStat value={Number.isFinite(groupLength) ? fmt(groupLength, 2) : '∞'} label="group length 1/|1/λ_1 − 1/λ_2|" tone="teal" />
              <DemoStat value={fmt(1 + ratio, 2)} label="tallest point of the sum" />
            </>
          )}
        </div>
        <DemoCallout>
          {mode === 'opposite' ? (
            ratio > 0.98 ? (
              <>
                Equal waves going opposite ways make a standing wave: sin(kx − ωt) + sin(kx + ωt) = 2 sin kx cos ωt. The shape no longer travels; the teal dots, the nodes, never
                move, and they sit half a wavelength apart.
              </>
            ) : ratio < 0.02 ? (
              <>With wave 2 gone the sum is just wave 1, travelling. Raise wave 2 and the sum starts to stand still.</>
            ) : (
              <>
                Unequal waves: part of the sum stands and part travels, so the sum swings between {fmt(1 + ratio, 2)} at the loops and {fmt(1 - ratio, 2)} at the would-be nodes.
                Engineers measure this ratio to find how much of a wave a cable or antenna reflects.
              </>
            )
          ) : !Number.isFinite(groupLength) ? (
            <>With the same wavelength the two waves stay in step everywhere, and the sum is one wave {fmt(1 + ratio, 2)} high. Change wave 2’s wavelength a little.</>
          ) : (
            <>
              Going the same way with slightly different wavelengths, the waves drift in and out of step, so the sum comes in groups {fmt(groupLength, 1)} long. Heard in time
              rather than seen in space, the same effect is beats.
            </>
          )}
        </DemoCallout>
        <Legend>
          <Key colour={INK.wave}>wave 1</Key>
          <Key colour={INK.other}>wave 2</Key>
          <Key colour={INK.measured}>sum, point by point</Key>
          <Key colour={INK.exact} dashed>
            envelope
          </Key>
        </Legend>
        <DemoNote>Both waves travel at the same speed; heights and lengths in arbitrary units. The sum is computed at every point on every frame.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
