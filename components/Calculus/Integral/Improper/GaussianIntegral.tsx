'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import {
  ActionButton,
  DemoCallout,
  DemoControls,
  DemoFrame,
  DemoNote,
  DemoStat,
  LabeledSlider,
  OptionGroup,
  ToggleButton,
} from '@/components/shared/DemoControls';
import {
  axesGroup,
  clearGroup,
  surfaceGeometry,
  surfaceMaterial,
  useThreeScene,
} from '@/components/Calculus/shared/three';
import { INK, clear, drawFunction, makeView, ramp, shadeArea, useCanvas } from '@/components/Calculus/shared/plot';
import { MathText } from '@/components/shared/MathText';
import { fillMathText } from '@/lib/math-text';

/**
 * Poisson’s trick for ∫ e^{−x²} dx. Square the integral and it becomes the
 * volume under the bell-shaped surface z = e^{−(x²+y²)}. Slice that volume
 * into slabs and each slab has area e^{−x²}·I, so the volume is I². Cut it
 * instead into thin cylindrical shells around the peak: a shell of radius r
 * has volume about 2πr·e^{−r²}·dr, which integrates in closed form to π.
 * So I² = π and I = √π.
 */

const HEIGHT = 440;
const R = 3.2;
/** vertical exaggeration of the drawing (not of the numbers) */
const Z = 2;

type Mode = 'shells' | 'slices';

/** Midpoint radii (or x positions) and their contributions. */
function pieces(mode: Mode, n: number) {
  const out: { at: number; value: number }[] = [];
  if (mode === 'shells') {
    const dr = R / n;
    for (let k = 0; k < n; k++) {
      const r = (k + 0.5) * dr;
      out.push({ at: r, value: 2 * Math.PI * r * Math.exp(-r * r) * dr });
    }
  } else {
    const dx = (2 * R) / n;
    for (let i = 0; i < n; i++) {
      const x = -R + (i + 0.5) * dx;
      out.push({ at: x, value: Math.exp(-x * x) * dx });
    }
  }
  return out;
}

export function GaussianIntegral() {
  const [mode, setMode] = useState<Mode>('shells');
  const [n, setN] = useState(16);
  const [showSurface, setShowSurface] = useState(true);
  const [risen, setRisen] = useState(16);
  const animRef = useRef<{ start: number | null; active: boolean }>({ start: null, active: false });
  const stateRef = useRef({ mode, n, showSurface });
  stateRef.current = { mode, n, showSurface };
  const rebuildRef = useRef<((mode: Mode, n: number) => void) | null>(null);
  const risenRef = useRef(risen);

  const shellPieces = useMemo(() => pieces('shells', n), [n]);
  const slicePieces = useMemo(() => pieces('slices', n), [n]);
  const shellSum = shellPieces.reduce((s, p) => s + p.value, 0);
  const sliceSum = slicePieces.reduce((s, p) => s + p.value, 0);
  const count = Math.min(risen, n);
  const partial = mode === 'shells'
    ? shellPieces.slice(0, count).reduce((s, p) => s + p.value, 0)
    : slicePieces.slice(0, count).reduce((s, p) => s + p.value, 0) * sliceSum;
  const oneD = mode === 'shells' ? Math.sqrt(partial) : count === n ? sliceSum : NaN;

  const containerRef = useThreeScene(
    { height: HEIGHT, cameraPosition: [6.2, -6.8, 4.6], target: [0, 0, 0.6], maxDistance: 30 },
    ({ scene }) => {
      scene.add(axesGroup({ size: [3.8, 3.8, 2.6], grid: false }));
      const surface = new THREE.Mesh(
        surfaceGeometry((x, y) => Z * Math.exp(-x * x - y * y), [-R, R], [-R, R], { n: 90, zRange: [0, Z] }),
        surfaceMaterial({ opacity: 0.28 })
      );
      scene.add(surface);
      const floor = new THREE.Mesh(
        new THREE.CircleGeometry(R, 96),
        new THREE.MeshBasicMaterial({ color: 0x1e1b4b, transparent: true, opacity: 0.35, side: THREE.DoubleSide })
      );
      floor.position.z = -0.002;
      scene.add(floor);
      const solids = new THREE.Group();
      scene.add(solids);
      let meshes: THREE.Mesh[] = [];

      const build = (m: Mode, count: number) => {
        clearGroup(solids);
        meshes = [];
        const color = new THREE.Color();
        pieces(m, count).forEach(({ at }) => {
          let geometry: THREE.BufferGeometry;
          let h: number;
          if (m === 'shells') {
            const dr = R / count;
            const r0 = at - dr / 2;
            const r1 = at + dr / 2;
            h = Math.exp(-at * at);
            geometry = new THREE.LatheGeometry(
              [
                new THREE.Vector2(r0, 0),
                new THREE.Vector2(r1, 0),
                new THREE.Vector2(r1, Z * h),
                new THREE.Vector2(r0, Z * h),
                new THREE.Vector2(r0, 0),
              ],
              72
            );
            geometry.rotateX(Math.PI / 2); // lathe axis y → z
          } else {
            const dx = (2 * R) / count;
            h = Math.exp(-at * at);
            const shape = new THREE.Shape();
            shape.moveTo(-R, 0);
            for (let i = 0; i <= 80; i++) {
              const y = -R + (2 * R * i) / 80;
              shape.lineTo(y, Z * h * Math.exp(-y * y));
            }
            shape.lineTo(R, 0);
            geometry = new THREE.ExtrudeGeometry(shape, { depth: dx * 0.9, bevelEnabled: false, curveSegments: 1 });
            // shape (y, z) with extrusion along x
            geometry.applyMatrix4(new THREE.Matrix4().set(0, 0, 1, at - dx * 0.45, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 1));
            geometry.computeVertexNormals();
          }
          const [cr, cg, cb] = ramp(0.25 + 0.7 * h);
          color.setRGB(cr / 255, cg / 255, cb / 255);
          const mesh = new THREE.Mesh(geometry, new THREE.MeshPhongMaterial({ color: color.clone(), flatShading: true, shininess: 30 }));
          solids.add(mesh);
          meshes.push(mesh);
        });
      };
      rebuildRef.current = build;
      build(stateRef.current.mode, stateRef.current.n);

      return (time) => {
        surface.visible = stateRef.current.showSurface;
        const anim = animRef.current;
        const total = meshes.length;
        let up = total;
        if (anim.active) {
          if (anim.start === null) anim.start = time;
          const stagger = 3.2 / Math.max(1, total);
          const elapsed = time - anim.start;
          up = 0;
          meshes.forEach((mesh, k) => {
            const u = Math.max(0, Math.min(1, (elapsed - k * stagger) / 0.45));
            const eased = u * u * (3 - 2 * u);
            mesh.visible = u > 0;
            mesh.scale.z = Math.max(1e-3, eased);
            if (u >= 1) up++;
          });
          if (up >= total) anim.active = false;
        } else {
          for (const mesh of meshes) {
            mesh.visible = true;
            mesh.scale.z = 1;
          }
        }
        if (up !== risenRef.current) {
          risenRef.current = up;
          setRisen(up);
        }
      };
    }
  );

  const play = () => {
    animRef.current = { start: null, active: true };
    risenRef.current = -1;
  };

  useEffect(() => {
    rebuildRef.current?.(mode, n);
    animRef.current = { start: null, active: true };
    risenRef.current = -1;
  }, [mode, n]);

  // the bell curve inset
  const { canvasRef } = useCanvas(
    (ctx, width, height) => {
      const view = makeView({ xMin: -3, xMax: 3, yMin: -0.12, yMax: 1.25 }, width, height);
      clear(ctx, { width, height }, 'rgba(10, 10, 26, 0.88)');
      ctx.strokeStyle = INK.axis;
      ctx.beginPath();
      ctx.moveTo(0, view.sy(0) + 0.5);
      ctx.lineTo(width, view.sy(0) + 0.5);
      ctx.stroke();
      const f = (x: number) => Math.exp(-x * x);
      shadeArea(ctx, view, f, -3, 3);
      drawFunction(ctx, view, f, { color: INK.f, width: 2 });
      ctx.fillStyle = INK.text;
      ctx.font = '11px ui-sans-serif, system-ui, sans-serif';
      ctx.textBaseline = 'top';
      fillMathText(ctx, 'y = e^(−x²)', 6, 5);
      ctx.fillStyle = INK.areaStrong;
      ctx.textAlign = 'right';
      ctx.fillText(Number.isFinite(oneD) ? `area ≈ ${oneD.toFixed(4)}` : 'area = ?', width - 6, 5);
    },
    [oneD]
  );

  return (
    <DemoFrame>
      <div className="relative">
        <div
          ref={containerRef}
          role="img"
          aria-label={`The surface z = e^(−(x² + y²)) with its volume built from ${n} ${mode === 'shells' ? 'cylindrical shells' : 'slices'}`}
          className="w-full"
          style={{ height: HEIGHT }}
        />
        <canvas
          ref={canvasRef}
          aria-label="Inset: the bell curve y = e^(−x²) with its area"
          role="img"
          className="pointer-events-none absolute bottom-2 left-2 rounded-md border border-white/10"
          style={{ width: 180, height: 96 }}
        />
      </div>
      <DemoControls>
        <OptionGroup<Mode>
          aria-label="How to cut the volume"
          value={mode}
          onValueChange={setMode}
          options={[
            { value: 'shells', label: 'Cylindrical shells → π' },
            { value: 'slices', label: 'Slices → I²' },
          ]}
        />
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {mode === 'shells' ? (
            <>
              <DemoStat value={partial.toFixed(5)} label={<MathText>{`volume of ${count} of ${n} shells: ∑ 2πr e^(−r²) Δr`}</MathText>} />
              <DemoStat value={Math.PI.toFixed(5)} label="π, the exact volume" />
            </>
          ) : (
            <>
              <DemoStat value={partial.toFixed(5)} label={<MathText>{`volume of ${count} of ${n} slices: ∑ e^(−xᵢ²)Δx · I`}</MathText>} />
              <DemoStat value={sliceSum.toFixed(5)} label={<MathText>{'I ≈ ∑ e^(−xᵢ²) Δx (each slice’s area is e^(−xᵢ²)·I)'}</MathText>} />
            </>
          )}
          <DemoStat value={Math.sqrt(shellSum).toFixed(5)} label={<MathText>{'√(shell volume) → ∫ e^(−x²) dx'}</MathText>} />
          <DemoStat value={Math.sqrt(Math.PI).toFixed(5)} label="√π" />
        </div>
        <DemoCallout>
          <MathText>{mode === 'shells'
            ? `Shells: a thin ring at radius r has circumference 2πr, height e^(−r²) and thickness dr, and 2πr e^(−r²) is exactly the derivative of −π e^(−r²). So the shells add up to π, with no unknown in sight. With ${n} shells they give ${shellSum.toFixed(5)}.`
            : `Slices: the slab at x has cross-section e^(−x²)·∫e^(−y²)dy = e^(−x²)·I, so stacking them gives I·I = I². With ${n} slices, I² ≈ ${(sliceSum * sliceSum).toFixed(5)}, the same volume the shells found: I² = π.`}</MathText>
        </DemoCallout>
        <LabeledSlider label={mode === 'shells' ? 'Number of shells' : 'Number of slices'} value={n} min={4} max={60} onValueChange={setN} />
        <div className="flex flex-wrap gap-2">
          <ActionButton primary onClick={play}>
            Build it again
          </ActionButton>
          <ToggleButton pressed={showSurface} onPressedChange={setShowSurface}>
            Show the surface
          </ToggleButton>
        </div>
        <DemoNote>
          The drawing doubles the heights so the bell is easier to see; every number uses the true surface
          z = e<sup>−(x² + y²)</sup>. Shells reach out to r = 3.2 and slices to |x| = 3.2, where the surface has fallen below
          0.00004; the volume left outside the disc is π·e<sup>−10.24</sup> ≈ 0.0001. The rest of the gap from π is the
          midpoint rule’s error, which shrinks like 1/n². Each shell is a cylinder at its
          midpoint height, so its drawn volume is exactly its term 2πr e<sup>−r²</sup> Δr in the sum.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
