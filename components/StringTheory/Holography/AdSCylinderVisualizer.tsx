'use client';

import React, { useRef, useEffect, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { ActionButton, RangeInput, ToggleButton } from '@/components/shared/DemoControls';

// ---------------------------------------------------------------------------
// AdS Cylinder Visualizer
// ---------------------------------------------------------------------------
// Global anti-de Sitter space drawn as a "soup can": the boundary cylinder
// hosts a glowing gauge-theory lattice, while the bulk contains geodesics
// that bow toward the boundary. An object released near the boundary falls
// toward the center (deep IR) while its boundary image — the dual gauge
// theory description — spreads and thermalizes. Schematic, not a simulation
// of the actual field equations.
// ---------------------------------------------------------------------------

type ViewMode = 'both' | 'bulk' | 'boundary';

const CYL_RADIUS = 6;
const CYL_HALF_HEIGHT = 7;

export function AdSCylinderVisualizer() {
  const containerRef = useRef<HTMLDivElement>(null);
  const animRef = useRef<number>(0);

  const [isPlaying, setIsPlaying] = useState(true);
  const [speed, setSpeed] = useState(1.0);
  const [viewMode, setViewMode] = useState<ViewMode>('both');
  const [depthReadout, setDepthReadout] = useState(0);
  const [spreadReadout, setSpreadReadout] = useState(0);

  const isPlayingRef = useRef(isPlaying);
  const speedRef = useRef(speed);
  const viewModeRef = useRef<ViewMode>(viewMode);
  const simTimeRef = useRef(0);
  const resetFlagRef = useRef(0);

  useEffect(() => { isPlayingRef.current = isPlaying; }, [isPlaying]);
  useEffect(() => { speedRef.current = speed; }, [speed]);
  useEffect(() => { viewModeRef.current = viewMode; }, [viewMode]);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    // ---- Scene setup ----
    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x0a0a1a);

    const width = container.clientWidth || 700;
    const height = 500;

    const camera = new THREE.PerspectiveCamera(50, width / height, 0.1, 200);
    camera.position.set(14, 9, 16);
    camera.lookAt(0, 0, 0);

    const renderer = new THREE.WebGLRenderer({ antialias: true });
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    container.appendChild(renderer.domElement);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.08;
    controls.target.set(0, 0, 0);
    controls.minDistance = 6;
    controls.maxDistance = 60;

    // ---- Lighting ----
    scene.add(new THREE.AmbientLight(0x404060, 0.8));
    const dirLight = new THREE.DirectionalLight(0xaaaaff, 0.5);
    dirLight.position.set(10, 15, 10);
    scene.add(dirLight);

    // ---- Boundary cylinder shell ----
    const shellGeo = new THREE.CylinderGeometry(
      CYL_RADIUS, CYL_RADIUS, CYL_HALF_HEIGHT * 2, 64, 1, true
    );
    const shellMat = new THREE.MeshBasicMaterial({
      color: 0x4338ca,
      transparent: true,
      opacity: 0.06,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    const shellMesh = new THREE.Mesh(shellGeo, shellMat);
    scene.add(shellMesh);

    // Top and bottom rims
    const rimGroup = new THREE.Group();
    const rimMat = new THREE.LineBasicMaterial({
      color: 0x6366f1, transparent: true, opacity: 0.5,
    });
    for (const y of [-CYL_HALF_HEIGHT, CYL_HALF_HEIGHT]) {
      const pts: THREE.Vector3[] = [];
      for (let i = 0; i <= 96; i++) {
        const a = (i / 96) * Math.PI * 2;
        pts.push(new THREE.Vector3(CYL_RADIUS * Math.cos(a), y, CYL_RADIUS * Math.sin(a)));
      }
      const g = new THREE.BufferGeometry().setFromPoints(pts);
      rimGroup.add(new THREE.Line(g, rimMat));
    }
    scene.add(rimGroup);

    // ---- Boundary lattice (the gauge theory) ----
    const N_THETA = 56;
    const N_Y = 30;
    const latticeCount = N_THETA * N_Y;
    const latticePositions = new Float32Array(latticeCount * 3);
    const latticeColors = new Float32Array(latticeCount * 3);
    const latticeTheta = new Float32Array(latticeCount);
    const latticeY = new Float32Array(latticeCount);
    const latticeHash = new Float32Array(latticeCount);

    let li = 0;
    for (let iy = 0; iy < N_Y; iy++) {
      const y = -CYL_HALF_HEIGHT + (iy / (N_Y - 1)) * CYL_HALF_HEIGHT * 2;
      for (let it = 0; it < N_THETA; it++) {
        const theta = (it / N_THETA) * Math.PI * 2;
        latticePositions[li * 3] = CYL_RADIUS * Math.cos(theta);
        latticePositions[li * 3 + 1] = y;
        latticePositions[li * 3 + 2] = CYL_RADIUS * Math.sin(theta);
        latticeTheta[li] = theta;
        latticeY[li] = y;
        latticeHash[li] = Math.sin(it * 12.9898 + iy * 78.233) * 43758.5453 % (Math.PI * 2);
        li++;
      }
    }

    const latticeGeo = new THREE.BufferGeometry();
    latticeGeo.setAttribute('position', new THREE.BufferAttribute(latticePositions, 3));
    latticeGeo.setAttribute('color', new THREE.BufferAttribute(latticeColors, 3));
    const latticeMat = new THREE.PointsMaterial({
      size: 0.16,
      vertexColors: true,
      transparent: true,
      opacity: 0.95,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const latticePoints = new THREE.Points(latticeGeo, latticeMat);
    scene.add(latticePoints);

    // ---- Bulk geodesics: arcs anchored on the boundary, bowing inward ----
    // On a constant-time disk slice, the geodesic between two boundary points
    // is a circular arc meeting the boundary at right angles.
    const geodesicGroup = new THREE.Group();
    const geodesicMat = new THREE.LineBasicMaterial({
      color: 0x818cf8, transparent: true, opacity: 0.55,
    });

    const makeGeodesic = (theta1: number, theta2: number, y: number) => {
      let d = theta2 - theta1;
      while (d > Math.PI) d -= 2 * Math.PI;
      while (d < -Math.PI) d += 2 * Math.PI;
      const half = Math.abs(d) / 2;
      const pts: THREE.Vector3[] = [];
      const samples = 48;
      if (half > Math.PI / 2 - 0.02) {
        // Nearly a diameter: straight chord
        for (let i = 0; i <= samples; i++) {
          const t = i / samples;
          const x = (1 - t) * Math.cos(theta1) + t * Math.cos(theta2);
          const z = (1 - t) * Math.sin(theta1) + t * Math.sin(theta2);
          pts.push(new THREE.Vector3(x * CYL_RADIUS, y, z * CYL_RADIUS));
        }
      } else {
        const mid = theta1 + d / 2;
        const cDist = 1 / Math.cos(half);
        const cr = Math.tan(half);
        const cx = cDist * Math.cos(mid);
        const cz = cDist * Math.sin(mid);
        const a1 = Math.atan2(Math.sin(theta1) - cz, Math.cos(theta1) - cx);
        const a2raw = Math.atan2(Math.sin(theta2) - cz, Math.cos(theta2) - cx);
        let da = a2raw - a1;
        while (da > Math.PI) da -= 2 * Math.PI;
        while (da < -Math.PI) da += 2 * Math.PI;
        for (let i = 0; i <= samples; i++) {
          const a = a1 + da * (i / samples);
          pts.push(new THREE.Vector3(
            (cx + cr * Math.cos(a)) * CYL_RADIUS, y, (cz + cr * Math.sin(a)) * CYL_RADIUS
          ));
        }
      }
      const g = new THREE.BufferGeometry().setFromPoints(pts);
      geodesicGroup.add(new THREE.Line(g, geodesicMat));
    };

    const geodesicSpecs: Array<[number, number, number]> = [
      [0.3, 1.4, -4.5],
      [2.0, 4.4, -2.0],
      [5.2, 6.0, 0.5],
      [1.1, 3.4, 3.0],
      [3.9, 5.9, 5.2],
      [0.1, 2.9, -6.0],
    ];
    for (const [t1, t2, y] of geodesicSpecs) makeGeodesic(t1, t2, y);
    scene.add(geodesicGroup);

    // ---- Radial "energy scale" rings on the mid-plane ----
    const ringsGroup = new THREE.Group();
    const ringMat = new THREE.LineBasicMaterial({
      color: 0x4f46e5, transparent: true, opacity: 0.25,
    });
    for (const frac of [0.25, 0.5, 0.75]) {
      const pts: THREE.Vector3[] = [];
      for (let i = 0; i <= 64; i++) {
        const a = (i / 64) * Math.PI * 2;
        pts.push(new THREE.Vector3(
          CYL_RADIUS * frac * Math.cos(a), 0, CYL_RADIUS * frac * Math.sin(a)
        ));
      }
      const g = new THREE.BufferGeometry().setFromPoints(pts);
      ringsGroup.add(new THREE.Line(g, ringMat));
    }
    scene.add(ringsGroup);

    // ---- Falling object (bulk excitation) ----
    const objTheta = 0.9;
    const objY = 1.5;
    const objGeo = new THREE.SphereGeometry(0.32, 24, 24);
    const objMat = new THREE.MeshPhongMaterial({
      color: 0xa5b4fc,
      emissive: 0x818cf8,
      emissiveIntensity: 1.0,
    });
    const objMesh = new THREE.Mesh(objGeo, objMat);
    scene.add(objMesh);

    // Faint radial trail for the falling object
    const trailPts = [
      new THREE.Vector3(CYL_RADIUS * 0.93 * Math.cos(objTheta), objY, CYL_RADIUS * 0.93 * Math.sin(objTheta)),
      new THREE.Vector3(CYL_RADIUS * 0.05 * Math.cos(objTheta), objY, CYL_RADIUS * 0.05 * Math.sin(objTheta)),
    ];
    const trailGeo = new THREE.BufferGeometry().setFromPoints(trailPts);
    const trailMat = new THREE.LineDashedMaterial({
      color: 0xa5b4fc, transparent: true, opacity: 0.4, dashSize: 0.3, gapSize: 0.2,
    });
    const trailLine = new THREE.Line(trailGeo, trailMat);
    trailLine.computeLineDistances();
    scene.add(trailLine);

    // ---- Animation loop ----
    const dt = 1 / 60;
    let readoutCounter = 0;

    const animate = () => {
      if (isPlayingRef.current) {
        simTimeRef.current += dt * speedRef.current;
      }
      const t = simTimeRef.current;

      // Fall progress: approaches the deep interior asymptotically
      const p = 1 - Math.exp(-0.15 * t);
      const rObj = CYL_RADIUS * (0.93 - 0.88 * p);
      objMesh.position.set(rObj * Math.cos(objTheta), objY, rObj * Math.sin(objTheta));

      // Boundary shadow: angular spread grows as the object falls deeper
      const sigmaTheta = 0.15 + 2.6 * p;
      const sigmaY = 0.9 + 5.0 * p;
      const thermalMix = p;

      const mode = viewModeRef.current;
      const baseScale = mode === 'bulk' ? 0.25 : 1.0;

      for (let i = 0; i < latticeCount; i++) {
        // Gauge-theory "activity" shimmer
        const shimmer = 0.32 + 0.16 * Math.sin(t * 1.4 + latticeHash[i]);
        let r = 0.30 * shimmer;
        let g = 0.34 * shimmer;
        let b = 0.95 * shimmer;

        // Shadow of the infalling object
        let dTheta = latticeTheta[i] - objTheta;
        while (dTheta > Math.PI) dTheta -= 2 * Math.PI;
        while (dTheta < -Math.PI) dTheta += 2 * Math.PI;
        const dy = latticeY[i] - objY;
        const w = Math.exp(
          -(dTheta * dTheta) / (2 * sigmaTheta * sigmaTheta)
          - (dy * dy) / (2 * sigmaY * sigmaY)
        );
        const intensity = w * (1.5 - 0.7 * p);
        // Sharp cyan-white early, spread-out thermal amber late
        r += intensity * (0.6 + 0.4 * thermalMix);
        g += intensity * (0.85 - 0.45 * thermalMix);
        b += intensity * (1.0 - 0.8 * thermalMix);

        latticeColors[i * 3] = Math.min(r, 1) * baseScale;
        latticeColors[i * 3 + 1] = Math.min(g, 1) * baseScale;
        latticeColors[i * 3 + 2] = Math.min(b, 1) * baseScale;
      }
      latticeGeo.attributes.color.needsUpdate = true;

      // View-mode visibility
      const showBulk = mode !== 'boundary';
      geodesicGroup.visible = showBulk;
      ringsGroup.visible = showBulk;
      objMesh.visible = showBulk;
      trailLine.visible = showBulk;

      // Throttled readouts
      readoutCounter++;
      if (readoutCounter % 12 === 0) {
        setDepthReadout(1 - rObj / CYL_RADIUS);
        setSpreadReadout((sigmaTheta * 180) / Math.PI);
      }

      controls.update();
      renderer.render(scene, camera);
      animRef.current = requestAnimationFrame(animate);
    };

    animRef.current = requestAnimationFrame(animate);

    // ---- Resize handler ----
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
      shellGeo.dispose();
      shellMat.dispose();
      rimMat.dispose();
      rimGroup.children.forEach((c) => {
        if (c instanceof THREE.Line) c.geometry.dispose();
      });
      latticeGeo.dispose();
      latticeMat.dispose();
      geodesicMat.dispose();
      geodesicGroup.children.forEach((c) => {
        if (c instanceof THREE.Line) c.geometry.dispose();
      });
      ringMat.dispose();
      ringsGroup.children.forEach((c) => {
        if (c instanceof THREE.Line) c.geometry.dispose();
      });
      objGeo.dispose();
      objMat.dispose();
      trailGeo.dispose();
      trailMat.dispose();
      if (container.contains(renderer.domElement)) {
        container.removeChild(renderer.domElement);
      }
    };
  }, []);

  const handleReset = () => {
    simTimeRef.current = 0;
    resetFlagRef.current++;
  };

  const modeButton = (mode: ViewMode, label: string) => (
    <ToggleButton
      pressed={viewMode === mode}
      onPressedChange={() => setViewMode(mode)}
      size="default"
    >
      {label}
    </ToggleButton>
  );

  return (
    <div className="bg-gray-950 rounded-lg border border-gray-800 overflow-hidden">
      <div className="flex items-center justify-between px-4 py-2 border-b border-gray-800">
        <span className="text-sm font-mono text-gray-400">
          Anti-de Sitter Space: Bulk Gravity, Boundary Gauge Theory
        </span>
        <span className="px-3 py-0.5 rounded-full text-xs font-bold bg-indigo-600 text-indigo-100">
          Schematic
        </span>
      </div>

      <div
        ref={containerRef}
        className="w-full cursor-grab active:cursor-grabbing"
        style={{ height: 500 }}
      />

      <div className="p-4 border-t border-gray-800 space-y-4">
        <div className="flex flex-wrap gap-4 text-sm font-mono">
          <span className="text-indigo-400">
            Bulk depth: {(depthReadout * 100).toFixed(0)}%
          </span>
          <span className="text-gray-400">
            Boundary spread: {spreadReadout.toFixed(0)}&deg;
          </span>
          <span className="text-gray-400">
            View: {viewMode}
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-300 mb-1">
              Speed: {speed.toFixed(1)}x
            </label>
            <RangeInput
              min={0.2}
              max={3.0}
              step={0.1}
              value={speed}
              onChange={(e) => setSpeed(Number(e.target.value))}
              className="w-full"
            />
          </div>
          <div className="flex items-end gap-2">
            {modeButton('both', 'Bulk + Boundary')}
            {modeButton('bulk', 'Bulk view')}
            {modeButton('boundary', 'Boundary view')}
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
          <strong className="text-gray-400">scroll</strong> to zoom.
          The glowing lattice on the cylinder is the gauge theory living on the boundary of
          anti-de Sitter space. Indigo arcs are bulk geodesics that hug the boundary. As the
          bright object falls toward the center (the low-energy interior), its boundary image
          spreads out and reddens — the gauge-theory picture of the same event is
          thermalization. Switch to <strong className="text-gray-400">Boundary view</strong> to
          see only what the gauge theory sees: no gravity, no falling — just spreading.
        </p>
      </div>
    </div>
  );
}
