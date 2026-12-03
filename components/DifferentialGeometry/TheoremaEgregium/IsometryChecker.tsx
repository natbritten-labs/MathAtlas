'use client';

import React, { useState, useMemo, useRef, useCallback, useEffect } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { disposeObject3D } from '@/components/shared/disposeThree';
import { computeFundamentalForms, gaussianCurvature } from '@/lib/differential-geometry/curvature';
import type { ParametricSurface, Vec3 } from '@/lib/differential-geometry/types';

// Cylinder (K = 0)
const cylinder: ParametricSurface = {
  name: 'Cylinder',
  position: (u: number, v: number): Vec3 => ({
    x: Math.cos(u),
    y: Math.sin(u),
    z: v,
  }),
  uDomain: [0, 2 * Math.PI] as [number, number],
  vDomain: [-1, 1] as [number, number],
};

// Plane (K = 0)
const plane: ParametricSurface = {
  name: 'Plane',
  position: (u: number, v: number): Vec3 => ({
    x: u,
    y: v,
    z: 0,
  }),
  uDomain: [-2, 2] as [number, number],
  vDomain: [-1, 1] as [number, number],
};

// Sphere (K = 1)
const sphere: ParametricSurface = {
  name: 'Sphere',
  position: (u: number, v: number): Vec3 => ({
    x: Math.sin(v) * Math.cos(u),
    y: Math.sin(v) * Math.sin(u),
    z: Math.cos(v),
  }),
  uDomain: [0, 2 * Math.PI] as [number, number],
  vDomain: [0.2, Math.PI - 0.2] as [number, number],
};

// Cone (K = 0)
const cone: ParametricSurface = {
  name: 'Cone',
  position: (u: number, v: number): Vec3 => ({
    x: v * Math.cos(u),
    y: v * Math.sin(u),
    z: v,
  }),
  uDomain: [0, 2 * Math.PI] as [number, number],
  vDomain: [0.2, 1.5] as [number, number],
};

interface SurfacePair {
  name: string;
  surface1: ParametricSurface;
  surface2: ParametricSurface;
  isIsometric: boolean;
  explanation: string;
}

const PAIRS: SurfacePair[] = [
  {
    name: 'Cylinder ↔ Plane',
    surface1: cylinder,
    surface2: plane,
    isIsometric: true,
    explanation: 'Both have K = 0. You can unroll a cylinder into a plane without stretching!',
  },
  {
    name: 'Cone ↔ Plane',
    surface1: cone,
    surface2: plane,
    isIsometric: true,
    explanation: 'Both have K = 0. A cone can be cut and flattened without distortion.',
  },
  {
    name: 'Sphere ↔ Plane',
    surface1: sphere,
    surface2: plane,
    isIsometric: false,
    explanation: 'K = 1 vs K = 0. Impossible! This is why flat maps always distort.',
  },
  {
    name: 'Sphere ↔ Cylinder',
    surface1: sphere,
    surface2: cylinder,
    isIsometric: false,
    explanation: 'K = 1 vs K = 0. A sphere cannot be wrapped onto a cylinder without stretching.',
  },
];

export function IsometryChecker() {
  const container1Ref = useRef<HTMLDivElement>(null);
  const container2Ref = useRef<HTMLDivElement>(null);
  const renderer1Ref = useRef<THREE.WebGLRenderer | null>(null);
  const renderer2Ref = useRef<THREE.WebGLRenderer | null>(null);
  const scene1Ref = useRef<THREE.Scene | null>(null);
  const scene2Ref = useRef<THREE.Scene | null>(null);
  const frame1Ref = useRef<number>(0);
  const frame2Ref = useRef<number>(0);
  const mesh1Ref = useRef<THREE.Mesh | null>(null);
  const mesh2Ref = useRef<THREE.Mesh | null>(null);

  const [pairIndex, setPairIndex] = useState(0);

  const currentPair = PAIRS[pairIndex];

  // Compute average K for each surface
  const curvatureData = useMemo(() => {
    const computeAvgK = (surface: ParametricSurface): number => {
      const samples = 10;
      let sum = 0, count = 0;
      const { uDomain, vDomain } = surface;

      for (let i = 0; i <= samples; i++) {
        for (let j = 0; j <= samples; j++) {
          const u = uDomain[0] + (i / samples) * (uDomain[1] - uDomain[0]);
          const v = vDomain[0] + (j / samples) * (vDomain[1] - vDomain[0]);
          const forms = computeFundamentalForms(surface, u, v);
          const K = gaussianCurvature(forms);
          if (isFinite(K)) {
            sum += K;
            count++;
          }
        }
      }
      return count > 0 ? sum / count : 0;
    };

    return {
      K1: computeAvgK(currentPair.surface1),
      K2: computeAvgK(currentPair.surface2),
    };
  }, [currentPair]);

  // Generate mesh with K coloring
  const generateMesh = useCallback((surface: ParametricSurface): THREE.BufferGeometry => {
    const { uDomain, vDomain } = surface;
    const resolution = 40;
    const positions: number[] = [];
    const colors: number[] = [];
    const indices: number[] = [];

    const uStep = (uDomain[1] - uDomain[0]) / resolution;
    const vStep = (vDomain[1] - vDomain[0]) / resolution;

    for (let i = 0; i <= resolution; i++) {
      for (let j = 0; j <= resolution; j++) {
        const u = uDomain[0] + i * uStep;
        const v = vDomain[0] + j * vStep;

        const pos = surface.position(u, v);
        positions.push(pos.x, pos.y, pos.z);

        const forms = computeFundamentalForms(surface, u, v);
        const K = gaussianCurvature(forms);

        if (Math.abs(K) < 0.05) {
          colors.push(0.3, 0.7, 0.9); // Blue for K ≈ 0
        } else if (K > 0) {
          colors.push(0.9, 0.4, 0.3); // Red for K > 0
        } else {
          colors.push(0.4, 0.3, 0.9); // Purple for K < 0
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

    return geometry;
  }, []);

  // Setup scenes
  const setupScene = useCallback((
    container: HTMLDivElement,
    sceneRef: React.MutableRefObject<THREE.Scene | null>,
    rendererRef: React.MutableRefObject<THREE.WebGLRenderer | null>,
    frameRef: React.MutableRefObject<number>
  ) => {
    if (rendererRef.current) {
      rendererRef.current.dispose();
    }
    if (frameRef.current) {
      cancelAnimationFrame(frameRef.current);
    }

    const width = container.clientWidth;
    const height = 280;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x0a0a1a);
    sceneRef.current = scene;

    const camera = new THREE.PerspectiveCamera(50, width / height, 0.1, 100);
    camera.position.set(2.5, 1.5, 2.5);

    const renderer = new THREE.WebGLRenderer({ antialias: true });
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    container.appendChild(renderer.domElement);
    rendererRef.current = renderer;

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;

    const ambientLight = new THREE.AmbientLight(0xffffff, 0.5);
    scene.add(ambientLight);

    const directionalLight = new THREE.DirectionalLight(0xffffff, 0.6);
    directionalLight.position.set(3, 3, 3);
    scene.add(directionalLight);

    // The surface mesh is added by the pair effect below

    const animate = () => {
      frameRef.current = requestAnimationFrame(animate);
      controls.update();
      renderer.render(scene, camera);
    };
    animate();

    return () => {
      cancelAnimationFrame(frameRef.current);
      controls.dispose();
      disposeObject3D(scene);
      renderer.dispose();
      container.removeChild(renderer.domElement);
      sceneRef.current = null;
      rendererRef.current = null;
    };
  }, []);

  // Build both renderers once
  useEffect(() => {
    const container1 = container1Ref.current;
    const container2 = container2Ref.current;
    if (!container1 || !container2) return;

    const cleanup1 = setupScene(container1, scene1Ref, renderer1Ref, frame1Ref);
    const cleanup2 = setupScene(container2, scene2Ref, renderer2Ref, frame2Ref);

    return () => {
      cleanup1();
      cleanup2();
      mesh1Ref.current = null;
      mesh2Ref.current = null;
    };
  }, [setupScene]);

  // Swap in the selected pair's surface meshes
  useEffect(() => {
    const slots = [
      { sceneRef: scene1Ref, meshRef: mesh1Ref, surface: currentPair.surface1 },
      { sceneRef: scene2Ref, meshRef: mesh2Ref, surface: currentPair.surface2 },
    ];
    for (const { sceneRef, meshRef, surface } of slots) {
      const scene = sceneRef.current;
      if (!scene) continue;
      if (meshRef.current) {
        scene.remove(meshRef.current);
        disposeObject3D(meshRef.current);
      }
      const material = new THREE.MeshPhongMaterial({
        vertexColors: true,
        side: THREE.DoubleSide,
      });
      meshRef.current = new THREE.Mesh(generateMesh(surface), material);
      scene.add(meshRef.current);
    }
  }, [currentPair, generateMesh]);

  const { K1, K2 } = curvatureData;

  return (
    <div className="bg-card rounded-lg border border-border overflow-hidden">
      {/* Pair selector */}
      <div className="p-3 bg-muted/50 border-b border-border">
        <div className="flex flex-wrap gap-2">
          {PAIRS.map((p, idx) => (
            <button
              key={p.name}
              onClick={() => setPairIndex(idx)}
              className={`px-3 py-1.5 rounded-md text-sm font-medium transition-colors ${
                idx === pairIndex
                  ? p.isIsometric
                    ? 'bg-green-600 text-white'
                    : 'bg-red-600 text-white'
                  : 'bg-white dark:bg-gray-700 text-foreground/80 hover:bg-gray-100 dark:hover:bg-gray-600 border border-border'
              }`}
            >
              {p.name}
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-0">
        <div>
          <div className="bg-gray-800 text-white text-center py-2 text-sm font-medium">
            {currentPair.surface1.name} (K ≈ {K1.toFixed(2)})
          </div>
          <div ref={container1Ref} className="w-full" style={{ height: 280 }} />
        </div>
        <div>
          <div className="bg-gray-800 text-white text-center py-2 text-sm font-medium">
            {currentPair.surface2.name} (K ≈ {K2.toFixed(2)})
          </div>
          <div ref={container2Ref} className="w-full" style={{ height: 280 }} />
        </div>
      </div>

      <div className="p-4 border-t border-border space-y-4">
        {/* Isometry verdict */}
        <div
          className={`rounded-lg p-4 text-center ${
            currentPair.isIsometric
              ? 'bg-green-50 dark:bg-green-900/30 border border-green-200 dark:border-green-800'
              : 'bg-red-50 dark:bg-red-900/30 border border-red-200 dark:border-red-800'
          }`}
        >
          <div className="flex items-center justify-center gap-3">
            <span
              className={`text-xl font-bold ${
                currentPair.isIsometric
                  ? 'text-green-600 dark:text-green-400'
                  : 'text-red-600 dark:text-red-400'
              }`}
            >
              {currentPair.isIsometric ? '✓ Locally Isometric' : '✗ Not Isometric'}
            </span>
          </div>
          <p className="text-sm text-muted-foreground mt-2">
            {currentPair.explanation}
          </p>
        </div>

        {/* Legend */}
        <div className="flex flex-wrap gap-4 text-sm">
          <div className="flex items-center gap-2">
            <div className="w-4 h-4 rounded" style={{ backgroundColor: 'rgb(77, 179, 230)' }} />
            <span className="text-muted-foreground">K = 0</span>
          </div>
          <div className="flex items-center gap-2">
            <div className="w-4 h-4 rounded" style={{ backgroundColor: 'rgb(230, 102, 77)' }} />
            <span className="text-muted-foreground">K &gt; 0</span>
          </div>
        </div>
      </div>
    </div>
  );
}
