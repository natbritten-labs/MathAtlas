'use client';

import React, { useCallback, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { ActionButton, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { RESISTIVITY } from '@/lib/electromagnetism/constants';
import { endlessPipeDrag, ringCurrent, stepFall, type Fall, type Pipe } from '@/lib/electromagnetism/induction';
import { DemoCallout, INK, Key, Legend, PlayButtons, above, calm, disc, drawAxes, drawCurve, fmt, label, panel, tick, useCanvas, useLatest, useOverlay, useRedraw } from '../shared/kit';
import { Stage3, type Scene3 } from '../shared/Stage3';

/** A magnet falling down a metal pipe, slowed by the currents it stirs up in the wall. */

/** A neodymium magnet 12 mm across and 12 mm tall. */
const M = 1.3;
const MASS = 0.0102;
const RADIUS = 0.008;
const LENGTH = 0.5;
/** One unit of the scene is 1 cm. */
const U = 0.01;
const RINGS = 33;
const RING_GAP = 0.003;
const HEADS = 3;
type Metal = 'copper' | 'cold' | 'aluminium' | 'brass' | 'stainless';
const METALS: Record<Metal, { label: string; rho: number }> = {
  copper: { label: 'Copper', rho: RESISTIVITY.copper },
  cold: { label: 'Copper in liquid nitrogen', rho: 2e-9 },
  aluminium: { label: 'Aluminium', rho: RESISTIVITY.aluminium },
  brass: { label: 'Brass', rho: RESISTIVITY.brass },
  stainless: { label: 'Stainless steel', rho: RESISTIVITY.stainless },
};
const G = 9.80665;

export function LenzsLawDemo() {
  const [metal, setMetal] = useState<Metal>('copper');
  const [wall, setWall] = useState(1.5);
  const [cut, setCut] = useState<'whole' | 'slit'>('whole');
  const [running, setRunning] = useState(true);
  const [box, w, h] = useOverlay();
  const [, redraw] = useRedraw();
  const pipe = useMemo<Pipe>(() => ({ a: RADIUS, wall: wall / 1000, length: LENGTH, rho: cut === 'slit' ? Infinity : METALS[metal].rho }), [metal, wall, cut]);
  const start = (): { fall: Fall; log: [number, number][]; out: number | null } => {
    const run = { fall: { z: 0, v: 0, t: 0 } as Fall, log: [[0, LENGTH * 100]] as [number, number][], out: null as number | null };
    return run;
  };
  const sim = useRef(start());
  const live = useLatest({ pipe });
  // A reader who wants no movement sees the magnet part-way down.
  const still = useRef(false);
  if (!still.current && calm()) {
    still.current = true;
    while (sim.current.fall.t < 1.5 && sim.current.fall.z > -0.25) sim.current.fall = stepFall(sim.current.fall, pipe, M, MASS, 1e-3);
  }

  const make = useCallback(
    (s: Scene3) => {
      const r = RADIUS / U;
      const magnet = new THREE.Group();
      for (const [e, c] of [[1, INK.B], [-1, '#e2e8f0']] as const) {
        const half = new THREE.Mesh(new THREE.CylinderGeometry(0.6, 0.6, 0.6, 40), new THREE.MeshStandardMaterial({ color: c, roughness: 0.4 }));
        half.rotation.x = Math.PI / 2;
        half.position.z = 0.3 * e;
        magnet.add(half);
      }
      s.scene.add(magnet);
      const copper = new THREE.MeshStandardMaterial({ color: '#c98a4b', metalness: 0.5, roughness: 0.4, transparent: true, opacity: 0.2, side: THREE.DoubleSide, depthWrite: false });
      const tube = new THREE.Mesh(new THREE.CylinderGeometry(r, r, LENGTH / U, 64, 1, true), copper);
      tube.rotation.x = Math.PI / 2;
      s.scene.add(tube);
      const rims = [0, 1].map(() => {
        const t = new THREE.Mesh(new THREE.TorusGeometry(r, 0.07, 10, 64), new THREE.MeshStandardMaterial({ color: '#c98a4b', metalness: 0.5, roughness: 0.4 }));
        s.scene.add(t);
        return t;
      });
      const rings = Array.from({ length: RINGS }, () => {
        const m = new THREE.Mesh(new THREE.TorusGeometry(r, 0.055, 8, 72), new THREE.MeshBasicMaterial({ color: INK.current, transparent: true }));
        const heads = Array.from({ length: HEADS }, () => new THREE.Mesh(new THREE.ConeGeometry(0.12, 0.34, 10), m.material));
        s.scene.add(m, ...heads);
        return { m, heads, turn: 0 };
      });
      const lime = new THREE.Color(INK.current);
      const lilac = new THREE.Color('#c084fc');
      const up = new THREE.Vector3(0, 1, 0);
      let shown = 0;
      return (dt: number) => {
        const q = sim.current;
        const p = live.current.pipe;
        for (let left = Math.min(dt, 0.05); left > 1e-6 && q.out === null; left -= 5e-4) {
          q.fall = stepFall(q.fall, p, M, MASS, Math.min(5e-4, left));
          if (q.fall.z <= -LENGTH) q.out = q.fall.t;
        }
        const { z, v } = q.fall;
        if (dt > 0 && q.out === null) q.log.push([q.fall.t, (LENGTH + z) * 100]);
        // The view rides with the magnet; the pipe goes by.
        const top = (0 - z) / U;
        tube.position.z = top - LENGTH / U / 2;
        rims[0].position.z = top;
        rims[1].position.z = top - LENGTH / U;
        const first = Math.floor(z / RING_GAP) - (RINGS - 1) / 2;
        rings.forEach(({ m, heads }, i) => {
          const at = (first + i + 0.5) * RING_GAP;
          const inside = at < 0 && at > -LENGTH && q.out === null;
          const I = inside ? ringCurrent(p, M, z, v, at) : 0;
          // Brightness by the logarithm, so that slow metals can be seen beside quick ones.
          const bright = Math.max(0, Math.min(1, Math.log10(Math.abs(I) / 60 + 1e-9) / 2.2));
          m.visible = bright > 0.02;
          m.position.z = (at - z) / U;
          const mat = m.material as THREE.MeshBasicMaterial;
          mat.color = I > 0 ? lime : lilac;
          mat.opacity = bright;
          const far = Math.floor(i % 3) === 0;
          rings[i].turn += dt * Math.sign(I) * (0.4 + 2.2 * bright);
          heads.forEach((c, k) => {
            c.visible = far && bright > 0.15;
            const a = rings[i].turn + (2 * Math.PI * k) / HEADS + i;
            c.position.set(r * Math.cos(a), r * Math.sin(a), m.position.z);
            c.quaternion.setFromUnitVectors(up, new THREE.Vector3(-Math.sin(a), Math.cos(a), 0).multiplyScalar(Math.sign(I) || 1));
          });
        });
        const now = performance.now();
        if (dt > 0 && now - shown > 40) {
          shown = now;
          redraw();
        }
      };
    },
    [live, redraw],
  );

  const drop = () => {
    sim.current = start();
    setRunning(true);
    redraw();
  };
  const q = sim.current;
  const drag = endlessPipeDrag(pipe, M);
  const final = drag > 0 ? (MASS * G) / drag : Infinity;
  const free = Math.sqrt((2 * LENGTH) / G);
  const beside = w >= 560;
  const span = [0.5, 1, 2, 5, 10, 20, 50, 100, 200].find((v) => v >= Math.max(0.45, q.fall.t * 1.05, Math.min(1.1 * (LENGTH / Math.min(final, 1e3)), 200))) ?? 300;
  const map = beside ? 130 : 96;
  const chart = panel(w, h, { x: map, y: 0, w: w - map, h }, [0, span], [0, LENGTH * 100 * 1.06], { left: 46, right: 14, top: 30, bottom: 40 });

  const ref = useCanvas(
    (ctx) => {
      if (!w) return;
      ctx.fillStyle = INK.background;
      ctx.fillRect(0, 0, w, h);
      // The race, seen from far off: a plastic pipe and the metal one, full length.
      const [t0, t1] = [40, h - 20];
      const y = (z: number) => t0 + (Math.min(LENGTH * 1.06, -z) / LENGTH) * (t1 - t0);
      [[0.3, '#64748b', 'plastic', -Math.min(LENGTH * 1.06, (G * q.fall.t ** 2) / 2)], [0.72, '#c98a4b', 'metal', q.out === null ? q.fall.z : -LENGTH * 1.06]].forEach(([f, colour, name, z]) => {
        const x = map * (f as number);
        ctx.strokeStyle = colour as string;
        ctx.lineWidth = 3;
        ctx.beginPath();
        for (const e of [-9, 9]) {
          ctx.moveTo(x + e, t0);
          ctx.lineTo(x + e, t1);
        }
        ctx.stroke();
        disc(ctx, x, y(z as number), 6, INK.B);
        label(ctx, name as string, x, 20, INK.dim, 'center');
      });
      drawAxes(ctx, chart, [0, 0.2, 0.4, 0.6, 0.8, 1].map((f) => Number((f * span).toPrecision(3))), [0, 10, 20, 30, 40, 50], { xLabel: 'seconds since the drop', fmtX: tick, fmtY: tick });
      above(ctx, chart, 'height above the bottom of the pipe (cm)');
      drawCurve(ctx, chart, Array.from({ length: 60 }, (_, i) => { const t = (free * i) / 59; return [t, 100 * (LENGTH - (G * t * t) / 2)] as [number, number]; }), '#94a3b8', 2, [6, 5]);
      drawCurve(ctx, chart, q.log, INK.measured, 2.6);
      const [a, b] = q.log[q.log.length - 1];
      disc(ctx, chart.x(a), chart.y(b), 5, INK.measured);
    },
    [w, h, q.fall.t, q.out, pipe, span],
  );
  const choose = (f: () => void) => {
    f();
    sim.current = start();
    redraw();
  };
  return (
    <DemoFrame>
      <Stage3 make={make} running={running && q.out === null} redraw={`${metal}|${wall}|${cut}|${q.out}|${q.fall.t === 0}`} view={{ turn: 0.4, tilt: 0.26 }} distance={11} label="A magnet inside a pipe, with the currents in the wall around it. Drag the background to turn it." className="h-[340px] sm:h-[400px]" />
      <div ref={box} className="relative h-[250px] w-full" style={{ background: INK.background }}>
        <canvas ref={ref} className="absolute inset-0 h-full w-full" role="img" aria-label={`The magnet has fallen ${fmt(-q.fall.z * 100, 1)} centimetres in ${fmt(q.fall.t, 2)} seconds. In a plastic pipe it takes ${fmt(free, 2)}.`} />
      </div>
      <DemoControls>
        <OptionGroup aria-label="Metal" options={(Object.keys(METALS) as Metal[]).map((k) => ({ value: k, label: METALS[k].label }))} value={metal} onValueChange={(v) => choose(() => setMetal(v))} />
        <OptionGroup aria-label="Pipe" options={[{ value: 'whole', label: 'Whole pipe' }, { value: 'slit', label: 'Slit from end to end' }]} value={cut} onValueChange={(v) => choose(() => setCut(v))} />
        <div className="flex flex-wrap items-end gap-3">
          <LabeledSlider className="min-w-[220px] flex-1" label="Thickness of the wall" value={wall} displayValue={`${fmt(wall, 1)} mm`} min={0.5} max={4} step={0.5} onValueChange={(v) => choose(() => setWall(v))} />
          <ActionButton primary onClick={drop}>Drop it again</ActionButton>
          <PlayButtons running={running} onToggle={() => setRunning(!running)} />
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={q.out !== null ? 'out' : `${fmt(q.fall.v * 100, 1)} cm/s`} label="speed now" />
          <DemoStat value={Number.isFinite(final) ? `${fmt(final * 100, 1)} cm/s` : 'none'} label="speed at which drag balances weight" />
          <DemoStat value={`${fmt(q.out ?? q.fall.t, 2)} s`} label={q.out === null ? 'since the drop' : 'to fall half a metre'} />
          <DemoStat value={cut === 'slit' ? '0 mW' : `${fmt(1000 * drag * q.fall.v ** 2 * (q.out === null ? 1 : 0), 1)} mW`} label="turned to heat in the wall" />
        </div>
        <DemoCallout>
          {cut === 'slit' ? (
            <>The slit breaks every ring. A voltage still appears along each one, but no current can go round, and the magnet falls as if the pipe were plastic.</>
          ) : final > 1.2 ? (
            <>{METALS[metal].label} conducts so poorly that the pipe ends before the drag has caught up with the weight. The magnet is still speeding up as it leaves.</>
          ) : (
            <>
              Below the magnet the flux is growing, and the current there runs so as to push it back up. Above, the flux is fading, and the current runs the other way and pulls. The two halves hold it to {fmt(final * 100, 1)} cm a second, {fmt(LENGTH / final / free, 0)} times slower than a free fall over the whole pipe.
            </>
          )}
        </DemoCallout>
        <Legend>
          <Key colour={INK.current}>current one way round the pipe</Key>
          <Key colour="#c084fc">current the other way</Key>
          <Key colour={INK.measured}>this fall</Key>
          <Key colour="#94a3b8" dashed>the fall in a plastic pipe</Key>
        </Legend>
        <DemoNote>
          In real time. The magnet is neodymium, 12 mm across and 12 mm tall, weighing 10 g, and is treated as a point dipole; the pipe is half a metre long and 16 mm across. The first picture travels with the magnet. Rings glow with the logarithm of their current. None of these metals is attracted to a magnet when both are at rest; the stainless steel is of the kind that is not magnetic. Resistivity of copper from Matula (1979) and of aluminium from Desai and others (1984), reviews for the US National Bureau of Standards; brass and steel have typical values.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
