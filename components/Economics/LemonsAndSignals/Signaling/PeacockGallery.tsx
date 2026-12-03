'use client';

import { useRef, useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider, ToggleButton } from '@/components/shared/DemoControls';
import { drawScreenText, useAnimationFrame, useCanvas } from '@/components/Calculus/shared/plot';
import { ECON } from '@/components/Economics/shared/palette';
import { displayCost, displaySchedule, meanDisplayCost, type DisplayModel } from '@/lib/economics/lemons-and-signals/signaling';
import { TINY, panel, useOnScreen, yTicks } from '@/components/Economics/EmergentEconomies/shared/sim';
import { BAD_TYPE, MONEY } from '../shared/colors';

/**
 * Seven peacocks, from the scrawniest to the fittest. Each grows the tail of
 * the least-cost separating equilibrium: the weakest grows none, and each
 * fitter bird grows just enough that no weaker bird would copy it. Make
 * display cheaper for fit birds and the fittest tails balloon; let the
 * peahens see fitness directly and the tails vanish.
 */

const BIRDS = 7;
const LO = 1;
const HI = 2;
const HEIGHT = 470;
/** largest display on the slider’s range (γ = 3 at θ = 2), for a fixed tail scale */
const S_MAX = 3.75;

function drawPeacock(ctx: CanvasRenderingContext2D, x: number, y: number, size: number, tail: number, sway: number, quality: number) {
  // the fan: feathers spread over an angle that widens with the tail
  const feathers = 13;
  const spread = 0.35 + 1.15 * Math.min(1, tail * 1.6);
  const len = size * (0.6 + 2.2 * tail);
  if (tail > 0.01) {
    for (let i = 0; i < feathers; i++) {
      const a = -Math.PI / 2 + (i / (feathers - 1) - 0.5) * 2 * spread + sway * 0.04;
      const fx = x + Math.cos(a) * len;
      const fy = y + Math.sin(a) * len;
      ctx.strokeStyle = 'rgba(52, 211, 153, 0.55)';
      ctx.lineWidth = Math.max(1, size * 0.06);
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.quadraticCurveTo(x + Math.cos(a) * len * 0.5 + sway, y + Math.sin(a) * len * 0.5, fx, fy);
      ctx.stroke();
      // eyespot
      const r = size * (0.1 + 0.18 * Math.min(1, tail * 1.5));
      ctx.fillStyle = '#065f46';
      ctx.beginPath();
      ctx.ellipse(fx, fy, r * 1.25, r, a, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = MONEY;
      ctx.beginPath();
      ctx.ellipse(fx, fy, r * 0.85, r * 0.68, a, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#0e7490';
      ctx.beginPath();
      ctx.ellipse(fx, fy, r * 0.55, r * 0.45, a, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#1e1b4b';
      ctx.beginPath();
      ctx.arc(fx, fy, r * 0.25, 0, Math.PI * 2);
      ctx.fill();
    }
  } else {
    // a folded tail trailing behind
    ctx.strokeStyle = 'rgba(52, 211, 153, 0.5)';
    ctx.lineWidth = size * 0.12;
    ctx.beginPath();
    ctx.moveTo(x, y + size * 0.2);
    ctx.lineTo(x + size * 0.9, y + size * 0.75);
    ctx.stroke();
  }
  // body, neck and head, a brighter blue for fitter birds
  const blue = `hsl(${215 - quality * 15}, 85%, ${45 + quality * 10}%)`;
  ctx.fillStyle = blue;
  ctx.beginPath();
  ctx.ellipse(x, y + size * 0.3, size * 0.32, size * 0.42, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(x - size * 0.12, y + size * 0.05);
  ctx.quadraticCurveTo(x - size * 0.2, y - size * 0.35, x - size * 0.05, y - size * 0.55);
  ctx.lineTo(x + size * 0.06, y - size * 0.5);
  ctx.quadraticCurveTo(x - size * 0.02, y - size * 0.3, x + size * 0.12, y + size * 0.05);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(x, y - size * 0.6, size * 0.13, 0, Math.PI * 2);
  ctx.fill();
  // crest
  ctx.strokeStyle = blue;
  ctx.lineWidth = 1;
  for (const d of [-0.12, 0, 0.12]) {
    ctx.beginPath();
    ctx.moveTo(x, y - size * 0.7);
    ctx.lineTo(x + d * size, y - size * 0.95);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(x + d * size, y - size * 0.97, 1.6, 0, Math.PI * 2);
    ctx.fillStyle = blue;
    ctx.fill();
  }
  // beak and legs
  ctx.fillStyle = '#e2e8f0';
  ctx.beginPath();
  ctx.moveTo(x - size * 0.12, y - size * 0.62);
  ctx.lineTo(x - size * 0.24, y - size * 0.58);
  ctx.lineTo(x - size * 0.12, y - size * 0.55);
  ctx.fill();
  ctx.strokeStyle = 'rgba(203, 213, 225, 0.7)';
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.moveTo(x - size * 0.08, y + size * 0.68);
  ctx.lineTo(x - size * 0.1, y + size * 0.95);
  ctx.moveTo(x + size * 0.08, y + size * 0.68);
  ctx.lineTo(x + size * 0.1, y + size * 0.95);
  ctx.stroke();
}

export function PeacockGallery() {
  const [gamma, setGamma] = useState(1);
  const [visibleQuality, setVisibleQuality] = useState(false);
  const tailsRef = useRef<number[]>(Array(BIRDS).fill(0));
  const frameRef = useRef<HTMLDivElement>(null);
  const onScreen = useOnScreen(frameRef);
  const m: DisplayModel = { lo: LO, hi: HI, gamma };
  const qualities = Array.from({ length: BIRDS }, (_, i) => LO + (i / (BIRDS - 1)) * (HI - LO));
  const targets = qualities.map((q) => (visibleQuality ? 0 : displaySchedule(m, q)));

  // feathers sway gently all the time while on screen
  useAnimationFrame((dt) => {
    tailsRef.current = tailsRef.current.map((v, i) => v + (targets[i] - v) * Math.min(1, dt * 3));
    redraw();
  }, onScreen);

  const { canvasRef, redraw } = useCanvas(
    (ctx, width, height) => {
      ctx.fillStyle = ECON.background;
      ctx.fillRect(0, 0, width, height);
      const t = performance.now() / 1000;
      const stageH = 270;
      const glow = ctx.createLinearGradient(0, 0, 0, stageH);
      glow.addColorStop(0, 'rgba(52, 211, 153, 0)');
      glow.addColorStop(1, 'rgba(52, 211, 153, 0.07)');
      ctx.fillStyle = glow;
      ctx.fillRect(0, 0, width, stageH);
      const slot = width / BIRDS;
      const size = Math.min(slot * 0.32, 34);
      for (let i = 0; i < BIRDS; i++) {
        const x = (i + 0.5) * slot;
        const y = stageH - size * 1.3;
        const tail = tailsRef.current[i] / S_MAX;
        drawPeacock(ctx, x, y, size, tail, Math.sin(t * 1.3 + i) * 3, (qualities[i] - LO) / (HI - LO));
      }
      drawScreenText(ctx, 'fitness →', width - 10, stageH + 2, { color: ECON.muted, align: 'right', font: TINY });
      // display schedule and its cost
      const b = panel(ctx, { x: 10, y: stageH + 18, w: width - 20, h: height - stageH - 28 }, 'Display (gold) and what it costs each bird (coral), by fitness', { padLeft: 34 });
      const top = Math.max(1, Math.ceil(displaySchedule(m, HI) * 1.15));
      yTicks(ctx, b, [0, top / 2, top], 0, top, (v) => v.toFixed(v % 1 ? 1 : 0));
      const px = (q: number) => b.x + ((q - LO) / (HI - LO)) * b.w;
      const py = (v: number) => b.y + b.h - (v / top) * b.h;
      for (const [f, color] of [
        [(q: number) => (visibleQuality ? 0 : displaySchedule(m, q)), MONEY],
        [(q: number) => (visibleQuality ? 0 : displayCost(m, q)), BAD_TYPE],
      ] as const) {
        ctx.strokeStyle = color;
        ctx.lineWidth = 2;
        ctx.beginPath();
        for (let k = 0; k <= 80; k++) {
          const q = LO + (k / 80) * (HI - LO);
          if (k) ctx.lineTo(px(q), py(f(q)));
          else ctx.moveTo(px(q), py(f(q)));
        }
        ctx.stroke();
      }
      qualities.forEach((q, i) => {
        ctx.fillStyle = MONEY;
        ctx.beginPath();
        ctx.arc(px(q), py(tailsRef.current[i]), 3.5, 0, Math.PI * 2);
        ctx.fill();
      });
      drawScreenText(ctx, 'weakest', b.x, b.y + b.h + 3, { color: ECON.muted, font: TINY });
      drawScreenText(ctx, 'fittest', b.x + b.w, b.y + b.h + 3, { color: ECON.muted, align: 'right', font: TINY });
    },
    [gamma, visibleQuality]
  );

  const avg = visibleQuality ? 0 : meanDisplayCost(m);

  return (
    <DemoFrame>
      <div ref={frameRef}>
        <canvas
          ref={canvasRef}
          className="block w-full"
          style={{ height: HEIGHT }}
          role="img"
          aria-label={
            visibleQuality
              ? 'Seven peacocks with folded tails: fitness is visible, so no bird displays.'
              : `Seven peacocks whose tails grow with fitness; the fittest displays ${displaySchedule(m, HI).toFixed(2)} units at a cost of ${displayCost(m, HI).toFixed(2)}.`
          }
        />
      </div>
      <DemoControls>
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={visibleQuality ? '0' : displaySchedule(m, HI).toFixed(2)} label="display of the fittest bird" tone="amber" />
          <DemoStat value={visibleQuality ? '0' : displayCost(m, HI).toFixed(2)} label="what it costs him" />
          <DemoStat value={avg.toFixed(2)} label="average cost across the flock" alarming={avg > 0.6} />
        </div>
        <DemoCallout>
          {visibleQuality ? (
            <>
              If peahens could see fitness directly, no tail would be worth growing. Signals are needed only when quality is hidden.
            </>
          ) : (
            <>
              The weakest bird grows no tail at all: he has nothing to prove. Every fitter bird grows just enough that the bird below
              him would not pay to copy it. The flock spends {avg.toFixed(2)} on average on display, a pure waste for the species,
              yet no bird can afford to stop.
            </>
          )}
        </DemoCallout>
        <div className="grid items-end gap-3 sm:grid-cols-2">
          <LabeledSlider
            label="How much cheaper display is for fitter birds"
            value={gamma}
            displayValue={gamma.toFixed(2)}
            min={0.25}
            max={3}
            step={0.05}
            onValueChange={setGamma}
          />
          <ToggleButton pressed={visibleQuality} onPressedChange={setVisibleQuality}>
            Peahens can see fitness directly
          </ToggleButton>
        </div>
        <DemoNote>
          Fitness θ runs from 1 to 2. A display of size s costs a bird s / θ<sup>γ</sup>, and a mate values him at the fitness she infers. The
          least-cost separating display solves s′(θ) = θ<sup>γ</sup> with no display for the weakest bird, so s(θ) = (θ<sup>γ+1</sup> − 1)/(γ + 1).
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
