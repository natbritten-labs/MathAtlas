'use client';

import { DemoShare } from '@/components/shared/DemoShare';
import { choice, numeric } from '@/lib/share/demo';
import React, { useRef, useEffect, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { ActionButton, RangeInput } from '@/components/shared/DemoControls';
import { disposeObject3D } from '@/components/shared/disposeThree';

const TRAIL_LENGTH = 5000;

// Lorenz system derivatives
function lorenzDerivative(
  x: number,
  y: number,
  z: number,
  s: number,
  r: number,
  b: number
): [number, number, number] {
  return [s * (y - x), x * (r - z) - y, x * y - b * z];
}

// RK4 integration step
function rk4Step(
  x: number,
  y: number,
  z: number,
  dt: number,
  s: number,
  r: number,
  b: number
): [number, number, number] {
  const [k1x, k1y, k1z] = lorenzDerivative(x, y, z, s, r, b);
  const [k2x, k2y, k2z] = lorenzDerivative(
    x + (k1x * dt) / 2,
    y + (k1y * dt) / 2,
    z + (k1z * dt) / 2,
    s,
    r,
    b
  );
  const [k3x, k3y, k3z] = lorenzDerivative(
    x + (k2x * dt) / 2,
    y + (k2y * dt) / 2,
    z + (k2z * dt) / 2,
    s,
    r,
    b
  );
  const [k4x, k4y, k4z] = lorenzDerivative(
    x + k3x * dt,
    y + k3y * dt,
    z + k3z * dt,
    s,
    r,
    b
  );

  return [
    x + (dt * (k1x + 2 * k2x + 2 * k3x + k4x)) / 6,
    y + (dt * (k1y + 2 * k2y + 2 * k3y + k4y)) / 6,
    z + (dt * (k1z + 2 * k2z + 2 * k3z + k4z)) / 6,
  ];
}

export function LorenzAttractor3D() {
  const containerRef = useRef<HTMLDivElement>(null);
  const rendererRef = useRef<THREE.WebGLRenderer | null>(null);
  const sceneRef = useRef<THREE.Scene | null>(null);
  const cameraRef = useRef<THREE.PerspectiveCamera | null>(null);
  const controlsRef = useRef<OrbitControls | null>(null);
  const animationRef = useRef<number>(0);
  const resetRef = useRef<() => void>(() => {});

  const [sigma, setSigma] = useState(10);
  const [rho, setRho] = useState(28);
  const [beta, setBeta] = useState(8 / 3);
  const [isAnimating, setIsAnimating] = useState(true);
  const [showSecondParticle, setShowSecondParticle] = useState(false);

  const width = 700;
  const height = 500;

  // Latest UI state, read by the animation loop so the scene is built once
  const paramsRef = useRef({ sigma, rho, beta });
  const isAnimatingRef = useRef(isAnimating);
  const showSecondRef = useRef(showSecondParticle);
  useEffect(() => { isAnimatingRef.current = isAnimating; }, [isAnimating]);
  useEffect(() => { showSecondRef.current = showSecondParticle; }, [showSecondParticle]);
  useEffect(() => {
    paramsRef.current = { sigma, rho, beta };
    // New parameters start a fresh trajectory
    resetRef.current();
  }, [sigma, rho, beta]);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    // Scene setup
    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x0a0a1a);
    sceneRef.current = scene;

    // Camera
    const camera = new THREE.PerspectiveCamera(60, width / height, 0.1, 1000);
    camera.position.set(50, 50, 50);
    cameraRef.current = camera;

    // Renderer
    const renderer = new THREE.WebGLRenderer({ antialias: true });
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    container.appendChild(renderer.domElement);
    rendererRef.current = renderer;

    // Controls
    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.05;
    controls.target.set(0, 0, 25);
    controlsRef.current = controls;

    // Axes helper (subtle)
    const axesHelper = new THREE.AxesHelper(10);
    axesHelper.material = new THREE.LineBasicMaterial({ opacity: 0.3, transparent: true });
    scene.add(axesHelper);

    // Trail geometries
    const trail1Geometry = new THREE.BufferGeometry();
    const trail1Positions = new Float32Array(TRAIL_LENGTH * 3);
    const trail1Colors = new Float32Array(TRAIL_LENGTH * 3);
    trail1Geometry.setAttribute('position', new THREE.BufferAttribute(trail1Positions, 3));
    trail1Geometry.setAttribute('color', new THREE.BufferAttribute(trail1Colors, 3));

    const trail1Material = new THREE.LineBasicMaterial({
      vertexColors: true,
      transparent: true,
      opacity: 0.8,
    });
    const trail1Line = new THREE.Line(trail1Geometry, trail1Material);
    scene.add(trail1Line);

    // Second trail (for sensitivity demo)
    const trail2Geometry = new THREE.BufferGeometry();
    const trail2Positions = new Float32Array(TRAIL_LENGTH * 3);
    const trail2Colors = new Float32Array(TRAIL_LENGTH * 3);
    trail2Geometry.setAttribute('position', new THREE.BufferAttribute(trail2Positions, 3));
    trail2Geometry.setAttribute('color', new THREE.BufferAttribute(trail2Colors, 3));

    const trail2Material = new THREE.LineBasicMaterial({
      vertexColors: true,
      transparent: true,
      opacity: 0.8,
    });
    const trail2Line = new THREE.Line(trail2Geometry, trail2Material);
    scene.add(trail2Line);

    // Particle spheres
    const particleGeometry = new THREE.SphereGeometry(0.5, 16, 16);
    const particle1Material = new THREE.MeshBasicMaterial({ color: 0x10b981 });
    const particle1 = new THREE.Mesh(particleGeometry, particle1Material);
    scene.add(particle1);

    const particle2Material = new THREE.MeshBasicMaterial({ color: 0xf59e0b });
    const particle2 = new THREE.Mesh(particleGeometry, particle2Material);
    scene.add(particle2);

    // Initial positions
    let x1 = 1, y1 = 1, z1 = 1;
    let x2 = 1.001, y2 = 1, z2 = 1; // Tiny difference for chaos demo

    let trailIndex = 0;
    const dt = 0.01;

    resetRef.current = () => {
      x1 = 1; y1 = 1; z1 = 1;
      x2 = 1.001; y2 = 1; z2 = 1;
      trailIndex = 0;
      trail1Geometry.setDrawRange(0, 0);
      trail2Geometry.setDrawRange(0, 0);
    };

    const animate = () => {
      if (isAnimatingRef.current) {
        const { sigma, rho, beta } = paramsRef.current;
        // Integrate
        for (let step = 0; step < 5; step++) {
          [x1, y1, z1] = rk4Step(x1, y1, z1, dt, sigma, rho, beta);
          [x2, y2, z2] = rk4Step(x2, y2, z2, dt, sigma, rho, beta);

          // Update trail 1
          const idx = (trailIndex % TRAIL_LENGTH) * 3;
          trail1Positions[idx] = x1;
          trail1Positions[idx + 1] = y1;
          trail1Positions[idx + 2] = z1;

          // Color gradient (teal)
          trail1Colors[idx] = 0.06;
          trail1Colors[idx + 1] = 0.73;
          trail1Colors[idx + 2] = 0.5;

          // Update trail 2
          trail2Positions[idx] = x2;
          trail2Positions[idx + 1] = y2;
          trail2Positions[idx + 2] = z2;

          // Color gradient (amber)
          trail2Colors[idx] = 0.96;
          trail2Colors[idx + 1] = 0.62;
          trail2Colors[idx + 2] = 0.04;

          trailIndex++;
        }

        // Update buffer attributes
        trail1Geometry.attributes.position.needsUpdate = true;
        trail1Geometry.attributes.color.needsUpdate = true;
        trail1Geometry.setDrawRange(0, Math.min(trailIndex, TRAIL_LENGTH));

        if (showSecondRef.current) {
          trail2Geometry.attributes.position.needsUpdate = true;
          trail2Geometry.attributes.color.needsUpdate = true;
          trail2Geometry.setDrawRange(0, Math.min(trailIndex, TRAIL_LENGTH));
        }

        // Update particle positions
        particle1.position.set(x1, y1, z1);
        particle2.position.set(x2, y2, z2);
      }

      trail2Line.visible = showSecondRef.current;
      particle2.visible = showSecondRef.current;

      controls.update();
      renderer.render(scene, camera);
      animationRef.current = requestAnimationFrame(animate);
    };

    animate();

    return () => {
      cancelAnimationFrame(animationRef.current);
      resetRef.current = () => {};
      controls.dispose();
      disposeObject3D(scene);
      renderer.dispose();
      container.removeChild(renderer.domElement);
      rendererRef.current = null;
      sceneRef.current = null;
      cameraRef.current = null;
      controlsRef.current = null;
    };
  }, []);

  const resetSimulation = () => {
    resetRef.current();
    setIsAnimating(true);
  };

  return (
    <div className="bg-card rounded-lg border border-border overflow-hidden">
      <div
        ref={containerRef}
        style={{ width, height, maxWidth: '100%' }}
        className="cursor-grab active:cursor-grabbing"
      />

      <div className="p-4 border-t border-border space-y-4">
        {/* Parameters */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div>
            <label className="block text-sm font-medium text-foreground/80 mb-1">
              σ (sigma): {sigma.toFixed(1)}
            </label>
            <RangeInput
              min={1}
              max={20}
              step={0.5}
              value={sigma}
              onChange={(e) => setSigma(Number(e.target.value))}
              className="w-full"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-foreground/80 mb-1">
              ρ (rho): {rho.toFixed(1)}
            </label>
            <RangeInput
              min={0}
              max={50}
              step={0.5}
              value={rho}
              onChange={(e) => setRho(Number(e.target.value))}
              className="w-full"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-foreground/80 mb-1">
              β (beta): {beta.toFixed(2)}
            </label>
            <RangeInput
              min={0.5}
              max={5}
              step={0.1}
              value={beta}
              onChange={(e) => setBeta(Number(e.target.value))}
              className="w-full"
            />
          </div>
        </div>

        {/* Controls */}
        <div className="flex flex-wrap items-center gap-4">
          <ActionButton
            primary
            tone={isAnimating ? 'rose' : 'emerald'}
            size="default"
            onClick={() => setIsAnimating(!isAnimating)}
          >
            {isAnimating ? 'Pause' : 'Play'}
          </ActionButton>

          <ActionButton onClick={resetSimulation} size="default">
            Reset
          </ActionButton>

          <label className="flex items-center gap-2 text-sm text-foreground/80">
            <input
              type="checkbox"
              checked={showSecondParticle}
              onChange={(e) => setShowSecondParticle(e.target.checked)}
              className="rounded"
            />
            Show Diverging Paths (Chaos Demo)
          </label>
        </div>

        <p className="text-sm text-muted-foreground">
          <strong>Drag</strong> to rotate, <strong>scroll</strong> to zoom. The
          classic Lorenz parameters are σ=10, ρ=28, β=8/3. Enable
          &quot;Diverging Paths&quot; to see how tiny differences lead to completely
          different trajectories - the butterfly effect!
        </p>
      </div>
      <DemoShare name="lorenz" fields={() => [
        numeric('sigma', sigma, 1, 20, setSigma),
        numeric('rho', rho, 0, 50, setRho),
        numeric('beta', beta, 0.5, 5, setBeta),
        choice('second', showSecondParticle, [false, true], setShowSecondParticle),
      ]} />
    </div>
  );
}
