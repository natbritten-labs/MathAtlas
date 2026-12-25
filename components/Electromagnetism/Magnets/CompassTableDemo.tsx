'use client';

import React, { useEffect, useRef, useState } from 'react';
import { ActionButton, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider, OptionGroup, ToggleButton } from '@/components/shared/DemoControls';
import { dipoleField, needlesEnergy, stepNeedles, type Needles } from '@/lib/electromagnetism/magnets';
import type { Vec } from '@/lib/electromagnetism/charges';
import { mulberry } from '@/lib/electromagnetism/random';
import { DEG, DemoCallout, Grips, INK, Key, Legend, PlayButtons, clamp, fmt, useCanvas, useLatest, useOverlay, useRedraw, useRunning, useSimLoop } from '../shared/kit';

/** A table of compass needles that turn one another, the way atoms do in a magnet. */

const GAP = 0.03;
const ROWS = 9;
const MOMENT = 0.05;
/** The bar magnet, A·m². */
const BAR = 1.6;
const EARTH = 2e-5;
type Layout = 'triangle' | 'square';
const lay = (kind: Layout, nx: number) => {
  const spots: Vec[] = [];
  const rise = kind === 'triangle' ? Math.sqrt(3) / 2 : 1;
  for (let j = 0; j < ROWS; j++) for (let i = 0; i < nx - (kind === 'triangle' && j % 2 ? 1 : 0); i++) spots.push([(i - (nx - 1) / 2 + (kind === 'triangle' && j % 2 ? 0.5 : 0)) * GAP, (j - (ROWS - 1) / 2) * rise * GAP]);
  return spots;
};

export function CompassTableDemo() {
  const [layout, setLayout] = useState<Layout>('triangle');
  const [magnet, setMagnet] = useState(true);
  const [spot, setSpot] = useState<Vec>([-0.1, 0.05]);
  const [angle, setAngle] = useState(20);
  const [earth, setEarth] = useState(false);
  const [running, setRunning] = useRunning();
  const [box, w, h] = useOverlay();
  const [now, redraw] = useRedraw();
  const nx = Math.max(6, Math.floor((w / Math.max(1, h)) * ROWS * (layout === 'triangle' ? 0.88 : 1)));
  const s = Math.min(w / (nx + 0.3), h / (ROWS * (layout === 'triangle' ? 0.88 : 1) + 0.3)) / GAP;
  const table = useRef<Needles | null>(null);
  const random = useRef(mulberry(21));
  const live = useLatest({ magnet, spot, angle, earth });

  const outside = (x: number, y: number): Vec => {
    const o = live.current;
    const b: Vec = [0, o.earth ? EARTH : 0];
    if (o.magnet) {
      const m = dipoleField(BAR * Math.cos(o.angle * DEG), BAR * Math.sin(o.angle * DEG), x - o.spot[0], y - o.spot[1], 0.035);
      b[0] += m[0];
      b[1] += m[1];
    }
    return b;
  };
  const settle = (steps: number) => {
    const t = table.current;
    if (t) for (let i = 0; i < steps; i++) stepNeedles(t, outside, 2e-3);
  };

  useEffect(() => {
    if (!w) return;
    random.current = mulberry(21);
    const spots = lay(layout, nx);
    table.current = { x: Float64Array.from(spots, (p) => p[0]), y: Float64Array.from(spots, (p) => p[1]), angle: Float64Array.from(spots, () => 2 * Math.PI * random.current()), spin: new Float64Array(spots.length), m: MOMENT, inertia: 2e-8, damping: 2.2 };
    // Let the first swinging die down before anyone looks.
    settle(500);
    redraw();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [layout, nx, w > 0, redraw]);

  useSimLoop(
    (dt) => {
      settle(Math.max(1, Math.round(Math.min(dt, 0.033) / 2e-3)));
      redraw();
    },
    running,
    box,
  );

  const t = table.current;
  let cs = 0;
  let sn = 0;
  let alike = 0;
  let pairs = 0;
  if (t)
    for (let i = 0; i < t.x.length; i++) {
      cs += Math.cos(t.angle[i]);
      sn += Math.sin(t.angle[i]);
      for (let j = 0; j < i; j++)
        if (Math.abs(t.x[i] - t.x[j]) < 1.1 * GAP && Math.hypot(t.x[i] - t.x[j], t.y[i] - t.y[j]) < 1.1 * GAP) {
          alike += Math.cos(t.angle[i] - t.angle[j]);
          pairs++;
        }
    }
  const count = t?.x.length ?? 1;
  const whole = Math.hypot(cs, sn) / count;
  const local = pairs ? alike / pairs : 0;
  const P = (x: number, y: number): [number, number] => [w / 2 + x * s, h / 2 - y * s];

  const ref = useCanvas(
    (ctx) => {
      if (!w || !t) return;
      ctx.fillStyle = '#0d0d20';
      ctx.fillRect(0, 0, w, h);
      const r = 0.44 * GAP * s;
      for (let i = 0; i < t.x.length; i++) {
        const [x, y] = P(t.x[i], t.y[i]);
        const a = t.angle[i];
        // The dish behind each needle is tinted by the way it points, so that domains show from afar.
        ctx.fillStyle = `hsla(${((a / DEG) % 360) + 360}, 65%, 55%, 0.28)`;
        ctx.beginPath();
        ctx.arc(x, y, r * 1.1, 0, 2 * Math.PI);
        ctx.fill();
        const [u, v] = [Math.cos(a) * r, -Math.sin(a) * r];
        const [p, q] = [-v * 0.24, u * 0.24];
        for (const [end, colour] of [[1, INK.B], [-1, '#e2e8f0']] as const) {
          ctx.fillStyle = colour;
          ctx.beginPath();
          ctx.moveTo(x + end * u, y + end * v);
          ctx.lineTo(x + p, y + q);
          ctx.lineTo(x - p, y - q);
          ctx.fill();
        }
      }
      if (magnet) {
        const [x, y] = P(...spot);
        ctx.save();
        ctx.translate(x, y);
        ctx.rotate(-angle * DEG);
        const [a, b] = [0.034 * s, 0.011 * s];
        ctx.shadowColor = 'rgba(0,0,0,0.7)';
        ctx.shadowBlur = 12;
        ctx.fillStyle = '#e2e8f0';
        ctx.fillRect(-a, -b, a, 2 * b);
        ctx.fillStyle = INK.B;
        ctx.fillRect(0, -b, a, 2 * b);
        ctx.shadowBlur = 0;
        ctx.fillStyle = INK.background;
        ctx.font = `bold ${Math.max(12, 1.5 * b)}px ui-sans-serif, system-ui`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('S', -a * 0.6, 0);
        ctx.fillText('N', a * 0.6, 0);
        ctx.restore();
      }
    },
    [now, w, h, magnet, spot, angle, layout],
  );
  const shake = () => {
    if (!t) return;
    for (let i = 0; i < t.spin.length; i++) t.spin[i] += 160 * (random.current() - 0.5);
    if (!running) settle(1500);
    redraw();
  };
  return (
    <DemoFrame>
      <div ref={box} className="relative h-[380px] w-full overflow-hidden sm:h-[480px]" style={{ background: INK.background }}>
        <canvas ref={ref} className="absolute inset-0 h-full w-full" role="img" aria-label={`${count} compass needles on a table. Neighbours agree to ${fmt(100 * local, 0)} per cent, the whole table to ${fmt(100 * whole, 0)} per cent.`} />
        {magnet && w > 0 && (
          <Grips
            grips={[{ x: P(...spot)[0], y: P(...spot)[1], name: 'Bar magnet', ring: false, size: Math.max(48, 0.06 * s) }]}
            step={12}
            onMove={(_, x, y) => {
              setSpot([clamp((x - w / 2) / s, -w / 2 / s, w / 2 / s), clamp((h / 2 - y) / s, -h / 2 / s, h / 2 / s)]);
              live.current.spot = [(x - w / 2) / s, (h / 2 - y) / s];
              if (!running) settle(200);
            }}
          />
        )}
      </div>
      <DemoControls>
        <div className="flex flex-wrap gap-2">
          <OptionGroup aria-label="How the needles are set out" options={[{ value: 'triangle', label: 'Triangles' }, { value: 'square', label: 'Squares' }]} value={layout} onValueChange={setLayout} />
          <ToggleButton pressed={magnet} onPressedChange={setMagnet}>Bar magnet</ToggleButton>
          <ToggleButton pressed={earth} onPressedChange={setEarth}>The Earth’s field</ToggleButton>
        </div>
        {magnet && <LabeledSlider label="Turn the bar magnet" value={angle} displayValue={`${angle}°`} min={-180} max={180} step={5} onValueChange={setAngle} />}
        <div className="flex flex-wrap gap-2">
          <PlayButtons running={running} onToggle={() => setRunning(!running)} />
          <ActionButton onClick={shake}>Knock the table</ActionButton>
        </div>
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={fmt(local, 2)} label="agreement between neighbours, from −1 to 1" />
          <DemoStat value={fmt(whole, 2)} label="agreement of the whole table, from 0 to 1" />
          <DemoStat value={t ? `${fmt(needlesEnergy(t) * 1e6, 0)} µJ` : '—'} label="energy of the needles in one another’s fields" />
        </div>
        <DemoCallout>
          {magnet ? (
            <>Each needle follows the bar magnet nearby and its own neighbours farther off. Move the magnet through them, then take it away and see what they remember.</>
          ) : local > 0.4 ? (
            <>
              No magnet is near, yet neighbours line up, agreeing to {fmt(local, 2)}. {whole < 0.4 ? `The table as a whole manages only ${fmt(whole, 2)}, since patches point different ways or run round in rings. Those patches are domains.` : 'They have kept much of the direction they were given.'}
            </>
          ) : layout === 'square' ? (
            <>Set out in squares, needles line up nose to tail along a row and head the opposite way in the row beside it, or circle in fours. The same needles, arranged otherwise, make no magnet at all.</>
          ) : (
            <>The needles are still swinging. Give them a moment to settle.</>
          )}
        </DemoCallout>
        <Legend>
          <Key colour={INK.B}>north end</Key>
          <Key colour="#e2e8f0">south end</Key>
          <span>the dish behind a needle is coloured by its direction</span>
        </Legend>
        <DemoNote>
          Every needle feels every other through the full dipole law, {GAP * 100} cm apart. James Alfred Ewing built such tables in the 1890s to explain magnetism. In iron itself the pull between neighbouring atoms is not this force, which is a thousand times too weak, but a quantum effect called exchange, and it does line them up. Domains form much as they do here.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
