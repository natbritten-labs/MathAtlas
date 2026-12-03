'use client';

import React, { useRef, useEffect, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { RangeInput, ToggleButton } from '@/components/shared/DemoControls';

// ---------------------------------------------------------------------------
// Vibrating String 3D
// ---------------------------------------------------------------------------
// A glowing relativistic string in 3D. Open strings stretch between two free
// endpoints; closed strings form loops. Choose a harmonic mode n, dial the
// amplitude, or superpose the first n modes. The tube geometry is rebuilt
// every frame from the standing-wave solution.
// ---------------------------------------------------------------------------

type StringKind = 'open' | 'closed';

const STRING_SPAN = 10; // open string length in scene units
const LOOP_RADIUS = 4; // closed string base radius
const TUBE_SEGMENTS = 140;

export function VibratingString3D() {
  const containerRef = useRef<HTMLDivElement>(null);
  const animRef = useRef<number>(0);

  const [kind, setKind] = useState<StringKind>('open');
  const [mode, setMode] = useState(1);
  const [amplitude, setAmplitude] = useState(1.0);
  const [superpose, setSuperpose] = useState(false);
  const [isPlaying, setIsPlaying] = useState(true);
  const [speed, setSpeed] = useState(1.0);

  const kindRef = useRef<StringKind>(kind);
  const modeRef = useRef(mode);
  const amplitudeRef = useRef(amplitude);
  const superposeRef = useRef(superpose);
  const isPlayingRef = useRef(isPlaying);
  const speedRef = useRef(speed);

  useEffect(() => { kindRef.current = kind; }, [kind]);
  useEffect(() => { modeRef.current = mode; }, [mode]);
  useEffect(() => { amplitudeRef.current = amplitude; }, [amplitude]);
  useEffect(() => { superposeRef.current = superpose; }, [superpose]);
  useEffect(() => { isPlayingRef.current = isPlaying; }, [isPlaying]);
  useEffect(() => { speedRef.current = speed; }, [speed]);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x030712);

    const width = container.clientWidth || 700;
    const height = 500;

    const camera = new THREE.PerspectiveCamera(55, width / height, 0.1, 200);
    camera.position.set(9, 6, 12);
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

    const ambient = new THREE.AmbientLight(0x404040, 0.6);
    scene.add(ambient);
    const dirLight = new THREE.DirectionalLight(0xffffff, 0.8);
    dirLight.position.set(8, 14, 8);
    scene.add(dirLight);

    // Faint reference grid
    const grid = new THREE.GridHelper(24, 24, 0x1e1b4b, 0x111133);
    grid.position.y = -4.5;
    scene.add(grid);

    // ---- String tube (rebuilt each frame) ----
    const coreMat = new THREE.MeshPhongMaterial({
      color: 0x818cf8,
      emissive: 0x6366f1,
      emissiveIntensity: 0.9,
      shininess: 60,
    });
    const glowMat = new THREE.MeshBasicMaterial({
      color: 0x6366f1,
      transparent: true,
      opacity: 0.16,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });

    let coreMesh: THREE.Mesh | null = null;
    let glowMesh: THREE.Mesh | null = null;

    // Endpoint markers for open strings
    const endGeo = new THREE.SphereGeometry(0.28, 20, 20);
    const endMat = new THREE.MeshPhongMaterial({
      color: 0xe0e7ff,
      emissive: 0xa5b4fc,
      emissiveIntensity: 0.9,
    });
    const end1 = new THREE.Mesh(endGeo, endMat);
    const end2 = new THREE.Mesh(endGeo, endMat);
    scene.add(end1, end2);

    // Node markers (small dots where the string never moves)
    const nodeGeo = new THREE.SphereGeometry(0.12, 12, 12);
    const nodeMat = new THREE.MeshBasicMaterial({ color: 0x4b5563 });
    const nodeMeshes: THREE.Mesh[] = [];
    for (let i = 0; i < 9; i++) {
      const nm = new THREE.Mesh(nodeGeo, nodeMat);
      nm.visible = false;
      scene.add(nm);
      nodeMeshes.push(nm);
    }

    const points: THREE.Vector3[] = [];
    for (let i = 0; i <= TUBE_SEGMENTS; i++) points.push(new THREE.Vector3());

    // Displacement of the string at parameter u (0..1) and time t
    function computePoint(u: number, t: number, out: THREE.Vector3) {
      const k = kindRef.current;
      const n = modeRef.current;
      const A = amplitudeRef.current;
      const sup = superposeRef.current;

      let dy = 0;
      let dz = 0;
      if (sup) {
        // Superpose modes 1..n with 1/m amplitudes
        for (let m = 1; m <= n; m++) {
          const a = A / m;
          const w = m * 1.6;
          if (k === 'open') {
            dy += a * Math.cos(m * Math.PI * u) * Math.cos(w * t);
            dz += 0.5 * a * Math.cos(m * Math.PI * u) * Math.sin(w * t + m);
          } else {
            dy += a * Math.cos(m * 2 * Math.PI * u) * Math.cos(w * t);
            dz += 0.5 * a * Math.sin(m * 2 * Math.PI * u) * Math.sin(w * t + m);
          }
        }
      } else {
        const w = n * 1.6;
        if (k === 'open') {
          dy = A * Math.cos(n * Math.PI * u) * Math.cos(w * t);
          dz = 0.5 * A * Math.cos(n * Math.PI * u) * Math.sin(w * t);
        } else {
          dy = A * Math.cos(n * 2 * Math.PI * u) * Math.cos(w * t);
          dz = 0.5 * A * Math.sin(n * 2 * Math.PI * u) * Math.sin(w * t);
        }
      }

      if (k === 'open') {
        out.set(-STRING_SPAN / 2 + u * STRING_SPAN, dy, dz);
      } else {
        // Radial + vertical perturbation of a horizontal loop
        const th = u * Math.PI * 2;
        const r = LOOP_RADIUS + dz;
        out.set(r * Math.cos(th), dy, r * Math.sin(th));
      }
    }

    let simTime = 0;
    const dt = 1 / 60;

    const animate = () => {
      if (isPlayingRef.current) {
        simTime += dt * speedRef.current;
      }

      const k = kindRef.current;

      // Update curve points
      for (let i = 0; i <= TUBE_SEGMENTS; i++) {
        computePoint(i / TUBE_SEGMENTS, simTime, points[i]);
      }

      // Rebuild tube geometry
      const curve = new THREE.CatmullRomCurve3(
        k === 'closed' ? points.slice(0, TUBE_SEGMENTS) : points,
        k === 'closed',
      );
      const newCore = new THREE.TubeGeometry(curve, TUBE_SEGMENTS, 0.09, 10, k === 'closed');
      const newGlow = new THREE.TubeGeometry(curve, TUBE_SEGMENTS, 0.28, 10, k === 'closed');

      if (coreMesh) {
        coreMesh.geometry.dispose();
        coreMesh.geometry = newCore;
      } else {
        coreMesh = new THREE.Mesh(newCore, coreMat);
        scene.add(coreMesh);
      }
      if (glowMesh) {
        glowMesh.geometry.dispose();
        glowMesh.geometry = newGlow;
      } else {
        glowMesh = new THREE.Mesh(newGlow, glowMat);
        scene.add(glowMesh);
      }

      // Endpoints (open only)
      const showEnds = k === 'open';
      end1.visible = showEnds;
      end2.visible = showEnds;
      if (showEnds) {
        end1.position.copy(points[0]);
        end2.position.copy(points[TUBE_SEGMENTS]);
      }

      // Node markers: single-mode open string (free ends) has nodes at u = (m - 1/2)/n
      const n = modeRef.current;
      const showNodes = k === 'open' && !superposeRef.current;
      nodeMeshes.forEach((nm, i) => {
        const m = i + 1;
        if (showNodes && m <= n) {
          nm.visible = true;
          nm.position.set(-STRING_SPAN / 2 + ((m - 0.5) / n) * STRING_SPAN, 0, 0);
        } else {
          nm.visible = false;
        }
      });

      controls.update();
      renderer.render(scene, camera);
      animRef.current = requestAnimationFrame(animate);
    };

    animRef.current = requestAnimationFrame(animate);

    const handleResize = () => {
      if (!container) return;
      const w = container.clientWidth;
      const h = 500;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    window.addEventListener('resize', handleResize);

    return () => {
      cancelAnimationFrame(animRef.current);
      window.removeEventListener('resize', handleResize);
      if (coreMesh) coreMesh.geometry.dispose();
      if (glowMesh) glowMesh.geometry.dispose();
      coreMat.dispose();
      glowMat.dispose();
      endGeo.dispose();
      endMat.dispose();
      nodeGeo.dispose();
      nodeMat.dispose();
      grid.geometry.dispose();
      (grid.material as THREE.Material).dispose();
      renderer.dispose();
      if (container.contains(renderer.domElement)) {
        container.removeChild(renderer.domElement);
      }
    };
  }, []);

  return (
    <div className="bg-gray-950 rounded-lg border border-gray-800 overflow-hidden">
      <div className="flex items-center justify-between px-4 py-2 border-b border-gray-800">
        <span className="text-sm font-mono text-gray-400">Standing Waves on a Relativistic String</span>
        <span className="px-3 py-0.5 rounded-full text-xs font-bold bg-indigo-600 text-indigo-100">
          {kind === 'open' ? 'Open string' : 'Closed string'} · n = {mode}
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
            Frequency: {superpose ? `modes 1–${mode}` : `${mode} × fundamental`}
          </span>
          <span className="text-gray-400">
            Mass² level: {superpose ? 'mixed' : `N = ${mode}`}
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-300 mb-1">
              Harmonic mode n: {mode}
            </label>
            <RangeInput
              min={1}
              max={8}
              step={1}
              value={mode}
              onChange={(e) => setMode(Number(e.target.value))}
              className="w-full"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-300 mb-1">
              Amplitude: {amplitude.toFixed(1)}
            </label>
            <RangeInput
              min={0.2}
              max={2.0}
              step={0.1}
              value={amplitude}
              onChange={(e) => setAmplitude(Number(e.target.value))}
              className="w-full"
            />
          </div>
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
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="flex rounded-md overflow-hidden border border-gray-700">
            <ToggleButton
              pressed={kind === 'open'}
              onPressedChange={() => setKind('open')}
              size="default"
            >
              Open
            </ToggleButton>
            <ToggleButton
              pressed={kind === 'closed'}
              onPressedChange={() => setKind('closed')}
              size="default"
            >
              Closed
            </ToggleButton>
          </div>

          <ToggleButton
            pressed={isPlaying}
            onPressedChange={() => setIsPlaying(!isPlaying)}
            size="default"
          >
            {isPlaying ? 'Pause' : 'Play'}
          </ToggleButton>

          <label className="flex items-center gap-2 text-sm text-gray-300 cursor-pointer">
            <input
              type="checkbox"
              checked={superpose}
              onChange={(e) => setSuperpose(e.target.checked)}
              className="rounded accent-primary"
            />
            Superpose modes 1–n
          </label>
        </div>

        <p className="text-sm text-gray-500">
          <strong className="text-gray-400">Drag</strong> to orbit,{' '}
          <strong className="text-gray-400">scroll</strong> to zoom.
          An open string vibrates like a guitar string with free ends (the bright
          endpoint spheres slide freely — no momentum leaks off). A closed string
          carries waves running around a loop. Gray dots mark the nodes — points
          that never move. Higher modes pack in more wavelengths and cost more
          energy, which in a relativistic string means more <em>mass</em>.
        </p>
      </div>
    </div>
  );
}
