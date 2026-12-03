'use client';

import React, { useRef, useEffect, useState, useCallback } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { ActionButton, RangeInput, ToggleButton } from '@/components/shared/DemoControls';

// ---------------------------------------------------------------------------
// Worldline vs Worldsheet
// ---------------------------------------------------------------------------
// A spacetime block with time running upward. A point particle traces a 1D
// worldline while a string (closed loop or open segment) sweeps out a 2D
// worldsheet — a glowing tube (closed) or ribbon (open).
// ---------------------------------------------------------------------------

type StringType = 'closed' | 'open';

const T_MIN = -3.2;
const T_MAX = 3.2;
const TIME_STEPS = 110;
const RING_SEGS = 36; // radial segments for the closed-string tube
const STRAND_SEGS = 24; // cross segments for the open-string ribbon
const WORLDLINE_PTS = 220;

function timeToY(t: number): number {
  return T_MIN + (T_MAX - T_MIN) * t;
}

function particlePos(t: number): THREE.Vector3 {
  return new THREE.Vector3(
    -2.6 + 0.9 * Math.sin(t * 4.2),
    timeToY(t),
    0.7 * Math.cos(t * 3.1),
  );
}

function stringCenter(t: number): { cx: number; cz: number; rad: number } {
  return {
    cx: 2.3 + 0.5 * Math.sin(t * 3.5),
    cz: 0.4 * Math.cos(t * 2.6),
    rad: 0.85 + 0.18 * Math.sin(t * 6.8),
  };
}

/** Point on the closed string at time t, angle fraction a in [0,1]. */
function closedStringPoint(t: number, a: number): THREE.Vector3 {
  const { cx, cz, rad } = stringCenter(t);
  const ang = a * Math.PI * 2;
  const wobble = 0.1 * Math.sin(3 * ang + t * 9);
  return new THREE.Vector3(
    cx + (rad + wobble) * Math.cos(ang),
    timeToY(t),
    cz + (rad + wobble) * Math.sin(ang),
  );
}

/** Point on the open string at time t, arc fraction s in [0,1]. */
function openStringPoint(t: number, s: number): THREE.Vector3 {
  const { cx, cz, rad } = stringCenter(t);
  const ang = Math.PI * 0.25 + s * Math.PI * 1.5 + 0.35 * Math.sin(t * 5);
  const sway = 0.15 * Math.sin(Math.PI * s) * Math.sin(t * 7);
  return new THREE.Vector3(
    cx + (rad + sway) * Math.cos(ang),
    timeToY(t),
    cz + (rad + sway) * Math.sin(ang),
  );
}

/** Build the full swept surface. Closed → tube, open → ribbon. */
function buildSweepGeometry(closed: boolean): THREE.BufferGeometry {
  const across = closed ? RING_SEGS + 1 : STRAND_SEGS + 1;
  const positions = new Float32Array((TIME_STEPS + 1) * across * 3);
  let p = 0;
  for (let i = 0; i <= TIME_STEPS; i++) {
    const t = i / TIME_STEPS;
    for (let j = 0; j < across; j++) {
      const frac = closed ? j / RING_SEGS : j / STRAND_SEGS;
      const v = closed ? closedStringPoint(t, frac) : openStringPoint(t, frac);
      positions[p++] = v.x;
      positions[p++] = v.y;
      positions[p++] = v.z;
    }
  }
  const quadsAcross = closed ? RING_SEGS : STRAND_SEGS;
  const indices: number[] = [];
  for (let i = 0; i < TIME_STEPS; i++) {
    for (let j = 0; j < quadsAcross; j++) {
      const a = i * across + j;
      const b = i * across + j + 1;
      const c = (i + 1) * across + j;
      const d = (i + 1) * across + j + 1;
      indices.push(a, c, b, b, c, d);
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

export function WorldlineVsWorldsheet() {
  const containerRef = useRef<HTMLDivElement>(null);
  const animRef = useRef<number>(0);

  const [isPlaying, setIsPlaying] = useState(true);
  const [speed, setSpeed] = useState(1.0);
  const [stringType, setStringType] = useState<StringType>('closed');
  const [progressPct, setProgressPct] = useState(0);

  const isPlayingRef = useRef(isPlaying);
  const speedRef = useRef(speed);
  const stringTypeRef = useRef<StringType>(stringType);
  const progressRef = useRef(0);
  const resetFlagRef = useRef(0);

  useEffect(() => { isPlayingRef.current = isPlaying; }, [isPlaying]);
  useEffect(() => { speedRef.current = speed; }, [speed]);
  useEffect(() => { stringTypeRef.current = stringType; }, [stringType]);

  const handleReset = useCallback(() => {
    resetFlagRef.current++;
  }, []);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x030712);

    const width = container.clientWidth || 700;
    const height = 480;

    const camera = new THREE.PerspectiveCamera(50, width / height, 0.1, 200);
    camera.position.set(8, 5, 11);
    camera.lookAt(0, 0, 0);

    const renderer = new THREE.WebGLRenderer({ antialias: true });
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    container.appendChild(renderer.domElement);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.08;
    controls.target.set(0, 0, 0);
    controls.minDistance = 5;
    controls.maxDistance = 40;

    const ambient = new THREE.AmbientLight(0x404040, 0.8);
    scene.add(ambient);
    const dirLight = new THREE.DirectionalLight(0xffffff, 0.9);
    dirLight.position.set(8, 12, 6);
    scene.add(dirLight);
    const fillLight = new THREE.PointLight(0x818cf8, 0.6, 40);
    fillLight.position.set(-6, -4, 8);
    scene.add(fillLight);

    // ---- Spacetime block ----
    const blockGeo = new THREE.BoxGeometry(9.5, T_MAX - T_MIN + 0.8, 6);
    const blockEdges = new THREE.EdgesGeometry(blockGeo);
    const blockMat = new THREE.LineBasicMaterial({
      color: 0x374151,
      transparent: true,
      opacity: 0.6,
    });
    const blockLines = new THREE.LineSegments(blockEdges, blockMat);
    scene.add(blockLines);

    const grid = new THREE.GridHelper(9.5, 12, 0x1f2937, 0x111827);
    grid.position.y = T_MIN - 0.4;
    scene.add(grid);

    // Time arrow
    const timeArrow = new THREE.ArrowHelper(
      new THREE.Vector3(0, 1, 0),
      new THREE.Vector3(-5.4, T_MIN - 0.4, -3.4),
      T_MAX - T_MIN + 0.8,
      0x818cf8,
      0.45,
      0.25,
    );
    scene.add(timeArrow);

    // ---- Worldline (particle) ----
    const wlPositions = new Float32Array(WORLDLINE_PTS * 3);
    for (let i = 0; i < WORLDLINE_PTS; i++) {
      const v = particlePos(i / (WORLDLINE_PTS - 1));
      wlPositions[i * 3] = v.x;
      wlPositions[i * 3 + 1] = v.y;
      wlPositions[i * 3 + 2] = v.z;
    }
    const wlGeo = new THREE.BufferGeometry();
    wlGeo.setAttribute('position', new THREE.BufferAttribute(wlPositions, 3));
    wlGeo.setDrawRange(0, 0);
    const wlMat = new THREE.LineBasicMaterial({ color: 0x34d399 });
    const worldline = new THREE.Line(wlGeo, wlMat);
    scene.add(worldline);

    const particleGeo = new THREE.SphereGeometry(0.14, 20, 20);
    const particleMat = new THREE.MeshPhongMaterial({
      color: 0x34d399,
      emissive: 0x34d399,
      emissiveIntensity: 0.7,
    });
    const particle = new THREE.Mesh(particleGeo, particleMat);
    scene.add(particle);

    // ---- Worldsheet (string sweep) ----
    const sheetMat = new THREE.MeshPhongMaterial({
      color: 0x6366f1,
      emissive: 0x4f46e5,
      emissiveIntensity: 0.45,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.85,
      shininess: 60,
    });
    const closedGeo = buildSweepGeometry(true);
    const openGeo = buildSweepGeometry(false);
    closedGeo.setDrawRange(0, 0);
    openGeo.setDrawRange(0, 0);
    const closedSheet = new THREE.Mesh(closedGeo, sheetMat);
    const openSheet = new THREE.Mesh(openGeo, sheetMat);
    scene.add(closedSheet);
    scene.add(openSheet);

    // ---- Current string outline (the string "now") ----
    const outlinePts = 64;
    const outlinePositions = new Float32Array((outlinePts + 1) * 3);
    const outlineGeo = new THREE.BufferGeometry();
    outlineGeo.setAttribute('position', new THREE.BufferAttribute(outlinePositions, 3));
    const outlineMat = new THREE.LineBasicMaterial({ color: 0xc7d2fe });
    const outline = new THREE.Line(outlineGeo, outlineMat);
    scene.add(outline);

    let lastResetFlag = resetFlagRef.current;
    let frameCount = 0;
    const dt = 1 / 60;

    const animate = () => {
      if (resetFlagRef.current !== lastResetFlag) {
        lastResetFlag = resetFlagRef.current;
        progressRef.current = 0;
      }

      if (isPlayingRef.current) {
        progressRef.current += dt * speedRef.current * 0.14;
        if (progressRef.current > 1) progressRef.current = 0;
      }

      const p = progressRef.current;
      const closed = stringTypeRef.current === 'closed';

      // Reveal worldline
      wlGeo.setDrawRange(0, Math.max(2, Math.ceil(p * WORLDLINE_PTS)));
      particle.position.copy(particlePos(p));

      // Reveal worldsheet
      closedSheet.visible = closed;
      openSheet.visible = !closed;
      const revealedSteps = Math.floor(p * TIME_STEPS);
      closedGeo.setDrawRange(0, closed ? revealedSteps * RING_SEGS * 6 : 0);
      openGeo.setDrawRange(0, !closed ? revealedSteps * STRAND_SEGS * 6 : 0);

      // Current string outline
      const nPts = closed ? outlinePts + 1 : outlinePts;
      for (let i = 0; i < outlinePts + 1; i++) {
        const frac = closed
          ? (i % (outlinePts + 1)) / outlinePts
          : Math.min(i, outlinePts - 1) / (outlinePts - 1);
        const v = closed ? closedStringPoint(p, frac) : openStringPoint(p, frac);
        outlinePositions[i * 3] = v.x;
        outlinePositions[i * 3 + 1] = v.y;
        outlinePositions[i * 3 + 2] = v.z;
      }
      outlineGeo.attributes.position.needsUpdate = true;
      outlineGeo.setDrawRange(0, nPts);

      frameCount++;
      if (frameCount % 8 === 0) {
        setProgressPct(Math.round(p * 100));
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
      blockGeo.dispose();
      blockEdges.dispose();
      blockMat.dispose();
      wlGeo.dispose();
      wlMat.dispose();
      particleGeo.dispose();
      particleMat.dispose();
      closedGeo.dispose();
      openGeo.dispose();
      sheetMat.dispose();
      outlineGeo.dispose();
      outlineMat.dispose();
      if (container.contains(renderer.domElement)) {
        container.removeChild(renderer.domElement);
      }
    };
  }, []);

  return (
    <div className="bg-gray-950 rounded-lg border border-gray-800 overflow-hidden">
      <div className="flex items-center justify-between px-4 py-2 border-b border-gray-800">
        <span className="text-sm font-mono text-gray-400">Worldline vs Worldsheet</span>
        <span className="px-3 py-0.5 rounded-full text-xs font-bold bg-indigo-600 text-indigo-100">
          t = {progressPct}%
        </span>
      </div>

      <div
        ref={containerRef}
        className="w-full cursor-grab active:cursor-grabbing"
        style={{ height: 480 }}
      />

      <div className="p-4 border-t border-gray-800 space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-300 mb-1">
              Speed: {speed.toFixed(2)}x
            </label>
            <RangeInput
              min={0.25}
              max={2.5}
              step={0.05}
              value={speed}
              onChange={(e) => setSpeed(Number(e.target.value))}
              className="w-full"
            />
          </div>
          <div className="flex items-end gap-2">
            <ToggleButton
              pressed={stringType === 'closed'}
              onPressedChange={() => setStringType('closed')}
              size="default"
            >
              Closed string (tube)
            </ToggleButton>
            <ToggleButton
              pressed={stringType === 'open'}
              onPressedChange={() => setStringType('open')}
              size="default"
            >
              Open string (ribbon)
            </ToggleButton>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <ToggleButton
            pressed={isPlaying}
            onPressedChange={() => setIsPlaying(!isPlaying)}
            size="default"
          >
            {isPlaying ? 'Pause' : 'Play'}
          </ToggleButton>
          <ActionButton onClick={handleReset} size="default">
            Reset
          </ActionButton>
        </div>

        <p className="text-sm text-gray-500">
          <strong className="text-gray-400">Drag</strong> to orbit,{' '}
          <strong className="text-gray-400">scroll</strong> to zoom. Time runs upward
          (indigo arrow). The green point particle traces a one-dimensional{' '}
          <strong className="text-gray-400">worldline</strong>; the string sweeps out a
          two-dimensional <strong className="text-gray-400">worldsheet</strong> — a tube
          for a closed string, a ribbon for an open string. The bright loop is the string
          &quot;now&quot;.
        </p>
      </div>
    </div>
  );
}
