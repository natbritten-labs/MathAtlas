'use client';

import React, { useRef, useEffect, useState, useCallback } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { RangeInput } from '@/components/shared/DemoControls';

// ---------------------------------------------------------------------------
// Embedding Diagram
//
// 3D visualization of the Schwarzschild embedding:
//   z(r) = 2 * sqrt(2M * (r - 2M))   for r >= 2M
//
// Uses raw Three.js with OrbitControls. Mass slider changes well depth.
// Event horizon, photon sphere, and ISCO are shown as colored rings.
// ---------------------------------------------------------------------------

/** Generate the embedding surface geometry as a ParametricGeometry-like mesh. */
function createEmbeddingSurface(
  M: number,
  radialSegments: number = 80,
  thetaSegments: number = 64,
): THREE.BufferGeometry {
  const rs = 2 * M;
  const rMin = rs * 1.01; // just outside horizon
  const rMax = rs * 8;

  const positions: number[] = [];
  const indices: number[] = [];

  for (let i = 0; i <= radialSegments; i++) {
    const t = i / radialSegments;
    const r = rMin + t * (rMax - rMin);
    const z = 2 * Math.sqrt(Math.max(0, 2 * M * (r - rs)));

    for (let j = 0; j <= thetaSegments; j++) {
      const theta = (j / thetaSegments) * Math.PI * 2;
      const x = r * Math.cos(theta);
      const y = r * Math.sin(theta);
      positions.push(x, -z, y); // flip z down to make a "well"
    }
  }

  // Build index buffer
  for (let i = 0; i < radialSegments; i++) {
    for (let j = 0; j < thetaSegments; j++) {
      const a = i * (thetaSegments + 1) + j;
      const b = a + 1;
      const c = (i + 1) * (thetaSegments + 1) + j;
      const d = c + 1;

      indices.push(a, c, b);
      indices.push(b, c, d);
    }
  }

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute(
    'position',
    new THREE.Float32BufferAttribute(positions, 3),
  );
  geometry.setIndex(indices);
  geometry.computeVertexNormals();

  return geometry;
}

/** Create a ring at a given radius on the embedding surface. */
function createRing(
  radius: number,
  M: number,
  color: number,
  lineWidth: number = 2,
): THREE.Line {
  const rs = 2 * M;
  const z =
    radius > rs
      ? 2 * Math.sqrt(Math.max(0, 2 * M * (radius - rs)))
      : 0;
  const points: THREE.Vector3[] = [];
  const segments = 128;

  for (let i = 0; i <= segments; i++) {
    const theta = (i / segments) * Math.PI * 2;
    points.push(
      new THREE.Vector3(
        radius * Math.cos(theta),
        -z - 0.05, // slightly above surface
        radius * Math.sin(theta),
      ),
    );
  }

  const geometry = new THREE.BufferGeometry().setFromPoints(points);
  const material = new THREE.LineBasicMaterial({ color, linewidth: lineWidth });
  return new THREE.Line(geometry, material);
}

export function EmbeddingDiagram() {
  const containerRef = useRef<HTMLDivElement>(null);
  const rendererRef = useRef<THREE.WebGLRenderer | null>(null);
  const sceneRef = useRef<THREE.Scene | null>(null);
  const cameraRef = useRef<THREE.PerspectiveCamera | null>(null);
  const controlsRef = useRef<OrbitControls | null>(null);
  const surfaceRef = useRef<THREE.Mesh | null>(null);
  const ringsRef = useRef<THREE.Group | null>(null);
  const frameRef = useRef(0);
  const [mass, setMass] = useState(1.0);

  // Initialize Three.js scene
  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    // Scene
    const scene = new THREE.Scene();
    scene.background = new THREE.Color('#0a0a1a');
    sceneRef.current = scene;

    // Camera
    const camera = new THREE.PerspectiveCamera(
      50,
      container.clientWidth / container.clientHeight,
      0.1,
      1000,
    );
    camera.position.set(20, 15, 20);
    camera.lookAt(0, -5, 0);
    cameraRef.current = camera;

    // Renderer
    const renderer = new THREE.WebGLRenderer({
      antialias: true,
      alpha: false,
    });
    renderer.setPixelRatio(window.devicePixelRatio);
    renderer.setSize(container.clientWidth, container.clientHeight);
    container.appendChild(renderer.domElement);
    rendererRef.current = renderer;

    // Controls
    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.08;
    controls.target.set(0, -5, 0);
    controls.minDistance = 8;
    controls.maxDistance = 60;
    controls.update();
    controlsRef.current = controls;

    // Lights
    const ambient = new THREE.AmbientLight(0xffffff, 0.4);
    scene.add(ambient);
    const point1 = new THREE.PointLight(0xf59e0b, 0.8, 100);
    point1.position.set(15, 20, 15);
    scene.add(point1);
    const point2 = new THREE.PointLight(0x3b82f6, 0.3, 100);
    point2.position.set(-15, 10, -15);
    scene.add(point2);

    // Grid helper on the flat plane (z=0)
    const gridHelper = new THREE.GridHelper(40, 20, 0x1e1e3a, 0x1e1e3a);
    scene.add(gridHelper);

    // Rings group
    const ringsGroup = new THREE.Group();
    scene.add(ringsGroup);
    ringsRef.current = ringsGroup;

    // Animation loop
    const animate = () => {
      frameRef.current = requestAnimationFrame(animate);
      controls.update();
      renderer.render(scene, camera);
    };
    animate();

    // Resize handler
    const handleResize = () => {
      if (!container) return;
      const w = container.clientWidth;
      const h = container.clientHeight;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    const ro = new ResizeObserver(handleResize);
    ro.observe(container);

    return () => {
      cancelAnimationFrame(frameRef.current);
      ro.disconnect();
      controls.dispose();
      renderer.dispose();
      if (container.contains(renderer.domElement)) {
        container.removeChild(renderer.domElement);
      }
    };
  }, []);

  // Update the surface when mass changes
  const updateSurface = useCallback(
    (M: number) => {
      const scene = sceneRef.current;
      if (!scene) return;

      // Remove old surface
      if (surfaceRef.current) {
        scene.remove(surfaceRef.current);
        surfaceRef.current.geometry.dispose();
        (surfaceRef.current.material as THREE.Material).dispose();
      }

      // Create new surface
      const geometry = createEmbeddingSurface(M);
      const material = new THREE.MeshPhongMaterial({
        color: 0xf59e0b,
        wireframe: true,
        transparent: true,
        opacity: 0.6,
        side: THREE.DoubleSide,
      });
      const mesh = new THREE.Mesh(geometry, material);
      scene.add(mesh);
      surfaceRef.current = mesh;

      // Update rings
      const ringsGroup = ringsRef.current;
      if (ringsGroup) {
        // Clear old rings
        while (ringsGroup.children.length > 0) {
          const child = ringsGroup.children[0];
          ringsGroup.remove(child);
          if (child instanceof THREE.Line) {
            child.geometry.dispose();
            (child.material as THREE.Material).dispose();
          }
        }

        // Event horizon: r = 2M (red)
        const ehRing = createRing(2 * M, M, 0xef4444);
        ringsGroup.add(ehRing);

        // Photon sphere: r = 3M (amber)
        const psRing = createRing(3 * M, M, 0xfbbf24);
        ringsGroup.add(psRing);

        // ISCO: r = 6M (cyan)
        const iscoRing = createRing(6 * M, M, 0x22d3ee);
        ringsGroup.add(iscoRing);
      }
    },
    [],
  );

  // Update surface when mass changes
  useEffect(() => {
    updateSurface(mass);
  }, [mass, updateSurface]);

  return (
    <div className="bg-card rounded-lg border border-border overflow-hidden">
      {/* 3D viewport */}
      <div className="relative" style={{ height: 480 }}>
        <div ref={containerRef} className="w-full h-full bg-[#0a0a1a]" />

        {/* Legend overlay */}
        <div className="absolute top-3 left-3 bg-black/60 backdrop-blur-sm rounded px-3 py-2 text-xs space-y-1 pointer-events-none">
          <div className="text-gray-300 font-medium mb-1">
            Schwarzschild Embedding
          </div>
          <div className="flex items-center gap-2">
            <span className="inline-block w-3 h-0.5 bg-red-500 rounded" />
            <span className="text-red-400">Event horizon (r = 2M)</span>
          </div>
          <div className="flex items-center gap-2">
            <span className="inline-block w-3 h-0.5 bg-amber-400 rounded" />
            <span className="text-amber-400">Photon sphere (r = 3M)</span>
          </div>
          <div className="flex items-center gap-2">
            <span className="inline-block w-3 h-0.5 bg-cyan-400 rounded" />
            <span className="text-cyan-400">ISCO (r = 6M)</span>
          </div>
        </div>

        {/* Equation overlay */}
        <div className="absolute top-3 right-3 bg-black/60 backdrop-blur-sm rounded px-3 py-2 text-xs pointer-events-none">
          <div className="text-amber-400 font-mono">
            z(r) = 2{'\u221A'}(2M(r - 2M))
          </div>
          <div className="text-gray-500 mt-1">
            M = {mass.toFixed(2)}
          </div>
        </div>
      </div>

      {/* Controls */}
      <div className="p-4 border-t border-border bg-muted/50 space-y-3">
        <div>
          <label className="block text-sm font-medium text-foreground/80 mb-1">
            Mass M: {mass.toFixed(2)}
          </label>
          <RangeInput
            min={0.3}
            max={3.0}
            step={0.1}
            value={mass}
            onChange={(e) => setMass(Number(e.target.value))}
            className="w-full"
          />
          <div className="flex justify-between text-xs text-gray-500 mt-0.5">
            <span>0.3</span>
            <span>3.0</span>
          </div>
        </div>

        <p className="text-xs text-muted-foreground">
          The Flamm paraboloid embeds the spatial Schwarzschild geometry into 3D
          Euclidean space. The depth of the funnel is proportional to the mass.
          Drag to rotate, scroll to zoom.
        </p>

        {/* Readouts */}
        <div className="grid grid-cols-3 gap-2 text-xs font-mono bg-gray-100 dark:bg-gray-900/60 rounded p-2">
          <div>
            <span className="text-gray-500 block">r<sub>s</sub></span>
            <span className="text-red-400">{(2 * mass).toFixed(2)}M</span>
          </div>
          <div>
            <span className="text-gray-500 block">r<sub>ph</sub></span>
            <span className="text-amber-400">{(3 * mass).toFixed(2)}M</span>
          </div>
          <div>
            <span className="text-gray-500 block">r<sub>isco</sub></span>
            <span className="text-cyan-400">{(6 * mass).toFixed(2)}M</span>
          </div>
        </div>
      </div>
    </div>
  );
}
