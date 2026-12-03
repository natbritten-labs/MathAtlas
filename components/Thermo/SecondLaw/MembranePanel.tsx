'use client';

import React, { useRef, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoNote, DemoStat, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { fixed, sig } from '@/components/QFT/Vacuum/plot';
import { R_GAS } from '@/lib/thermo/constants';
import { idealMixing, membraneWork } from '@/lib/thermo/entropy';
import { INK, disc, drawAxes, drawCurve, label, makePlot, useAnimationLoop, useCanvas } from '../shared/canvas';
import { Key, Legend, clamp } from '../shared/ui';
import { line, useVisible } from '../Gas/shared';
import { SCATTER } from './ledgerPictures';
import { GAS_A, GAS_B, SMALL, useDrag } from './shared';

/** Two gases mixed slowly through semipermeable pistons, which the gases push as they mix. */

const VOLUME = 0.0248; // m³, one mole in all
const SAME = [
  { value: 'different', label: 'Two different gases' },
  { value: 'same', label: 'The same gas' },
] as const;
type Same = (typeof SAME)[number]['value'];

export function MembranePanel() {
  const [T, setT] = useState(300);
  const [share, setShare] = useState(0.5);
  const [gases, setGases] = useState<Same>('different');
  /** How far each piston has moved, 0 to 1. */
  const [a, setA] = useState(0);
  const [b, setB] = useState(0);
  const [running, setRunning] = useState(true);
  const [visible, watch] = useVisible();
  const held = useRef<'a' | 'b'>('a');
  const same = gases === 'same';

  useAnimationLoop((dt) => {
    const step = dt / 4;
    if (a >= 1 && b >= 1) {
      setRunning(false);
      return;
    }
    if (a < 1) setA(Math.min(1, a + step));
    else setB(Math.min(1, b + step));
  }, running && visible && !same);

  const xA = share + (1 - share) * a; // the piston that holds gas A back
  const xB = share * (1 - b); // the piston that holds gas B back
  const workA = membraneWork(share, T, xA / share);
  const workB = membraneWork(1 - share, T, (1 - xB) / (1 - share));
  const most = T * R_GAS * idealMixing(share, 1 - share);

  const layout = (w: number, h: number) => ({ x: 22, y: 42, w: w - 44, h: h - 90 });
  const boxRef = useCanvas(
    (ctx, w, h) => {
      const r = layout(w, h);
      ctx.fillStyle = INK.panel;
      ctx.fillRect(r.x, r.y, r.w, r.h);
      const edgeA = same ? share : xA;
      const edgeB = same ? share : xB;
      const countA = Math.round(90 * share);
      SCATTER.forEach(([u, v], i) => {
        const inA = i < countA;
        const x = inA ? u * edgeA : edgeB + u * (1 - edgeB);
        disc(ctx, r.x + 3 + x * (r.w - 6), r.y + 5 + v * (r.h - 10), 2.8, inA || same ? GAS_A : GAS_B);
      });
      ctx.strokeStyle = INK.axis;
      ctx.lineWidth = 2;
      ctx.strokeRect(r.x, r.y, r.w, r.h);
      if (same) {
        line(ctx, r.x + share * r.w, r.y, r.x + share * r.w, r.y + r.h, INK.text, 5);
        label(ctx, 'no membrane can tell the two apart', w / 2, 20, INK.dim, 'center', SMALL);
        return;
      }
      for (const [x, colour, name, dy] of [
        [xA, GAS_A, 'stops this gas', -10],
        [xB, GAS_B, 'stops this gas', r.h + 12],
      ] as const) {
        const px = r.x + x * r.w;
        line(ctx, px, r.y, px, r.y + r.h, colour, 5, [7, 4]);
        disc(ctx, px, r.y + (dy < 0 ? -3 : r.h + 3), 6, colour);
        label(ctx, name, px, r.y + dy + (dy < 0 ? -6 : 6), colour, x > 0.5 ? 'right' : 'left', SMALL);
      }
    },
    [a, b, share, same],
  );
  const drag = useDrag(
    (px) => {
      const el = boxRef.current;
      if (!el || same) return;
      const r = layout(el.clientWidth, el.clientHeight);
      const x = (px - r.x) / r.w;
      setRunning(false);
      if (held.current === 'a') setA(clamp((x - share) / (1 - share), 0, 1));
      else setB(clamp(1 - x / share, 0, 1));
    },
    (px) => {
      const el = boxRef.current;
      if (!el) return;
      const r = layout(el.clientWidth, el.clientHeight);
      const x = (px - r.x) / r.w;
      // Nearest piston; where they sit together, the side pressed says which.
      const da = Math.abs(x - xA);
      const db = Math.abs(x - xB);
      held.current = Math.abs(da - db) < 1e-9 ? (x > share ? 'a' : 'b') : da < db ? 'a' : 'b';
    },
  );

  const chartRef = useCanvas(
    (ctx, w, h) => {
      const top = 2.2 * ((R_GAS * T) / VOLUME / 1e5);
      const plot = makePlot(w, h, [0, 25], [0, top], { left: 48, right: 12, top: 14, bottom: 38 });
      drawAxes(ctx, plot, [0, 5, 10, 15, 20, 25], [0, 1, 2, 3].filter((v) => v < top), { xLabel: 'volume that gas has, litres', yLabel: 'its pressure, bar' });
      for (const [n, from, to, colour] of [
        [share, share, same ? share : xA, GAS_A],
        [1 - share, 1 - share, same ? 1 - share : 1 - xB, GAS_B],
      ] as const) {
        const p = (x: number) => (n * R_GAS * T) / (x * VOLUME) / 1e5;
        const all = Array.from({ length: 61 }, (_, i): [number, number] => {
          const x = from + ((1 - from) * i) / 60;
          return [x * VOLUME * 1000, p(x)];
        });
        drawCurve(ctx, plot, all, INK.exact, 1.25, [5, 4]);
        if (to > from) {
          ctx.save();
          ctx.fillStyle = INK.work;
          ctx.globalAlpha = 0.28;
          ctx.beginPath();
          ctx.moveTo(plot.x(from * VOLUME * 1000), plot.y(0));
          for (let i = 0; i <= 40; i++) {
            const x = from + ((to - from) * i) / 40;
            ctx.lineTo(plot.x(x * VOLUME * 1000), plot.y(p(x)));
          }
          ctx.lineTo(plot.x(to * VOLUME * 1000), plot.y(0));
          ctx.fill();
          ctx.restore();
        }
        disc(ctx, plot.x(to * VOLUME * 1000), plot.y(p(to)), 5, same ? GAS_A : colour);
      }
    },
    [a, b, share, T, same],
  );

  return (
    <div ref={watch}>
      <div className="grid md:grid-cols-2" style={{ background: INK.background }}>
        <canvas
          ref={boxRef}
          className="h-[230px] w-full cursor-ew-resize touch-pan-y md:h-[270px]"
          role="img"
          aria-label={same ? 'A box with the same gas on both sides of a partition' : `A box with two pistons, each stopping one of the two gases. They are ${fixed(100 * a, 0)} and ${fixed(100 * b, 0)} per cent of the way out.`}
          {...drag}
        />
        <canvas ref={chartRef} className="h-[230px] w-full md:h-[270px]" role="img" aria-label={`Pressure of each gas against the volume it has; the shaded areas are the work done, ${fixed(same ? 0 : workA + workB, 0)} joules so far.`} />
      </div>
      <DemoControls>
        <div className="flex flex-wrap items-center gap-2">
          <ActionButton
            primary
            disabled={same}
            onClick={() => {
              if (running) {
                setRunning(false);
                return;
              }
              if (a >= 1 && b >= 1) {
                setA(0);
                setB(0);
              }
              setRunning(true);
            }}
          >
            {running && !same ? 'Pause' : a >= 1 && b >= 1 ? 'Do it again' : 'Let them push'}
          </ActionButton>
          <OptionGroup options={SAME} value={gases} onValueChange={setGases} aria-label="What is in the two parts" />
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <LabeledSlider label="Temperature" value={T} displayValue={`${T} K`} min={100} max={600} step={10} onValueChange={setT} tone="rose" />
          <LabeledSlider
            label="Share of the box for the first gas"
            value={share}
            displayValue={`${fixed(100 * share, 0)}%`}
            min={0.1}
            max={0.9}
            step={0.05}
            onValueChange={(v) => {
              setShare(v);
              setA(0);
              setB(0);
              setRunning(true);
            }}
          />
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={`${fixed(same ? 0 : workA, 0)} J`} label="work done by the first gas" />
          <DemoStat value={`${fixed(same ? 0 : workB, 0)} J`} label="work done by the second" />
          <DemoStat value={`${fixed(same ? 0 : workA + workB, 0)} J`} label="work in all, drawn as heat from the surroundings" tone="amber" />
          <DemoStat value={same ? '0 J' : `${fixed(most, 0)} J`} label={same ? 'T × entropy of mixing' : `T × entropy of mixing, ${sig(most / T, 3)} J/K`} tone="teal" />
        </div>
        <DemoCallout>
          {same
            ? 'A membrane that lets one half’s molecules through lets the other half’s through too. There is nothing to push against, no work to be had, and no entropy of mixing: the two answers agree.'
            : 'Each piston is solid to one gas and open to the other, so each gas pushes only its own piston, as if the other gas were not there. Let them out slowly and the mixing does work, T times the entropy of mixing. Pull out a partition instead and you have thrown that work away.'}
        </DemoCallout>
        <Legend>
          <Key colour={GAS_A}>one gas, and the piston that stops it</Key>
          <Key colour={GAS_B}>the other, and its piston</Key>
          <Key colour={INK.work}>work done, area under the curve</Key>
          <Key colour={INK.exact} dashed>
            nRT/V
          </Key>
        </Legend>
        <DemoNote>
          One mole of ideal gas in all, in 24.8 litres kept at one temperature. The dots are a diagram, not a simulation. Drag the pistons. Real membranes that pass one gas and not another exist, such as hot palladium,
          which lets hydrogen through.
        </DemoNote>
      </DemoControls>
    </div>
  );
}
