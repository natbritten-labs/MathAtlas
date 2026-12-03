'use client';

import React, { useMemo, useRef, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoNote, DemoStat, LabeledSlider, OptionGroup, ToggleButton } from '@/components/shared/DemoControls';
import { fixed, sig } from '@/components/QFT/Vacuum/plot';
import {
  MU_EARTH_MOON,
  MU_SUN_JUPITER,
  jacobi,
  lagrangePoints,
  restrictedDerivative,
  restrictedU,
  sunEarthL2,
} from '@/lib/mechanics/chaos';
import { integrateAdaptive } from '@/lib/mechanics/integrators';
import { INK, arrow, disc, label, pointerPos, useAnimationLoop, useCanvas } from '../shared/canvas';
import { Key, Legend, clamp, useRedraw } from '../Oscillations/shared';

/**
 * The circular restricted three-body problem in the turning frame: two heavy
 * bodies at rest, a massless probe, the five Lagrange points, and the region
 * the probe's Jacobi constant forbids. Adaptive Dormand–Prince, tolerance 10⁻¹¹.
 */

const REACH = 1.55;
const PACE = 0.7;
const TRAIL = 5000;
const CELL = 1.5;
const COLOURS = { heavy: '#fde047', light: '#60a5fa' };

type System = 'moon' | 'jupiter' | 'ten' | 'equal' | 'custom';
const SYSTEMS: { value: System; label: string; mu: number }[] = [
  { value: 'moon', label: 'Earth and Moon', mu: MU_EARTH_MOON },
  { value: 'jupiter', label: 'Sun and Jupiter', mu: MU_SUN_JUPITER },
  { value: 'ten', label: 'Nine to one', mu: 0.1 },
  { value: 'equal', label: 'Equal', mu: 0.5 },
];

interface Probe {
  start: number[];
  s: number[];
  t: number;
  h: number;
  C: number;
  trail: number[];
  status: 'flying' | 'heavy' | 'light' | 'gone';
  watch: { r1: number; r2: number };
}

const radius = (m: number) => 0.035 * Math.cbrt(m);

function newProbe(mu: number, start: number[]): Probe {
  return {
    start: start.slice(),
    s: start.slice(),
    t: 0,
    h: 0.01,
    C: jacobi(mu, start),
    trail: [start[0], start[1]],
    status: 'flying',
    watch: { r1: Infinity, r2: Infinity },
  };
}

/** The same place and direction, with the speed that gives a chosen Jacobi constant; null if it cannot be. */
function withJacobi(mu: number, s: readonly number[], C: number): number[] | null {
  const v2 = 2 * restrictedU(mu, s[0], s[1]) - C;
  if (!(v2 > 0)) return null;
  const v = Math.hypot(s[2], s[3]);
  const [ux, uy] = v > 1e-9 ? [s[2] / v, s[3] / v] : [0, 1];
  return [s[0], s[1], Math.sqrt(v2) * ux, Math.sqrt(v2) * uy];
}

/** The Jacobi constants of L1 to L5, in that order. */
const levels = (mu: number) => lagrangePoints(mu).map(([x, y]) => 2 * restrictedU(mu, x, y));

/** Between L1's constant and L2's, so the gate between the two bodies is open and the outer one shut. */
function firstLaunch(mu: number): number[] {
  const [c1, c2] = levels(mu);
  return withJacobi(mu, [0.45 - mu, 0, 0.35, 1], 0.3 * c1 + 0.7 * c2) ?? [0.45 - mu, 0, 0, 1];
}

const GATES = [
  { label: 'All gates shut', at: (c: number[]) => c[0] + 0.02 },
  { label: 'L1 open', at: (c: number[]) => 0.3 * c[0] + 0.7 * c[1] },
  { label: 'L1 and L2 open', at: (c: number[]) => 0.4 * c[1] + 0.6 * c[2] },
  { label: 'L1, L2 and L3 open', at: (c: number[]) => 0.5 * c[2] + 0.5 * c[3] },
  { label: 'No walls', at: (c: number[]) => c[3] - 0.05 },
];

interface Tile {
  key: string;
  canvas: HTMLCanvasElement;
}

/** Twice U at each cell of the picture, for one mass share and size. */
interface Field {
  key: string;
  u: Float32Array;
}

export function RestrictedPanel() {
  const [mu, setMu] = useState(MU_EARTH_MOON);
  const [running, setRunning] = useState(true);
  const [rate, setRate] = useState(1);
  const [showContours, setShowContours] = useState(true);
  const [tick, redraw] = useRedraw();
  const probe = useRef<Probe | null>(null);
  if (!probe.current) probe.current = newProbe(MU_EARTH_MOON, firstLaunch(MU_EARTH_MOON));
  const drag = useRef<'place' | 'velocity' | null>(null);
  const tile = useRef<Tile | null>(null);
  const field = useRef<Field | null>(null);

  const points = useMemo(() => lagrangePoints(mu), [mu]);
  const C = useMemo(() => levels(mu), [mu]);
  const l2 = useMemo(() => sunEarthL2(), []);

  const launch = (start: number[], m = mu) => {
    probe.current = newProbe(m, start);
    setRunning(true);
    redraw();
  };
  const changeMu = (m: number) => {
    setMu(m);
    launch(firstLaunch(m), m);
  };

  const advance = (span: number) => {
    const p = probe.current!;
    if (p.status !== 'flying') return;
    const derivative = restrictedDerivative(mu, p.watch);
    const pieces = 4;
    for (let i = 0; i < pieces && p.status === 'flying'; i++) {
      const r = integrateAdaptive(derivative, p.t, p.s, p.t + span / pieces, { tolerance: 1e-11, h: p.h, maxSteps: 300 });
      p.t = r.t;
      p.s = r.y;
      p.h = r.h;
      p.trail.push(p.s[0], p.s[1]);
      if (p.trail.length > 2 * TRAIL) p.trail.splice(0, 200);
      if (p.watch.r1 < radius(1 - mu)) p.status = 'heavy';
      else if (p.watch.r2 < radius(mu)) p.status = 'light';
      else if (Math.hypot(p.s[0], p.s[1]) > 4) p.status = 'gone';
    }
    redraw();
  };
  useAnimationLoop((dt) => {
    if (!drag.current) advance(dt * PACE * rate);
  }, running);

  const p = probe.current;
  const now = jacobi(mu, p.s);
  const drift = Math.abs(now - p.C);
  const speed = Math.hypot(p.s[2], p.s[3]);

  const geometry = (width: number, height: number) => {
    const scale = Math.min(width, height) / 2 / REACH;
    return { cx: width / 2, cy: height / 2, scale, k: scale * 0.22 };
  };
  const handle = (k: number): [number, number] => {
    const v = Math.hypot(p.start[2], p.start[3]);
    const [ux, uy] = v > 1e-9 ? [p.start[2] / v, p.start[3] / v] : [0, 1];
    const d = 16 + k * v;
    return [ux * d, -uy * d];
  };

  /** The shaded map of where this Jacobi constant allows the probe, with contours of the effective potential. */
  const background = (width: number, height: number): HTMLCanvasElement => {
    const key = `${width}x${height}:${mu}:${p.C.toFixed(5)}:${showContours}`;
    if (tile.current?.key === key) return tile.current.canvas;
    const { cx, cy, scale } = geometry(width, height);
    const w = Math.ceil(width / CELL);
    const h = Math.ceil(height / CELL);
    const canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext('2d');
    if (!ctx) return canvas;
    const fieldKey = `${width}x${height}:${mu}`;
    if (field.current?.key !== fieldKey) {
      const values = new Float32Array(w * h);
      for (let j = 0; j < h; j++) {
        for (let i = 0; i < w; i++) values[j * w + i] = 2 * restrictedU(mu, ((i + 0.5) * CELL - cx) / scale, (cy - (j + 0.5) * CELL) / scale);
      }
      field.current = { key: fieldKey, u: values };
    }
    const u = field.current.u;
    const image = ctx.createImageData(w, h);
    // Contours spread out as the potential steepens, so they stay apart near the bodies.
    const band = (v: number) => Math.floor(9 * Math.sqrt(Math.max(0, v - 2.7)));
    for (let j = 0; j < h; j++) {
      for (let i = 0; i < w; i++) {
        const v = u[j * w + i];
        const right = u[j * w + Math.min(w - 1, i + 1)];
        const below = u[Math.min(h - 1, j + 1) * w + i];
        const shut = v < p.C;
        const wall = shut !== right < p.C || shut !== below < p.C;
        const contour = showContours && (band(v) !== band(right) || band(v) !== band(below));
        const colour = wall ? [52, 211, 153, 255] : contour ? [34, 211, 238, shut ? 70 : 110] : shut ? [148, 163, 184, 70] : [0, 0, 0, 0];
        const k = 4 * (j * w + i);
        for (let c = 0; c < 4; c++) image.data[k + c] = colour[c];
      }
    }
    ctx.putImageData(image, 0, 0);
    tile.current = { key, canvas };
    return canvas;
  };

  const sceneRef = useCanvas(
    (ctx, width, height) => {
      const { cx, cy, scale, k } = geometry(width, height);
      const X = (x: number) => cx + scale * x;
      const Y = (y: number) => cy - scale * y;
      ctx.drawImage(background(width, height), 0, 0, Math.ceil(width / CELL) * CELL, Math.ceil(height / CELL) * CELL);
      ctx.strokeStyle = INK.body;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      for (let i = 0; i < p.trail.length; i += 2) {
        if (i) ctx.lineTo(X(p.trail[i]), Y(p.trail[i + 1]));
        else ctx.moveTo(X(p.trail[i]), Y(p.trail[i + 1]));
      }
      ctx.stroke();
      disc(ctx, X(-mu), Y(0), Math.max(4, radius(1 - mu) * scale), COLOURS.heavy);
      disc(ctx, X(1 - mu), Y(0), Math.max(3, radius(mu) * scale), COLOURS.light);
      points.forEach(([x, y], i) => {
        const px = X(x);
        const py = Y(y);
        ctx.strokeStyle = INK.exact;
        ctx.lineWidth = 1.75;
        ctx.beginPath();
        ctx.moveTo(px - 4, py - 4);
        ctx.lineTo(px + 4, py + 4);
        ctx.moveTo(px + 4, py - 4);
        ctx.lineTo(px - 4, py + 4);
        ctx.stroke();
        label(ctx, `L_${i + 1}`, px + (i === 1 ? 8 : 0), py + (i === 1 ? 14 : -13), INK.exact, i === 1 ? 'left' : 'center');
      });
      const px = X(p.s[0]);
      const py = Y(p.s[1]);
      if (p.t === 0) {
        const [dx, dy] = handle(k);
        arrow(ctx, px, py, dx, dy, INK.velocity, 2.5);
        disc(ctx, px + dx, py + dy, 8, 'rgba(56, 189, 248, 0.3)');
      } else {
        arrow(ctx, px, py, p.s[2] * k, -p.s[3] * k, INK.velocity, 2);
      }
      disc(ctx, px, py, 5.5, INK.body);
      label(ctx, `${fixed(p.t / (2 * Math.PI), 2)} laps`, 12, 16, INK.text);
      label(ctx, 'grey: the probe cannot go there', width - 12, 16, INK.dim, 'right');
      label(ctx, p.t === 0 ? 'drag the probe, or its blue arrow' : 'grab the probe to launch again', 12, height - 12, INK.dim);
    },
    [tick, mu, showContours],
  );

  const onPointer = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const { cx, cy, scale, k } = geometry(e.currentTarget.clientWidth, e.currentTarget.clientHeight);
    const [mx, my] = pointerPos(e);
    const cur = probe.current!;
    if (e.type === 'pointerdown') {
      const px = cx + scale * cur.s[0];
      const py = cy - scale * cur.s[1];
      const place = Math.hypot(mx - px, my - py);
      let what: 'place' | 'velocity' | null = place < 26 ? 'place' : null;
      if (cur.t === 0) {
        const [dx, dy] = handle(k);
        const tip = Math.hypot(mx - px - dx, my - py - dy);
        if (tip < 26 && tip < place) what = 'velocity';
      }
      if (!what) return;
      drag.current = what;
      setRunning(false);
      e.currentTarget.setPointerCapture(e.pointerId);
      probe.current = newProbe(mu, cur.s);
    }
    if (!drag.current) return;
    const s = probe.current!.s.slice();
    if (drag.current === 'place') {
      s[0] = clamp((mx - cx) / scale, -REACH, REACH);
      s[1] = clamp((cy - my) / scale, -REACH, REACH);
    } else {
      const dx = mx - (cx + scale * s[0]);
      const dy = my - (cy - scale * s[1]);
      const d = Math.hypot(dx, dy);
      const v = Math.max(0, d - 16) / k;
      s[2] = d > 0 ? (v * dx) / d : 0;
      s[3] = d > 0 ? (-v * dy) / d : 0;
    }
    probe.current = newProbe(mu, s);
    redraw();
  };
  const onRelease = () => {
    if (!drag.current) return;
    // A velocity has been set: fly. A probe merely placed waits to be thrown.
    if (drag.current === 'velocity') setRunning(true);
    drag.current = null;
    redraw();
  };

  const system = SYSTEMS.find((x) => x.mu === mu)?.value ?? 'custom';
  let story: React.ReactNode;
  if (p.status === 'heavy') story = <>It has hit the heavier body. Press Launch again, or grab the probe and throw it somewhere else.</>;
  else if (p.status === 'light') story = <>It has hit the lighter body. Press Launch again, or grab the probe and throw it somewhere else.</>;
  else if (p.status === 'gone') story = <>It has left the picture through an open gate.</>;
  else if (p.C > C[0])
    story = <>The walls are closed all round: a probe near one body can never reach the other, nor a probe outside get in. No calculation of its path is needed to be sure.</>;
  else if (p.C > C[1]) story = <>The gate at L<sub>1</sub> is open. The probe may pass between the two bodies, in its own unpredictable time, but it cannot escape.</>;
  else if (p.C > C[2]) story = <>The gate at L<sub>2</sub> is open as well: the probe can now leave past the lighter body.</>;
  else if (p.C > C[3] + 1e-9) story = <>The wall has shrunk to two islands around L<sub>4</sub> and L<sub>5</sub>.</>;
  else story = <>No walls remain. The probe has the speed to go anywhere, though nothing says it will.</>;

  return (
    <>
      <div style={{ background: INK.background }}>
        <canvas
          ref={sceneRef}
          className="h-[400px] w-full cursor-grab touch-none lg:h-[560px]"
          role="img"
          aria-label="Map of the turning frame with two heavy bodies, five Lagrange points and the region the probe cannot enter."
          onPointerDown={onPointer}
          onPointerMove={onPointer}
          onPointerUp={onRelease}
          onPointerCancel={onRelease}
        />
      </div>
      <DemoControls>
        <OptionGroup
          options={SYSTEMS.map(({ value, label: text }) => ({ value, label: text }))}
          value={system}
          onValueChange={(id) => changeMu(SYSTEMS.find((x) => x.value === id)!.mu)}
          aria-label="The two heavy bodies"
        />
        <LabeledSlider
          label="Lighter body’s share of the mass, μ"
          value={Math.log10(mu)}
          displayValue={sig(mu, 3)}
          min={-3.5}
          max={Math.log10(0.5)}
          step={0.01}
          onValueChange={(v) => changeMu(Math.min(0.5, 10 ** v))}
        />
        <div className="flex flex-wrap items-center gap-2">
          {GATES.map((gate) => (
            <ActionButton
              key={gate.label}
              onClick={() => {
                const s = withJacobi(mu, p.start, gate.at(C)) ?? withJacobi(mu, firstLaunch(mu), gate.at(C));
                if (s) launch(s);
              }}
            >
              {gate.label}
            </ActionButton>
          ))}
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <ActionButton primary={!running} onClick={() => setRunning((r) => !r)} disabled={p.status !== 'flying'}>
            {running ? 'Pause' : 'Play'}
          </ActionButton>
          <ActionButton onClick={() => advance(PACE / 20)} disabled={running || p.status !== 'flying'}>
            Step
          </ActionButton>
          <ActionButton onClick={() => launch(p.start)}>Launch again</ActionButton>
          <OptionGroup
            options={[
              { value: 0.25, label: '¼×' },
              { value: 1, label: '1×' },
              { value: 4, label: '4×' },
            ]}
            value={rate}
            onValueChange={setRate}
            aria-label="Playback speed"
          />
          <ToggleButton pressed={showContours} onPressedChange={setShowContours} tone="cyan">
            Contours
          </ToggleButton>
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={fixed(now, 8)} label="Jacobi constant C now" tone="emerald" />
          <DemoStat value={drift < 1e-9 ? 'under 10⁻⁹' : sig(drift, 2)} label="C has moved by" tone="emerald" alarming={drift > 1e-6} />
          <DemoStat value={fixed(speed, 3)} label="speed in the turning frame (1 = the bodies’ own relative speed)" tone="blue" />
          <DemoStat value={`${fixed(C[0], 4)}, ${fixed(C[1], 4)}, ${fixed(C[2], 4)}`} label="C at which the gates at L1, L2, L3 open" tone="teal" className="col-span-2 sm:col-span-1" />
        </div>
        <DemoCallout>{story}</DemoCallout>
        <div className="space-y-3 rounded-lg border p-3">
          <div className="text-sm font-medium">Where the James Webb Space Telescope lives</div>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
            <DemoStat value={`${fixed(l2.computed / 1e6, 3)} million km`} label="Sun–Earth L2, from the balance of forces: distance beyond the Earth" />
            <DemoStat value={`${fixed(l2.hill / 1e6, 3)} million km`} label="quick estimate, (μ/3)^{1/3} × 1 AU" tone="teal" />
            <DemoStat value="1.5 million km" label="usually quoted; the telescope circles about this point" />
          </div>
        </div>
        <Legend>
          <Key colour={INK.body}>the probe</Key>
          <Key colour={INK.velocity}>its velocity in the turning frame</Key>
          <Key colour={INK.conserved}>zero-velocity curve</Key>
          <Key colour={INK.potential}>contours of the effective potential</Key>
          <Key colour={INK.exact}>Lagrange points</Key>
        </Legend>
        <DemoNote>
          The two heavy bodies move on exact circles, the picture turns with them, and the probe has no mass. Distance is measured in
          units of their separation; one lap is their orbital period. The effective potential includes the centrifugal force, and the
          Coriolis force bends the path without changing the speed. C = 2U − v², where −U is the effective potential energy per kilogram, so a higher C means a
          lower energy. The bodies are drawn large, and touching one ends the flight. The L2 distance uses the masses of the Sun and the Earth
          alone, without the Moon. Adaptive Dormand–Prince, local error 10⁻¹¹.
        </DemoNote>
      </DemoControls>
    </>
  );
}
