'use client';

import React, { useRef, useEffect, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { ActionButton, RangeInput, ToggleButton } from '@/components/shared/DemoControls';

// ---------------------------------------------------------------------------
// Winding Modes
// ---------------------------------------------------------------------------
// A closed string wrapping a compact circular dimension w times. Winding is a
// conserved topological number only extended objects can carry: a particle
// can circulate (momentum, n) but can never wrap (winding, w). Mass² gets a
// (n/R)² momentum term plus a (wR)² winding term (string units, alpha' = 1).
// ---------------------------------------------------------------------------

const CYL_HALF_LENGTH = 3.6;
const MAX_W = 5;
const MAX_N = 3;

/** Closed curve of a string with winding w on a cylinder of radius R (axis x). */
function windingCurve(w: number, R: number): THREE.CatmullRomCurve3 {
  const pts: THREE.Vector3[] = [];
  const N = Math.max(64, w * 48);
  const surf = R + 0.06;
  if (w === 0) {
    // Contractible loop lying on the cylinder surface
    for (let i = 0; i < N; i++) {
      const s = (i / N) * Math.PI * 2;
      const theta = 0.55 * Math.sin(s);
      pts.push(new THREE.Vector3(
        1.1 * Math.cos(s),
        surf * Math.cos(theta),
        surf * Math.sin(theta),
      ));
    }
  } else {
    for (let i = 0; i < N; i++) {
      const s = i / N;
      const theta = s * Math.PI * 2 * w;
      // Small axial excursion so the strands are visibly separate
      const x = 0.55 * Math.sin(s * Math.PI * 2) + 0.22 * Math.sin(theta);
      pts.push(new THREE.Vector3(x, surf * Math.cos(theta), surf * Math.sin(theta)));
    }
  }
  return new THREE.CatmullRomCurve3(pts, true);
}

export function WindingModes() {
  const containerRef = useRef<HTMLDivElement>(null);
  const animRef = useRef<number>(0);

  const [w, setW] = useState(1);
  const [n, setN] = useState(0);
  const [R, setR] = useState(1.2);
  const [isPlaying, setIsPlaying] = useState(true);

  const wRef = useRef(w);
  const nRef = useRef(n);
  const RRef = useRef(R);
  const isPlayingRef = useRef(isPlaying);
  const rebuildFlagRef = useRef(0);

  useEffect(() => { wRef.current = w; rebuildFlagRef.current++; }, [w]);
  useEffect(() => { nRef.current = n; }, [n]);
  useEffect(() => { RRef.current = R; rebuildFlagRef.current++; }, [R]);
  useEffect(() => { isPlayingRef.current = isPlaying; }, [isPlaying]);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x030712);

    const width = container.clientWidth || 700;
    const height = 440;

    const camera = new THREE.PerspectiveCamera(50, width / height, 0.1, 200);
    camera.position.set(5.5, 3.5, 6.5);
    camera.lookAt(0, 0, 0);

    const renderer = new THREE.WebGLRenderer({ antialias: true });
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    container.appendChild(renderer.domElement);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.08;
    controls.minDistance = 3;
    controls.maxDistance = 30;

    const ambient = new THREE.AmbientLight(0x404040, 0.9);
    scene.add(ambient);
    const dirLight = new THREE.DirectionalLight(0xffffff, 1.0);
    dirLight.position.set(8, 12, 8);
    scene.add(dirLight);
    const fill = new THREE.PointLight(0x818cf8, 0.6, 50);
    fill.position.set(-6, -4, 6);
    scene.add(fill);

    // ---- Compact-dimension cylinder (unit radius, scaled by R) ----
    const cylGeo = new THREE.CylinderGeometry(1, 1, CYL_HALF_LENGTH * 2, 48, 40, true);
    cylGeo.rotateZ(Math.PI / 2);
    const cylMat = new THREE.MeshPhongMaterial({
      color: 0x4b5563,
      transparent: true,
      opacity: 0.28,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    const cylinder = new THREE.Mesh(cylGeo, cylMat);
    scene.add(cylinder);

    const cylWireMat = new THREE.MeshBasicMaterial({
      color: 0x6b7280,
      wireframe: true,
      transparent: true,
      opacity: 0.12,
    });
    const cylWire = new THREE.Mesh(cylGeo, cylWireMat);
    scene.add(cylWire);

    // ---- Winding string (rebuilt when w or R change) ----
    const stringGroup = new THREE.Group();
    scene.add(stringGroup);
    const stringMat = new THREE.MeshPhongMaterial({
      color: 0x818cf8,
      emissive: 0x6366f1,
      emissiveIntensity: 0.65,
      shininess: 80,
    });
    let tubeGeo: THREE.TubeGeometry | null = null;
    let tubeMesh: THREE.Mesh | null = null;

    const rebuildString = () => {
      if (tubeMesh) {
        stringGroup.remove(tubeMesh);
        tubeGeo?.dispose();
      }
      const curve = windingCurve(wRef.current, RRef.current);
      tubeGeo = new THREE.TubeGeometry(curve, 320, 0.05, 10, true);
      tubeMesh = new THREE.Mesh(tubeGeo, stringMat);
      stringGroup.add(tubeMesh);
    };

    let lastRebuild = -1;

    const animate = () => {
      if (rebuildFlagRef.current !== lastRebuild) {
        lastRebuild = rebuildFlagRef.current;
        cylinder.scale.set(1, RRef.current, RRef.current);
        cylWire.scale.set(1, RRef.current, RRef.current);
        rebuildString();
      }

      if (isPlayingRef.current) {
        // Momentum n → the string circulates around the compact circle
        stringGroup.rotation.x += 0.003 + (nRef.current / RRef.current) * 0.012;
        // Gentle breathing so it feels alive
        const breathe = 1 + 0.02 * Math.sin(Date.now() * 0.002);
        stringGroup.scale.set(1, breathe, breathe);
      }

      controls.update();
      renderer.render(scene, camera);
      animRef.current = requestAnimationFrame(animate);
    };
    animRef.current = requestAnimationFrame(animate);

    const handleResize = () => {
      if (!container) return;
      const wpx = container.clientWidth;
      camera.aspect = wpx / height;
      camera.updateProjectionMatrix();
      renderer.setSize(wpx, height);
    };
    window.addEventListener('resize', handleResize);

    return () => {
      cancelAnimationFrame(animRef.current);
      window.removeEventListener('resize', handleResize);
      renderer.dispose();
      cylGeo.dispose();
      cylMat.dispose();
      cylWireMat.dispose();
      tubeGeo?.dispose();
      stringMat.dispose();
      if (container.contains(renderer.domElement)) {
        container.removeChild(renderer.domElement);
      }
    };
  }, []);

  // Mass² = (n/R)² + (wR)² in string units (alpha' = 1, oscillators ignored)
  const momentumTerm = Math.pow(n / R, 2);
  const windingTerm = Math.pow(w * R, 2);
  const mass = Math.sqrt(momentumTerm + windingTerm);
  const total = momentumTerm + windingTerm;
  const momPct = total > 0 ? (momentumTerm / total) * 100 : 0;
  const windPct = total > 0 ? (windingTerm / total) * 100 : 0;

  const stepper = (
    label: string,
    value: number,
    setValue: (v: number) => void,
    max: number,
  ) => (
    <div>
      <label className="block text-sm font-medium text-gray-300 mb-1">{label}</label>
      <div className="flex items-center gap-2">
        <ActionButton onClick={() => setValue(Math.max(0, value - 1))} size="default">
          &minus;
        </ActionButton>
        <span className="w-8 text-center font-mono text-gray-100">{value}</span>
        <ActionButton onClick={() => setValue(Math.min(max, value + 1))} size="default">
          +
        </ActionButton>
      </div>
    </div>
  );

  return (
    <div className="bg-gray-950 rounded-lg border border-gray-800 overflow-hidden">
      <div className="flex items-center justify-between px-4 py-2 border-b border-gray-800">
        <span className="text-sm font-mono text-gray-400">Winding Strings</span>
        <span className="px-3 py-0.5 rounded-full text-xs font-bold bg-indigo-600 text-indigo-100">
          w = {w}, n = {n}
        </span>
      </div>

      <div
        ref={containerRef}
        className="w-full cursor-grab active:cursor-grabbing"
        style={{ height: 440 }}
      />

      <div className="p-4 border-t border-gray-800 space-y-4">
        {/* Mass readout */}
        <div className="grid grid-cols-3 gap-2 text-xs font-mono bg-gray-900/60 rounded p-2">
          <div>
            <span className="text-gray-500 block">momentum (n/R)&sup2;</span>
            <span className="text-indigo-300">{momentumTerm.toFixed(2)}</span>
          </div>
          <div>
            <span className="text-gray-500 block">winding (wR)&sup2;</span>
            <span className="text-purple-300">{windingTerm.toFixed(2)}</span>
          </div>
          <div>
            <span className="text-gray-500 block">mass m</span>
            <span className="text-white">{mass.toFixed(2)}</span>
          </div>
        </div>
        <div className="h-2 bg-gray-800 rounded overflow-hidden flex">
          <div className="h-full bg-indigo-500 transition-all duration-150" style={{ width: `${momPct}%` }} />
          <div className="h-full bg-purple-500 transition-all duration-150" style={{ width: `${windPct}%` }} />
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {stepper('Winding number w', w, setW, MAX_W)}
          {stepper('Momentum number n', n, setN, MAX_N)}
          <div>
            <label className="block text-sm font-medium text-gray-300 mb-1">
              Circle radius R: {R.toFixed(2)}
            </label>
            <RangeInput
              min={0.6}
              max={2.0}
              step={0.02}
              value={R}
              onChange={(e) => setR(Number(e.target.value))}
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
            {isPlaying ? 'Pause' : 'Play'}
          </ToggleButton>
        </div>

        <p className="text-sm text-gray-500">
          Only a loop of string can <strong className="text-gray-400">wrap</strong> the
          compact circle — a point particle has nothing to wrap with. Wrapping w times
          costs energy proportional to the stretched length, adding (wR)&sup2; to the
          mass&sup2;, while circulating momentum adds (n/R)&sup2;. Note the opposite
          behavior: momentum modes get heavy as R shrinks, winding modes get heavy as
          R grows — the seed of T-duality.
        </p>
      </div>
    </div>
  );
}
