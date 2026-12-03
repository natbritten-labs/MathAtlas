'use client';

import React, { useRef, useEffect, useState, useCallback } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { disposeObject3D } from '@/components/shared/disposeThree';
import { ActionButton, RangeInput } from '@/components/shared/DemoControls';

type SurfacePreset = 'bumpy-sphere' | 'ellipsoid' | 'peanut' | 'torus';

interface VertexData {
  neighbors: number[][];
}

const PRESETS: { key: SurfacePreset; label: string; description: string }[] = [
  { key: 'bumpy-sphere', label: 'Bumpy Sphere', description: 'Sphere with random perturbations' },
  { key: 'ellipsoid', label: 'Ellipsoid', description: 'Stretched sphere (3:1:1)' },
  { key: 'peanut', label: 'Peanut', description: 'Indented sphere — neckpinch candidate' },
  { key: 'torus', label: 'Torus', description: 'Donut shape with varying curvature' },
];

function buildMesh(
  preset: SurfacePreset,
  segments: number
): { geometry: THREE.BufferGeometry; adjacency: VertexData[] } {
  let geometry: THREE.BufferGeometry;

  if (preset === 'torus') {
    geometry = new THREE.TorusGeometry(1.0, 0.4, segments, segments * 2);
  } else {
    geometry = new THREE.SphereGeometry(1, segments, segments);
    const pos = geometry.attributes.position;
    const arr = pos.array as Float32Array;

    if (preset === 'bumpy-sphere') {
      // Add coherent bumps using spherical harmonics-like perturbation
      for (let i = 0; i < pos.count; i++) {
        const x = arr[i * 3];
        const y = arr[i * 3 + 1];
        const z = arr[i * 3 + 2];
        const r = Math.sqrt(x * x + y * y + z * z);
        if (r < 0.001) continue;
        const theta = Math.acos(y / r);
        const phi = Math.atan2(z, x);
        const bump =
          0.15 * Math.sin(3 * theta) * Math.cos(2 * phi) +
          0.1 * Math.sin(5 * theta) * Math.sin(3 * phi) +
          0.08 * Math.cos(4 * theta);
        const newR = r + bump;
        const scale = newR / r;
        arr[i * 3] *= scale;
        arr[i * 3 + 1] *= scale;
        arr[i * 3 + 2] *= scale;
      }
    } else if (preset === 'ellipsoid') {
      for (let i = 0; i < pos.count; i++) {
        arr[i * 3] *= 2.5; // stretch x
        arr[i * 3 + 1] *= 0.6; // compress y
        arr[i * 3 + 2] *= 0.6; // compress z
      }
    } else if (preset === 'peanut') {
      for (let i = 0; i < pos.count; i++) {
        const x = arr[i * 3];
        const y = arr[i * 3 + 1];
        const z = arr[i * 3 + 2];
        const r = Math.sqrt(x * x + y * y + z * z);
        if (r < 0.001) continue;
        // Indent along equator (y=0 plane)
        const indent = 1.0 - 0.4 * Math.exp(-3.0 * y * y);
        arr[i * 3] *= indent * 1.3;
        arr[i * 3 + 1] *= 1.5;
        arr[i * 3 + 2] *= indent * 1.3;
      }
    }

    pos.needsUpdate = true;
  }

  geometry.computeVertexNormals();

  // Build adjacency from index buffer
  const index = geometry.index;
  const vertCount = geometry.attributes.position.count;
  const adjSets: Set<number>[] = Array.from({ length: vertCount }, () => new Set());

  if (index) {
    const idxArr = index.array;
    for (let i = 0; i < idxArr.length; i += 3) {
      const a = idxArr[i], b = idxArr[i + 1], c = idxArr[i + 2];
      adjSets[a].add(b); adjSets[a].add(c);
      adjSets[b].add(a); adjSets[b].add(c);
      adjSets[c].add(a); adjSets[c].add(b);
    }
  }

  const adjacency: VertexData[] = adjSets.map((s) => ({
    neighbors: Array.from(s).map((n) => [n]),
  }));

  return { geometry, adjacency };
}

function computeSurfaceArea(geometry: THREE.BufferGeometry): number {
  const pos = geometry.attributes.position;
  const idx = geometry.index;
  if (!idx) return 0;
  let area = 0;
  const a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3();
  const ab = new THREE.Vector3(), ac = new THREE.Vector3(), cross = new THREE.Vector3();
  const idxArr = idx.array;
  for (let i = 0; i < idxArr.length; i += 3) {
    a.fromBufferAttribute(pos, idxArr[i]);
    b.fromBufferAttribute(pos, idxArr[i + 1]);
    c.fromBufferAttribute(pos, idxArr[i + 2]);
    ab.subVectors(b, a);
    ac.subVectors(c, a);
    cross.crossVectors(ab, ac);
    area += 0.5 * cross.length();
  }
  return area;
}

export function SurfaceFlowDemo() {
  const containerRef = useRef<HTMLDivElement>(null);
  const sceneRef = useRef<{
    scene: THREE.Scene;
    camera: THREE.PerspectiveCamera;
    renderer: THREE.WebGLRenderer;
    controls: OrbitControls;
    mesh: THREE.Mesh | null;
    adjacency: VertexData[];
    frameCount: number;
    animationId: number;
  } | null>(null);

  const [preset, setPreset] = useState<SurfacePreset>('bumpy-sphere');
  const [isPlaying, setIsPlaying] = useState(true);
  const [speed, setSpeed] = useState(1.0);
  const [surfaceArea, setSurfaceArea] = useState(0);
  const [initialArea, setInitialArea] = useState(0);
  const [step, setStep] = useState(0);

  const isPlayingRef = useRef(isPlaying);
  const speedRef = useRef(speed);
  const stepRef = useRef(0);

  useEffect(() => { isPlayingRef.current = isPlaying; }, [isPlaying]);
  useEffect(() => { speedRef.current = speed; }, [speed]);

  const updateCurvatureColors = useCallback((geometry: THREE.BufferGeometry, adjacency: VertexData[]) => {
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

      // Umbrella operator: average of neighbors minus vertex
      let lx = 0, ly = 0, lz = 0;
      for (const [ni] of neighbors) {
        lx += arr[ni * 3] - vx;
        ly += arr[ni * 3 + 1] - vy;
        lz += arr[ni * 3 + 2] - vz;
      }
      lx /= neighbors.length;
      ly /= neighbors.length;
      lz /= neighbors.length;

      const H = Math.sqrt(lx * lx + ly * ly + lz * lz);
      const t = Math.min(H * 8, 1.0);

      // Blue (low) -> White (mid) -> Red (high)
      if (t < 0.5) {
        const s = t * 2;
        colors[i * 3] = 0.2 + 0.8 * s;
        colors[i * 3 + 1] = 0.3 + 0.7 * s;
        colors[i * 3 + 2] = 1.0;
      } else {
        const s = (t - 0.5) * 2;
        colors[i * 3] = 1.0;
        colors[i * 3 + 1] = 1.0 - 0.8 * s;
        colors[i * 3 + 2] = 1.0 - 0.8 * s;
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
    camera.position.set(3, 2, 3);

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
    const pointLight = new THREE.PointLight(0xf97316, 0.4, 12);
    pointLight.position.set(0, 3, 0);
    scene.add(pointLight);

    // Grid
    const gridHelper = new THREE.GridHelper(6, 12, 0x334155, 0x1e293b);
    scene.add(gridHelper);

    sceneRef.current = { scene, camera, renderer, controls, mesh: null, adjacency: [], frameCount: 0, animationId: 0 };

    // Animation
    const animate = () => {
      const state = sceneRef.current;
      if (!state) return;
      state.animationId = requestAnimationFrame(animate);

      controls.update();

      const { mesh, adjacency } = state;
      if (mesh && isPlayingRef.current) {
        const geometry = mesh.geometry;
        const pos = geometry.attributes.position;
        const arr = pos.array as Float32Array;
        const vertCount = pos.count;
        const dt = 0.0003 * speedRef.current;

        // Compute Laplacian displacements
        const dx = new Float32Array(vertCount * 3);
        for (let i = 0; i < vertCount; i++) {
          const vx = arr[i * 3], vy = arr[i * 3 + 1], vz = arr[i * 3 + 2];
          const neighbors = adjacency[i]?.neighbors || [];
          if (neighbors.length === 0) continue;

          let lx = 0, ly = 0, lz = 0;
          for (const [ni] of neighbors) {
            lx += arr[ni * 3] - vx;
            ly += arr[ni * 3 + 1] - vy;
            lz += arr[ni * 3 + 2] - vz;
          }
          dx[i * 3] = (lx / neighbors.length) * dt;
          dx[i * 3 + 1] = (ly / neighbors.length) * dt;
          dx[i * 3 + 2] = (lz / neighbors.length) * dt;
        }

        // Apply displacements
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
        if (state.frameCount % 10 === 0) {
          setStep(stepRef.current);
          setSurfaceArea(computeSurfaceArea(geometry));
        }
      }

      renderer.render(scene, camera);
    };
    animate();

    // Handle resize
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

  // Replace the evolving surface with a fresh copy of the preset
  const loadSurface = useCallback((selectedPreset: SurfacePreset) => {
    const state = sceneRef.current;
    if (!state) return;
    if (state.mesh) {
      state.scene.remove(state.mesh);
      disposeObject3D(state.mesh);
    }

    const segments = 48;
    const { geometry, adjacency } = buildMesh(selectedPreset, segments);
    updateCurvatureColors(geometry, adjacency);

    const material = new THREE.MeshStandardMaterial({
      vertexColors: true,
      metalness: 0.2,
      roughness: 0.5,
      side: THREE.DoubleSide,
    });
    const mesh = new THREE.Mesh(geometry, material);
    state.scene.add(mesh);
    state.mesh = mesh;
    state.adjacency = adjacency;
    state.frameCount = 0;

    const area0 = computeSurfaceArea(geometry);
    setInitialArea(area0);
    setSurfaceArea(area0);
    stepRef.current = 0;
    setStep(0);
  }, [updateCurvatureColors]);

  useEffect(() => {
    loadSurface(preset);
  }, [preset, loadSurface]);

  const handleReset = useCallback(() => {
    loadSurface(preset);
  }, [preset, loadSurface]);

  const areaPercent = initialArea > 0 ? ((surfaceArea / initialArea) * 100).toFixed(1) : '100.0';

  return (
    <div className="bg-card rounded-lg border border-border p-4">
      {/* Controls */}
      <div className="flex flex-wrap items-center gap-3 mb-4">
        <select
          value={preset}
          onChange={(e) => setPreset(e.target.value as SurfacePreset)}
          className="px-3 py-1.5 text-sm bg-secondary border border-border rounded-md text-foreground"
        >
          {PRESETS.map((p) => (
            <option key={p.key} value={p.key}>{p.label}</option>
          ))}
        </select>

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
          <span className="text-muted-foreground">Area: </span>
          <span className="font-mono text-module">{surfaceArea.toFixed(3)}</span>
        </div>
        <div className="bg-muted/50 rounded-md px-3 py-2">
          <span className="text-muted-foreground">Remaining: </span>
          <span className="font-mono text-module">{areaPercent}%</span>
        </div>
        <div className="bg-muted/50 rounded-md px-3 py-2 flex items-center gap-2">
          <span className="inline-block w-3 h-3 rounded-full bg-blue-500" />
          <span className="text-muted-foreground">Low H</span>
          <span className="inline-block w-3 h-3 rounded-full bg-white border border-gray-300" />
          <span className="text-muted-foreground">H=0</span>
          <span className="inline-block w-3 h-3 rounded-full bg-red-500" />
          <span className="text-muted-foreground">High H</span>
        </div>
      </div>
    </div>
  );
}
