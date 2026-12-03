'use client';

import React, { useState, useMemo, useRef, useCallback, useEffect } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { MINIMAL_SURFACES } from '@/lib/differential-geometry/minimal-surfaces';
import { FAMOUS_SURFACES } from '@/lib/differential-geometry/surfaces';
import { computeFundamentalForms, meanCurvature } from '@/lib/differential-geometry/curvature';
import type { ParametricSurface } from '@/lib/differential-geometry/types';

interface SurfaceOption {
  name: string;
  surface: ParametricSurface;
  isMinimal: boolean;
  description: string;
}

const SURFACES: SurfaceOption[] = [
  { name: 'Catenoid', surface: MINIMAL_SURFACES.catenoid, isMinimal: true, description: 'H = 0 everywhere' },
  { name: 'Helicoid', surface: MINIMAL_SURFACES.helicoid, isMinimal: true, description: 'H = 0 everywhere' },
  { name: 'Sphere', surface: FAMOUS_SURFACES.sphere, isMinimal: false, description: 'H = 1 (constant)' },
  { name: 'Torus', surface: FAMOUS_SURFACES.torus, isMinimal: false, description: 'H varies' },
  { name: 'Paraboloid', surface: FAMOUS_SURFACES.paraboloid, isMinimal: false, description: 'H varies' },
];

// Color mapping for mean curvature
function meanCurvatureColor(H: number): THREE.Color {
  const maxH = 2;
  const t = Math.max(-1, Math.min(1, H / maxH));

  if (Math.abs(t) < 0.05) {
    // Near zero - white/green for minimal
    return new THREE.Color(0.7, 1, 0.7);
  } else if (t > 0) {
    // Positive H - orange/red
    const s = t;
    return new THREE.Color(1, 0.5 - 0.5 * s, 0);
  } else {
    // Negative H - blue/purple
    const s = -t;
    return new THREE.Color(0.3, 0.3 - 0.3 * s, 1);
  }
}

export function MeanCurvatureDemo() {
  const containerRef = useRef<HTMLDivElement>(null);
  const rendererRef = useRef<THREE.WebGLRenderer | null>(null);
  const sceneRef = useRef<THREE.Scene | null>(null);
  const cameraRef = useRef<THREE.PerspectiveCamera | null>(null);
  const controlsRef = useRef<OrbitControls | null>(null);
  const frameRef = useRef<number>(0);

  const [surfaceIndex, setSurfaceIndex] = useState(0);
  const [showCurvatureColors, setShowCurvatureColors] = useState(true);
  const [showNormals, setShowNormals] = useState(false);

  const currentSurface = SURFACES[surfaceIndex];

  // Compute mean curvature statistics
  const curvatureStats = useMemo(() => {
    const { surface } = currentSurface;
    const { uDomain, vDomain } = surface;

    let minH = Infinity, maxH = -Infinity, sumH = 0;
    const samples = 20;
    let count = 0;

    for (let i = 0; i <= samples; i++) {
      for (let j = 0; j <= samples; j++) {
        const u = uDomain[0] + (i / samples) * (uDomain[1] - uDomain[0]);
        const v = vDomain[0] + (j / samples) * (vDomain[1] - vDomain[0]);

        const forms = computeFundamentalForms(surface, u, v);
        const H = meanCurvature(forms);

        if (isFinite(H)) {
          minH = Math.min(minH, H);
          maxH = Math.max(maxH, H);
          sumH += H;
          count++;
        }
      }
    }

    const avgH = count > 0 ? sumH / count : 0;
    const isMinimal = Math.abs(avgH) < 0.01 && Math.abs(maxH - minH) < 0.1;

    return { minH, maxH, avgH, isMinimal };
  }, [currentSurface]);

  // Setup scene
  const setupScene = useCallback((container: HTMLDivElement) => {
    if (rendererRef.current) {
      rendererRef.current.dispose();
    }
    if (frameRef.current) {
      cancelAnimationFrame(frameRef.current);
    }

    const width = container.clientWidth;
    const height = 450;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x0a0a1a);
    sceneRef.current = scene;

    const camera = new THREE.PerspectiveCamera(50, width / height, 0.1, 100);
    camera.position.set(3, 2, 3);
    cameraRef.current = camera;

    const renderer = new THREE.WebGLRenderer({ antialias: true });
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    container.appendChild(renderer.domElement);
    rendererRef.current = renderer;

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controlsRef.current = controls;

    const ambientLight = new THREE.AmbientLight(0xffffff, 0.4);
    scene.add(ambientLight);

    const directionalLight = new THREE.DirectionalLight(0xffffff, 0.6);
    directionalLight.position.set(5, 5, 5);
    scene.add(directionalLight);

    const animate = () => {
      frameRef.current = requestAnimationFrame(animate);
      controls.update();
      renderer.render(scene, camera);
    };
    animate();

    const handleResize = () => {
      const newWidth = container.clientWidth;
      camera.aspect = newWidth / height;
      camera.updateProjectionMatrix();
      renderer.setSize(newWidth, height);
    };
    window.addEventListener('resize', handleResize);

    return () => {
      window.removeEventListener('resize', handleResize);
      cancelAnimationFrame(frameRef.current);
      renderer.dispose();
      container.removeChild(renderer.domElement);
    };
  }, []);

  // Update scene
  const updateScene = useCallback(() => {
    const scene = sceneRef.current;
    if (!scene) return;

    // Clear
    const toRemove: THREE.Object3D[] = [];
    scene.traverse((obj) => {
      if (obj instanceof THREE.Mesh || obj instanceof THREE.Line || obj instanceof THREE.ArrowHelper) {
        toRemove.push(obj);
      }
    });
    toRemove.forEach((obj) => scene.remove(obj));

    const { surface } = currentSurface;
    const { uDomain, vDomain } = surface;
    const resolution = 50;

    const positions: number[] = [];
    const colors: number[] = [];
    const indices: number[] = [];
    const normalArrows: THREE.ArrowHelper[] = [];

    const uStep = (uDomain[1] - uDomain[0]) / resolution;
    const vStep = (vDomain[1] - vDomain[0]) / resolution;
    const h = 0.001;

    for (let i = 0; i <= resolution; i++) {
      for (let j = 0; j <= resolution; j++) {
        const u = uDomain[0] + i * uStep;
        const v = vDomain[0] + j * vStep;

        const pos = surface.position(u, v);
        positions.push(pos.x, pos.y, pos.z);

        // Compute mean curvature and color
        if (showCurvatureColors) {
          const forms = computeFundamentalForms(surface, u, v);
          const H = meanCurvature(forms);
          const color = meanCurvatureColor(H);
          colors.push(color.r, color.g, color.b);
        } else {
          colors.push(0.5, 0.6, 0.7);
        }

        // Add normal arrows at sparse grid points
        if (showNormals && i % 8 === 0 && j % 8 === 0) {
          const pu = surface.position(u + h, v);
          const mu = surface.position(u - h, v);
          const pv = surface.position(u, v + h);
          const mv = surface.position(u, v - h);

          const Su = { x: (pu.x - mu.x) / (2 * h), y: (pu.y - mu.y) / (2 * h), z: (pu.z - mu.z) / (2 * h) };
          const Sv = { x: (pv.x - mv.x) / (2 * h), y: (pv.y - mv.y) / (2 * h), z: (pv.z - mv.z) / (2 * h) };

          const normal = new THREE.Vector3(
            Su.y * Sv.z - Su.z * Sv.y,
            Su.z * Sv.x - Su.x * Sv.z,
            Su.x * Sv.y - Su.y * Sv.x
          ).normalize();

          const forms = computeFundamentalForms(surface, u, v);
          const H = meanCurvature(forms);

          // Scale and color normal by mean curvature
          const scale = 0.15 + Math.min(0.2, Math.abs(H) * 0.1);
          const arrowColor = H > 0.01 ? 0xff4444 : H < -0.01 ? 0x4444ff : 0x44ff44;

          const arrow = new THREE.ArrowHelper(
            normal,
            new THREE.Vector3(pos.x, pos.y, pos.z),
            scale,
            arrowColor,
            0.05,
            0.03
          );
          normalArrows.push(arrow);
        }
      }
    }

    for (let i = 0; i < resolution; i++) {
      for (let j = 0; j < resolution; j++) {
        const a = i * (resolution + 1) + j;
        const b = a + 1;
        const c = a + resolution + 1;
        const d = c + 1;
        indices.push(a, b, d, a, d, c);
      }
    }

    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
    geometry.setIndex(indices);
    geometry.computeVertexNormals();

    const material = new THREE.MeshPhongMaterial({
      vertexColors: true,
      side: THREE.DoubleSide,
      shininess: 30,
    });
    scene.add(new THREE.Mesh(geometry, material));

    // Add normal arrows
    normalArrows.forEach((arrow) => scene.add(arrow));
  }, [currentSurface, showCurvatureColors, showNormals]);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;
    return setupScene(container);
  }, [setupScene]);

  useEffect(() => {
    updateScene();
  }, [updateScene]);

  const { minH, maxH, avgH } = curvatureStats;

  return (
    <div className="bg-card rounded-lg border border-border overflow-hidden">
      <div ref={containerRef} className="w-full" style={{ height: 450 }} />

      <div className="p-4 border-t border-border space-y-4">
        {/* Surface selector */}
        <div className="flex flex-wrap gap-2">
          {SURFACES.map((s, idx) => (
            <button
              key={s.name}
              onClick={() => setSurfaceIndex(idx)}
              className={`px-3 py-1.5 rounded-md text-sm font-medium transition-colors ${
                idx === surfaceIndex
                  ? s.isMinimal
                    ? 'bg-green-600 text-white'
                    : 'bg-primary text-primary-foreground'
                  : 'bg-secondary text-foreground/80 hover:bg-gray-200 dark:hover:bg-gray-700'
              }`}
            >
              {s.name}
              {s.isMinimal && ' ✓'}
            </button>
          ))}
        </div>

        {/* Curvature stats */}
        <div className="grid grid-cols-3 gap-4">
          <div className={`rounded-lg p-3 text-center ${Math.abs(minH) < 0.1 ? 'bg-green-50 dark:bg-green-900/30' : 'bg-blue-50 dark:bg-blue-900/30'}`}>
            <div className="text-sm text-muted-foreground">Min H</div>
            <div className="font-mono text-lg">{minH.toFixed(3)}</div>
          </div>
          <div className={`rounded-lg p-3 text-center ${Math.abs(avgH) < 0.1 ? 'bg-green-50 dark:bg-green-900/30' : 'bg-muted/50'}`}>
            <div className="text-sm text-muted-foreground">Avg H</div>
            <div className="font-mono text-lg">{avgH.toFixed(3)}</div>
          </div>
          <div className={`rounded-lg p-3 text-center ${Math.abs(maxH) < 0.1 ? 'bg-green-50 dark:bg-green-900/30' : 'bg-orange-50 dark:bg-orange-900/30'}`}>
            <div className="text-sm text-muted-foreground">Max H</div>
            <div className="font-mono text-lg">{maxH.toFixed(3)}</div>
          </div>
        </div>

        {/* Controls */}
        <div className="flex flex-wrap gap-4">
          <label className="flex items-center gap-2 text-sm text-foreground/80">
            <input
              type="checkbox"
              checked={showCurvatureColors}
              onChange={(e) => setShowCurvatureColors(e.target.checked)}
              className="rounded"
            />
            Color by H
          </label>
          <label className="flex items-center gap-2 text-sm text-foreground/80">
            <input
              type="checkbox"
              checked={showNormals}
              onChange={(e) => setShowNormals(e.target.checked)}
              className="rounded"
            />
            Show Normals
          </label>
        </div>

        {/* Legend */}
        <div className="flex flex-wrap gap-4 text-sm">
          <div className="flex items-center gap-2">
            <div className="w-4 h-4 rounded bg-green-300" />
            <span className="text-muted-foreground">H ≈ 0 (minimal)</span>
          </div>
          <div className="flex items-center gap-2">
            <div className="w-4 h-4 rounded bg-orange-500" />
            <span className="text-muted-foreground">H &gt; 0</span>
          </div>
          <div className="flex items-center gap-2">
            <div className="w-4 h-4 rounded bg-blue-500" />
            <span className="text-muted-foreground">H &lt; 0</span>
          </div>
        </div>

        <p className="text-sm text-muted-foreground italic">
          {currentSurface.description}
        </p>
      </div>
    </div>
  );
}
