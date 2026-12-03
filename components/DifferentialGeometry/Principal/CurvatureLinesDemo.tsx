'use client';

import React, { useState, useMemo, useRef, useCallback } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { FAMOUS_SURFACES } from '@/lib/differential-geometry/surfaces';
import { principalDirections, isUmbilicPoint, computeFundamentalForms } from '@/lib/differential-geometry/curvature';
import type { ParametricSurface } from '@/lib/differential-geometry/types';
import { RangeInput, ToggleButton } from '@/components/shared/DemoControls';

interface SurfaceOption {
  name: string;
  surface: ParametricSurface;
}

const SURFACES: SurfaceOption[] = [
  { name: 'Torus', surface: FAMOUS_SURFACES.torus },
  { name: 'Saddle', surface: FAMOUS_SURFACES.saddle },
  { name: 'Paraboloid', surface: FAMOUS_SURFACES.paraboloid },
  { name: 'Monkey Saddle', surface: FAMOUS_SURFACES.monkeySaddle },
];

// Integrate a curvature line from a starting point
function traceCurvatureLine(
  surface: ParametricSurface,
  startU: number,
  startV: number,
  principalIndex: 0 | 1,
  direction: 1 | -1,
  maxSteps: number,
  stepSize: number
): THREE.Vector3[] {
  const points: THREE.Vector3[] = [];
  let u = startU;
  let v = startV;

  const { uDomain, vDomain } = surface;

  for (let step = 0; step < maxSteps; step++) {
    // Check bounds
    if (u < uDomain[0] || u > uDomain[1] || v < vDomain[0] || v > vDomain[1]) {
      break;
    }

    const pos = surface.position(u, v);
    points.push(new THREE.Vector3(pos.x, pos.y, pos.z));

    // Check for umbilical point (principal directions undefined)
    const forms = computeFundamentalForms(surface, u, v);
    if (isUmbilicPoint(forms)) {
      break;
    }

    // Get principal direction in parameter space
    const [dir1, dir2] = principalDirections(forms);
    const dir = principalIndex === 0 ? dir1 : dir2;

    // Euler step in parameter space
    u += direction * dir.u * stepSize;
    v += direction * dir.v * stepSize;
  }

  return points;
}

export function CurvatureLinesDemo() {
  const containerRef = useRef<HTMLDivElement>(null);
  const rendererRef = useRef<THREE.WebGLRenderer | null>(null);
  const sceneRef = useRef<THREE.Scene | null>(null);
  const cameraRef = useRef<THREE.PerspectiveCamera | null>(null);
  const controlsRef = useRef<OrbitControls | null>(null);
  const frameRef = useRef<number>(0);

  const [surfaceIndex, setSurfaceIndex] = useState(0);
  const [lineDensity, setLineDensity] = useState(6);
  const [showSurface, setShowSurface] = useState(true);
  const [showK1Lines, setShowK1Lines] = useState(true);
  const [showK2Lines, setShowK2Lines] = useState(true);

  const currentSurface = SURFACES[surfaceIndex];

  // Generate curvature lines
  const { k1Lines, k2Lines, surfaceGeometry } = useMemo(() => {
    const surface = currentSurface.surface;
    const { uDomain, vDomain } = surface;

    const k1LinesData: THREE.Vector3[][] = [];
    const k2LinesData: THREE.Vector3[][] = [];

    // Generate starting points along a grid
    const uStep = (uDomain[1] - uDomain[0]) / lineDensity;
    const vStep = (vDomain[1] - vDomain[0]) / lineDensity;

    for (let i = 0; i <= lineDensity; i++) {
      for (let j = 0; j <= lineDensity; j++) {
        const u = uDomain[0] + i * uStep;
        const v = vDomain[0] + j * vStep;

        // Skip umbilical points
        const forms = computeFundamentalForms(surface, u, v);
        if (isUmbilicPoint(forms)) continue;

        // Trace k1 lines (both directions)
        const k1Forward = traceCurvatureLine(surface, u, v, 0, 1, 100, 0.02);
        const k1Backward = traceCurvatureLine(surface, u, v, 0, -1, 100, 0.02);
        if (k1Forward.length + k1Backward.length > 2) {
          k1LinesData.push([...k1Backward.reverse(), ...k1Forward.slice(1)]);
        }

        // Trace k2 lines (both directions)
        const k2Forward = traceCurvatureLine(surface, u, v, 1, 1, 100, 0.02);
        const k2Backward = traceCurvatureLine(surface, u, v, 1, -1, 100, 0.02);
        if (k2Forward.length + k2Backward.length > 2) {
          k2LinesData.push([...k2Backward.reverse(), ...k2Forward.slice(1)]);
        }
      }
    }

    // Generate surface geometry
    const resolution = 50;
    const positions: number[] = [];
    const indices: number[] = [];
    const colors: number[] = [];

    const uStepSurf = (uDomain[1] - uDomain[0]) / resolution;
    const vStepSurf = (vDomain[1] - vDomain[0]) / resolution;

    for (let i = 0; i <= resolution; i++) {
      for (let j = 0; j <= resolution; j++) {
        const u = uDomain[0] + i * uStepSurf;
        const v = vDomain[0] + j * vStepSurf;
        const pos = surface.position(u, v);
        positions.push(pos.x, pos.y, pos.z);
        colors.push(0.85, 0.85, 0.85);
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

    return { k1Lines: k1LinesData, k2Lines: k2LinesData, surfaceGeometry: geometry };
  }, [currentSurface, lineDensity]);

  // Setup Three.js scene
  const setupScene = useCallback((container: HTMLDivElement) => {
    if (rendererRef.current) {
      rendererRef.current.dispose();
    }
    if (frameRef.current) {
      cancelAnimationFrame(frameRef.current);
    }

    const width = container.clientWidth;
    const height = 500;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x1a1a2e);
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
    controls.dampingFactor = 0.05;
    controlsRef.current = controls;

    const ambientLight = new THREE.AmbientLight(0xffffff, 0.5);
    scene.add(ambientLight);

    const directionalLight = new THREE.DirectionalLight(0xffffff, 0.8);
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

  // Update scene content
  const updateScene = useCallback(() => {
    const scene = sceneRef.current;
    if (!scene) return;

    // Clear existing meshes
    const toRemove: THREE.Object3D[] = [];
    scene.traverse((obj) => {
      if (obj instanceof THREE.Mesh || obj instanceof THREE.Line) {
        toRemove.push(obj);
      }
    });
    toRemove.forEach((obj) => scene.remove(obj));

    // Add surface
    if (showSurface) {
      const surfaceMaterial = new THREE.MeshPhongMaterial({
        vertexColors: true,
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0.5,
      });
      const surfaceMesh = new THREE.Mesh(surfaceGeometry, surfaceMaterial);
      scene.add(surfaceMesh);
    }

    // Add k1 lines (cyan)
    if (showK1Lines) {
      k1Lines.forEach((line) => {
        if (line.length < 2) return;
        const geometry = new THREE.BufferGeometry().setFromPoints(line);
        const material = new THREE.LineBasicMaterial({ color: 0x00cccc, linewidth: 2 });
        const lineObj = new THREE.Line(geometry, material);
        scene.add(lineObj);
      });
    }

    // Add k2 lines (magenta)
    if (showK2Lines) {
      k2Lines.forEach((line) => {
        if (line.length < 2) return;
        const geometry = new THREE.BufferGeometry().setFromPoints(line);
        const material = new THREE.LineBasicMaterial({ color: 0xff66cc, linewidth: 2 });
        const lineObj = new THREE.Line(geometry, material);
        scene.add(lineObj);
      });
    }
  }, [k1Lines, k2Lines, surfaceGeometry, showSurface, showK1Lines, showK2Lines]);

  React.useEffect(() => {
    const container = containerRef.current;
    if (!container) return;
    return setupScene(container);
  }, [setupScene]);

  React.useEffect(() => {
    updateScene();
  }, [updateScene]);

  return (
    <div className="bg-card rounded-lg border border-border overflow-hidden">
      <div ref={containerRef} className="w-full" style={{ height: 500 }} />

      <div className="p-4 border-t border-border space-y-4">
        {/* Surface selector */}
        <div className="flex flex-wrap gap-2">
          {SURFACES.map((s, idx) => (
            <ToggleButton
              pressed={idx === surfaceIndex}
              onPressedChange={() => setSurfaceIndex(idx)}
              size="default"
              key={s.name}
            >
              {s.name}
            </ToggleButton>
          ))}
        </div>

        {/* Controls */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-foreground/80 mb-1">
              Line Density: {lineDensity}
            </label>
            <RangeInput
              min={3}
              max={12}
              value={lineDensity}
              onChange={(e) => setLineDensity(Number(e.target.value))}
              className="w-full"
            />
          </div>

          <div className="flex items-center gap-6">
            <label className="flex items-center gap-2 text-sm text-foreground/80">
              <input
                type="checkbox"
                checked={showSurface}
                onChange={(e) => setShowSurface(e.target.checked)}
                className="rounded"
              />
              Surface
            </label>
            <label className="flex items-center gap-2 text-sm text-foreground/80">
              <input
                type="checkbox"
                checked={showK1Lines}
                onChange={(e) => setShowK1Lines(e.target.checked)}
                className="rounded"
              />
              k₁ Lines
            </label>
            <label className="flex items-center gap-2 text-sm text-foreground/80">
              <input
                type="checkbox"
                checked={showK2Lines}
                onChange={(e) => setShowK2Lines(e.target.checked)}
                className="rounded"
              />
              k₂ Lines
            </label>
          </div>
        </div>

        {/* Legend */}
        <div className="flex flex-wrap gap-4 text-sm">
          <div className="flex items-center gap-2">
            <div className="w-6 h-0.5 bg-cyan-400" />
            <span className="text-muted-foreground">k₁ curvature lines</span>
          </div>
          <div className="flex items-center gap-2">
            <div className="w-6 h-0.5 bg-pink-400" />
            <span className="text-muted-foreground">k₂ curvature lines</span>
          </div>
        </div>

        <p className="text-sm text-muted-foreground">
          Curvature lines are curves on the surface that always point in principal directions.
          They form an orthogonal network (except at umbilical points) and reveal the intrinsic
          geometry of the surface.
        </p>
      </div>
    </div>
  );
}
