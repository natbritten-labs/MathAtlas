'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ActionButton,
  DemoCallout,
  DemoControls,
  DemoFrame,
  DemoNote,
  DemoStat,
  LabeledSlider,
  OptionGroup,
} from '@/components/shared/DemoControls';
import { FunctionInput } from '@/components/Calculus/shared/FunctionInput';
import {
  INK,
  clamp,
  clear,
  drawAxes,
  drawScreenText,
  makeView,
  pointerPos,
  useAnimationFrame,
  useCanvas,
  type PlotView,
} from '@/components/Calculus/shared/plot';
import { compile1, parse } from '@/lib/calculus/expr';
import { integrate } from '@/lib/calculus/numeric';
import { laminaInertia, laminaMoments } from '@/lib/calculus/applications';
import { MathText } from '@/components/shared/MathText';

/**
 * The balance point of a thin plate. The plate fills the region between two
 * curves, optionally denser towards one end. Its centre of mass is
 * (x̄, ȳ) = (M_y/M, M_x/M), with M = ∫ρ(f − g) dx, M_y = ∫xρ(f − g) dx and
 * M_x = ∫ρ(f² − g²)/2 dx. Drag the pin along the plate: gravity pulls at the
 * centre of mass, so the plate swings towards the heavy side unless the pin
 * sits exactly under (here: level with and at) x̄.
 */

const HEIGHT = 420;
const MAX_TILT = 0.42; // radians, where the plate comes to rest on its stops
const G = 9.8;

interface Preset {
  id: string;
  label: string;
  top: string;
  bottom: string;
  a: number;
  b: number;
}

const PRESETS: Preset[] = [
  { id: 'sqrt', label: 'under √x', top: 'sqrt(x)', bottom: '0', a: 0, b: 4 },
  { id: 'lens', label: 'between x and x²', top: 'x', bottom: 'x^2', a: 0, b: 1 },
  { id: 'semicircle', label: 'half disc', top: 'sqrt(1 - x^2)', bottom: '0', a: -1, b: 1 },
  { id: 'triangle', label: 'triangle', top: 'x', bottom: '0', a: 0, b: 3 },
  { id: 'arch', label: 'sine arch', top: 'sin(x)', bottom: '0', a: 0, b: Math.PI },
];

function safe(src: string, fallback: string) {
  try {
    return compile1(parse(src));
  } catch {
    return compile1(parse(fallback));
  }
}

export function CenterOfMass() {
  const [presetId, setPresetId] = useState<string | null>('sqrt');
  const [topSrc, setTopSrc] = useState('sqrt(x)');
  const [bottomSrc, setBottomSrc] = useState('0');
  const [a, setA] = useState(0);
  const [b, setB] = useState(4);
  const [k, setK] = useState(0);
  const [pin, setPin] = useState(1.2);
  const [running, setRunning] = useState(true);
  const [tick, setTick] = useState(0);

  const theta = useRef(0);
  const omega = useRef(0);
  const dragging = useRef(false);
  const viewRef = useRef<PlotView | null>(null);

  const top = useMemo(() => safe(topSrc, '1'), [topSrc]);
  const bottom = useMemo(() => safe(bottomSrc, '0'), [bottomSrc]);
  const density = useMemo(() => (x: number) => 1 + (k * (x - a)) / (b - a), [k, a, b]);

  const m = useMemo(() => {
    const T = (x: number) => (Number.isFinite(top(x)) ? top(x) : 0);
    const B = (x: number) => (Number.isFinite(bottom(x)) ? bottom(x) : 0);
    const moments = laminaMoments(T, B, a, b, density);
    const uniform = laminaMoments(T, B, a, b);
    // the region's vertical extent, for the view and the Pappus check
    let lo = Infinity;
    let hi = -Infinity;
    let below = false;
    for (let i = 0; i <= 200; i++) {
      const x = a + ((b - a) * i) / 200;
      const t = T(x);
      const g = B(x);
      lo = Math.min(lo, t, g);
      hi = Math.max(hi, t, g);
      if (Math.min(t, g) < -1e-9) below = true;
    }
    const washers = Math.PI * integrate((x) => Math.max(0, T(x) ** 2 - B(x) ** 2), a, b, 1e-10);
    return { ...moments, uniform, lo, hi, below, washers, T, B };
  }, [top, bottom, a, b, density]);

  const valid = m.mass > 1e-9 && Number.isFinite(m.xBar) && Number.isFinite(m.yBar);
  const pinY = m.yBar;
  const inertia = useMemo(
    () => (valid ? Math.max(1e-6, laminaInertia(m.T, m.B, a, b, density, pin, pinY)) : 1),
    [valid, m, a, b, density, pin, pinY]
  );
  const offset = m.xBar - pin;
  const balanced = Math.abs(offset) < 1e-6;

  // any change to the plate or the pin sets it swinging again
  useEffect(() => {
    setRunning(true);
  }, [m, pin]);

  useAnimationFrame((dt) => {
    if (dragging.current || !valid) return;
    const steps = 4;
    const h = dt / steps;
    for (let i = 0; i < steps; i++) {
      const torque = -m.mass * G * offset * Math.cos(theta.current);
      omega.current += h * (torque / inertia - 2.2 * omega.current);
      theta.current += h * omega.current;
      if (Math.abs(theta.current) >= MAX_TILT) {
        theta.current = Math.sign(theta.current) * MAX_TILT;
        omega.current = 0;
      }
    }
    const resting = Math.abs(theta.current) >= MAX_TILT - 1e-9 && Math.sign(theta.current) === -Math.sign(offset);
    if (Math.abs(omega.current) < 1e-4 && (balanced || resting)) setRunning(false);
    setTick((t) => t + 1);
  }, running);

  const box = useMemo(() => {
    const w = b - a;
    const h = Math.max(m.hi - m.lo, 0.2);
    const r = Math.max(w, h);
    return { xMin: a - 0.3 * r, xMax: b + 0.3 * r, yMin: m.lo - 0.55 * r, yMax: m.hi + 0.35 * r };
  }, [a, b, m.lo, m.hi]);

  const { canvasRef } = useCanvas(
    (ctx, width, height) => {
      clear(ctx, { width, height });
      const view = makeView(box, width, height, { equal: true });
      viewRef.current = view;
      drawAxes(ctx, view, { xLabel: 'x', yLabel: 'y' });
      if (!valid) {
        drawScreenText(ctx, 'The region has no area: make the top curve lie above the bottom one.', width / 2, height / 2, {
          align: 'center', color: INK.bad,
        });
        return;
      }

      // ground and stand
      const groundY = m.lo - 0.4 * Math.max(b - a, m.hi - m.lo);
      const px = view.sx(pin);
      const py = view.sy(pinY);
      const gy = view.sy(groundY);
      ctx.fillStyle = 'rgba(148, 163, 184, 0.12)';
      ctx.fillRect(0, gy, width, height - gy);
      ctx.strokeStyle = INK.gridStrong;
      ctx.beginPath();
      ctx.moveTo(0, gy + 0.5);
      ctx.lineTo(width, gy + 0.5);
      ctx.stroke();
      ctx.fillStyle = 'rgba(203, 213, 225, 0.55)';
      ctx.beginPath();
      ctx.moveTo(px - 3, py);
      ctx.lineTo(px + 3, py);
      ctx.lineTo(px + 16, gy);
      ctx.lineTo(px - 16, gy);
      ctx.closePath();
      ctx.fill();

      // the plate, rotated about the pin (canvas angles run clockwise)
      ctx.save();
      ctx.translate(px, py);
      ctx.rotate(-theta.current);
      ctx.translate(-px, -py);
      const strips = 140;
      const rhoMax = Math.max(density(a), density(b));
      for (let i = 0; i < strips; i++) {
        const x0 = a + ((b - a) * i) / strips;
        const x1 = a + ((b - a) * (i + 1)) / strips;
        const xm = (x0 + x1) / 2;
        const t = m.T(xm);
        const g = m.B(xm);
        if (t <= g) continue;
        const alpha = 0.18 + 0.6 * (density(xm) / rhoMax);
        ctx.fillStyle = `rgba(129, 140, 248, ${alpha.toFixed(3)})`;
        ctx.fillRect(view.sx(x0), view.sy(t), view.sx(x1) - view.sx(x0) + 0.6, view.sy(g) - view.sy(t));
      }
      // outline
      ctx.strokeStyle = INK.f;
      ctx.lineWidth = 2;
      ctx.beginPath();
      for (let i = 0; i <= 200; i++) {
        const x = a + ((b - a) * i) / 200;
        const y = view.sy(m.T(x));
        if (i) ctx.lineTo(view.sx(x), y);
        else ctx.moveTo(view.sx(x), y);
      }
      for (let i = 200; i >= 0; i--) {
        const x = a + ((b - a) * i) / 200;
        ctx.lineTo(view.sx(x), view.sy(m.B(x)));
      }
      ctx.closePath();
      ctx.stroke();
      // centroid target
      const cx = view.sx(m.xBar);
      const cy = view.sy(m.yBar);
      ctx.strokeStyle = INK.highlight;
      ctx.lineWidth = 1.75;
      for (const r of [10, 5]) {
        ctx.beginPath();
        ctx.arc(cx, cy, r, 0, 2 * Math.PI);
        ctx.stroke();
      }
      ctx.beginPath();
      ctx.moveTo(cx - 15, cy);
      ctx.lineTo(cx + 15, cy);
      ctx.moveTo(cx, cy - 15);
      ctx.lineTo(cx, cy + 15);
      ctx.stroke();
      // the uniform plate’s centroid, for comparison, when density varies
      if (Math.abs(k) > 1e-9) {
        ctx.fillStyle = 'rgba(248, 250, 252, 0.55)';
        ctx.beginPath();
        ctx.arc(view.sx(m.uniform.xBar), view.sy(m.uniform.yBar), 3, 0, 2 * Math.PI);
        ctx.fill();
      }
      ctx.restore();

      // gravity at the centre of mass, wherever it has swung to
      const c = Math.cos(theta.current);
      const s = Math.sin(theta.current);
      const wx = pin + offset * c;
      const wy = pinY + offset * s;
      const gx = view.sx(wx);
      const gyy = view.sy(wy);
      ctx.strokeStyle = INK.df;
      ctx.fillStyle = INK.df;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(gx, gyy + 12);
      ctx.lineTo(gx, gyy + 46);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(gx, gyy + 54);
      ctx.lineTo(gx - 5, gyy + 44);
      ctx.lineTo(gx + 5, gyy + 44);
      ctx.closePath();
      ctx.fill();
      drawScreenText(ctx, 'Mg', gx + 7, gyy + 34, { color: INK.df });

      // the pin
      ctx.beginPath();
      ctx.arc(px, py, 6, 0, 2 * Math.PI);
      ctx.fillStyle = INK.white;
      ctx.fill();
      ctx.strokeStyle = INK.background;
      ctx.lineWidth = 2;
      ctx.stroke();

      drawScreenText(ctx, '⊕ centre of mass (x̄, ȳ)', 10, 8, { color: INK.highlight });
      drawScreenText(ctx, 'drag to move the pin', width - 10, height - 22, {
        color: INK.muted, align: 'right', font: '11px ui-sans-serif, system-ui, sans-serif',
      });
    },
    [box, valid, m, pin, pinY, density, a, b, k, offset, tick]
  );

  const movePin = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const view = viewRef.current;
    if (!view) return;
    const [px] = pointerPos(e);
    let x = clamp(view.wx(px), a, b);
    // a little magnetism so the exact balance point can be found by hand
    if (valid && Math.abs(x - m.xBar) < 0.012 * (b - a)) x = m.xBar;
    theta.current = 0;
    omega.current = 0;
    setPin(x);
  };

  const choosePreset = (id: string) => {
    const p = PRESETS.find((q) => q.id === id);
    if (!p) return;
    setPresetId(id);
    setTopSrc(p.top);
    setBottomSrc(p.bottom);
    setA(p.a);
    setB(p.b);
    setPin(p.a + (p.b - p.a) * 0.3);
    theta.current = 0;
    omega.current = 0;
  };

  const tilt = (theta.current * 180) / Math.PI;
  const pappus = 2 * Math.PI * m.uniform.yBar * m.uniform.area;

  return (
    <DemoFrame>
      <canvas
        ref={canvasRef}
        role="img"
        aria-label={`A thin plate between y = ${topSrc} and y = ${bottomSrc} on a pin at x = ${pin.toFixed(2)}; its centre of mass is at x = ${m.xBar.toFixed(3)}`}
        className="block w-full touch-none"
        style={{ height: HEIGHT }}
        onPointerDown={(e) => {
          dragging.current = true;
          e.currentTarget.setPointerCapture(e.pointerId);
          movePin(e);
        }}
        onPointerMove={(e) => dragging.current && movePin(e)}
        onPointerUp={() => {
          dragging.current = false;
          setRunning(true);
        }}
      />
      <DemoControls>
        <OptionGroup
          aria-label="Plate shape"
          value={presetId ?? ''}
          onValueChange={choosePreset}
          options={PRESETS.map((p) => ({ value: p.id, label: p.label }))}
        />
        <div className="grid gap-3 sm:grid-cols-2">
          <FunctionInput label="top f(x) =" aria-label="top curve" value={topSrc} onChange={(s) => { setTopSrc(s); setPresetId(null); }} />
          <FunctionInput label="bottom g(x) =" aria-label="bottom curve" value={bottomSrc} onChange={(s) => { setBottomSrc(s); setPresetId(null); }} />
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
          <DemoStat value={m.mass.toFixed(4)} label="mass M = ∫ρ(f − g) dx" />
          <DemoStat value={m.My.toFixed(4)} label={<MathText>{'M_y = ∫xρ(f − g) dx'}</MathText>} />
          <DemoStat value={m.Mx.toFixed(4)} label={<MathText>{'M_x = ∫ρ(f² − g²)/2 dx'}</MathText>} />
          <DemoStat value={m.xBar.toFixed(4)} label={<MathText>{'x̄ = M_y / M'}</MathText>} tone="amber" />
          <DemoStat value={m.yBar.toFixed(4)} label={<MathText>{'ȳ = M_x / M'}</MathText>} tone="amber" />
        </div>
        <DemoCallout>
          {!valid
            ? 'There is no plate to balance.'
            : balanced
              ? `The pin is exactly at x̄ = ${m.xBar.toFixed(4)}. The torques of the two sides cancel, ∫(x − x̄)ρ(f − g) dx = 0, and the plate stays put at any angle.`
              : `The pin is at x = ${pin.toFixed(3)}, ${Math.abs(offset).toFixed(3)} ${offset > 0 ? 'left' : 'right'} of the centre of mass, so gravity’s torque −Mg(x̄ − x)cos θ tips the plate ${offset > 0 ? 'clockwise, to the right' : 'anticlockwise, to the left'}. Tilt now ${tilt.toFixed(1)}°.`}
          {valid && Math.abs(k) > 1e-9 && ` Density ${k > 0 ? 'rising' : 'falling'} to the right pulls x̄ ${k > 0 ? 'right' : 'left'} of the plain centroid (faint dot at x = ${m.uniform.xBar.toFixed(3)}).`}
        </DemoCallout>
        <div className="grid gap-4 sm:grid-cols-3">
          <LabeledSlider
            label="Density slope k in ρ = 1 + k·(x − a)/(b − a)"
            value={k}
            min={-0.9}
            max={4}
            step={0.05}
            onValueChange={setK}
            displayValue={k.toFixed(2)}
          />
          <LabeledSlider label="a" value={a} min={-4} max={4} step={0.05} onValueChange={(v) => setA(Math.min(v, b - 0.2))} displayValue={a.toFixed(2)} />
          <LabeledSlider label="b" value={b} min={-4} max={4} step={0.05} onValueChange={(v) => setB(Math.max(v, a + 0.2))} displayValue={b.toFixed(2)} />
        </div>
        <div className="flex flex-wrap gap-2">
          <ActionButton
            primary
            disabled={!valid}
            onClick={() => {
              theta.current = 0;
              omega.current = 0;
              setPin(m.xBar);
            }}
          >
            Put the pin at x̄
          </ActionButton>
          <ActionButton
            onClick={() => {
              theta.current = 0;
              omega.current = 0;
              setRunning(true);
            }}
          >
            Level the plate
          </ActionButton>
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={m.uniform.area.toFixed(4)} label="area A (uniform plate)" tone="cyan" />
          <DemoStat value={m.uniform.yBar.toFixed(4)} label="its centroid height ȳ" tone="cyan" />
          <DemoStat value={pappus.toFixed(4)} label="Pappus: A · 2πȳ" tone="cyan" />
          <DemoStat
            value={m.below ? '—' : m.washers.toFixed(4)}
            label={m.below ? 'washers need the region above y = 0' : 'washers: π∫(f² − g²) dx'}
            tone="cyan"
          />
        </div>
        <DemoNote>
          The pin passes through the plate at the height of ȳ, so the only thing that matters is the horizontal distance
          between the pin and x̄; the swing is a torque-driven rotation with damping, using the plate’s true moment of
          inertia about the pin, and it stops on rests at ±24°. The bottom row spins the uniform plate about the x-axis:
          Pappus’s area times the distance travelled by the centroid matches the washer volume.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
