'use client';

import React, { useRef, useEffect, useState, useCallback } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { disposeObject3D } from '@/components/shared/disposeThree';
import { ActionButton, RangeInput } from '@/components/shared/DemoControls';

interface AdjacencyEntry {
  neighbors: number[];
}

function buildDumbbell(
  segments: number
): { geometry: THREE.BufferGeometry; adjacency: AdjacencyEntry[] } {
  // Create a parametric surface of revolution: dumbbell profile
  const radialSegments = segments;
  const heightSegments = segments * 2;

  // Profile function: two bulbs connected by a thin neck
  const profile = (t: number): { r: number; y: number } => {
    // t in [0, 1] maps to y in [-2, 2]
    const y = -2 + 4 * t;
    // Two Gaussians for bulbs, baseline for neck
    const bulb1 = 0.8 * Math.exp(-2.5 * (y + 1.2) * (y + 1.2));
    const bulb2 = 0.8 * Math.exp(-2.5 * (y - 1.2) * (y - 1.2));
    const neck = 0.22;
    const r = Math.max(neck, bulb1 + bulb2 + 0.05);
    return { r, y };
  };

  const vertices: number[] = [];
  const indices: number[] = [];

  // Generate vertices
  for (let j = 0; j <= heightSegments; j++) {
    const t = j / heightSegments;
    const { r, y } = profile(t);
    for (let i = 0; i <= radialSegments; i++) {
      const theta = (i / radialSegments) * Math.PI * 2;
      vertices.push(r * Math.cos(theta), y, r * Math.sin(theta));
    }
  }

  // Generate indices
  for (let j = 0; j < heightSegments; j++) {
    for (let i = 0; i < radialSegments; i++) {
      const a = j * (radialSegments + 1) + i;
      const b = a + 1;
      const c = a + radialSegments + 1;
      const d = c + 1;
      indices.push(a, c, b);
      indices.push(b, c, d);
    }
  }

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(vertices, 3));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();

  // Build adjacency
  const vertCount = (heightSegments + 1) * (radialSegments + 1);
  const adjSets: Set<number>[] = Array.from({ length: vertCount }, () => new Set());
  for (let i = 0; i < indices.length; i += 3) {
    const a = indices[i], b = indices[i + 1], c = indices[i + 2];
    adjSets[a].add(b); adjSets[a].add(c);
    adjSets[b].add(a); adjSets[b].add(c);
    adjSets[c].add(a); adjSets[c].add(b);
  }

  const adjacency: AdjacencyEntry[] = adjSets.map((s) => ({
    neighbors: Array.from(s),
  }));

  return { geometry, adjacency };
}

function computeNeckRadius(geometry: THREE.BufferGeometry): number {
  const pos = geometry.attributes.position;
  const arr = pos.array as Float32Array;
  let minR = Infinity;

  // Find minimum radius near y=0 (the neck)
  for (let i = 0; i < pos.count; i++) {
    const y = arr[i * 3 + 1];
    if (Math.abs(y) < 0.3) {
      const x = arr[i * 3];
      const z = arr[i * 3 + 2];
      const r = Math.sqrt(x * x + z * z);
      if (r < minR) minR = r;
    }
  }

  return minR === Infinity ? 0 : minR;
}

export function DumbbellPinchDemo() {
  const containerRef = useRef<HTMLDivElement>(null);
  const sceneRef = useRef<{
    scene: THREE.Scene;
    camera: THREE.PerspectiveCamera;
    renderer: THREE.WebGLRenderer;
    controls: OrbitControls;
    mesh: THREE.Mesh | null;
    adjacency: AdjacencyEntry[];
    frameCount: number;
    animationId: number;
    frozen: boolean;
  } | null>(null);

  const [isPlaying, setIsPlaying] = useState(true);
  const [speed, setSpeed] = useState(1.0);
  const [neckRadius, setNeckRadius] = useState(0);
  const [initialNeckRadius, setInitialNeckRadius] = useState(0);
  const [isFrozen, setIsFrozen] = useState(false);
  const [step, setStep] = useState(0);

  const isPlayingRef = useRef(isPlaying);
  const speedRef = useRef(speed);
  const stepRef = useRef(0);

  useEffect(() => { isPlayingRef.current = isPlaying; }, [isPlaying]);
  useEffect(() => { speedRef.current = speed; }, [speed]);

  const updateCurvatureColors = useCallback((geometry: THREE.BufferGeometry, adjacency: AdjacencyEntry[]) => {
    const pos = geometry.attributes.position;
    const arr = pos.array as Float32Array;
    const vertCount = pos.count;
    const colors = new Float32Array(vertCount * 3);

    for (let i = 0; i < vertCount; i++) {
      const vx = arr[i * 3], vy = arr[i * 3 + 1], vz = arr[i * 3 + 2];
      const neighbors = adjacency[i]?.neighbors || [];
      if (neighbors.length === 0) {
        colors[i * 3] = 1; colors[i * 3 + 1] = 1; colors[i * 3 + 2] = 1;
        continue;
      }

      let lx = 0, ly = 0, lz = 0;
      for (const ni of neighbors) {
        lx += arr[ni * 3] - vx;
        ly += arr[ni * 3 + 1] - vy;
        lz += arr[ni * 3 + 2] - vz;
      }
      lx /= neighbors.length;
      ly /= neighbors.length;
      lz /= neighbors.length;

      const H = Math.sqrt(lx * lx + ly * ly + lz * lz);
      const t = Math.min(H * 6, 1.0);

      // Cool blue -> white -> hot red/orange
      if (t < 0.3) {
        const s = t / 0.3;
        colors[i * 3] = 0.1 + 0.4 * s;
        colors[i * 3 + 1] = 0.2 + 0.5 * s;
        colors[i * 3 + 2] = 0.8 + 0.2 * s;
      } else if (t < 0.6) {
        const s = (t - 0.3) / 0.3;
        colors[i * 3] = 0.5 + 0.5 * s;
        colors[i * 3 + 1] = 0.7 + 0.3 * s;
        colors[i * 3 + 2] = 1.0;
      } else {
        const s = (t - 0.6) / 0.4;
        colors[i * 3] = 1.0;
        colors[i * 3 + 1] = 1.0 - 0.85 * s;
        colors[i * 3 + 2] = 1.0 - 0.95 * s;
      }
    }

    geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  }, []);

  // Build renderer, camera, controls and lights once
  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;
    const width = container.clientWidth;
    const height = 450;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x0f172a);

    const camera = new THREE.PerspectiveCamera(50, width / height, 0.1, 100);
    camera.position.set(3, 1.5, 3);

    const renderer = new THREE.WebGLRenderer({ antialias: true });
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    container.appendChild(renderer.domElement);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.05;
    controls.minDistance = 1.5;
    controls.maxDistance = 10;

    // Lighting
    scene.add(new THREE.AmbientLight(0xffffff, 0.5));
    const dirLight1 = new THREE.DirectionalLight(0xffffff, 0.8);
    dirLight1.position.set(5, 8, 5);
    scene.add(dirLight1);
    const dirLight2 = new THREE.DirectionalLight(0xffffff, 0.3);
    dirLight2.position.set(-3, 4, -5);
    scene.add(dirLight2);
    const pointLight = new THREE.PointLight(0xff6600, 0.4, 12);
    pointLight.position.set(0, 3, 0);
    scene.add(pointLight);

    // Grid
    const gridHelper = new THREE.GridHelper(6, 12, 0x334155, 0x1e293b);
    scene.add(gridHelper);

    sceneRef.current = {
      scene, camera, renderer, controls,
      mesh: null, adjacency: [], frameCount: 0, animationId: 0, frozen: false,
    };

    const animate = () => {
      const state = sceneRef.current;
      if (!state) return;
      state.animationId = requestAnimationFrame(animate);

      controls.update();

      const { mesh, adjacency } = state;
      if (mesh && isPlayingRef.current && !state.frozen) {
        const geometry = mesh.geometry;
        const pos = geometry.attributes.position;
        const arr = pos.array as Float32Array;
        const vertCount = pos.count;
        const dt = 0.0004 * speedRef.current;

        const dx = new Float32Array(vertCount * 3);
        for (let i = 0; i < vertCount; i++) {
          const vx = arr[i * 3], vy = arr[i * 3 + 1], vz = arr[i * 3 + 2];
          const neighbors = adjacency[i]?.neighbors || [];
          if (neighbors.length === 0) continue;

          let lx = 0, ly = 0, lz = 0;
          for (const ni of neighbors) {
            lx += arr[ni * 3] - vx;
            ly += arr[ni * 3 + 1] - vy;
            lz += arr[ni * 3 + 2] - vz;
          }
          dx[i * 3] = (lx / neighbors.length) * dt;
          dx[i * 3 + 1] = (ly / neighbors.length) * dt;
          dx[i * 3 + 2] = (lz / neighbors.length) * dt;
        }

        for (let i = 0; i < vertCount; i++) {
          arr[i * 3] += dx[i * 3];
          arr[i * 3 + 1] += dx[i * 3 + 1];
          arr[i * 3 + 2] += dx[i * 3 + 2];
        }

        pos.needsUpdate = true;
        geometry.computeVertexNormals();

        state.frameCount++;
        if (state.frameCount % 5 === 0) {
          updateCurvatureColors(geometry, adjacency);
        }

        stepRef.current++;
        if (state.frameCount % 8 === 0) {
          const nr = computeNeckRadius(geometry);
          setNeckRadius(nr);
          setStep(stepRef.current);

          // Freeze before singularity
          if (nr < 0.04) {
            state.frozen = true;
            setIsFrozen(true);
          }
        }
      }

      renderer.render(scene, camera);
    };
    animate();

    const onResize = () => {
      if (!containerRef.current) return;
      const w = containerRef.current.clientWidth;
      camera.aspect = w / height;
      camera.updateProjectionMatrix();
      renderer.setSize(w, height);
    };
    window.addEventListener('resize', onResize);

    return () => {
      window.removeEventListener('resize', onResize);
      if (sceneRef.current) cancelAnimationFrame(sceneRef.current.animationId);
      sceneRef.current = null;
      controls.dispose();
      disposeObject3D(scene);
      renderer.dispose();
      container.removeChild(renderer.domElement);
    };
  }, [updateCurvatureColors]);

  // Replace the evolving dumbbell with a fresh one
  const loadDumbbell = useCallback(() => {
    const state = sceneRef.current;
    if (!state) return;
    if (state.mesh) {
      state.scene.remove(state.mesh);
      disposeObject3D(state.mesh);
    }

    const segments = 40;
    const { geometry, adjacency } = buildDumbbell(segments);
    updateCurvatureColors(geometry, adjacency);

    const material = new THREE.MeshStandardMaterial({
      vertexColors: true,
      metalness: 0.15,
      roughness: 0.55,
      side: THREE.DoubleSide,
    });
    const mesh = new THREE.Mesh(geometry, material);
    state.scene.add(mesh);
    state.mesh = mesh;
    state.adjacency = adjacency;
    state.frameCount = 0;
    state.frozen = false;

    const r0 = computeNeckRadius(geometry);
    setInitialNeckRadius(r0);
    setNeckRadius(r0);
    setIsFrozen(false);
    stepRef.current = 0;
    setStep(0);
  }, [updateCurvatureColors]);

  useEffect(() => {
    loadDumbbell();
  }, [loadDumbbell]);

  const handleReset = loadDumbbell;

  const neckPercent = initialNeckRadius > 0
    ? ((neckRadius / initialNeckRadius) * 100).toFixed(1)
    : '100.0';

  return (
    <div className="bg-card rounded-lg border border-border p-4">
      {/* Controls */}
      <div className="flex flex-wrap items-center gap-3 mb-4">
        <ActionButton primary size="default" onClick={() => setIsPlaying(!isPlaying)}>
          {isPlaying ? 'Pause' : 'Play'}
        </ActionButton>

        <ActionButton onClick={handleReset} size="default">
          Reset
        </ActionButton>

        <label className="flex items-center gap-2 text-sm text-muted-foreground">
          Speed:
          <RangeInput
            min={0.1}
            max={5}
            step={0.1}
            value={speed}
            onChange={(e) => setSpeed(parseFloat(e.target.value))}
            className="w-20"
          />
          <span className="font-mono text-xs w-8">{speed.toFixed(1)}x</span>
        </label>

        {isFrozen && (
          <span className="px-3 py-1.5 text-sm font-bold rounded-md bg-red-100 dark:bg-red-900/40 text-red-700 dark:text-red-300 animate-pulse">
            SINGULARITY DETECTED
          </span>
        )}
      </div>

      {/* 3D Canvas */}
      <div ref={containerRef} className="w-full rounded-md overflow-hidden" />

      {/* Stats */}
      <div className="mt-3 flex flex-wrap gap-4 text-sm">
        <div className="bg-muted/50 rounded-md px-3 py-2">
          <span className="text-muted-foreground">Step: </span>
          <span className="font-mono text-module">{step}</span>
        </div>
        <div className="bg-muted/50 rounded-md px-3 py-2">
          <span className="text-muted-foreground">Neck radius: </span>
          <span className={`font-mono ${neckRadius < 0.1 ? 'text-red-500 font-bold' : 'text-module'}`}>
            {neckRadius.toFixed(4)}
          </span>
        </div>
        <div className="bg-muted/50 rounded-md px-3 py-2">
          <span className="text-muted-foreground">Neck remaining: </span>
          <span className={`font-mono ${parseFloat(neckPercent) < 30 ? 'text-red-500 font-bold' : 'text-module'}`}>
            {neckPercent}%
          </span>
        </div>
        <div className="bg-muted/50 rounded-md px-3 py-2 flex items-center gap-2">
          <span className="inline-block w-3 h-3 rounded-full bg-blue-500" />
          <span className="text-muted-foreground">Low H</span>
          <span className="inline-block w-3 h-3 rounded-full bg-red-500" />
          <span className="text-muted-foreground">High H (neck)</span>
        </div>
      </div>
    </div>
  );
}
