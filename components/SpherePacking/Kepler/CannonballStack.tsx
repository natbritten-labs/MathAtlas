'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { KEPLER_DENSITY } from '@/lib/sphere-packing/constants';
import { ActionButton, RangeInput, ToggleButton } from '@/components/shared/DemoControls';

// ---------------------------------------------------------------------------
// The Grocer's Stack
// ---------------------------------------------------------------------------
// Build the cannonball pyramid one layer at a time. Every sphere above the
// bottom layer sits in a hollow of the layer below, which is the only rule in
// play — and it is enough to force the arrangement Kepler singled out.
//
// The two bases are the same packing seen from two directions. A square base
// rests the face-centred cubic lattice on a cube face; a triangular base rests
// it on a cube corner. The layer counts differ (square numbers against
// triangular numbers) but the spheres sit in identical positions relative to
// one another.
// ---------------------------------------------------------------------------

type Base = 'square' | 'triangle';

const RADIUS = 0.5;
/** Centre-to-centre distance between touching spheres. */
const SPACING = 2 * RADIUS;
/** Rise between square layers: a sphere in a four-hollow drops by √2·r. */
const SQUARE_RISE = Math.SQRT2 * RADIUS;
/** Rise between triangular layers: a sphere in a three-hollow drops by 2r·√(2/3). */
const TRIANGLE_RISE = SPACING * Math.sqrt(2 / 3);

const MIN_SIZE = 2;
const MAX_SIZE = 7;
/** 7×7 square base with all layers above it: 140 spheres, the worst case. */
const MAX_INSTANCES = 160;

const APPEAR_TIME = 0.42;
const DROP_HEIGHT = 3.2;
const AUTO_STEP_MS = 620;

interface Ball {
  x: number;
  y: number;
  z: number;
  layer: number;
}

interface Stack {
  balls: Ball[];
  /** Spheres in each layer, bottom first. */
  counts: number[];
  /** Cumulative spheres through each layer, bottom first. */
  cumulative: number[];
  /** Bounding radius in the horizontal plane, for framing the camera. */
  extent: number;
  height: number;
}

/**
 * Lay out a pyramid with `size` layers. Layers are emitted bottom first, so a
 * prefix of the array is always a valid partially built stack.
 */
function buildStack(base: Base, size: number): Stack {
  const balls: Ball[] = [];
  const counts: number[] = [];
  const cumulative: number[] = [];
  const rise = base === 'square' ? SQUARE_RISE : TRIANGLE_RISE;

  // Hexagonal in-plane basis, used by the triangular base.
  const ax = SPACING;
  const bx = SPACING / 2;
  const bz = (SPACING * Math.sqrt(3)) / 2;

  let extent = 0;
  let running = 0;

  for (let layer = 0; layer < size; layer++) {
    const m = size - layer;
    const y = RADIUS + layer * rise;

    if (base === 'square') {
      const offset = ((m - 1) * SPACING) / 2;
      for (let i = 0; i < m; i++) {
        for (let j = 0; j < m; j++) {
          const x = i * SPACING - offset;
          const z = j * SPACING - offset;
          balls.push({ x, y, z, layer });
          extent = Math.max(extent, Math.hypot(x, z));
        }
      }
      counts.push(m * m);
    } else {
      // Centre each triangular layer on its own centroid; consecutive
      // centroids then differ by exactly one hollow offset.
      const cx = ((m - 1) / 3) * (ax + bx);
      const cz = ((m - 1) / 3) * bz;
      for (let i = 0; i < m; i++) {
        for (let j = 0; j < m - i; j++) {
          const x = i * ax + j * bx - cx;
          const z = j * bz - cz;
          balls.push({ x, y, z, layer });
          extent = Math.max(extent, Math.hypot(x, z));
        }
      }
      counts.push((m * (m + 1)) / 2);
    }

    running += counts[layer];
    cumulative.push(running);
  }

  return {
    balls,
    counts,
    cumulative,
    extent: extent + RADIUS,
    height: RADIUS + (size - 1) * rise + RADIUS,
  };
}

/** Square pyramidal number, n(n+1)(2n+1)/6. */
function squarePyramidal(n: number): number {
  return (n * (n + 1) * (2 * n + 1)) / 6;
}

/** Tetrahedral number, n(n+1)(n+2)/6. */
function tetrahedral(n: number): number {
  return (n * (n + 1) * (n + 2)) / 6;
}

export function CannonballStack() {
  const containerRef = useRef<HTMLDivElement>(null);
  const animRef = useRef<number>(0);

  const [base, setBase] = useState<Base>('square');
  const [size, setSize] = useState(5);
  const [revealed, setRevealed] = useState(1);
  const [building, setBuilding] = useState(false);

  const stack = useMemo(() => buildStack(base, size), [base, size]);

  const stackRef = useRef(stack);
  const revealedRef = useRef(revealed);
  const layoutDirtyRef = useRef(true);
  const revealDirtyRef = useRef(true);

  useEffect(() => {
    stackRef.current = stack;
    layoutDirtyRef.current = true;
  }, [stack]);

  useEffect(() => {
    revealedRef.current = revealed;
    revealDirtyRef.current = true;
  }, [revealed]);

  // Shrinking the base can strand the reveal count above the new top layer.
  useEffect(() => {
    setRevealed((r) => Math.min(r, size));
  }, [size]);

  // Auto-build: one layer at a time until the stack is complete.
  useEffect(() => {
    if (!building) return;
    if (revealed >= size) {
      setBuilding(false);
      return;
    }
    const id = window.setTimeout(() => setRevealed((r) => Math.min(r + 1, size)), AUTO_STEP_MS);
    return () => window.clearTimeout(id);
  }, [building, revealed, size]);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x07071a);

    const width = container.clientWidth || 700;
    const height = 440;

    const camera = new THREE.PerspectiveCamera(42, width / height, 0.1, 200);
    camera.position.set(9, 7, 11);

    const renderer = new THREE.WebGLRenderer({ antialias: true });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.setSize(width, height);
    container.appendChild(renderer.domElement);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.08;
    controls.target.set(0, 1.6, 0);
    controls.minDistance = 5;
    controls.maxDistance = 34;
    controls.autoRotate = true;
    controls.autoRotateSpeed = 0.55;

    scene.add(new THREE.AmbientLight(0xffffff, 0.5));
    const key = new THREE.DirectionalLight(0xffffff, 1.35);
    key.position.set(7, 12, 8);
    scene.add(key);
    const fill = new THREE.DirectionalLight(0x8b7cf6, 0.75);
    fill.position.set(-9, 3, -7);
    scene.add(fill);

    // Ground plane and a faint grid, so the pyramid has something to sit on.
    const groundGeo = new THREE.PlaneGeometry(40, 40);
    const groundMat = new THREE.MeshStandardMaterial({
      color: 0x11112a,
      roughness: 0.95,
      metalness: 0.05,
    });
    const ground = new THREE.Mesh(groundGeo, groundMat);
    ground.rotation.x = -Math.PI / 2;
    ground.position.y = -0.001;
    scene.add(ground);

    const grid = new THREE.GridHelper(24, 24, 0x3b2f7a, 0x231d4d);
    grid.position.y = 0.002;
    scene.add(grid);

    const sphereGeo = new THREE.SphereGeometry(RADIUS, 24, 18);
    const sphereMat = new THREE.MeshStandardMaterial({
      roughness: 0.3,
      metalness: 0.3,
    });
    const mesh = new THREE.InstancedMesh(sphereGeo, sphereMat, MAX_INSTANCES);
    mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    mesh.count = 0;
    mesh.frustumCulled = false;
    scene.add(mesh);

    const dummy = new THREE.Object3D();
    const colour = new THREE.Color();
    const births = new Float32Array(MAX_INSTANCES).fill(Number.POSITIVE_INFINITY);
    let lastVisible = 0;

    const clock = new THREE.Clock();
    let elapsed = 0;

    const visibleCount = (s: Stack, layers: number) =>
      layers <= 0 ? 0 : s.cumulative[Math.min(layers, s.cumulative.length) - 1];

    const animate = () => {
      animRef.current = requestAnimationFrame(animate);
      elapsed += Math.min(clock.getDelta(), 1 / 30);

      const s = stackRef.current;
      const target = visibleCount(s, revealedRef.current);

      if (layoutDirtyRef.current) {
        layoutDirtyRef.current = false;
        revealDirtyRef.current = false;
        for (let i = 0; i < s.balls.length; i++) {
          // Violet at the base, easing toward cyan at the apex.
          const t = s.counts.length > 1 ? s.balls[i].layer / (s.counts.length - 1) : 0;
          colour.setHSL(0.72 - 0.2 * t, 0.62, 0.58 + 0.08 * t);
          mesh.setColorAt(i, colour);
          births[i] = i < target ? -100 : Number.POSITIVE_INFINITY;
        }
        if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
        lastVisible = target;
        // Reframe: keep the whole pyramid in shot as the base changes.
        controls.target.set(0, s.height * 0.42, 0);
      }

      if (revealDirtyRef.current) {
        revealDirtyRef.current = false;
        if (target > lastVisible) {
          for (let i = lastVisible; i < target; i++) {
            births[i] = elapsed + (i - lastVisible) * 0.012;
          }
        } else {
          for (let i = target; i < s.balls.length; i++) {
            births[i] = Number.POSITIVE_INFINITY;
          }
        }
        lastVisible = target;
      }

      mesh.count = target;
      for (let i = 0; i < target; i++) {
        const b = s.balls[i];
        const age = elapsed - births[i];
        const u = age >= APPEAR_TIME ? 1 : Math.max(0, age / APPEAR_TIME);
        const ease = 1 - Math.pow(1 - u, 3);
        dummy.position.set(b.x, b.y + (1 - ease) * DROP_HEIGHT, b.z);
        dummy.scale.setScalar(0.15 + 0.85 * ease);
        dummy.updateMatrix();
        mesh.setMatrixAt(i, dummy.matrix);
      }
      mesh.instanceMatrix.needsUpdate = true;

      controls.update();
      renderer.render(scene, camera);
    };
    animate();

    const handleResize = () => {
      const w = container.clientWidth || 700;
      camera.aspect = w / height;
      camera.updateProjectionMatrix();
      renderer.setSize(w, height);
    };
    window.addEventListener('resize', handleResize);

    return () => {
      cancelAnimationFrame(animRef.current);
      window.removeEventListener('resize', handleResize);
      controls.dispose();
      sphereGeo.dispose();
      sphereMat.dispose();
      groundGeo.dispose();
      groundMat.dispose();
      grid.geometry.dispose();
      (Array.isArray(grid.material) ? grid.material : [grid.material]).forEach((m) => m.dispose());
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, []);

  const handleAdd = useCallback(() => {
    setBuilding(false);
    setRevealed((r) => Math.min(r + 1, size));
  }, [size]);

  const handleRemove = useCallback(() => {
    setBuilding(false);
    setRevealed((r) => Math.max(r - 1, 1));
  }, []);

  const handleBuild = useCallback(() => {
    setRevealed(1);
    setBuilding(true);
  }, []);

  const total = stack.cumulative[revealed - 1] ?? 0;
  const complete = stack.cumulative[stack.cumulative.length - 1];
  const closedForm =
    base === 'square'
      ? `${size}(${size}+1)(2·${size}+1)/6 = ${squarePyramidal(size)}`
      : `${size}(${size}+1)(${size}+2)/6 = ${tetrahedral(size)}`;

  return (
    <div className="rounded-xl border border-border overflow-hidden bg-card">
      <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-2 border-b border-border">
        <span className="text-sm font-mono text-muted-foreground">
          {base === 'square' ? 'Square base — layers are square numbers' : 'Triangular base — layers are triangular numbers'}
        </span>
        <span className="px-3 py-0.5 rounded-full text-xs font-bold bg-primary text-primary-foreground">
          {total} {total === 1 ? 'sphere' : 'spheres'}
        </span>
      </div>

      <div
        ref={containerRef}
        className="w-full cursor-grab active:cursor-grabbing"
        style={{ height: 440 }}
      />

      <div className="p-4 border-t border-border space-y-4">
        <div className="flex flex-wrap gap-2">
          {(['square', 'triangle'] as Base[]).map((b) => (
            <ToggleButton pressed={base === b} onPressedChange={() => setBase(b)} key={b}>
              {b === 'square' ? 'Square base' : 'Triangular base'}
            </ToggleButton>
          ))}
          <span className="w-px bg-muted mx-1" />
          <ActionButton onClick={handleAdd} disabled={revealed >= size}>
            Add layer
          </ActionButton>
          <ActionButton onClick={handleRemove} disabled={revealed <= 1}>
            Remove layer
          </ActionButton>
          <ToggleButton pressed={building} onPressedChange={() => handleBuild()} tone="amber">
            {building ? 'Building…' : 'Build it'}
          </ToggleButton>
        </div>

        <div>
          <label className="block text-xs font-medium text-foreground/80 mb-1">
            Base width: {size} {base === 'square' ? `× ${size}` : 'per side'}
          </label>
          <RangeInput
            min={MIN_SIZE}
            max={MAX_SIZE}
            step={1}
            value={size}
            onChange={(e) => {
              setBuilding(false);
              setSize(Number(e.target.value));
            }}
            className="w-full"
            aria-label="Base width"
          />
        </div>

        {/* Layer ledger, bottom layer first. */}
        <div className="overflow-x-auto">
          <div className="flex gap-1.5 min-w-max pb-1">
            {stack.counts.map((count, layer) => {
              const shown = layer < revealed;
              return (
                <button
                  key={layer}
                  onClick={() => {
                    setBuilding(false);
                    setRevealed(layer + 1);
                  }}
                  className={`px-2.5 py-1.5 rounded-lg text-left transition-colors border ${
                    shown
                      ? 'border-violet-400 dark:border-violet-500 bg-primary/10'
                      : 'border-border bg-muted/50 opacity-60'
                  }`}
                >
                  <div className="text-[10px] uppercase tracking-wider text-muted-foreground">
                    layer {layer + 1}
                  </div>
                  <div className="font-mono text-sm text-module">
                    {count}
                  </div>
                  <div className="text-[10px] font-mono text-muted-foreground">
                    Σ {stack.cumulative[layer]}
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <div>
            <div className="text-lg font-bold font-mono text-module">
              {revealed}/{size}
            </div>
            <div className="text-[10px] text-muted-foreground">layers placed</div>
          </div>
          <div>
            <div className="text-lg font-bold font-mono text-cyan-600 dark:text-cyan-400">
              {total}
            </div>
            <div className="text-[10px] text-muted-foreground">
              spheres so far
            </div>
          </div>
          <div>
            <div className="text-lg font-bold font-mono text-foreground">
              {complete}
            </div>
            <div className="text-[10px] text-muted-foreground">
              complete stack
            </div>
          </div>
          <div>
            <div className="text-lg font-bold font-mono text-amber-600 dark:text-amber-400">
              {(KEPLER_DENSITY * 100).toFixed(2)}%
            </div>
            <div className="text-[10px] text-muted-foreground">
              density in the interior
            </div>
          </div>
        </div>

        <p className="text-xs text-muted-foreground">
          Complete stack: <span className="font-mono">{closedForm}</span> —{' '}
          {base === 'square'
            ? 'the square pyramidal numbers, 1, 5, 14, 30, 55, 91, 140.'
            : 'the tetrahedral numbers, 1, 4, 10, 20, 35, 56, 84.'}{' '}
          Both bases produce the <em>same</em> arrangement of spheres: a square base
          rests the face-centred cubic lattice on a cube face, a triangular base rests
          it on a cube corner. Drag to orbit and look along the sloping side of the
          square pyramid — the close-packed triangular layers are there too, running
          diagonally.
        </p>
      </div>
    </div>
  );
}
