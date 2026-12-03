'use client';

import React, { useRef, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoNote, DemoStat, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { sig } from '@/components/QFT/Vacuum/plot';
import { AGE_OF_UNIVERSE, BLURRED, HBAR, YEAR, leastSpeedSpread, spreadWidth, timeToSpread } from '@/lib/mechanics/limits';
import { INK, SERIES, disc, label, pointerPos, useAnimationLoop, useCanvas } from '../shared/canvas';
import { SimButtons, line, ring, useRedraw } from '../Action/shared';
import { lengthText, timeText } from './shared';

/** Heisenberg's floor, and how long it takes to blur an object by its own size. The clock runs in powers of ten. */

const LOG_START = -20;
const LOG_END = 34;
/** Decades of time per second of animation. */
const PACE = 4;

const MOMENTS = [
  { name: 'light crosses an atom', t: 1e-10 / 3e8 },
  { name: 'a heartbeat', t: 1 },
  { name: 'a lifetime', t: 80 * YEAR },
  { name: 'age of the universe', t: AGE_OF_UNIVERSE },
];

export function BlurPanel() {
  const [id, setId] = useState('ball');
  const [logF, setLogF] = useState(-0.7);
  const [running, setRunning] = useState(true);
  const [tick, redraw] = useRedraw();
  const logT = useRef(LOG_START);

  const object = BLURRED.find((b) => b.id === id) ?? BLURRED[0];
  const dx = object.size * 10 ** logF;
  const dv = leastSpeedSpread(object.mass, dx);
  const own = timeToSpread(object.mass, dx, object.size);

  useAnimationLoop((dt) => {
    logT.current += dt * PACE;
    if (logT.current >= LOG_END) {
      logT.current = LOG_END;
      setRunning(false);
    }
    redraw();
  }, running);

  const restart = () => {
    logT.current = LOG_START;
    setRunning(true);
    redraw();
  };

  const cellOf = (width: number) => {
    const columns = width < 560 ? 2 : 4;
    return { columns, rows: BLURRED.length / columns };
  };

  const cloudRef = useCanvas(
    (ctx, width, height) => {
      const t = 10 ** logT.current;
      const { columns, rows } = cellOf(width);
      const top = 30;
      const w = width / columns;
      const h = (height - top) / rows;
      label(ctx, `after ${timeText(t)}`, 12, 16, INK.text);
      label(ctx, 'dots: where it might be', width - 12, 16, INK.dim, 'right');
      BLURRED.forEach((b, j) => {
        const x0 = (j % columns) * w;
        const y0 = top + Math.floor(j / columns) * h;
        const cx = x0 + w / 2;
        const cy = y0 + h * 0.47;
        const unit = Math.min(w * 0.46, h * 0.46);
        const spread = spreadWidth(b.mass, b.size * 10 ** logF, t);
        const px = (spread / b.size) * unit;
        ctx.save();
        ctx.beginPath();
        ctx.rect(x0 + 4, y0 + 2, w - 8, h - 6);
        ctx.clip();
        ctx.fillStyle = b.id === id ? 'rgba(148, 163, 184, 0.08)' : 'rgba(148, 163, 184, 0.03)';
        ctx.fillRect(x0, y0, w, h);
        ctx.fillStyle = SERIES[j];
        ctx.globalAlpha = 0.7;
        const n = 700;
        const shownPx = Math.min(px, width * 4);
        for (let i = 0; i < n; i++) {
          // A fixed, evenly spread set of points pushed through the Gaussian.
          const r = Math.sqrt(-2 * Math.log(1 - (i + 0.5) / n)) * shownPx;
          const a = i * 2.399963229728653;
          ctx.fillRect(cx + r * Math.cos(a) - 0.8, cy + r * Math.sin(a) - 0.8, 1.6, 1.6);
        }
        ctx.restore();
        if (px < 1.5) disc(ctx, cx, cy, 2, SERIES[j]);
        ring(ctx, cx, cy, unit / 2, INK.text, 1.5, [5, 4]);
        label(ctx, b.name.split(' (')[0], cx, y0 + 14, SERIES[j], 'center');
        const gone = spread > b.size;
        label(ctx, gone ? `blurred over ${lengthText(spread)}` : `spread ${lengthText(spread)}`, cx, y0 + h - 16, gone ? INK.heat : INK.dim, 'center');
      });
    },
    [tick, id, logF],
  );

  const timelineRef = useCanvas(
    (ctx, width, height) => {
      const left = 16;
      const right = width - 16;
      const x = (u: number) => left + ((u - LOG_START) / (LOG_END - LOG_START)) * (right - left);
      const axis = height - 26;
      line(ctx, left, axis, right, axis, INK.axis, 1.5);
      for (let u = LOG_START; u <= LOG_END; u += 10) {
        line(ctx, x(u), axis, x(u), axis + 5, INK.axis, 1);
        label(ctx, u === 0 ? '1 s' : `10^{${u < 0 ? '−' : ''}${Math.abs(u)}} s`, x(u), axis + 15, INK.dim, u === LOG_START ? 'left' : 'center');
      }
      MOMENTS.forEach((m, i) => {
        const px = x(Math.log10(m.t));
        line(ctx, px, 12 + i * 16, px, axis, INK.grid, 1.5);
        label(ctx, m.name, px + (i === 3 ? -4 : 4), 12 + i * 16, INK.dim, i === 3 ? 'right' : 'left');
      });
      BLURRED.forEach((b, i) => {
        const u = Math.log10(timeToSpread(b.mass, b.size * 10 ** logF, b.size));
        const px = x(Math.min(LOG_END, u));
        const y = 88 + i * 22;
        disc(ctx, px, y, b.id === id ? 7 : 4.5, SERIES[i]);
        label(ctx, b.name.split(' (')[0], px + (u > 5 ? -11 : 11), y, SERIES[i], u > 5 ? 'right' : 'left');
      });
      line(ctx, x(logT.current), 6, x(logT.current), axis, INK.body, 2);
    },
    [tick, id, logF],
  );

  return (
    <div>
      <div style={{ background: INK.background }}>
        <canvas
          ref={cloudRef}
          className="h-[380px] w-full cursor-pointer sm:h-[240px]"
          role="img"
          aria-label="Four objects, each with a cloud showing where it might be, spreading as time passes. Tap one to see its numbers."
          onPointerDown={(e) => {
            const [px, py] = pointerPos(e);
            const { columns, rows } = cellOf(e.currentTarget.clientWidth);
            const column = Math.floor((px / e.currentTarget.clientWidth) * columns);
            const row = Math.max(0, Math.floor(((py - 30) / (e.currentTarget.clientHeight - 30)) * rows));
            setId((BLURRED[row * columns + column] ?? BLURRED[0]).id);
          }}
        />
        <canvas ref={timelineRef} className="h-[200px] w-full" role="img" aria-label="Times, in powers of ten, at which each object is blurred by its own size" />
      </div>
      <DemoControls>
        <OptionGroup
          options={BLURRED.map((b) => ({ value: b.id, label: b.name.split(' (')[0] }))}
          value={id}
          onValueChange={(next: string) => setId(next)}
          aria-label="Object"
        />
        <SimButtons
          running={running}
          onToggle={() => (logT.current >= LOG_END ? restart() : setRunning((r) => !r))}
          onStep={() => {
            logT.current = Math.min(LOG_END, logT.current + 1);
            redraw();
          }}
        >
          <ActionButton primary onClick={restart}>
            Let go
          </ActionButton>
        </SimButtons>
        <LabeledSlider
          label="How precisely positions are known at the start, as a share of each object’s size"
          value={logF}
          displayValue={`Δx = ${lengthText(dx)} here`}
          min={-9}
          max={-0.1}
          step={0.1}
          onValueChange={(u) => {
            setLogF(u);
            restart();
          }}
        />
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={`${sig(dv, 3)} m/s`} label="least spread of speed, ħ/(2mΔx)" tone="blue" />
          <DemoStat value={`${sig(dx * object.mass * dv, 4)} J·s`} label={`Δx·Δp (the floor ħ/2 is ${sig(HBAR / 2, 4)})`} tone="emerald" />
          <DemoStat value={timeText(own)} label="until it is blurred by its own size" tone="orange" />
          <DemoStat value={`${sig(own / AGE_OF_UNIVERSE, 2)} ×`} label="the age of the universe" tone="rose" />
        </div>
        <DemoCallout>
          {dv > 3e7
            ? `Pin it down this hard and its speed is uncertain by ${sig(dv, 2)} m/s, a sizeable fraction of the speed of light or more, where this simple formula no longer holds. Relativity and quantum mechanics are needed together.`
            : own < 1e-6
              ? `Blurred at once. After ${timeText(own)} there is no saying where it is to within its own size, which is why an electron in an atom has no path to speak of.`
              : own < YEAR
                ? 'It takes a while, but this object is blurred within a time you could wait. Pin it down harder and it happens sooner.'
                : own < AGE_OF_UNIVERSE
                  ? `${timeText(own)}. Quantum blur exists for this object too, and nobody will ever be troubled by it.`
                  : `${timeText(own)}: ${sig(own / AGE_OF_UNIVERSE, 2)} times the age of the universe, even after being located this precisely. For all purposes the object has a place and a speed, as Newton assumed.`}
        </DemoCallout>
        <DemoNote>
          The clock runs in powers of ten. Dashed circles show each object’s own size, all drawn alike. Each is left alone in empty space after being located to within Δx, with the least spread of
          speed the uncertainty principle allows; its width then grows as √(Δx² + (Δv·t)²). An electron has no size of its own, so an atom’s width is used. In
          reality air and light keep locating a ball long before this matters.
        </DemoNote>
      </DemoControls>
    </div>
  );
}
