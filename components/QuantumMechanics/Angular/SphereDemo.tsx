'use client';

import React, { useMemo, useRef, useState } from 'react';
import { DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider, OptionGroup, ToggleButton } from '@/components/shared/DemoControls';
import { usePalette } from '@/components/ComplexAnalysis/shared/usePalette';
import { realHarmonic, sphericalHarmonic } from '@/lib/quantum-mechanics/angular';
import { CanvasBox, DemoCallout, INK, Legend, PhaseKey, PlayButtons, clamp, fmt, label, line, phaseIndex, phaseTable, useCanvas, useSimLoop } from '../shared/kit';
import { Turntable, type View } from '../shared/Turntable';

/** The waves that fit on a sphere, as a painted ball or as the shapes in chemistry books. */

const ROWS = 40;
const COLS = 60;

export function SphereDemo() {
  const palette = usePalette();
  const [l, setL] = useState(3);
  const [m, setM] = useState(2);
  const [standing, setStanding] = useState(false);
  const [form, setForm] = useState<'shape' | 'ball'>('shape');
  const [view, setView] = useState<View>({ turn: 0.5, tilt: 0.42 });
  const [running, setRunning] = useState(true);
  const [clock, setClock] = useState(0);
  const box = useRef<HTMLDivElement>(null);
  useSimLoop((dt) => setClock((c) => (c + Math.min(dt, 0.05) * 1.2) % (2 * Math.PI)), running && l > 0, box);

  const mesh = useMemo(() => {
    const at = (i: number, j: number) => {
      const th = (Math.PI * i) / ROWS;
      const ph = (2 * Math.PI * j) / COLS;
      const [re, im] = standing ? [realHarmonic(l, m, Math.cos(th), ph), 0] : sphericalHarmonic(l, m, Math.cos(th), ph);
      return { dir: [Math.sin(th) * Math.cos(ph), Math.sin(th) * Math.sin(ph), Math.cos(th)] as const, re, im, size: Math.hypot(re, im) };
    };
    const points = Array.from({ length: ROWS + 1 }, (_, i) => Array.from({ length: COLS }, (_, j) => at(i, j)));
    const max = Math.max(...points.flat().map((p) => p.size));
    const faces = Array.from({ length: ROWS * COLS }, (_, k) => {
      const i = Math.floor(k / COLS);
      const j = k % COLS;
      return { corners: [[i, j], [i, (j + 1) % COLS], [i + 1, (j + 1) % COLS], [i + 1, j]] as [number, number][], mid: at(i + 0.5, j + 0.5) };
    });
    return { points, max, faces };
  }, [l, m, standing]);

  const ref = useCanvas(
    (ctx, w, h) => {
      const R = Math.min(w, h) * 0.43;
      const [cx, cy] = [w / 2, h / 2];
      const [ca, sa, ct, st] = [Math.cos(view.turn), Math.sin(view.turn), Math.cos(view.tilt), Math.sin(view.tilt)];
      const project = ([x, y, z]: readonly number[], r: number): [number, number, number] => {
        // Right-handed: at rest x points right, z up, and y away from the reader.
        const [a, b] = [x * ca - y * sa, -(x * sa + y * ca)];
        return [cx + R * r * a, cy - R * r * (z * ct - b * st), b * ct + z * st];
      };
      // The axis, behind; and in front once the solid is drawn.
      const north = project([0, 0, 1], 1.13);
      const south = project([0, 0, -1], 1.13);
      line(ctx, south[0], south[1], north[0], north[1], INK.axis, 1.4, [4, 4]);
      const spots = mesh.points.map((row) => row.map((p) => {
        const [x, y, d] = project(p.dir, form === 'ball' ? 1 : p.size / mesh.max);
        return [x, y, d * (form === 'ball' ? 1 : p.size / mesh.max)] as const;
      }));
      const table = phaseTable(palette);
      const drawn = mesh.faces
        .map((f) => {
          const c = f.corners.map(([i, j]) => spots[i][j]);
          // Turning in time at the rate of its energy: one phase for all.
          const cos = Math.cos(clock);
          const sin = Math.sin(clock);
          const [re, im] = [f.mid.re * cos + f.mid.im * sin, f.mid.im * cos - f.mid.re * sin];
          const area = (c[2][0] - c[0][0]) * (c[3][1] - c[1][1]) - (c[2][1] - c[0][1]) * (c[3][0] - c[1][0]);
          return { c, depth: c[0][2] + c[1][2] + c[2][2] + c[3][2], colour: table[phaseIndex(re, im)], share: f.mid.size / mesh.max, area };
        })
        .sort((a, b) => a.depth - b.depth);
      for (const f of drawn) {
        // Lit from the reader's side; on the ball, faded towards black where the wave is weak.
        const facing = form === 'ball' && f.depth < 0;
        if (facing) continue;
        ctx.beginPath();
        f.c.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
        ctx.closePath();
        ctx.fillStyle = f.colour;
        ctx.strokeStyle = f.colour;
        ctx.lineWidth = 1.3;
        ctx.lineJoin = 'round';
        ctx.fill();
        ctx.stroke();
        // Shade the face and its edge alike, or the edges show as a net.
        const dark = form === 'ball' ? 0.92 * (1 - f.share) : clamp(0.34 - 0.5 * (f.depth / 4), 0, 0.6);
        if (dark > 0.02) {
          ctx.fillStyle = `rgba(6, 6, 18, ${dark.toFixed(2)})`;
          ctx.fill();
          ctx.lineWidth = 0.6;
          ctx.strokeStyle = ctx.fillStyle;
          ctx.stroke();
        }
      }
      if (view.tilt > -0.05) line(ctx, ...(project([0, 0, 1], form === 'ball' ? 1 : 1).slice(0, 2) as [number, number]), north[0], north[1], INK.axis, 1.4);
      label(ctx, 'z', north[0] + 10, north[1] + 2, INK.dim);
    },
    [mesh, view, clock, palette, form],
  );

  const am = Math.abs(m);
  return (
    <DemoFrame>
      <div ref={box}>
        <CanvasBox>
          <Turntable view={view} onChange={setView} label={`The spherical harmonic with l ${l} and m ${m}`}>
            <canvas ref={ref} className="h-[340px] w-full" role="img" aria-label={standing || m === 0 ? `A standing wave on a sphere with ${l} circles of zero, ${l - am} of them around the axis like parallels and ${am} through the poles` : `A wave running round a sphere, with ${l - am} circles of zero around the axis and a phase that turns ${am} times on the way round`} />
          </Turntable>
        </CanvasBox>
      </div>
      <DemoControls>
        <div className="flex flex-wrap items-center gap-2">
          <OptionGroup
            aria-label="How to draw it"
            options={[
              { value: 'shape', label: 'As a shape' },
              { value: 'ball', label: 'Painted on a ball' },
            ]}
            value={form}
            onValueChange={setForm}
          />
          <PlayButtons running={running} onToggle={() => setRunning(!running)} />
        </div>
        <div className="grid gap-4 sm:grid-cols-3">
          <LabeledSlider label="l, size of the angular momentum" value={l} min={0} max={6} onValueChange={(v) => { setL(v); setM(clamp(m, -v, v)); }} />
          <LabeledSlider label="m, share along the axis" value={m} displayValue={fmt(m, 0)} min={-l} max={Math.max(l, 1)} disabled={l === 0} onValueChange={(v) => setM(clamp(v, -l, l))} />
          <LabeledSlider label="Tilt towards you" value={Math.round((view.tilt * 180) / Math.PI)} displayValue={`${fmt((view.tilt * 180) / Math.PI, 0)}°`} min={-90} max={90} onValueChange={(v) => setView({ ...view, tilt: (v * Math.PI) / 180 })} />
        </div>
        <ToggleButton pressed={standing} onPressedChange={setStanding} disabled={m === 0}>
          Standing wave (add m and −m)
        </ToggleButton>
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={`${fmt(Math.sqrt(l * (l + 1)), 2)} ħ`} label="length of the angular momentum, √(l(l+1)) ħ" />
          <DemoStat value={standing && m !== 0 ? `±${am} ħ` : `${fmt(m, 0)} ħ`} label="its part along the axis" />
          <DemoStat value={2 * l + 1} label="waves with this l" />
        </div>
        <DemoCallout>
          {l === 0 ? (
            <>The simplest wave on a sphere is the same everywhere. It carries no angular momentum. Chemists call it s.</>
          ) : m === 0 ? (
            <>No change on the way round the axis, and {l === 1 ? 'one ring' : `${l} rings`} of zero across it. The colours on the two sides of a ring are opposite: the wave changes sign there.</>
          ) : standing ? (
            <>Two waves running opposite ways round the axis make a standing wave with {am === 1 ? 'one dark circle' : `${am} dark circles`} through the poles. Now the colours blink in place, with no net flow. These are the shapes drawn in chemistry books.</>
          ) : (
            <>Go once round the axis and the colours run {am === 1 ? 'once' : `${am} times`} through the wheel. The number of turns has to be whole, or the wave would not meet itself. As time passes the pattern circles the axis: that is what angular momentum looks like.</>
          )}
        </DemoCallout>
        <Legend>
          <PhaseKey />
        </Legend>
        <DemoNote>As a shape, the distance from the centre is |Y| in that direction. On the ball, brightness is |Y|. Drag sideways to turn it; a mouse can also tilt it.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
