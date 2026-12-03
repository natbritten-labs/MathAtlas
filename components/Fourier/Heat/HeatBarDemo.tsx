'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import {
  ActionButton,
  DemoControls,
  DemoFrame,
  DemoNote,
  DemoStat,
  LabeledSlider,
  OptionGroup,
} from '@/components/shared/DemoControls';
import { INK, useCanvas } from '@/components/Calculus/shared/plot';
import { useThreeStage } from '@/components/SimpleGroups/useThreeStage';
import { THERMAL, mapColor, useLoop } from '@/components/Fourier/shared/kit';
import {
  decayedCoefficients,
  heatBasis,
  heatModes,
  heatProfile,
  totalHeat,
  type HeatBoundary,
} from '@/lib/fourier/heat';
import { fillMathText } from '@/lib/math-text';

/**
 * Heat Bar: paint a temperature profile onto a metal bar and let it cool by
 * Fourier's exact solution. Each sine (or cosine) mode of the starting
 * profile shrinks by its own factor e^(−α(nπ)²t), so the mode bars on the
 * right melt from the top end of the spectrum first, and the 3D surface
 * u(x, t) grows back in time behind the bar.
 */

const CELLS = 128; // painted profile samples (cell midpoints)
const MODES = 64;
const SURF_X = 97; // surface columns, ends included
const SURF_T = 90; // surface rows
const T_MAX = 10;
const PLAY_SECONDS = 9; // one run, start to finish

type Preset = 'spike' | 'step' | 'spots' | 'ripples';

const PRESETS: { value: Preset; label: string; f: (x: number) => number }[] = [
  { value: 'spike', label: 'Spike', f: (x) => 0.08 + 0.92 * Math.exp(-((x - 0.38) ** 2) / (2 * 0.012 ** 2)) },
  { value: 'step', label: 'Step', f: (x) => (x < 0.5 ? 0.9 : 0.1) },
  {
    value: 'spots',
    label: 'Two hot spots',
    f: (x) => 0.1 + 0.85 * Math.exp(-((x - 0.25) ** 2) / 0.002) + 0.55 * Math.exp(-((x - 0.72) ** 2) / 0.0008),
  },
  { value: 'ripples', label: 'Ripples', f: (x) => 0.5 + 0.2 * Math.sin(2 * Math.PI * 3 * x) + 0.18 * Math.sin(2 * Math.PI * 14 * x) },
];

const BOUNDARIES = [
  { value: 'fixed' as const, label: 'Ends held at 0° (sines)' },
  { value: 'insulated' as const, label: 'Insulated ends (cosines)' },
];

/** Play and scrub on τ = √(t / T_MAX), which stretches the fast early decay. */
const timeOf = (tau: number) => T_MAX * tau * tau;

const midpoints = Float64Array.from({ length: CELLS }, (_, j) => (j + 0.5) / CELLS);
const surfaceXs = Float64Array.from({ length: SURF_X }, (_, j) => j / (SURF_X - 1));
const surfaceTimes = Float64Array.from({ length: SURF_T }, (_, i) => timeOf(i / (SURF_T - 1)));

// 3D layout: the bar runs along x ∈ [−2, 2], time recedes along −z, temperature is up
const SX = 4;
const SZ = 3.2;
const SY = 1.5;

export function HeatBarDemo() {
  const [preset, setPreset] = useState<Preset | 'custom'>('spike');
  const [boundary, setBoundary] = useState<HeatBoundary>('fixed');
  const [alpha, setAlpha] = useState(0.012);
  const [tau, setTau] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [version, setVersion] = useState(0); // bumps when the painted profile changes

  const profileRef = useRef<Float64Array>(Float64Array.from(midpoints, PRESETS[0].f));
  const frameRef = useRef<HTMLDivElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const stage = useThreeStage(containerRef, { cameraDistance: 7, autoRotate: false });

  const t = timeOf(tau);

  // eslint-disable-next-line react-hooks/exhaustive-deps
  const modes = useMemo(() => heatModes(profileRef.current, boundary, MODES), [boundary, version]);
  const barBasis = useMemo(() => heatBasis(surfaceXs, boundary, MODES), [boundary]);
  const now = useMemo(() => heatProfile(modes, barBasis, alpha, t), [modes, barBasis, alpha, t]);
  const coeffsNow = useMemo(() => decayedCoefficients(modes, alpha, t), [modes, alpha, t]);

  /** All rows of u(x, t) for the surface, rebuilt when the profile, ends or α change. */
  const surface = useMemo(() => {
    const rows = new Float64Array(SURF_T * SURF_X);
    const row = new Float64Array(SURF_X);
    for (let i = 0; i < SURF_T; i++) {
      heatProfile(modes, barBasis, alpha, surfaceTimes[i], row);
      rows.set(row, i * SURF_X);
    }
    return rows;
  }, [modes, barBasis, alpha]);

  const tauRef = useRef(tau);
  tauRef.current = tau;
  useLoop(frameRef, playing, (dt) => {
    const next = Math.min(1, tauRef.current + dt / PLAY_SECONDS);
    setTau(next);
    if (next >= 1) setPlaying(false);
  });

  const choosePreset = (p: Preset) => {
    const def = PRESETS.find((d) => d.value === p)!;
    profileRef.current = Float64Array.from(midpoints, def.f);
    setPreset(p);
    setVersion((v) => v + 1);
    setTau(0);
    setPlaying(true);
  };

  // ---- painting the starting profile on the 2D panel ----
  const lastPaint = useRef<[number, number] | null>(null);
  const layoutRef = useRef({ top: 16, plotH: 120, width: 300 });

  const paintAt = useCallback((px: number, py: number) => {
    const { top, plotH, width } = layoutRef.current;
    const x = Math.min(1, Math.max(0, px / width));
    const u = Math.min(1, Math.max(0, 1 - (py - top) / plotH));
    const p = profileRef.current;
    const prev = lastPaint.current ?? [x, u];
    const j0 = Math.round(prev[0] * CELLS - 0.5);
    const j1 = Math.round(x * CELLS - 0.5);
    const lo = Math.max(0, Math.min(j0, j1));
    const hi = Math.min(CELLS - 1, Math.max(j0, j1));
    for (let j = lo; j <= hi; j++) {
      const s = j1 === j0 ? 1 : (j - j0) / (j1 - j0);
      p[j] = prev[1] + (u - prev[1]) * s;
    }
    lastPaint.current = [x, u];
    setVersion((v) => v + 1);
  }, []);

  const onPointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    const r = e.currentTarget.getBoundingClientRect();
    setPlaying(false);
    setTau(0);
    setPreset('custom');
    lastPaint.current = null;
    paintAt(e.clientX - r.left, e.clientY - r.top);
  };
  const onPointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!e.currentTarget.hasPointerCapture(e.pointerId)) return;
    const r = e.currentTarget.getBoundingClientRect();
    paintAt(e.clientX - r.left, e.clientY - r.top);
  };
  const onPointerUp = (e: React.PointerEvent<HTMLCanvasElement>) => {
    e.currentTarget.releasePointerCapture(e.pointerId);
    lastPaint.current = null;
  };

  // ---- the bar and its profile ----
  const { canvasRef: barCanvas } = useCanvas(
    (ctx, w, h) => {
      const top = 18;
      const barH = Math.min(46, h * 0.2);
      const plotH = h - top - barH - 34;
      layoutRef.current = { top, plotH, width: w };
      ctx.fillStyle = INK.background;
      ctx.fillRect(0, 0, w, h);
      const sx = (x: number) => x * w;
      const sy = (u: number) => top + (1 - u) * plotH;

      // grid
      ctx.strokeStyle = INK.grid;
      ctx.lineWidth = 1;
      ctx.beginPath();
      for (let k = 0; k <= 4; k++) {
        const y = Math.round(sy(k / 4)) + 0.5;
        ctx.moveTo(0, y);
        ctx.lineTo(w, y);
      }
      ctx.stroke();

      // painted starting profile
      const p = profileRef.current;
      ctx.setLineDash([4, 4]);
      ctx.strokeStyle = 'rgba(203, 213, 225, 0.45)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      for (let j = 0; j < CELLS; j++) {
        const X = sx(midpoints[j]);
        const Y = sy(p[j]);
        if (j) ctx.lineTo(X, Y);
        else ctx.moveTo(X, Y);
      }
      ctx.stroke();
      ctx.setLineDash([]);

      // u(x, t), coloured by temperature
      for (let j = 1; j < SURF_X; j++) {
        const u0 = now[j - 1];
        const u1 = now[j];
        ctx.strokeStyle = mapColor(THERMAL, 0.15 + 0.85 * ((u0 + u1) / 2));
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.moveTo(sx(surfaceXs[j - 1]), sy(Math.max(-0.05, Math.min(1.08, u0))));
        ctx.lineTo(sx(surfaceXs[j]), sy(Math.max(-0.05, Math.min(1.08, u1))));
        ctx.stroke();
      }

      // the glowing bar
      const barY = h - barH - 22;
      const capW = 10;
      const grad = ctx.createLinearGradient(capW, 0, w - capW, 0);
      for (let j = 0; j < SURF_X; j += 2) {
        grad.addColorStop(surfaceXs[j], mapColor(THERMAL, Math.max(0, Math.min(1, now[j]))));
      }
      ctx.save();
      ctx.shadowColor = mapColor(THERMAL, Math.max(...now) * 0.9, 0.8);
      ctx.shadowBlur = 18;
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.roundRect(capW, barY, w - 2 * capW, barH, 6);
      ctx.fill();
      ctx.restore();
      // metallic sheen
      const sheen = ctx.createLinearGradient(0, barY, 0, barY + barH);
      sheen.addColorStop(0, 'rgba(255,255,255,0.28)');
      sheen.addColorStop(0.35, 'rgba(255,255,255,0.03)');
      sheen.addColorStop(1, 'rgba(0,0,0,0.25)');
      ctx.fillStyle = sheen;
      ctx.beginPath();
      ctx.roundRect(capW, barY, w - 2 * capW, barH, 6);
      ctx.fill();
      // end caps: ice clamps or insulation
      ctx.fillStyle = boundary === 'fixed' ? '#38bdf8' : '#64748b';
      ctx.fillRect(0, barY - 6, capW + 2, barH + 12);
      ctx.fillRect(w - capW - 2, barY - 6, capW + 2, barH + 12);
      ctx.font = '11px ui-sans-serif, system-ui, sans-serif';
      ctx.fillStyle = INK.muted;
      ctx.textBaseline = 'top';
      ctx.textAlign = 'left';
      ctx.fillText(boundary === 'fixed' ? 'ice bath 0°' : 'insulated', 2, h - 16);
      ctx.textAlign = 'right';
      ctx.fillText(boundary === 'fixed' ? 'ice bath 0°' : 'insulated', w - 2, h - 16);
      ctx.textAlign = 'center';
      ctx.fillText(`t = ${t.toFixed(t < 1 ? 3 : 2)}`, w / 2, h - 16);
      ctx.textAlign = 'left';
      ctx.fillStyle = INK.text;
      ctx.fillText(preset === 'custom' && tau === 0 ? 'Drag here to paint a temperature profile' : 'u(x, t)   - - - painted start', 8, 3);
    },
    [now, boundary, t, version, preset, tau],
  );

  // ---- mode amplitudes ----
  const { canvasRef: modeCanvas } = useCanvas(
    (ctx, w, h) => {
      ctx.fillStyle = INK.background;
      ctx.fillRect(0, 0, w, h);
      const shown = 40;
      const first = boundary === 'fixed' ? 1 : 0;
      const count = shown - first + 1;
      const c0 = modes.coefficients;
      let max = 1e-9;
      for (let n = first; n <= shown; n++) max = Math.max(max, Math.abs(c0[n]));
      const top = 22;
      const bottom = h - 20;
      const mid = (top + bottom) / 2;
      const half = (bottom - top) / 2;
      const slot = w / count;
      ctx.strokeStyle = INK.axis;
      ctx.beginPath();
      ctx.moveTo(0, mid + 0.5);
      ctx.lineTo(w, mid + 0.5);
      ctx.stroke();
      for (let n = first; n <= shown; n++) {
        const x = (n - first) * slot + slot * 0.15;
        const bw = slot * 0.7;
        const h0 = (c0[n] / max) * half;
        const h1 = (coeffsNow[n] / max) * half;
        ctx.strokeStyle = 'rgba(148, 163, 184, 0.45)';
        ctx.lineWidth = 1;
        ctx.strokeRect(x, Math.min(mid, mid - h0), bw, Math.abs(h0));
        // low modes violet, high modes orange, matching the cool-to-hot reading of the spectrum
        const f = (n - first) / (shown - first);
        ctx.fillStyle = `rgb(${167 + (251 - 167) * f}, ${139 + (146 - 139) * f}, ${250 + (60 - 250) * f})`;
        ctx.fillRect(x, Math.min(mid, mid - h1), bw, Math.abs(h1));
      }
      ctx.font = '11px ui-sans-serif, system-ui, sans-serif';
      ctx.fillStyle = INK.text;
      ctx.textBaseline = 'top';
      ctx.textAlign = 'left';
      fillMathText(ctx, `Mode amplitudes ${boundary === 'fixed' ? 'bₙ' : 'aₙ'}(t) = ${boundary === 'fixed' ? 'bₙ' : 'aₙ'}(0)·e^(−α n²π² t)`, 6, 4);
      ctx.fillStyle = INK.muted;
      ctx.textBaseline = 'bottom';
      for (const n of [first, 10, 20, 30, 40]) {
        ctx.textAlign = 'center';
        ctx.fillText(String(n), (n - first + 0.5) * slot, h - 3);
      }
      ctx.textAlign = 'right';
      ctx.textBaseline = 'top';
      ctx.fillText('outline = start', w - 4, 4);
    },
    [modes, coeffsNow, boundary],
  );

  // ---- the 3D surface ----
  const meshRef = useRef<{
    geom: THREE.BufferGeometry;
    line: THREE.Line;
    lineGeom: THREE.BufferGeometry;
  } | null>(null);

  useEffect(() => {
    if (!stage) return;
    const { scene, camera, controls } = stage;
    camera.position.set(2.9, 2.5, 3.3);
    controls.target.set(0, 0.35, -SZ / 2 + 0.2);
    controls.update();

    const group = new THREE.Group();
    scene.add(group);

    const geom = new THREE.BufferGeometry();
    const positions = new Float32Array(SURF_T * SURF_X * 3);
    const colors = new Float32Array(SURF_T * SURF_X * 3);
    for (let i = 0; i < SURF_T; i++) {
      for (let j = 0; j < SURF_X; j++) {
        const k = (i * SURF_X + j) * 3;
        positions[k] = (surfaceXs[j] - 0.5) * SX;
        positions[k + 2] = -(i / (SURF_T - 1)) * SZ;
      }
    }
    const index: number[] = [];
    for (let i = 0; i < SURF_T - 1; i++) {
      for (let j = 0; j < SURF_X - 1; j++) {
        const a = i * SURF_X + j;
        const b = a + 1;
        const c = a + SURF_X;
        const d = c + 1;
        index.push(a, c, b, b, c, d);
      }
    }
    geom.setIndex(index);
    geom.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geom.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    const mat = new THREE.MeshStandardMaterial({
      vertexColors: true,
      side: THREE.DoubleSide,
      roughness: 0.55,
      metalness: 0.1,
      emissive: new THREE.Color(0x220800),
    });
    const mesh = new THREE.Mesh(geom, mat);
    group.add(mesh);

    const lineGeom = new THREE.BufferGeometry();
    lineGeom.setAttribute('position', new THREE.BufferAttribute(new Float32Array(SURF_X * 3), 3));
    const line = new THREE.Line(lineGeom, new THREE.LineBasicMaterial({ color: 0xffffff }));
    group.add(line);

    // floor grid and axes
    const grid = new THREE.GridHelper(SX, 8, 0x334155, 0x1e293b);
    grid.scale.set(1, 1, SZ / SX);
    grid.position.set(0, -0.001, -SZ / 2);
    group.add(grid);
    const axisMat = new THREE.LineBasicMaterial({ color: 0x64748b });
    const axes = new THREE.BufferGeometry().setFromPoints([
      new THREE.Vector3(-SX / 2, 0, 0.05),
      new THREE.Vector3(SX / 2, 0, 0.05),
      new THREE.Vector3(-SX / 2 - 0.05, 0, 0),
      new THREE.Vector3(-SX / 2 - 0.05, 0, -SZ),
      new THREE.Vector3(-SX / 2 - 0.05, 0, 0),
      new THREE.Vector3(-SX / 2 - 0.05, SY, 0),
    ]);
    group.add(new THREE.LineSegments(axes, axisMat));

    meshRef.current = { geom, line, lineGeom };
    return () => {
      scene.remove(group);
      group.traverse((o) => {
        const m = o as THREE.Mesh;
        m.geometry?.dispose();
        const material = m.material as THREE.Material | undefined;
        material?.dispose();
      });
      meshRef.current = null;
    };
  }, [stage]);

  // surface heights and colours
  useEffect(() => {
    const m = meshRef.current;
    if (!m) return;
    const pos = m.geom.getAttribute('position') as THREE.BufferAttribute;
    const col = m.geom.getAttribute('color') as THREE.BufferAttribute;
    const c = new THREE.Color();
    for (let i = 0; i < SURF_T * SURF_X; i++) {
      const u = surface[i];
      pos.setY(i, Math.max(-0.3, Math.min(1.3, u)) * SY);
      const k = Math.round(Math.min(1, Math.max(0, 0.12 + 0.88 * u)) * 255) * 3;
      c.setRGB(THERMAL[k] / 255, THERMAL[k + 1] / 255, THERMAL[k + 2] / 255, THREE.SRGBColorSpace);
      col.setXYZ(i, c.r, c.g, c.b);
    }
    pos.needsUpdate = true;
    col.needsUpdate = true;
    m.geom.computeVertexNormals();
  }, [surface, stage]);

  // how much of the surface has grown, and the current-time profile line
  useEffect(() => {
    const m = meshRef.current;
    if (!m) return;
    const rows = Math.max(2, Math.min(SURF_T, Math.floor(tau * (SURF_T - 1)) + 2));
    m.geom.setDrawRange(0, (rows - 1) * (SURF_X - 1) * 6);
    const lp = m.lineGeom.getAttribute('position') as THREE.BufferAttribute;
    const z = -tau * SZ;
    for (let j = 0; j < SURF_X; j++) lp.setXYZ(j, (surfaceXs[j] - 0.5) * SX, Math.max(-0.3, Math.min(1.3, now[j])) * SY + 0.01, z);
    lp.needsUpdate = true;
  }, [tau, now, stage, surface]);

  const heat = totalHeat(modes, alpha, t);
  const heat0 = totalHeat(modes, alpha, 0);
  // slowest mode still holding at least 1% of its start
  let fastestAlive = 0;
  for (let n = 1; n <= MODES; n++) if (Math.exp(-alpha * (n * Math.PI) ** 2 * t) > 0.01) fastestAlive = n;

  return (
    <DemoFrame>
      <div ref={frameRef} className="grid gap-px bg-border lg:grid-cols-2">
        <div className="flex flex-col bg-[#0a0a1a]">
          <canvas
            ref={barCanvas}
            className="h-[250px] w-full cursor-crosshair touch-none sm:h-[270px]"
            onPointerDown={onPointerDown}
            onPointerMove={onPointerMove}
            onPointerUp={onPointerUp}
            onPointerCancel={onPointerUp}
            aria-label="Temperature profile and metal bar. Drag to paint a starting temperature."
            role="img"
          />
          <canvas ref={modeCanvas} className="h-[150px] w-full border-t border-white/5" aria-label="Mode amplitude bars" role="img" />
        </div>
        <div className="relative bg-[#0a0a1a]">
          <div ref={containerRef} className="h-[320px] w-full sm:h-[420px]" />
          <div className="pointer-events-none absolute left-3 top-2 text-xs text-slate-300/90">
            Surface u(x, t): position across, time going back, temperature up
          </div>
          <div className="pointer-events-none absolute bottom-2 right-3 text-[10px] text-slate-400">
            time axis on a √t scale · drag to orbit
          </div>
        </div>
      </div>
      <DemoControls>
        <div className="flex flex-wrap items-center gap-3">
          <OptionGroup
            aria-label="Starting profile"
            options={PRESETS.map(({ value, label }) => ({ value, label }))}
            value={preset === 'custom' ? ('' as Preset) : preset}
            onValueChange={choosePreset}
          />
          <OptionGroup aria-label="Boundary" options={BOUNDARIES} value={boundary} onValueChange={(b) => setBoundary(b)} />
        </div>
        <div className="flex flex-wrap items-end gap-4">
          <ActionButton
            primary
            onClick={() => {
              if (tau >= 1) setTau(0);
              setPlaying((p) => !p);
            }}
          >
            {playing ? 'Pause' : tau >= 1 ? 'Replay' : 'Play'}
          </ActionButton>
          <ActionButton
            onClick={() => {
              setPlaying(false);
              setTau(0);
            }}
          >
            Reset time
          </ActionButton>
          <LabeledSlider
            className="min-w-[180px] flex-1"
            label="Time (scrub)"
            value={tau}
            displayValue={`t = ${t.toFixed(t < 1 ? 3 : 2)}`}
            min={0}
            max={1}
            step={0.001}
            onValueChange={(v) => {
              setPlaying(false);
              setTau(v);
            }}
          />
          <LabeledSlider
            className="min-w-[160px] flex-1"
            label="Diffusivity α"
            value={alpha}
            displayValue={alpha.toFixed(3)}
            min={0.002}
            max={0.03}
            step={0.001}
            onValueChange={setAlpha}
          />
        </div>
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={`${((heat / (heat0 || 1)) * 100).toFixed(0)}%`} label="heat left in the bar" />
          <DemoStat value={fastestAlive} label="highest mode above 1%" />
          <DemoStat value={Math.max(...now).toFixed(2)} label="hottest point" tone="orange" />
        </div>
        <DemoNote>
          Exact spectral solution: the painted profile is projected onto {MODES}{' '}
          {boundary === 'fixed' ? 'sine' : 'cosine'} modes and each is multiplied by its decay factor. No time steps,
          so scrubbing backwards is exact. At t = 0 the {MODES}-term sum shows Gibbs ripples at sharp edges; they are
          the first thing to cool away.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
