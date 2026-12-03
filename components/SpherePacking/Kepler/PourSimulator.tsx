'use client';

import React, { useRef, useEffect, useState, useCallback } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { PourSimulation, makeSeededRandom } from '@/lib/sphere-packing/pour';
import {
  KEPLER_DENSITY,
  RANDOM_CLOSE_PACKING_DENSITY,
  RANDOM_LOOSE_PACKING_DENSITY,
} from '@/lib/sphere-packing/constants';
import { ActionButton, ToggleButton } from '@/components/shared/DemoControls';

/**
 * Pour spheres into a box and measure what you get.
 *
 * Gravity and friction alone reach roughly 60-64% — random close packing.
 * Shaking lets spheres find lower positions and the density climbs toward the
 * crystalline 74% that Kepler conjectured. Watching disorder lose to order is
 * the whole argument of the lesson, made in about twenty seconds.
 */

const MAX_SPHERES = 900;
const BOX_HALF = 5;
const RADIUS = 0.5;

export function PourSimulator() {
  const containerRef = useRef<HTMLDivElement>(null);
  const animRef = useRef<number>(0);
  const simRef = useRef<PourSimulation | null>(null);

  const [pouring, setPouring] = useState(false);
  const [shaking, setShaking] = useState(false);
  const [count, setCount] = useState(0);
  const [density, setDensity] = useState<number | null>(null);
  const [contacts, setContacts] = useState(0);
  const [history, setHistory] = useState<number[]>([]);

  const pouringRef = useRef(pouring);
  const shakingRef = useRef(shaking);
  useEffect(() => { pouringRef.current = pouring; }, [pouring]);
  useEffect(() => { shakingRef.current = shaking; }, [shaking]);

  const resetRef = useRef<(() => void) | null>(null);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const sim = new PourSimulation(MAX_SPHERES, { halfWidth: BOX_HALF, radius: RADIUS });
    simRef.current = sim;
    let random = makeSeededRandom(12345);

    // ---- Scene ----
    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x080814);

    const width = container.clientWidth || 700;
    const height = 500;

    const camera = new THREE.PerspectiveCamera(45, width / height, 0.1, 200);
    camera.position.set(11, 9, 13);
    camera.lookAt(0, 4, 0);

    const renderer = new THREE.WebGLRenderer({ antialias: true });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.setSize(width, height);
    container.appendChild(renderer.domElement);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.08;
    controls.target.set(0, 3.5, 0);
    controls.minDistance = 8;
    controls.maxDistance = 40;

    scene.add(new THREE.AmbientLight(0xffffff, 0.45));
    const key = new THREE.DirectionalLight(0xffffff, 1.4);
    key.position.set(8, 14, 6);
    scene.add(key);
    const rim = new THREE.DirectionalLight(0x8b7cf6, 0.7);
    rim.position.set(-8, 4, -8);
    scene.add(rim);

    // ---- Container walls ----
    const wallGeo = new THREE.BoxGeometry(BOX_HALF * 2, 14, BOX_HALF * 2);
    const wallMat = new THREE.MeshBasicMaterial({
      color: 0x6d5ce0,
      wireframe: true,
      transparent: true,
      opacity: 0.22,
    });
    const walls = new THREE.Mesh(wallGeo, wallMat);
    walls.position.y = 7;
    scene.add(walls);

    const floorGeo = new THREE.PlaneGeometry(BOX_HALF * 2, BOX_HALF * 2);
    const floorMat = new THREE.MeshStandardMaterial({
      color: 0x151529,
      roughness: 0.9,
      metalness: 0.1,
    });
    const floor = new THREE.Mesh(floorGeo, floorMat);
    floor.rotation.x = -Math.PI / 2;
    scene.add(floor);

    // ---- Spheres ----
    const sphereGeo = new THREE.SphereGeometry(RADIUS, 16, 12);
    const sphereMat = new THREE.MeshStandardMaterial({
      color: 0xa78bfa,
      roughness: 0.35,
      metalness: 0.25,
    });
    const mesh = new THREE.InstancedMesh(sphereGeo, sphereMat, MAX_SPHERES);
    mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    mesh.count = 0;
    scene.add(mesh);

    const dummy = new THREE.Object3D();

    resetRef.current = () => {
      sim.reset();
      random = makeSeededRandom(12345);
      mesh.count = 0;
      setCount(0);
      setDensity(null);
      setContacts(0);
      setHistory([]);
    };

    let spawnAccumulator = 0;
    let statsTimer = 0;
    const clock = new THREE.Clock();

    const animate = () => {
      animRef.current = requestAnimationFrame(animate);
      const dt = Math.min(clock.getDelta(), 1 / 30);

      if (pouringRef.current) {
        spawnAccumulator += dt * 90;
        while (spawnAccumulator >= 1) {
          if (!sim.spawn(13, random)) {
            setPouring(false);
            break;
          }
          spawnAccumulator -= 1;
        }
      }

      sim.shakeAmplitude = shakingRef.current ? 0.16 : 0;

      // Two substeps keeps stacks stable without stiffening the constraint
      // solver enough to make the pile look glued together.
      sim.step(dt / 2);
      sim.step(dt / 2);

      mesh.count = sim.count;
      for (let i = 0; i < sim.count; i++) {
        dummy.position.set(
          sim.positions[i * 3],
          sim.positions[i * 3 + 1],
          sim.positions[i * 3 + 2],
        );
        dummy.updateMatrix();
        mesh.setMatrixAt(i, dummy.matrix);
      }
      mesh.instanceMatrix.needsUpdate = true;

      statsTimer += dt;
      if (statsTimer > 0.25) {
        statsTimer = 0;
        const d = sim.centralDensity();
        setCount(sim.count);
        setDensity(d);
        setContacts(sim.averageContacts());
        if (d !== null) {
          setHistory((prev) => [...prev.slice(-119), d]);
        }
      }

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
      wallGeo.dispose();
      wallMat.dispose();
      floorGeo.dispose();
      floorMat.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, []);

  const handleReset = useCallback(() => {
    setPouring(false);
    setShaking(false);
    resetRef.current?.();
  }, []);

  const pct = (v: number) => `${(v * 100).toFixed(1)}%`;

  // Density trace, drawn against the three reference densities.
  const traceHeight = 70;
  const traceMin = 0.4;
  const traceMax = 0.78;
  const toY = (d: number) =>
    traceHeight - ((d - traceMin) / (traceMax - traceMin)) * traceHeight;
  const tracePath = history
    .map((d, i) => `${i === 0 ? 'M' : 'L'} ${(i / 119) * 100} ${toY(d)}`)
    .join(' ');

  return (
    <div className="rounded-xl border border-border overflow-hidden bg-card">
      <div ref={containerRef} className="w-full" style={{ height: 500 }} />

      <div className="p-4 border-t border-border space-y-4">
        <div className="flex flex-wrap gap-2">
          <ToggleButton pressed={pouring} onPressedChange={() => setPouring((p) => !p)}>
            {pouring ? 'Stop pouring' : 'Pour spheres'}
          </ToggleButton>
          <ToggleButton
            pressed={shaking}
            onPressedChange={() => setShaking((s) => !s)}
            tone="amber"
          >
            {shaking ? 'Stop shaking' : 'Shake the box'}
          </ToggleButton>
          <ActionButton onClick={handleReset}>
            Reset
          </ActionButton>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <div>
            <div className="text-lg font-bold font-mono text-module">
              {count}
            </div>
            <div className="text-[10px] text-muted-foreground">spheres</div>
          </div>
          <div>
            <div className="text-lg font-bold font-mono text-module">
              {density === null ? '—' : pct(density)}
            </div>
            <div className="text-[10px] text-muted-foreground">
              density (interior)
            </div>
          </div>
          <div>
            <div className="text-lg font-bold font-mono text-cyan-600 dark:text-cyan-400">
              {contacts.toFixed(1)}
            </div>
            <div className="text-[10px] text-muted-foreground">
              contacts per sphere
            </div>
          </div>
          <div>
            <div className="text-lg font-bold font-mono text-amber-600 dark:text-amber-400">
              {pct(KEPLER_DENSITY)}
            </div>
            <div className="text-[10px] text-muted-foreground">
              Kepler&rsquo;s target
            </div>
          </div>
        </div>

        {/* Density trace */}
        <div>
          <svg
            viewBox={`0 0 100 ${traceHeight}`}
            preserveAspectRatio="none"
            className="w-full h-20 bg-muted/50 rounded-lg"
          >
            {[
              { d: KEPLER_DENSITY, color: '#f59e0b', label: 'crystalline 74.05%' },
              { d: RANDOM_CLOSE_PACKING_DENSITY, color: '#22d3ee', label: 'random close 64%' },
              { d: RANDOM_LOOSE_PACKING_DENSITY, color: '#64748b', label: 'random loose 55%' },
            ].map((line) => (
              <g key={line.label}>
                <line
                  x1="0"
                  x2="100"
                  y1={toY(line.d)}
                  y2={toY(line.d)}
                  stroke={line.color}
                  strokeWidth="0.5"
                  strokeDasharray="2 2"
                  opacity="0.75"
                />
              </g>
            ))}
            {history.length > 1 && (
              <path
                d={tracePath}
                fill="none"
                stroke="#a78bfa"
                strokeWidth="1.2"
                vectorEffect="non-scaling-stroke"
              />
            )}
          </svg>
          <div className="flex flex-wrap gap-x-4 gap-y-1 mt-1.5 text-[10px] text-muted-foreground">
            <span className="flex items-center gap-1">
              <span className="w-3 border-t border-dashed" style={{ borderColor: '#f59e0b' }} />
              crystalline 74.05%
            </span>
            <span className="flex items-center gap-1">
              <span className="w-3 border-t border-dashed" style={{ borderColor: '#22d3ee' }} />
              random close ≈64%
            </span>
            <span className="flex items-center gap-1">
              <span className="w-3 border-t border-dashed" style={{ borderColor: '#64748b' }} />
              random loose ≈55%
            </span>
          </div>
        </div>

        <p className="text-xs text-muted-foreground">
          Density is measured in a box in the middle of the pile, away from the
          walls and the surface. Spheres cannot straddle a wall, so the layer
          against one is always sparse — sampling the interior is the only way
          to get a number that means anything. Contacts per sphere is the
          giveaway: a disordered pile settles near 6, and a crystalline one
          approaches 12.
        </p>
      </div>
    </div>
  );
}
