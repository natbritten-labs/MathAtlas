'use client';

import React, { useRef, useEffect, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { ActionButton, RangeInput, ToggleButton } from '@/components/shared/DemoControls';

// ---------------------------------------------------------------------------
// Pair-of-Pants Interaction
// ---------------------------------------------------------------------------
// Two closed-string tubes merging into one — the string version of an
// interaction vertex. The worldsheet is rendered as a stack of cross-section
// contours of an implicit "metaball" field. A time-slice slider cuts the
// surface (two circles → figure-eight → one circle), and a boost slider tilts
// the slicing plane, moving where the joining appears.
// ---------------------------------------------------------------------------

const S = 0.5; // metaball width
const ISO = 0.55; // iso level
const Y_MIN = -3;
const Y_MAX = 3;
const X_MIN = -3.2;
const X_MAX = 3.2;
const Z_MIN = -1.7;
const Z_MAX = 1.7;
const NX = 96;
const NZ = 64;
const MAX_SEG_FLOATS = 12000;

type Topology = 'two circles' | 'figure-eight' | 'one circle';

/** Separation of the two tube centers as a function of time (height y). */
function separation(y: number): number {
  return Math.min(1.5, Math.max(0, 0.8 - 0.5 * y));
}

/** Metaball field: two Gaussian tubes centered at x = ±d(y). */
function field(x: number, z: number, y: number): number {
  const d = separation(y);
  const q1 = (x - d) * (x - d) + z * z;
  const q2 = (x + d) * (x + d) + z * z;
  return Math.exp(-q1 / S) + Math.exp(-q2 / S);
}

/**
 * Marching squares on the slice t' = tau of a frame boosted with velocity v.
 * The slice samples spacetime height y = tau + v * x. Returns flat pairs
 * [x1, z1, x2, z2, ...] of contour segment endpoints.
 */
function computeSliceSegments(tau: number, v: number): number[] {
  const f: number[][] = [];
  for (let i = 0; i <= NX; i++) {
    const x = X_MIN + ((X_MAX - X_MIN) * i) / NX;
    const yEff = tau + v * x;
    const row: number[] = [];
    for (let j = 0; j <= NZ; j++) {
      const z = Z_MIN + ((Z_MAX - Z_MIN) * j) / NZ;
      row.push(field(x, z, yEff) - ISO);
    }
    f.push(row);
  }

  const dx = (X_MAX - X_MIN) / NX;
  const dz = (Z_MAX - Z_MIN) / NZ;
  const segs: number[] = [];

  const lerp = (a: number, b: number): number => a / (a - b);

  for (let i = 0; i < NX; i++) {
    const x0 = X_MIN + dx * i;
    for (let j = 0; j < NZ; j++) {
      const z0 = Z_MIN + dz * j;
      const tl = f[i][j + 1];
      const tr = f[i + 1][j + 1];
      const br = f[i + 1][j];
      const bl = f[i][j];

      let caseId = 0;
      if (bl > 0) caseId |= 1;
      if (br > 0) caseId |= 2;
      if (tr > 0) caseId |= 4;
      if (tl > 0) caseId |= 8;
      if (caseId === 0 || caseId === 15) continue;

      // Edge midpoints via linear interpolation
      // bottom: bl→br, right: br→tr, top: tl→tr, left: bl→tl
      const bottom: [number, number] = [x0 + lerp(bl, br) * dx, z0];
      const right: [number, number] = [x0 + dx, z0 + lerp(br, tr) * dz];
      const top: [number, number] = [x0 + lerp(tl, tr) * dx, z0 + dz];
      const left: [number, number] = [x0, z0 + lerp(bl, tl) * dz];

      const emit = (a: [number, number], b: [number, number]) => {
        segs.push(a[0], a[1], b[0], b[1]);
      };

      switch (caseId) {
        case 1: case 14: emit(left, bottom); break;
        case 2: case 13: emit(bottom, right); break;
        case 3: case 12: emit(left, right); break;
        case 4: case 11: emit(right, top); break;
        case 6: case 9: emit(bottom, top); break;
        case 7: case 8: emit(left, top); break;
        case 5: emit(left, bottom); emit(right, top); break;
        case 10: emit(left, top); emit(bottom, right); break;
      }
    }
  }
  return segs;
}

function topologyAt(tau: number): Topology {
  const val = field(0, 0, tau);
  if (val < ISO - 0.02) return 'two circles';
  if (val > ISO + 0.02) return 'one circle';
  return 'figure-eight';
}

export function PairOfPantsInteraction() {
  const containerRef = useRef<HTMLDivElement>(null);
  const insetRef = useRef<HTMLCanvasElement>(null);
  const animRef = useRef<number>(0);

  const [tau, setTau] = useState(-1.6);
  const [boost, setBoost] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);

  const tauRef = useRef(tau);
  const boostRef = useRef(boost);
  const sliceDirtyRef = useRef(true);

  useEffect(() => {
    tauRef.current = tau;
    boostRef.current = boost;
    sliceDirtyRef.current = true;
  }, [tau, boost]);

  // Animate the time slice
  useEffect(() => {
    if (!isPlaying) return;
    const id = setInterval(() => {
      setTau((t) => (t > Y_MAX ? Y_MIN : t + 0.04));
    }, 40);
    return () => clearInterval(id);
  }, [isPlaying]);

  // 2D cross-section inset
  useEffect(() => {
    const canvas = insetRef.current;
    if (!canvas) return;
    const dpr = Math.min(window.devicePixelRatio, 2);
    const w = 220;
    const h = 130;
    canvas.width = Math.floor(w * dpr);
    canvas.height = Math.floor(h * dpr);
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    ctx.fillStyle = 'rgba(3, 7, 18, 0.85)';
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = '#312e81';
    ctx.strokeRect(0.5, 0.5, w - 1, h - 1);

    const segs = computeSliceSegments(tau, boost);
    const toPx = (x: number) => ((x - X_MIN) / (X_MAX - X_MIN)) * (w - 16) + 8;
    const toPy = (z: number) => h - (((z - Z_MIN) / (Z_MAX - Z_MIN)) * (h - 16) + 8);

    ctx.strokeStyle = '#a5b4fc';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    for (let k = 0; k < segs.length; k += 4) {
      ctx.moveTo(toPx(segs[k]), toPy(segs[k + 1]));
      ctx.lineTo(toPx(segs[k + 2]), toPy(segs[k + 3]));
    }
    ctx.stroke();

    ctx.fillStyle = '#6b7280';
    ctx.font = '10px monospace';
    ctx.fillText('cross-section', 8, 14);
  }, [tau, boost]);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x030712);

    const width = container.clientWidth || 700;
    const height = 460;

    const camera = new THREE.PerspectiveCamera(50, width / height, 0.1, 200);
    camera.position.set(7, 3.5, 9);
    camera.lookAt(0, 0, 0);

    const renderer = new THREE.WebGLRenderer({ antialias: true });
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    container.appendChild(renderer.domElement);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.08;
    controls.minDistance = 4;
    controls.maxDistance = 35;

    // ---- Static worldsheet: stack of rest-frame contours ----
    const stackFloats: number[] = [];
    const N_SLICES = 72;
    for (let k = 0; k <= N_SLICES; k++) {
      const y = Y_MIN + ((Y_MAX - Y_MIN) * k) / N_SLICES;
      const segs = computeSliceSegments(y, 0);
      for (let m = 0; m < segs.length; m += 4) {
        stackFloats.push(segs[m], y, segs[m + 1], segs[m + 2], y, segs[m + 3]);
      }
    }
    const stackGeo = new THREE.BufferGeometry();
    stackGeo.setAttribute(
      'position',
      new THREE.BufferAttribute(new Float32Array(stackFloats), 3),
    );
    const stackMat = new THREE.LineBasicMaterial({
      color: 0x6366f1,
      transparent: true,
      opacity: 0.32,
    });
    const stack = new THREE.LineSegments(stackGeo, stackMat);
    scene.add(stack);

    // ---- Highlighted (possibly boosted) slice ----
    const slicePositions = new Float32Array(MAX_SEG_FLOATS);
    const sliceGeo = new THREE.BufferGeometry();
    sliceGeo.setAttribute('position', new THREE.BufferAttribute(slicePositions, 3));
    sliceGeo.setDrawRange(0, 0);
    const sliceMat = new THREE.LineBasicMaterial({ color: 0xe0e7ff });
    const sliceLines = new THREE.LineSegments(sliceGeo, sliceMat);
    scene.add(sliceLines);

    // ---- Slicing plane ----
    const planeGeo = new THREE.PlaneGeometry(X_MAX - X_MIN, Z_MAX - Z_MIN);
    planeGeo.rotateX(-Math.PI / 2);
    const planeMat = new THREE.MeshBasicMaterial({
      color: 0x818cf8,
      transparent: true,
      opacity: 0.12,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    const plane = new THREE.Mesh(planeGeo, planeMat);
    scene.add(plane);

    const updateSlice = () => {
      const t = tauRef.current;
      const v = boostRef.current;
      const segs = computeSliceSegments(t, v);
      let p = 0;
      for (let k = 0; k < segs.length && p + 6 <= MAX_SEG_FLOATS; k += 4) {
        slicePositions[p++] = segs[k];
        slicePositions[p++] = t + v * segs[k];
        slicePositions[p++] = segs[k + 1];
        slicePositions[p++] = segs[k + 2];
        slicePositions[p++] = t + v * segs[k + 2];
        slicePositions[p++] = segs[k + 3];
      }
      sliceGeo.attributes.position.needsUpdate = true;
      sliceGeo.setDrawRange(0, p / 3);

      plane.rotation.z = Math.atan(v);
      plane.position.y = t;
    };

    const animate = () => {
      if (sliceDirtyRef.current) {
        sliceDirtyRef.current = false;
        updateSlice();
      }
      controls.update();
      renderer.render(scene, camera);
      animRef.current = requestAnimationFrame(animate);
    };
    animRef.current = requestAnimationFrame(animate);

    const handleResize = () => {
      if (!container) return;
      const w = container.clientWidth;
      camera.aspect = w / height;
      camera.updateProjectionMatrix();
      renderer.setSize(w, height);
    };
    window.addEventListener('resize', handleResize);

    return () => {
      cancelAnimationFrame(animRef.current);
      window.removeEventListener('resize', handleResize);
      renderer.dispose();
      stackGeo.dispose();
      stackMat.dispose();
      sliceGeo.dispose();
      sliceMat.dispose();
      planeGeo.dispose();
      planeMat.dispose();
      if (container.contains(renderer.domElement)) {
        container.removeChild(renderer.domElement);
      }
    };
  }, []);

  const topology = topologyAt(tau + 0); // rest-frame saddle sits at x = 0

  const topologyColor: Record<Topology, string> = {
    'two circles': 'bg-indigo-600 text-indigo-100',
    'figure-eight': 'bg-white text-gray-900',
    'one circle': 'bg-purple-600 text-purple-100',
  };

  return (
    <div className="bg-gray-950 rounded-lg border border-gray-800 overflow-hidden">
      <div className="flex items-center justify-between px-4 py-2 border-b border-gray-800">
        <span className="text-sm font-mono text-gray-400">Pair-of-Pants: Strings Joining</span>
        <span className={`px-3 py-0.5 rounded-full text-xs font-bold ${topologyColor[topology]}`}>
          {topology}
        </span>
      </div>

      <div className="relative">
        <div
          ref={containerRef}
          className="w-full cursor-grab active:cursor-grabbing"
          style={{ height: 460 }}
        />
        <canvas
          ref={insetRef}
          className="absolute top-3 right-3 rounded"
          style={{ width: 220, height: 130 }}
        />
      </div>

      <div className="p-4 border-t border-gray-800 space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-300 mb-1">
              Time slice: {tau.toFixed(2)}
            </label>
            <RangeInput
              min={Y_MIN}
              max={Y_MAX}
              step={0.02}
              value={tau}
              onChange={(e) => setTau(Number(e.target.value))}
              className="w-full"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-300 mb-1">
              Boost velocity: {boost.toFixed(2)}c
            </label>
            <RangeInput
              min={-0.85}
              max={0.85}
              step={0.01}
              value={boost}
              onChange={(e) => setBoost(Number(e.target.value))}
              className="w-full"
            />
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <ToggleButton
            pressed={isPlaying}
            onPressedChange={() => setIsPlaying(!isPlaying)}
            size="default"
          >
            {isPlaying ? 'Pause sweep' : 'Play sweep'}
          </ToggleButton>
          <ActionButton
            onClick={() => { setTau(-1.6); setBoost(0); setIsPlaying(false); }}
            size="default"
          >
            Reset
          </ActionButton>
        </div>

        <p className="text-sm text-gray-500">
          Two closed-string tubes (bottom) merge into one (top) — a smooth surface with
          no special interaction point. Sweep the <strong className="text-gray-400">time
          slice</strong> to watch two circles become a figure-eight, then one circle.
          The <strong className="text-gray-400">boost</strong> tilts the slicing plane:
          a moving observer&apos;s &quot;now&quot; cuts the same worldsheet differently,
          so different observers locate the joining at different places and times.
        </p>
      </div>
    </div>
  );
}
