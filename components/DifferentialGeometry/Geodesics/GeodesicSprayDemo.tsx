'use client';

import React, { useState, useMemo, useRef, useCallback, useEffect } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { FAMOUS_SURFACES } from '@/lib/differential-geometry/surfaces';
import { integrateGeodesic } from '@/lib/differential-geometry/geodesics';
import { vec2 } from '@/lib/differential-geometry/types';
import type { ParametricSurface } from '@/lib/differential-geometry/types';
import { RangeInput, ToggleButton } from '@/components/shared/DemoControls';

interface SurfaceOption {
  name: string;
  surface: ParametricSurface;
  startU: number;
  startV: number;
}

const SURFACES: SurfaceOption[] = [
  { name: 'Sphere', surface: FAMOUS_SURFACES.sphere, startU: 1, startV: Math.PI / 2 },
  { name: 'Torus', surface: FAMOUS_SURFACES.torus, startU: 0, startV: 0 },
  { name: 'Paraboloid', surface: FAMOUS_SURFACES.paraboloid, startU: 0.5, startV: 0.5 },
  { name: 'Saddle', surface: FAMOUS_SURFACES.saddle, startU: 0, startV: 0 },
];

// Generate colors for geodesic rays using HSL
function rayColor(index: number, total: number): THREE.Color {
  const hue = (index / total) * 360;
  return new THREE.Color(`hsl(${hue}, 80%, 60%)`);
}

export function GeodesicSprayDemo() {
  const containerRef = useRef<HTMLDivElement>(null);
  const rendererRef = useRef<THREE.WebGLRenderer | null>(null);
  const sceneRef = useRef<THREE.Scene | null>(null);
  const cameraRef = useRef<THREE.PerspectiveCamera | null>(null);
  const controlsRef = useRef<OrbitControls | null>(null);
  const frameRef = useRef<number>(0);

  const [surfaceIndex, setSurfaceIndex] = useState(0);
  const [numRays, setNumRays] = useState(24);
  const [rayLength, setRayLength] = useState(300);
  const [showSurface, setShowSurface] = useState(true);

  const currentSurface = SURFACES[surfaceIndex];

  // Compute all geodesic rays
  const geodesicRays = useMemo(() => {
    const { surface, startU, startV } = currentSurface;
    const rays: THREE.Vector3[][] = [];

    for (let i = 0; i < numRays; i++) {
      const angle = (i / numRays) * 2 * Math.PI;
      const vx = Math.cos(angle);
      const vy = Math.sin(angle);

      const position = vec2.create(startU, startV);
      const direction = vec2.create(vx * 0.5, vy * 0.5);

      const result = integrateGeodesic(surface, position, direction, 1.0, 0.01, rayLength);
      const points = result.path3D.map((pos) => {
        return new THREE.Vector3(pos.x, pos.y, pos.z);
      });

      rays.push(points);
    }

    return rays;
  }, [currentSurface, numRays, rayLength]);

  // Setup scene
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

    const directionalLight = new THREE.DirectionalLight(0xffffff, 0.7);
    directionalLight.position.set(5, 5, 5);
    scene.add(directionalLight);

    // Animation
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

    const { surface, startU, startV } = currentSurface;
    const { uDomain, vDomain } = surface;

    // Surface mesh
    if (showSurface) {
      const resolution = 50;
      const positions: number[] = [];
      const indices: number[] = [];
      const colors: number[] = [];

      const uStep = (uDomain[1] - uDomain[0]) / resolution;
      const vStep = (vDomain[1] - vDomain[0]) / resolution;

      for (let i = 0; i <= resolution; i++) {
        for (let j = 0; j <= resolution; j++) {
          const u = uDomain[0] + i * uStep;
          const v = vDomain[0] + j * vStep;
          const pos = surface.position(u, v);
          positions.push(pos.x, pos.y, pos.z);
          colors.push(0.2, 0.25, 0.35);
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

      const surfaceGeom = new THREE.BufferGeometry();
      surfaceGeom.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
      surfaceGeom.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
      surfaceGeom.setIndex(indices);
      surfaceGeom.computeVertexNormals();

      const surfaceMat = new THREE.MeshPhongMaterial({
        vertexColors: true,
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0.6,
      });
      scene.add(new THREE.Mesh(surfaceGeom, surfaceMat));
    }

    // Start point marker
    const startPos = surface.position(startU, startV);
    const markerGeom = new THREE.SphereGeometry(0.06, 16, 16);
    const markerMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
    const marker = new THREE.Mesh(markerGeom, markerMat);
    marker.position.set(startPos.x, startPos.y, startPos.z);
    scene.add(marker);

    // Geodesic rays
    geodesicRays.forEach((ray, idx) => {
      if (ray.length < 2) return;

      const color = rayColor(idx, numRays);
      const geometry = new THREE.BufferGeometry().setFromPoints(ray);
      const material = new THREE.LineBasicMaterial({
        color,
        transparent: true,
        opacity: 0.85,
      });
      scene.add(new THREE.Line(geometry, material));
    });
  }, [currentSurface, geodesicRays, numRays, showSurface]);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;
    return setupScene(container);
  }, [setupScene]);

  useEffect(() => {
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
              Number of Rays: {numRays}
            </label>
            <RangeInput
              min={8}
              max={48}
              step={4}
              value={numRays}
              onChange={(e) => setNumRays(Number(e.target.value))}
              className="w-full"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-foreground/80 mb-1">
              Ray Length: {rayLength}
            </label>
            <RangeInput
              min={100}
              max={800}
              step={50}
              value={rayLength}
              onChange={(e) => setRayLength(Number(e.target.value))}
              className="w-full"
            />
          </div>

          <div className="flex items-center">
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

        <p className="text-sm text-muted-foreground">
          Geodesics fired in all directions from a single point create a &ldquo;spray&rdquo; pattern.
          On a sphere, they all meet again at the antipodal point. On other surfaces, they diverge
          or focus based on the curvature.
        </p>
      </div>
    </div>
  );
}
