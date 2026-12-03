'use client';

import React, { useState, useRef, useCallback, useEffect } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { computeFundamentalForms, gaussianCurvature } from '@/lib/differential-geometry/curvature';
import type { ParametricSurface, Vec3 } from '@/lib/differential-geometry/types';
import { RangeInput } from '@/components/shared/DemoControls';

// Flat sheet that can be bent
function createBendableSurface(bendAmount: number): ParametricSurface {
  return {
    name: 'Bendable Sheet',
    position: (u: number, v: number): Vec3 => {
      // Bend into a cylinder shape
      const radius = bendAmount < 0.01 ? 1000 : 1 / bendAmount;
      const angle = u * bendAmount;

      if (bendAmount < 0.01) {
        // Flat
        return { x: u, y: 0, z: v };
      } else {
        // Bent
        return {
          x: radius * Math.sin(angle),
          y: radius * (1 - Math.cos(angle)),
          z: v,
        };
      }
    },
    uDomain: [-1, 1] as [number, number],
    vDomain: [-1, 1] as [number, number],
  };
}

// Sphere segment
const sphereSurface: ParametricSurface = {
  name: 'Sphere',
  position: (u: number, v: number): Vec3 => {
    const theta = u;
    const phi = v;
    return {
      x: Math.sin(phi) * Math.cos(theta),
      y: Math.sin(phi) * Math.sin(theta),
      z: Math.cos(phi),
    };
  },
  uDomain: [0, Math.PI] as [number, number],
  vDomain: [0.3, Math.PI - 0.3] as [number, number],
};

export function BendingDemo() {
  const container1Ref = useRef<HTMLDivElement>(null);
  const container2Ref = useRef<HTMLDivElement>(null);
  const renderer1Ref = useRef<THREE.WebGLRenderer | null>(null);
  const renderer2Ref = useRef<THREE.WebGLRenderer | null>(null);
  const scene1Ref = useRef<THREE.Scene | null>(null);
  const scene2Ref = useRef<THREE.Scene | null>(null);
  const frame1Ref = useRef<number>(0);
  const frame2Ref = useRef<number>(0);

  const [bendAmount, setBendAmount] = useState(0);

  // Generate mesh from surface
  const generateMesh = useCallback((surface: ParametricSurface, resolution: number): THREE.BufferGeometry => {
    const { uDomain, vDomain } = surface;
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

        // Color by Gaussian curvature
        const forms = computeFundamentalForms(surface, u, v);
        const K = gaussianCurvature(forms);

        // Blue for K=0, Red for K>0
        if (Math.abs(K) < 0.01) {
          colors.push(0.3, 0.5, 0.9); // Blue-ish for flat
        } else if (K > 0) {
          const t = Math.min(1, K);
          colors.push(0.9, 0.3 + 0.3 * (1 - t), 0.3); // Red for positive K
        } else {
          colors.push(0.3, 0.3, 0.9); // Blue for negative K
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

  // Setup left scene (bendable paper)
  const setupScene1 = useCallback((container: HTMLDivElement) => {
    if (renderer1Ref.current) {
      renderer1Ref.current.dispose();
    }
    if (frame1Ref.current) {
      cancelAnimationFrame(frame1Ref.current);
    }

    const width = container.clientWidth;
    const height = 300;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x0a0a1a);
    scene1Ref.current = scene;

    const camera = new THREE.PerspectiveCamera(50, width / height, 0.1, 100);
    camera.position.set(2, 1.5, 2);

    const renderer = new THREE.WebGLRenderer({ antialias: true });
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    container.appendChild(renderer.domElement);
    renderer1Ref.current = renderer;

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;

    const ambientLight = new THREE.AmbientLight(0xffffff, 0.5);
    scene.add(ambientLight);

    const directionalLight = new THREE.DirectionalLight(0xffffff, 0.6);
    directionalLight.position.set(3, 3, 3);
    scene.add(directionalLight);

    const animate = () => {
      frame1Ref.current = requestAnimationFrame(animate);
      controls.update();
      renderer.render(scene, camera);
    };
    animate();

    return () => {
      cancelAnimationFrame(frame1Ref.current);
      renderer.dispose();
      container.removeChild(renderer.domElement);
    };
  }, []);

  // Setup right scene (sphere)
  const setupScene2 = useCallback((container: HTMLDivElement) => {
    if (renderer2Ref.current) {
      renderer2Ref.current.dispose();
    }
    if (frame2Ref.current) {
      cancelAnimationFrame(frame2Ref.current);
    }

    const width = container.clientWidth;
    const height = 300;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x0a0a1a);
    scene2Ref.current = scene;

    const camera = new THREE.PerspectiveCamera(50, width / height, 0.1, 100);
    camera.position.set(2, 1.5, 2);

    const renderer = new THREE.WebGLRenderer({ antialias: true });
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    container.appendChild(renderer.domElement);
    renderer2Ref.current = renderer;

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;

    const ambientLight = new THREE.AmbientLight(0xffffff, 0.5);
    scene.add(ambientLight);

    const directionalLight = new THREE.DirectionalLight(0xffffff, 0.6);
    directionalLight.position.set(3, 3, 3);
    scene.add(directionalLight);

    // Add sphere mesh
    const geometry = generateMesh(sphereSurface, 40);
    const material = new THREE.MeshPhongMaterial({
      vertexColors: true,
      side: THREE.DoubleSide,
    });
    scene.add(new THREE.Mesh(geometry, material));

    const animate = () => {
      frame2Ref.current = requestAnimationFrame(animate);
      controls.update();
      renderer.render(scene, camera);
    };
    animate();

    return () => {
      cancelAnimationFrame(frame2Ref.current);
      renderer.dispose();
      container.removeChild(renderer.domElement);
    };
  }, [generateMesh]);

  // Update bendable surface
  const updateBendableSurface = useCallback(() => {
    const scene = scene1Ref.current;
    if (!scene) return;

    // Remove old mesh
    const toRemove: THREE.Mesh[] = [];
    scene.traverse((obj) => {
      if (obj instanceof THREE.Mesh) {
        toRemove.push(obj);
      }
    });
    toRemove.forEach((m) => {
      m.geometry.dispose();
      scene.remove(m);
    });

    // Create new mesh
    const surface = createBendableSurface(bendAmount);
    const geometry = generateMesh(surface, 40);
    const material = new THREE.MeshPhongMaterial({
      vertexColors: true,
      side: THREE.DoubleSide,
    });
    scene.add(new THREE.Mesh(geometry, material));
  }, [bendAmount, generateMesh]);

  useEffect(() => {
    const container1 = container1Ref.current;
    const container2 = container2Ref.current;
    if (!container1 || !container2) return;

    const cleanup1 = setupScene1(container1);
    const cleanup2 = setupScene2(container2);

    return () => {
      cleanup1();
      cleanup2();
    };
  }, [setupScene1, setupScene2]);

  useEffect(() => {
    updateBendableSurface();
  }, [updateBendableSurface]);

  // Compute K for current bend
  const bentSurface = createBendableSurface(bendAmount);
  const forms = computeFundamentalForms(bentSurface, 0, 0);
  const K_bent = gaussianCurvature(forms);

  const sphereForms = computeFundamentalForms(sphereSurface, Math.PI / 2, Math.PI / 2);
  const K_sphere = gaussianCurvature(sphereForms);

  return (
    <div className="bg-card rounded-lg border border-border overflow-hidden">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-0">
        <div>
          <div className="bg-gray-800 text-white text-center py-2 text-sm font-medium">
            Bent Paper (K = 0)
          </div>
          <div ref={container1Ref} className="w-full" style={{ height: 300 }} />
        </div>
        <div>
          <div className="bg-gray-800 text-white text-center py-2 text-sm font-medium">
            Sphere (K = 1)
          </div>
          <div ref={container2Ref} className="w-full" style={{ height: 300 }} />
        </div>
      </div>

      <div className="p-4 border-t border-border space-y-4">
        {/* Bend slider */}
        <div>
          <label className="block text-sm font-medium text-foreground/80 mb-1">
            Bend Amount: {bendAmount.toFixed(2)}
          </label>
          <RangeInput
            min={0}
            max={2}
            step={0.05}
            value={bendAmount}
            onChange={(e) => setBendAmount(Number(e.target.value))}
            className="w-full"
          />
        </div>

        {/* Curvature comparison */}
        <div className="grid grid-cols-2 gap-4">
          <div className="bg-blue-50 dark:bg-blue-900/30 rounded-lg p-3 text-center">
            <div className="text-sm text-blue-600 dark:text-blue-400">Bent Paper K</div>
            <div className="font-mono text-2xl text-blue-700 dark:text-blue-300">
              {K_bent.toFixed(4)}
            </div>
            <div className="text-xs text-gray-500">Always ≈ 0!</div>
          </div>
          <div className="bg-red-50 dark:bg-red-900/30 rounded-lg p-3 text-center">
            <div className="text-sm text-red-600 dark:text-red-400">Sphere K</div>
            <div className="font-mono text-2xl text-red-700 dark:text-red-300">
              {K_sphere.toFixed(4)}
            </div>
            <div className="text-xs text-gray-500">Always = 1</div>
          </div>
        </div>

        <p className="text-sm text-muted-foreground">
          No matter how you bend a flat sheet, its Gaussian curvature stays <strong>zero</strong>.
          You cannot bend paper into a sphere without stretching or tearing — that would change K!
        </p>
      </div>
    </div>
  );
}
