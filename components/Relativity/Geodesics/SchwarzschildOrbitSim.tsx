'use client';

import React, { Suspense, useState, useRef, useEffect, useMemo, useCallback } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { OrbitControls, Line } from '@react-three/drei';
import * as THREE from 'three';
import {
  ORBIT_PRESETS,
  generateComparisonOrbits,
} from '@/lib/relativity/orbits';
import type { OrbitPreset } from '@/lib/relativity/orbits';
import {
  effectivePotentialCurve,
  effectivePotentialGR,
} from '@/lib/relativity/schwarzschild';
import type { OrbitPoint } from '@/lib/relativity/types';
import { RangeInput, ToggleButton } from '@/components/shared/DemoControls';
import { fillMathText } from '@/lib/math-text';

// ---------------------------------------------------------------------------
// Constants
// ---------------------------------------------------------------------------

/** Scale factor to map coordinate radii into the 3D viewport. */
const SCALE = 0.4;

/** Reference radii (in units of M, with M = 1). */
const R_EVENT_HORIZON = 2;
const R_PHOTON_SPHERE = 3;
const R_ISCO = 6;

// ---------------------------------------------------------------------------
// Utility: generate circle points for reference rings
// ---------------------------------------------------------------------------

function ringPoints(radius: number, segments: number = 128): [number, number, number][] {
  const pts: [number, number, number][] = [];
  for (let i = 0; i <= segments; i++) {
    const angle = (i / segments) * Math.PI * 2;
    pts.push([radius * Math.cos(angle) * SCALE, 0, radius * Math.sin(angle) * SCALE]);
  }
  return pts;
}

// ---------------------------------------------------------------------------
// 3D sub-components
// ---------------------------------------------------------------------------

/** The central black hole mass with an amber glow. */
function CentralMass() {
  const glowRef = useRef<THREE.Mesh>(null);

  useFrame(({ clock }) => {
    if (glowRef.current) {
      const s = 1 + 0.08 * Math.sin(clock.getElapsedTime() * 1.5);
      glowRef.current.scale.setScalar(s);
    }
  });

  return (
    <group>
      {/* Solid black sphere (event-horizon-ish) */}
      <mesh>
        <sphereGeometry args={[R_EVENT_HORIZON * SCALE * 0.5, 32, 32]} />
        <meshStandardMaterial color="#000000" />
      </mesh>
      {/* Amber glow shell */}
      <mesh ref={glowRef}>
        <sphereGeometry args={[R_EVENT_HORIZON * SCALE * 0.7, 32, 32]} />
        <meshStandardMaterial
          color="#f59e0b"
          transparent
          opacity={0.15}
          emissive="#f59e0b"
          emissiveIntensity={0.6}
          side={THREE.BackSide}
        />
      </mesh>
    </group>
  );
}

/** Faint dashed reference circles. */
function ReferenceCircles() {
  return (
    <group>
      {/* Event horizon r = 2M */}
      <Line
        points={ringPoints(R_EVENT_HORIZON)}
        color="#ef4444"
        lineWidth={1}
        dashed
        dashSize={0.15}
        gapSize={0.15}
      />
      {/* Photon sphere r = 3M */}
      <Line
        points={ringPoints(R_PHOTON_SPHERE)}
        color="#f59e0b"
        lineWidth={1}
        dashed
        dashSize={0.15}
        gapSize={0.15}
      />
      {/* ISCO r = 6M */}
      <Line
        points={ringPoints(R_ISCO)}
        color="#22d3ee"
        lineWidth={1}
        dashed
        dashSize={0.15}
        gapSize={0.15}
      />
    </group>
  );
}

/** The orbit trail rendered as a <Line>. */
function OrbitTrail({
  points,
  color,
}: {
  points: OrbitPoint[];
  color: string;
}) {
  const linePoints = useMemo<[number, number, number][]>(
    () => points.map((p) => [p.x * SCALE, 0, p.y * SCALE]),
    [points],
  );

  if (linePoints.length < 2) return null;

  return <Line points={linePoints} color={color} lineWidth={2} />;
}

/** The Newtonian comparison trail (semi-transparent). */
function NewtonianTrail({ points }: { points: OrbitPoint[] }) {
  const linePoints = useMemo<[number, number, number][]>(
    () => points.map((p) => [p.x * SCALE, 0, p.y * SCALE]),
    [points],
  );

  if (linePoints.length < 2) return null;

  return (
    <Line
      points={linePoints}
      color="#94a3b8"
      lineWidth={1.5}
      dashed
      dashSize={0.2}
      gapSize={0.1}
    />
  );
}

/** Animated particle moving along the orbit trail. */
function OrbitingParticle({
  points,
  color,
  speed,
  playing,
  onRadiusUpdate,
}: {
  points: OrbitPoint[];
  color: string;
  speed: number;
  playing: boolean;
  onRadiusUpdate: (r: number) => void;
}) {
  const meshRef = useRef<THREE.Mesh>(null);
  const trailRef = useRef<THREE.Mesh>(null);
  const indexRef = useRef(0);

  useFrame((_, delta) => {
    if (!meshRef.current || points.length === 0) return;

    if (playing) {
      indexRef.current += delta * speed * 60;
      if (indexRef.current >= points.length) {
        indexRef.current = 0;
      }
    }

    const idx = Math.floor(indexRef.current) % points.length;
    const pt = points[idx];
    if (!pt) return;

    meshRef.current.position.set(pt.x * SCALE, 0, pt.y * SCALE);

    // Trailing glow
    if (trailRef.current) {
      trailRef.current.position.set(pt.x * SCALE, 0, pt.y * SCALE);
      const pulse = 1 + 0.15 * Math.sin(indexRef.current * 0.3);
      trailRef.current.scale.setScalar(pulse);
    }

    onRadiusUpdate(pt.r);
  });

  if (points.length === 0) return null;

  return (
    <group>
      <mesh ref={meshRef}>
        <sphereGeometry args={[0.18, 16, 16]} />
        <meshStandardMaterial
          color={color}
          emissive={color}
          emissiveIntensity={0.8}
        />
      </mesh>
      <mesh ref={trailRef}>
        <sphereGeometry args={[0.3, 16, 16]} />
        <meshStandardMaterial
          color={color}
          transparent
          opacity={0.25}
        />
      </mesh>
    </group>
  );
}

/** Set the scene background color. */
function SceneSetup() {
  const { scene } = useThree();
  useEffect(() => {
    scene.background = new THREE.Color('#0a0a1a');
  }, [scene]);
  return null;
}

/** The full 3D scene composed of all sub-components. */
function OrbitScene({
  grPoints,
  newtonPoints,
  showNewtonian,
  color,
  speed,
  playing,
  onRadiusUpdate,
}: {
  grPoints: OrbitPoint[];
  newtonPoints: OrbitPoint[];
  showNewtonian: boolean;
  color: string;
  speed: number;
  playing: boolean;
  onRadiusUpdate: (r: number) => void;
}) {
  return (
    <>
      <SceneSetup />
      <ambientLight intensity={0.5} />
      <pointLight position={[10, 20, 10]} intensity={0.8} />
      <pointLight position={[-10, 15, -10]} intensity={0.3} />

      <CentralMass />
      <ReferenceCircles />

      {showNewtonian && <NewtonianTrail points={newtonPoints} />}
      <OrbitTrail points={grPoints} color={color} />
      <OrbitingParticle
        points={grPoints}
        color={color}
        speed={speed}
        playing={playing}
        onRadiusUpdate={onRadiusUpdate}
      />

      <OrbitControls
        enablePan={false}
        enableZoom={true}
        minDistance={5}
        maxDistance={50}
        makeDefault
      />
    </>
  );
}

// ---------------------------------------------------------------------------
// Effective Potential Canvas 2D diagram
// ---------------------------------------------------------------------------

function EffectivePotentialPanel({
  preset,
  currentR,
}: {
  preset: OrbitPreset;
  currentR: number;
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  // Compute energy at initial radius (E^2 = V_eff(r0) when dr/dphi = 0)
  const energySq = useMemo(
    () => effectivePotentialGR(preset.r0, preset.L, preset.M),
    [preset],
  );

  // Compute the curve data
  const curveData = useMemo(
    () => effectivePotentialCurve(preset.L, preset.M, 2.1, 50, 400),
    [preset],
  );

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const W = canvas.width;
    const H = canvas.height;
    const pad = { top: 20, right: 15, bottom: 30, left: 45 };

    // Clear
    ctx.clearRect(0, 0, W, H);
    ctx.fillStyle = '#0f0f23';
    ctx.fillRect(0, 0, W, H);

    if (curveData.length === 0) return;

    // Determine plot ranges
    const rMin = curveData[0].r;
    const rMax = curveData[curveData.length - 1].r;

    // Clamp V values for display
    const clampV = (v: number) => Math.min(Math.max(v, 0.85), 1.15);
    const vMin = 0.85;
    const vMax = 1.15;

    const plotW = W - pad.left - pad.right;
    const plotH = H - pad.top - pad.bottom;

    const toX = (r: number) => pad.left + ((r - rMin) / (rMax - rMin)) * plotW;
    const toY = (v: number) => pad.top + ((vMax - clampV(v)) / (vMax - vMin)) * plotH;

    // Grid lines
    ctx.strokeStyle = '#1e1e3a';
    ctx.lineWidth = 1;
    for (let v = 0.85; v <= 1.15; v += 0.05) {
      const y = toY(v);
      ctx.beginPath();
      ctx.moveTo(pad.left, y);
      ctx.lineTo(W - pad.right, y);
      ctx.stroke();
    }
    for (let r = 5; r <= 50; r += 5) {
      const x = toX(r);
      ctx.beginPath();
      ctx.moveTo(x, pad.top);
      ctx.lineTo(x, H - pad.bottom);
      ctx.stroke();
    }

    // Axis labels
    ctx.fillStyle = '#6b7280';
    ctx.font = '10px monospace';
    ctx.textAlign = 'center';
    for (let r = 10; r <= 50; r += 10) {
      ctx.fillText(String(r), toX(r), H - pad.bottom + 14);
    }
    ctx.textAlign = 'right';
    for (let v = 0.9; v <= 1.1; v += 0.05) {
      ctx.fillText(v.toFixed(2), pad.left - 5, toY(v) + 3);
    }

    // Label: r
    ctx.fillStyle = '#9ca3af';
    ctx.font = '11px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('r / M', W / 2, H - 2);

    // Label: V_eff
    ctx.save();
    ctx.translate(12, H / 2);
    ctx.rotate(-Math.PI / 2);
    ctx.textAlign = 'center';
    fillMathText(ctx, 'V_eff(r)', 0, 0);
    ctx.restore();

    // Draw V_gr curve
    ctx.strokeStyle = '#f59e0b';
    ctx.lineWidth = 2;
    ctx.beginPath();
    let started = false;
    for (const pt of curveData) {
      const v = clampV(pt.V_gr);
      const x = toX(pt.r);
      const y = toY(v);
      if (!started) {
        ctx.moveTo(x, y);
        started = true;
      } else {
        ctx.lineTo(x, y);
      }
    }
    ctx.stroke();

    // Draw V_newton curve (fainter)
    ctx.strokeStyle = '#64748b';
    ctx.lineWidth = 1.5;
    ctx.setLineDash([4, 4]);
    ctx.beginPath();
    started = false;
    for (const pt of curveData) {
      const v = clampV(pt.V_newton);
      const x = toX(pt.r);
      const y = toY(v);
      if (!started) {
        ctx.moveTo(x, y);
        started = true;
      } else {
        ctx.lineTo(x, y);
      }
    }
    ctx.stroke();
    ctx.setLineDash([]);

    // Draw energy line (E^2)
    const eClamp = clampV(energySq);
    const ey = toY(eClamp);
    ctx.strokeStyle = '#22d3ee';
    ctx.lineWidth = 1;
    ctx.setLineDash([6, 3]);
    ctx.beginPath();
    ctx.moveTo(pad.left, ey);
    ctx.lineTo(W - pad.right, ey);
    ctx.stroke();
    ctx.setLineDash([]);

    // Label for energy
    ctx.fillStyle = '#22d3ee';
    ctx.font = '10px monospace';
    ctx.textAlign = 'left';
    ctx.fillText('E\u00b2=' + energySq.toFixed(4), W - pad.right - 70, ey - 5);

    // Current radial position dot
    if (currentR > rMin && currentR < rMax) {
      const vAtR = effectivePotentialGR(currentR, preset.L, preset.M);
      const cx = toX(currentR);
      const cy = toY(clampV(vAtR));

      // Vertical line from energy to potential
      ctx.strokeStyle = preset.color;
      ctx.lineWidth = 1;
      ctx.globalAlpha = 0.4;
      ctx.beginPath();
      ctx.moveTo(cx, ey);
      ctx.lineTo(cx, cy);
      ctx.stroke();
      ctx.globalAlpha = 1;

      // Dot on the potential curve
      ctx.fillStyle = preset.color;
      ctx.beginPath();
      ctx.arc(cx, cy, 5, 0, Math.PI * 2);
      ctx.fill();

      // Dot on the energy line
      ctx.fillStyle = '#22d3ee';
      ctx.beginPath();
      ctx.arc(cx, ey, 3, 0, Math.PI * 2);
      ctx.fill();
    }

    // Legend
    const legendY = pad.top + 8;
    ctx.font = '10px sans-serif';

    ctx.fillStyle = '#f59e0b';
    ctx.fillRect(pad.left + 5, legendY - 4, 14, 3);
    ctx.fillText('GR', pad.left + 24, legendY);

    ctx.fillStyle = '#64748b';
    ctx.fillRect(pad.left + 50, legendY - 4, 14, 3);
    ctx.fillText('Newton', pad.left + 69, legendY);
  }, [curveData, energySq, currentR, preset]);

  return (
    <canvas
      ref={canvasRef}
      width={360}
      height={200}
      className="w-full h-auto rounded border border-gray-700/50"
    />
  );
}

// ---------------------------------------------------------------------------
// Main exported component
// ---------------------------------------------------------------------------

export function SchwarzschildOrbitSim() {
  const [presetIndex, setPresetIndex] = useState(0);
  const [showNewtonian, setShowNewtonian] = useState(false);
  const [speed, setSpeed] = useState(3);
  const [playing, setPlaying] = useState(true);
  const [currentR, setCurrentR] = useState(ORBIT_PRESETS[0].r0);

  const preset = ORBIT_PRESETS[presetIndex];

  // Generate orbit data when preset changes
  const { grPoints, newtonPoints } = useMemo(() => {
    const { gr, newton } = generateComparisonOrbits(preset);
    return { grPoints: gr, newtonPoints: newton };
  }, [preset]);

  const handleRadiusUpdate = useCallback((r: number) => {
    setCurrentR(r);
  }, []);

  return (
    <div className="bg-card rounded-lg border border-border overflow-hidden">
      {/* 3D Canvas */}
      <div className="w-full bg-[#0a0a1a] relative" style={{ height: 480 }}>
        <Suspense
          fallback={
            <div className="w-full h-full flex items-center justify-center text-gray-500">
              Loading 3D scene...
            </div>
          }
        >
          <Canvas camera={{ position: [0, 30, 0], fov: 50 }}>
            <OrbitScene
              grPoints={grPoints}
              newtonPoints={newtonPoints}
              showNewtonian={showNewtonian}
              color={preset.color}
              speed={speed}
              playing={playing}
              onRadiusUpdate={handleRadiusUpdate}
            />
          </Canvas>
        </Suspense>

        {/* Reference legend overlay (top-left) */}
        <div className="absolute top-3 left-3 bg-black/60 backdrop-blur-sm rounded px-3 py-2 text-xs space-y-1 pointer-events-none">
          <div className="flex items-center gap-2">
            <span className="inline-block w-3 h-0.5 bg-red-500 rounded" />
            <span className="text-red-400">Event horizon (r=2M)</span>
          </div>
          <div className="flex items-center gap-2">
            <span className="inline-block w-3 h-0.5 bg-amber-500 rounded" />
            <span className="text-amber-400">Photon sphere (r=3M)</span>
          </div>
          <div className="flex items-center gap-2">
            <span className="inline-block w-3 h-0.5 bg-cyan-400 rounded" />
            <span className="text-cyan-400">ISCO (r=6M)</span>
          </div>
          {showNewtonian && (
            <div className="flex items-center gap-2">
              <span className="inline-block w-3 h-0.5 bg-slate-400 rounded" style={{ borderTop: '1px dashed' }} />
              <span className="text-slate-400">Newtonian orbit</span>
            </div>
          )}
        </div>

        {/* Current radius readout (top-right) */}
        <div className="absolute top-3 right-3 bg-black/60 backdrop-blur-sm rounded px-3 py-2 text-xs font-mono pointer-events-none">
          <span className="text-gray-400">r = </span>
          <span className="text-white">{currentR.toFixed(2)}M</span>
        </div>
      </div>

      {/* Effective Potential + Controls */}
      <div className="p-4 border-t border-border bg-muted/50">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {/* Left column: Effective potential */}
          <div>
            <h4 className="text-sm font-medium text-foreground/80 mb-2">
              Effective Potential V<sub>eff</sub>(r)
            </h4>
            <EffectivePotentialPanel preset={preset} currentR={currentR} />
            <p className="text-xs text-gray-500 mt-1">
              {preset.description}
            </p>
          </div>

          {/* Right column: Controls */}
          <div className="space-y-4">
            {/* Preset buttons */}
            <div>
              <span className="text-sm font-medium text-foreground/80 block mb-2">
                Orbit presets
              </span>
              <div className="flex flex-wrap gap-2">
                {ORBIT_PRESETS.map((p, i) => (
                  <button
                    key={p.name}
                    onClick={() => setPresetIndex(i)}
                    className={`px-3 py-1.5 rounded-md text-sm transition-colors ${
                      i === presetIndex
                        ? 'bg-amber-500/20 text-amber-400 border border-amber-500/40'
                        : 'bg-secondary text-muted-foreground hover:bg-amber-100 dark:hover:bg-amber-900/20 hover:text-module border border-transparent'
                    }`}
                  >
                    <span
                      className="inline-block w-2 h-2 rounded-full mr-1.5"
                      style={{ backgroundColor: p.color }}
                    />
                    {p.name}
                  </button>
                ))}
              </div>
            </div>

            {/* Newtonian toggle */}
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={showNewtonian}
                onChange={(e) => setShowNewtonian(e.target.checked)}
                className="rounded border-gray-400 text-amber-500 focus:ring-amber-500"
              />
              <span className="text-sm text-foreground/80">
                Show Newtonian comparison
              </span>
            </label>

            {/* Speed slider */}
            <div>
              <label className="block text-sm font-medium text-foreground/80 mb-1">
                Speed: {speed.toFixed(1)}x
              </label>
              <RangeInput
                min={0.5}
                max={15}
                step={0.5}
                value={speed}
                onChange={(e) => setSpeed(Number(e.target.value))}
                className="w-full"
              />
              <div className="flex justify-between text-xs text-gray-500 mt-0.5">
                <span>0.5x</span>
                <span>15x</span>
              </div>
            </div>

            {/* Play / Pause */}
            <ToggleButton
              pressed={playing}
              onPressedChange={() => setPlaying((p) => !p)}
              size="default"
            >
              {playing ? 'Pause' : 'Play'}
            </ToggleButton>

            {/* Orbit info */}
            <div className="grid grid-cols-3 gap-2 text-xs font-mono bg-gray-100 dark:bg-gray-900/60 rounded p-2">
              <div>
                <span className="text-gray-500 block">r&#x2080;</span>
                <span className="text-white">{preset.r0}M</span>
              </div>
              <div>
                <span className="text-gray-500 block">L</span>
                <span className="text-white">{preset.L.toFixed(3)}</span>
              </div>
              <div>
                <span className="text-gray-500 block">E&#xb2;</span>
                <span className="text-white">
                  {effectivePotentialGR(preset.r0, preset.L, preset.M).toFixed(4)}
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
