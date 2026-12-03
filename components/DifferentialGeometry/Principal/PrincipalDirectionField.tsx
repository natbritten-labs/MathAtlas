'use client';

import React, { useState, useMemo, useRef, useCallback } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { FAMOUS_SURFACES } from '@/lib/differential-geometry/surfaces';
import { computeFundamentalForms, principalCurvatures, principalDirections, isUmbilicPoint } from '@/lib/differential-geometry/curvature';
import { vec3 } from '@/lib/differential-geometry/types';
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
  { name: 'Sphere', surface: FAMOUS_SURFACES.sphere },
];

export function PrincipalDirectionField() {
  const containerRef = useRef<HTMLDivElement>(null);
  const rendererRef = useRef<THREE.WebGLRenderer | null>(null);
  const sceneRef = useRef<THREE.Scene | null>(null);
  const cameraRef = useRef<THREE.PerspectiveCamera | null>(null);
  const controlsRef = useRef<OrbitControls | null>(null);
  const frameRef = useRef<number>(0);

  const [surfaceIndex, setSurfaceIndex] = useState(0);
  const [gridDensity, setGridDensity] = useState(8);
  const [showSurface, setShowSurface] = useState(true);
  const [crossScale, setCrossScale] = useState(0.15);

  const currentSurface = SURFACES[surfaceIndex];

  // Compute principal direction crosses
  const { crosses, surfaceGeometry } = useMemo(() => {
    const surface = currentSurface.surface;
    const crossesData: {
      position: THREE.Vector3;
      dir1: THREE.Vector3;
      dir2: THREE.Vector3;
      k1: number;
      k2: number;
      isUmbilic: boolean;
    }[] = [];

    // Generate crosses at grid points
    const { uDomain, vDomain } = surface;
    const uStep = (uDomain[1] - uDomain[0]) / gridDensity;
    const vStep = (vDomain[1] - vDomain[0]) / gridDensity;

    for (let i = 1; i < gridDensity; i++) {
      for (let j = 1; j < gridDensity; j++) {
        const u = uDomain[0] + i * uStep;
        const v = vDomain[0] + j * vStep;

        const pos = surface.position(u, v);
        const forms = computeFundamentalForms(surface, u, v);
        const [k1, k2] = principalCurvatures(forms);
        const [dir1, dir2] = principalDirections(forms);
        const umbilic = isUmbilicPoint(forms);

        // Convert principal directions from (du, dv) to world space
        const h = 0.001;
        const Su = vec3.scale(
          vec3.sub(surface.position(u + h, v), surface.position(u - h, v)),
          0.5 / h
        );
        const Sv = vec3.scale(
          vec3.sub(surface.position(u, v + h), surface.position(u, v - h)),
          0.5 / h
        );

        // Principal direction 1 in world space
        const worldDir1 = vec3.normalize(
          vec3.add(
            vec3.scale(Su, dir1.u),
            vec3.scale(Sv, dir1.v)
          )
        );

        // Principal direction 2 in world space
        const worldDir2 = vec3.normalize(
          vec3.add(
            vec3.scale(Su, dir2.u),
            vec3.scale(Sv, dir2.v)
          )
        );

        crossesData.push({
          position: new THREE.Vector3(pos.x, pos.y, pos.z),
          dir1: new THREE.Vector3(worldDir1.x, worldDir1.y, worldDir1.z),
          dir2: new THREE.Vector3(worldDir2.x, worldDir2.y, worldDir2.z),
          k1,
          k2,
          isUmbilic: umbilic,
        });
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
        colors.push(0.7, 0.7, 0.7); // Gray surface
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

    return { crosses: crossesData, surfaceGeometry: geometry };
  }, [currentSurface, gridDensity]);

  // Setup Three.js scene
  const setupScene = useCallback((container: HTMLDivElement) => {
    // Cleanup existing
    if (rendererRef.current) {
      rendererRef.current.dispose();
    }
    if (frameRef.current) {
      cancelAnimationFrame(frameRef.current);
    }

    const width = container.clientWidth;
    const height = 500;

    // Scene
    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x1a1a2e);
    sceneRef.current = scene;

    // Camera
    const camera = new THREE.PerspectiveCamera(50, width / height, 0.1, 100);
    camera.position.set(3, 2, 3);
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
    controlsRef.current = controls;

    // Lighting
    const ambientLight = new THREE.AmbientLight(0xffffff, 0.4);
    scene.add(ambientLight);

    const directionalLight = new THREE.DirectionalLight(0xffffff, 0.8);
    directionalLight.position.set(5, 5, 5);
    scene.add(directionalLight);

    const backLight = new THREE.DirectionalLight(0xffffff, 0.3);
    backLight.position.set(-5, -3, -5);
    scene.add(backLight);

    // Animation loop
    const animate = () => {
      frameRef.current = requestAnimationFrame(animate);
      controls.update();
      renderer.render(scene, camera);
    };
    animate();

    // Handle resize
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

    // Clear existing meshes (keep lights)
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
        opacity: 0.6,
      });
      const surfaceMesh = new THREE.Mesh(surfaceGeometry, surfaceMaterial);
      scene.add(surfaceMesh);
    }

    // Add principal direction crosses
    crosses.forEach((cross) => {
      const scale = crossScale;

      if (cross.isUmbilic) {
        // Umbilical point: draw a yellow circle
        const circleGeometry = new THREE.RingGeometry(scale * 0.4, scale * 0.5, 16);
        const circleMaterial = new THREE.MeshBasicMaterial({
          color: 0xffff00,
          side: THREE.DoubleSide,
        });
        const circleMesh = new THREE.Mesh(circleGeometry, circleMaterial);
        circleMesh.position.copy(cross.position);
        // Orient circle to face the camera (billboarding done via lookAt approximation)
        circleMesh.lookAt(
          cross.position.x + cross.dir1.x,
          cross.position.y + cross.dir1.y,
          cross.position.z + cross.dir1.z
        );
        scene.add(circleMesh);
      } else {
        // Non-umbilical: draw cross with colors based on curvature magnitude
        const k1Color = cross.k1 > 0 ? 0xff4444 : 0x4444ff; // Red positive, blue negative
        const k2Color = cross.k2 > 0 ? 0xff8888 : 0x8888ff; // Lighter version

        // Direction 1 line (k1)
        const points1 = [
          cross.position.clone().sub(cross.dir1.clone().multiplyScalar(scale)),
          cross.position.clone().add(cross.dir1.clone().multiplyScalar(scale)),
        ];
        const geometry1 = new THREE.BufferGeometry().setFromPoints(points1);
        const material1 = new THREE.LineBasicMaterial({ color: k1Color, linewidth: 2 });
        const line1 = new THREE.Line(geometry1, material1);
        scene.add(line1);

        // Direction 2 line (k2)
        const points2 = [
          cross.position.clone().sub(cross.dir2.clone().multiplyScalar(scale)),
          cross.position.clone().add(cross.dir2.clone().multiplyScalar(scale)),
        ];
        const geometry2 = new THREE.BufferGeometry().setFromPoints(points2);
        const material2 = new THREE.LineBasicMaterial({ color: k2Color, linewidth: 2 });
        const line2 = new THREE.Line(geometry2, material2);
        scene.add(line2);
      }
    });
  }, [crosses, surfaceGeometry, showSurface, crossScale]);

  // Initialize and update
  React.useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const cleanup = setupScene(container);
    return cleanup;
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
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div>
            <label className="block text-sm font-medium text-foreground/80 mb-1">
              Grid Density: {gridDensity}
            </label>
            <RangeInput
              min={4}
              max={15}
              value={gridDensity}
              onChange={(e) => setGridDensity(Number(e.target.value))}
              className="w-full"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-foreground/80 mb-1">
              Cross Size: {crossScale.toFixed(2)}
            </label>
            <RangeInput
              min={0.05}
              max={0.3}
              step={0.01}
              value={crossScale}
              onChange={(e) => setCrossScale(Number(e.target.value))}
              className="w-full"
            />
          </div>

          <div className="flex items-center gap-4">
            <label className="flex items-center gap-2 text-sm text-foreground/80">
              <input
                type="checkbox"
                checked={showSurface}
                onChange={(e) => setShowSurface(e.target.checked)}
                className="rounded"
              />
              Show Surface
            </label>
          </div>
        </div>

        {/* Legend */}
        <div className="flex flex-wrap gap-4 text-sm">
          <div className="flex items-center gap-2">
            <div className="w-4 h-1 bg-red-500" />
            <span className="text-muted-foreground">k₁ direction (positive)</span>
          </div>
          <div className="flex items-center gap-2">
            <div className="w-4 h-1 bg-blue-500" />
            <span className="text-muted-foreground">k₁ direction (negative)</span>
          </div>
          <div className="flex items-center gap-2">
            <div className="w-3 h-3 rounded-full bg-yellow-400" />
            <span className="text-muted-foreground">Umbilical point (k₁ = k₂)</span>
          </div>
        </div>
      </div>
    </div>
  );
}
