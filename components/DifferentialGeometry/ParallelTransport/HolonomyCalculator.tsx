'use client';

import React, { useState, useMemo, useRef, useCallback, useEffect } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { FAMOUS_SURFACES } from '@/lib/differential-geometry/surfaces';
import { computeHolonomy } from '@/lib/differential-geometry/parallel-transport';
import { vec2 } from '@/lib/differential-geometry/types';
import type { ParametricSurface, Vec2 } from '@/lib/differential-geometry/types';
import { ToggleButton } from '@/components/shared/DemoControls';

interface LoopPreset {
  name: string;
  path: Vec2[];
  description: string;
}

interface SurfaceOption {
  name: string;
  surface: ParametricSurface;
  loops: LoopPreset[];
}

// Generate a circular loop in parameter space
function circularLoop(centerU: number, centerV: number, radius: number, points: number): Vec2[] {
  const path: Vec2[] = [];
  for (let i = 0; i <= points; i++) {
    const angle = (i / points) * 2 * Math.PI;
    path.push(vec2.create(
      centerU + radius * Math.cos(angle),
      centerV + radius * Math.sin(angle)
    ));
  }
  return path;
}

// Generate a rectangular loop
function rectangularLoop(u1: number, v1: number, u2: number, v2: number, pointsPerSide: number): Vec2[] {
  const path: Vec2[] = [];
  // Bottom
  for (let i = 0; i <= pointsPerSide; i++) {
    path.push(vec2.create(u1 + (u2 - u1) * (i / pointsPerSide), v1));
  }
  // Right
  for (let i = 1; i <= pointsPerSide; i++) {
    path.push(vec2.create(u2, v1 + (v2 - v1) * (i / pointsPerSide)));
  }
  // Top
  for (let i = 1; i <= pointsPerSide; i++) {
    path.push(vec2.create(u2 - (u2 - u1) * (i / pointsPerSide), v2));
  }
  // Left
  for (let i = 1; i <= pointsPerSide; i++) {
    path.push(vec2.create(u1, v2 - (v2 - v1) * (i / pointsPerSide)));
  }
  return path;
}

const SURFACES: SurfaceOption[] = [
  {
    name: 'Sphere',
    surface: FAMOUS_SURFACES.sphere,
    loops: [
      { name: 'Small Loop', path: circularLoop(1, Math.PI / 2, 0.3, 40), description: 'Small area, small holonomy' },
      { name: 'Large Loop', path: circularLoop(1, Math.PI / 2, 0.8, 40), description: 'Larger area, larger holonomy' },
      { name: 'Near Pole', path: circularLoop(0, 0.3, 0.2, 40), description: 'Loop near the pole' },
    ],
  },
  {
    name: 'Torus',
    surface: FAMOUS_SURFACES.torus,
    loops: [
      { name: 'Small Loop', path: circularLoop(Math.PI, 0.5, 0.3, 40), description: 'Outer region (K > 0)' },
      { name: 'Inner Loop', path: circularLoop(Math.PI, Math.PI, 0.3, 40), description: 'Inner region (K < 0)' },
      { name: 'Rectangle', path: rectangularLoop(0.5, 0.2, 2, 1, 20), description: 'Rectangular path' },
    ],
  },
  {
    name: 'Saddle',
    surface: FAMOUS_SURFACES.saddle,
    loops: [
      { name: 'Center Loop', path: circularLoop(0, 0, 0.3, 40), description: 'Loop around saddle point' },
      { name: 'Offset Loop', path: circularLoop(0.5, 0.5, 0.3, 40), description: 'Offset from center' },
      { name: 'Large Loop', path: circularLoop(0, 0, 0.8, 40), description: 'Large area, more holonomy' },
    ],
  },
];

export function HolonomyCalculator() {
  const containerRef = useRef<HTMLDivElement>(null);
  const rendererRef = useRef<THREE.WebGLRenderer | null>(null);
  const sceneRef = useRef<THREE.Scene | null>(null);
  const cameraRef = useRef<THREE.PerspectiveCamera | null>(null);
  const controlsRef = useRef<OrbitControls | null>(null);
  const frameRef = useRef<number>(0);

  const [surfaceIndex, setSurfaceIndex] = useState(0);
  const [loopIndex, setLoopIndex] = useState(0);
  const [showSurface, setShowSurface] = useState(true);

  const currentSurface = SURFACES[surfaceIndex];
  const currentLoop = currentSurface.loops[loopIndex] || currentSurface.loops[0];

  // Compute holonomy
  const holonomyData = useMemo(() => {
    const { surface } = currentSurface;
    const path = currentLoop.path;

    const holonomyAngle = computeHolonomy(surface, path);

    // Convert path to 3D
    const path3D = path.map((p) => {
      const pos = surface.position(p.u, p.v);
      return new THREE.Vector3(pos.x, pos.y, pos.z);
    });

    return {
      holonomyAngle,
      path3D,
    };
  }, [currentSurface, currentLoop]);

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

    const directionalLight = new THREE.DirectionalLight(0xffffff, 0.7);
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
      if (obj instanceof THREE.Mesh || obj instanceof THREE.Line) {
        toRemove.push(obj);
      }
    });
    toRemove.forEach((obj) => scene.remove(obj));

    const { surface } = currentSurface;
    const { uDomain, vDomain } = surface;

    // Surface
    if (showSurface) {
      const resolution = 50;
      const positions: number[] = [];
      const indices: number[] = [];

      const uStep = (uDomain[1] - uDomain[0]) / resolution;
      const vStep = (vDomain[1] - vDomain[0]) / resolution;

      for (let i = 0; i <= resolution; i++) {
        for (let j = 0; j <= resolution; j++) {
          const u = uDomain[0] + i * uStep;
          const v = vDomain[0] + j * vStep;
          const pos = surface.position(u, v);
          positions.push(pos.x, pos.y, pos.z);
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
      surfaceGeom.setIndex(indices);
      surfaceGeom.computeVertexNormals();

      const surfaceMat = new THREE.MeshPhongMaterial({
        color: 0x334455,
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0.5,
      });
      scene.add(new THREE.Mesh(surfaceGeom, surfaceMat));
    }

    const { path3D, holonomyAngle } = holonomyData;

    // Draw loop
    if (path3D.length > 1) {
      // Color based on holonomy sign
      const loopColor = holonomyAngle > 0 ? 0x00ff88 : holonomyAngle < 0 ? 0xff8800 : 0xffff00;
      const loopGeom = new THREE.BufferGeometry().setFromPoints(path3D);
      const loopMat = new THREE.LineBasicMaterial({ color: loopColor, linewidth: 2 });
      scene.add(new THREE.Line(loopGeom, loopMat));

      // Mark start point
      const startGeom = new THREE.SphereGeometry(0.05, 12, 12);
      const startMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
      const startMesh = new THREE.Mesh(startGeom, startMat);
      startMesh.position.copy(path3D[0]);
      scene.add(startMesh);
    }
  }, [currentSurface, holonomyData, showSurface]);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;
    return setupScene(container);
  }, [setupScene]);

  useEffect(() => {
    updateScene();
  }, [updateScene]);

  // Reset loop index when surface changes
  useEffect(() => {
    setLoopIndex(0);
  }, [surfaceIndex]);

  const { holonomyAngle } = holonomyData;
  const angleDeg = (holonomyAngle * 180) / Math.PI;

  return (
    <div className="bg-card rounded-lg border border-border overflow-hidden">
      <div ref={containerRef} className="w-full" style={{ height: 450 }} />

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

        {/* Loop selector */}
        <div className="flex flex-wrap gap-2">
          {currentSurface.loops.map((loop, idx) => (
            <ToggleButton
              pressed={idx === loopIndex}
              onPressedChange={() => setLoopIndex(idx)}
              tone="cyan"
              size="default"
              key={loop.name}
            >
              {loop.name}
            </ToggleButton>
          ))}
        </div>

        {/* Holonomy result */}
        <div
          className={`rounded-lg p-4 text-center ${
            holonomyAngle > 0.01
              ? 'bg-green-50 dark:bg-green-900/30'
              : holonomyAngle < -0.01
              ? 'bg-orange-50 dark:bg-orange-900/30'
              : 'bg-muted/50'
          }`}
        >
          <div className="text-sm text-muted-foreground">Holonomy Angle</div>
          <div className="font-mono text-3xl text-foreground">
            {angleDeg > 0 ? '+' : ''}{angleDeg.toFixed(2)}°
          </div>
          <div className="text-sm text-muted-foreground mt-1">
            {currentLoop.description}
          </div>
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

        <p className="text-sm text-muted-foreground">
          The holonomy angle is the total rotation of a parallel-transported vector after
          traversing a closed loop. It equals ∫∫<sub>R</sub> K dA by the Gauss-Bonnet theorem.
        </p>
      </div>
    </div>
  );
}
