'use client';

import React, { useRef, useEffect, useState, useCallback } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { disposeObject3D } from '@/components/shared/disposeThree';
import { FAMOUS_SURFACES } from '@/lib/differential-geometry/surfaces';
import { ParametricSurface } from '@/lib/differential-geometry/types';
import { RangeInput, ToggleButton } from '@/components/shared/DemoControls';

interface SurfaceParametrizationDemoProps {
  className?: string;
}

const SURFACE_OPTIONS = [
  { key: 'sphere', label: 'Sphere', description: 'The classic 2-sphere' },
  { key: 'torus', label: 'Torus', description: 'Donut-shaped surface' },
  { key: 'paraboloid', label: 'Paraboloid', description: 'Bowl shape z = x² + y²' },
  { key: 'saddle', label: 'Saddle', description: 'Hyperbolic paraboloid' },
  { key: 'cylinder', label: 'Cylinder', description: 'Flat Gaussian curvature' },
  { key: 'cone', label: 'Cone', description: 'Developable surface' },
  { key: 'mobiusStrip', label: 'Möbius Strip', description: 'Non-orientable!' },
];

export function SurfaceParametrizationDemo({ className = '' }: SurfaceParametrizationDemoProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const sceneRef = useRef<{
    scene: THREE.Scene;
    camera: THREE.PerspectiveCamera;
    renderer: THREE.WebGLRenderer;
    controls: OrbitControls;
    surfaceMesh: THREE.Mesh | null;
    uLines: THREE.Line[];
    vLines: THREE.Line[];
    hoverPoint: THREE.Mesh | null;
    animationId: number;
    raycaster: THREE.Raycaster;
    mouse: THREE.Vector2;
  } | null>(null);

  const [selectedSurface, setSelectedSurface] = useState('sphere');
  const selectedSurfaceRef = useRef(selectedSurface);
  useEffect(() => { selectedSurfaceRef.current = selectedSurface; }, [selectedSurface]);
  const [gridDensity, setGridDensity] = useState(12);
  const [showSurface, setShowSurface] = useState(true);
  const [showGrid, setShowGrid] = useState(true);
  const [hoverInfo, setHoverInfo] = useState<{ u: number; v: number; x: number; y: number; z: number } | null>(null);

  // Create parameter grid lines
  const createParameterLines = useCallback(
    (surface: ParametricSurface, uCount: number, vCount: number) => {
      const [uMin, uMax] = surface.uDomain;
      const [vMin, vMax] = surface.vDomain;
      const uLines: THREE.Line[] = [];
      const vLines: THREE.Line[] = [];
      const samples = 50;

      // U-lines (constant v, varying u) - Cyan
      for (let j = 0; j <= vCount; j++) {
        const v = vMin + (j / vCount) * (vMax - vMin);
        const points: THREE.Vector3[] = [];

        for (let i = 0; i <= samples; i++) {
          const u = uMin + (i / samples) * (uMax - uMin);
          const pos = surface.position(u, v);
          points.push(new THREE.Vector3(pos.x, pos.y, pos.z));
        }

        const geometry = new THREE.BufferGeometry().setFromPoints(points);
        const material = new THREE.LineBasicMaterial({
          color: 0x06b6d4, // Cyan
          linewidth: 2,
          transparent: true,
          opacity: 0.8,
        });
        uLines.push(new THREE.Line(geometry, material));
      }

      // V-lines (constant u, varying v) - Magenta
      for (let i = 0; i <= uCount; i++) {
        const u = uMin + (i / uCount) * (uMax - uMin);
        const points: THREE.Vector3[] = [];

        for (let j = 0; j <= samples; j++) {
          const v = vMin + (j / samples) * (vMax - vMin);
          const pos = surface.position(u, v);
          points.push(new THREE.Vector3(pos.x, pos.y, pos.z));
        }

        const geometry = new THREE.BufferGeometry().setFromPoints(points);
        const material = new THREE.LineBasicMaterial({
          color: 0xec4899, // Magenta/Pink
          linewidth: 2,
          transparent: true,
          opacity: 0.8,
        });
        vLines.push(new THREE.Line(geometry, material));
      }

      return { uLines, vLines };
    },
    []
  );

  // Create surface mesh
  const createSurfaceMesh = useCallback(
    (surface: ParametricSurface, resolution: number) => {
      const [uMin, uMax] = surface.uDomain;
      const [vMin, vMax] = surface.vDomain;

      const geometry = new THREE.BufferGeometry();
      const positions: number[] = [];
      const normals: number[] = [];
      const uvs: number[] = [];
      const indices: number[] = [];

      const uSegments = resolution;
      const vSegments = resolution;

      // Generate vertices
      for (let i = 0; i <= uSegments; i++) {
        const u = uMin + (i / uSegments) * (uMax - uMin);
        for (let j = 0; j <= vSegments; j++) {
          const v = vMin + (j / vSegments) * (vMax - vMin);
          const pos = surface.position(u, v);
          positions.push(pos.x, pos.y, pos.z);

          // Compute normal
          const h = 0.001;
          const pu = surface.position(u + h, v);
          const pmu = surface.position(u - h, v);
          const pv = surface.position(u, v + h);
          const pmv = surface.position(u, v - h);

          const Su = new THREE.Vector3(
            (pu.x - pmu.x) / (2 * h),
            (pu.y - pmu.y) / (2 * h),
            (pu.z - pmu.z) / (2 * h)
          );
          const Sv = new THREE.Vector3(
            (pv.x - pmv.x) / (2 * h),
            (pv.y - pmv.y) / (2 * h),
            (pv.z - pmv.z) / (2 * h)
          );
          const normal = new THREE.Vector3().crossVectors(Su, Sv).normalize();
          normals.push(normal.x, normal.y, normal.z);

          uvs.push(i / uSegments, j / vSegments);
        }
      }

      // Generate indices
      for (let i = 0; i < uSegments; i++) {
        for (let j = 0; j < vSegments; j++) {
          const a = i * (vSegments + 1) + j;
          const b = a + 1;
          const c = a + (vSegments + 1);
          const d = c + 1;

          indices.push(a, b, c);
          indices.push(b, d, c);
        }
      }

      geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
      geometry.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
      geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
      geometry.setIndex(indices);

      const material = new THREE.MeshStandardMaterial({
        color: 0x8b5cf6,
        metalness: 0.2,
        roughness: 0.6,
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0.85,
      });

      return new THREE.Mesh(geometry, material);
    },
    []
  );

  // Initialize scene
  useEffect(() => {
    if (!containerRef.current) return;

    const container = containerRef.current;
    const width = container.clientWidth;
    const height = 450;

    // Scene
    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x0f172a);

    // Camera
    const camera = new THREE.PerspectiveCamera(50, width / height, 0.1, 100);
    camera.position.set(3, 2, 3);

    // Renderer
    const renderer = new THREE.WebGLRenderer({ antialias: true });
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    container.appendChild(renderer.domElement);

    // Controls
    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.05;
    controls.minDistance = 1.5;
    controls.maxDistance = 12;

    // Lighting
    const ambientLight = new THREE.AmbientLight(0xffffff, 0.5);
    scene.add(ambientLight);

    const directionalLight1 = new THREE.DirectionalLight(0xffffff, 0.8);
    directionalLight1.position.set(5, 10, 5);
    scene.add(directionalLight1);

    const directionalLight2 = new THREE.DirectionalLight(0xffffff, 0.3);
    directionalLight2.position.set(-5, 5, -5);
    scene.add(directionalLight2);

    // Hover point
    const hoverGeometry = new THREE.SphereGeometry(0.06, 16, 16);
    const hoverMaterial = new THREE.MeshBasicMaterial({
      color: 0xffffff,
      transparent: true,
      opacity: 0,
    });
    const hoverPoint = new THREE.Mesh(hoverGeometry, hoverMaterial);
    scene.add(hoverPoint);

    // Glow for hover point
    const glowGeometry = new THREE.SphereGeometry(0.1, 16, 16);
    const glowMaterial = new THREE.MeshBasicMaterial({
      color: 0xfbbf24,
      transparent: true,
      opacity: 0,
    });
    const glowMesh = new THREE.Mesh(glowGeometry, glowMaterial);
    hoverPoint.add(glowMesh);

    // Raycaster for hover
    const raycaster = new THREE.Raycaster();
    const mouse = new THREE.Vector2();

    sceneRef.current = {
      scene,
      camera,
      renderer,
      controls,
      surfaceMesh: null,
      uLines: [],
      vLines: [],
      hoverPoint,
      animationId: 0,
      raycaster,
      mouse,
    };

    // Mouse move handler
    const handleMouseMove = (event: MouseEvent) => {
      if (!sceneRef.current || !containerRef.current) return;

      const rect = containerRef.current.getBoundingClientRect();
      mouse.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
      mouse.y = -((event.clientY - rect.top) / rect.height) * 2 + 1;

      raycaster.setFromCamera(mouse, camera);

      if (sceneRef.current.surfaceMesh) {
        const intersects = raycaster.intersectObject(sceneRef.current.surfaceMesh);

        if (intersects.length > 0) {
          const point = intersects[0].point;
          const uv = intersects[0].uv;

          hoverPoint.position.copy(point);
          (hoverPoint.material as THREE.MeshBasicMaterial).opacity = 1;
          (glowMesh.material as THREE.MeshBasicMaterial).opacity = 0.5;

          if (uv) {
            const surface = FAMOUS_SURFACES[selectedSurfaceRef.current];
            const [uMin, uMax] = surface.uDomain;
            const [vMin, vMax] = surface.vDomain;
            const u = uMin + uv.x * (uMax - uMin);
            const v = vMin + uv.y * (vMax - vMin);

            setHoverInfo({
              u,
              v,
              x: point.x,
              y: point.y,
              z: point.z,
            });
          }
        } else {
          (hoverPoint.material as THREE.MeshBasicMaterial).opacity = 0;
          (glowMesh.material as THREE.MeshBasicMaterial).opacity = 0;
          setHoverInfo(null);
        }
      }
    };

    container.addEventListener('mousemove', handleMouseMove);

    // Animation loop
    const animate = () => {
      if (!sceneRef.current) return;
      controls.update();
      renderer.render(scene, camera);
      sceneRef.current.animationId = requestAnimationFrame(animate);
    };

    animate();

    // Handle resize
    const handleResize = () => {
      if (!sceneRef.current || !containerRef.current) return;
      const newWidth = containerRef.current.clientWidth;
      camera.aspect = newWidth / height;
      camera.updateProjectionMatrix();
      renderer.setSize(newWidth, height);
    };

    window.addEventListener('resize', handleResize);

    return () => {
      window.removeEventListener('resize', handleResize);
      container.removeEventListener('mousemove', handleMouseMove);
      if (sceneRef.current) {
        cancelAnimationFrame(sceneRef.current.animationId);
        sceneRef.current = null;
      }
      controls.dispose();
      disposeObject3D(scene);
      renderer.dispose();
      container.removeChild(renderer.domElement);
    };
  }, []);

  // Update geometry when surface or settings change
  useEffect(() => {
    if (!sceneRef.current) return;

    const { scene, surfaceMesh: oldMesh, uLines: oldULines, vLines: oldVLines } = sceneRef.current;

    // Remove old geometry
    if (oldMesh) {
      scene.remove(oldMesh);
      disposeObject3D(oldMesh);
    }
    [...oldULines, ...oldVLines].forEach((line) => {
      scene.remove(line);
      disposeObject3D(line);
    });

    const surface = FAMOUS_SURFACES[selectedSurface];
    if (!surface) return;

    // Create surface mesh
    if (showSurface) {
      const newMesh = createSurfaceMesh(surface, 48);
      scene.add(newMesh);
      sceneRef.current.surfaceMesh = newMesh;
    } else {
      sceneRef.current.surfaceMesh = null;
    }

    // Create parameter lines
    if (showGrid) {
      const { uLines, vLines } = createParameterLines(surface, gridDensity, gridDensity);
      uLines.forEach((line) => scene.add(line));
      vLines.forEach((line) => scene.add(line));
      sceneRef.current.uLines = uLines;
      sceneRef.current.vLines = vLines;
    } else {
      sceneRef.current.uLines = [];
      sceneRef.current.vLines = [];
    }
  }, [selectedSurface, gridDensity, showSurface, showGrid, createSurfaceMesh, createParameterLines]);

  return (
    <div className={`space-y-4 ${className}`}>
      {/* Controls */}
      <div className="flex flex-wrap gap-4 items-end">
        <div className="flex-1 min-w-[200px]">
          <label className="block text-sm font-medium text-foreground/80 mb-1">
            Surface
          </label>
          <select
            value={selectedSurface}
            onChange={(e) => setSelectedSurface(e.target.value)}
            className="w-full px-3 py-2 bg-card border border-border rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-teal-500"
          >
            {SURFACE_OPTIONS.map((opt) => (
              <option key={opt.key} value={opt.key}>
                {opt.label}
              </option>
            ))}
          </select>
        </div>

        <div className="flex-1 min-w-[150px]">
          <label className="block text-sm font-medium text-foreground/80 mb-1">
            Grid Lines: {gridDensity}
          </label>
          <RangeInput
            min={4}
            max={24}
            step={2}
            value={gridDensity}
            onChange={(e) => setGridDensity(Number(e.target.value))}
            className="w-full"
          />
        </div>

        <div className="flex gap-2">
          <ToggleButton
            pressed={showSurface}
            onPressedChange={() => setShowSurface(!showSurface)}
            tone="violet"
            size="default"
          >
            Surface
          </ToggleButton>
          <ToggleButton
            pressed={showGrid}
            onPressedChange={() => setShowGrid(!showGrid)}
            size="default"
          >
            Grid
          </ToggleButton>
        </div>
      </div>

      {/* 3D Viewer */}
      <div className="relative">
        <div
          ref={containerRef}
          className="w-full h-[450px] rounded-lg overflow-hidden border border-border cursor-crosshair"
        />

        {/* Hover info overlay */}
        {hoverInfo && (
          <div className="absolute top-4 right-4 bg-black/80 text-white px-4 py-3 rounded-lg font-mono text-sm">
            <div className="text-gray-400 text-xs mb-1">Parameters</div>
            <div>
              <span className="text-cyan-400">u</span> = {hoverInfo.u.toFixed(3)}
            </div>
            <div>
              <span className="text-pink-400">v</span> = {hoverInfo.v.toFixed(3)}
            </div>
            <div className="text-gray-400 text-xs mt-2 mb-1">Position</div>
            <div className="text-gray-300">
              ({hoverInfo.x.toFixed(2)}, {hoverInfo.y.toFixed(2)}, {hoverInfo.z.toFixed(2)})
            </div>
          </div>
        )}
      </div>

      {/* Legend */}
      <div className="flex flex-wrap gap-6">
        <div className="flex-1 min-w-[200px]">
          <div className="text-sm font-medium text-foreground/80 mb-2">
            Parameter Grid
          </div>
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <div className="w-8 h-1 rounded bg-cyan-500" />
              <span className="text-sm text-muted-foreground">
                <strong>u-lines</strong> (constant v)
              </span>
            </div>
            <div className="flex items-center gap-2">
              <div className="w-8 h-1 rounded bg-pink-500" />
              <span className="text-sm text-muted-foreground">
                <strong>v-lines</strong> (constant u)
              </span>
            </div>
          </div>
        </div>

        <div className="flex-1 min-w-[200px]">
          <div className="text-sm font-medium text-foreground/80 mb-2">
            {SURFACE_OPTIONS.find((s) => s.key === selectedSurface)?.label}
          </div>
          <p className="text-sm text-muted-foreground">
            {SURFACE_OPTIONS.find((s) => s.key === selectedSurface)?.description}
          </p>
          <p className="text-xs text-gray-500 mt-1">
            {FAMOUS_SURFACES[selectedSurface]?.description}
          </p>
        </div>

        <div className="flex-1 min-w-[200px] bg-muted/50 p-3 rounded-md">
          <div className="text-sm font-medium text-foreground/80 mb-1">
            Parametrization
          </div>
          <div className="font-mono text-sm text-muted-foreground">
            S(u, v) → (x, y, z)
          </div>
          <div className="text-xs text-gray-500 dark:text-gray-500 mt-1">
            Hover over the surface to see coordinates
          </div>
        </div>
      </div>
    </div>
  );
}
