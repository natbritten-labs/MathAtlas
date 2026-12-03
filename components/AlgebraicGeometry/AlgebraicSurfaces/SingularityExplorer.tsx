'use client';

import React, { useRef, useEffect, useState, useCallback } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { disposeObject3D } from '@/components/shared/disposeThree';
import { marchingCubes } from '@/lib/minimal-surfaces/tpms';
import type { TPMSSurface } from '@/lib/minimal-surfaces/tpms';
import { ToggleButton } from '@/components/shared/DemoControls';

interface SingularityType {
  key: string;
  label: string;
  classification: string;
  milnor: number | string;
  description: string;
  surface: TPMSSurface;
}

const SINGULARITIES: SingularityType[] = [
  {
    key: 'node',
    label: 'Node (A₁)',
    classification: 'A₁',
    milnor: 1,
    description: 'Two smooth branches crossing transversely — the simplest singularity',
    surface: {
      name: 'Node',
      description: 'x² + y² - z² = 0 (cone)',
      implicit: (x, y, z) => x * x + y * y - z * z,
      bounds: { min: -2, max: 2 },
    },
  },
  {
    key: 'cusp',
    label: 'Cusp (A₂)',
    classification: 'A₂',
    milnor: 2,
    description: 'A sharp point where the tangent line is unique but the curve turns back on itself',
    surface: {
      name: 'Cusp',
      description: 'x² - y³ + z² = 0 (cuspidal edge)',
      implicit: (x, y, z) => x * x - y * y * y + z * z,
      bounds: { min: -1.5, max: 1.5 },
    },
  },
  {
    key: 'tacnode',
    label: 'Tacnode (A₃)',
    classification: 'A₃',
    milnor: 3,
    description: 'Two branches tangent to each other — higher-order contact',
    surface: {
      name: 'Tacnode',
      description: 'x² - y⁴ + z² = 0',
      implicit: (x, y, z) => x * x - y * y * y * y + z * z,
      bounds: { min: -1.5, max: 1.5 },
    },
  },
  {
    key: 'whitney',
    label: 'Whitney Umbrella',
    classification: 'Cross-cap',
    milnor: '∞ (non-isolated)',
    description: 'A non-isolated singularity along a half-line — a pinch point',
    surface: {
      name: 'Whitney Umbrella',
      description: 'x² - y²z = 0',
      implicit: (x, y, z) => x * x - y * y * z,
      bounds: { min: -1.8, max: 1.8 },
    },
  },
];

export function SingularityExplorer({ className = '' }: { className?: string }) {
  const containerRef = useRef<HTMLDivElement>(null);
  const sceneRef = useRef<{
    scene: THREE.Scene;
    camera: THREE.PerspectiveCamera;
    renderer: THREE.WebGLRenderer;
    controls: OrbitControls;
    mesh: THREE.Mesh | null;
    singPoint: THREE.Mesh;
    animationId: number;
  } | null>(null);

  const [selected, setSelected] = useState('node');

  const buildMesh = useCallback((surface: TPMSSurface): THREE.Mesh => {
    const { positions, normals } = marchingCubes(surface, 48, 1);
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geometry.setAttribute('normal', new THREE.BufferAttribute(normals, 3));

    // Vertex coloring: highlight near the origin (singular point)
    const colors = new Float32Array(positions.length);
    for (let i = 0; i < positions.length; i += 3) {
      const dist = Math.sqrt(positions[i] ** 2 + positions[i + 1] ** 2 + positions[i + 2] ** 2);
      const t = Math.exp(-dist * dist * 0.5);
      // Violet near singularity, gray away
      colors[i] = 0.3 + t * 0.5;     // R
      colors[i + 1] = 0.2 + t * 0.1; // G
      colors[i + 2] = 0.4 + t * 0.5; // B
    }
    geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));

    const material = new THREE.MeshPhongMaterial({
      vertexColors: true,
      side: THREE.DoubleSide,
      shininess: 60,
      transparent: true,
      opacity: 0.85,
    });

    return new THREE.Mesh(geometry, material);
  }, []);

  useEffect(() => {
    if (!containerRef.current) return;
    const container = containerRef.current;
    const width = container.clientWidth;
    const height = 400;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x0a0a1a);
    const camera = new THREE.PerspectiveCamera(50, width / height, 0.1, 100);
    camera.position.set(3, 2.5, 3);
    const renderer = new THREE.WebGLRenderer({ antialias: true });
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    container.appendChild(renderer.domElement);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.autoRotate = true;
    controls.autoRotateSpeed = 1.5;

    scene.add(new THREE.AmbientLight(0xffffff, 0.4));
    const light = new THREE.DirectionalLight(0xffffff, 0.7);
    light.position.set(5, 8, 5);
    scene.add(light);

    // Singular point marker
    const singGeo = new THREE.SphereGeometry(0.08, 16, 16);
    const singMat = new THREE.MeshBasicMaterial({ color: 0xf97316 });
    const singPoint = new THREE.Mesh(singGeo, singMat);
    scene.add(singPoint);

    // The selected surface mesh is added by the swap effect below

    sceneRef.current = { scene, camera, renderer, controls, mesh: null, singPoint, animationId: 0 };

    const animate = () => {
      if (!sceneRef.current) return;
      controls.update();
      renderer.render(scene, camera);
      sceneRef.current.animationId = requestAnimationFrame(animate);
    };
    animate();

    const handleResize = () => {
      if (!containerRef.current || !sceneRef.current) return;
      const w = containerRef.current.clientWidth;
      camera.aspect = w / height;
      camera.updateProjectionMatrix();
      renderer.setSize(w, height);
    };
    window.addEventListener('resize', handleResize);

    return () => {
      window.removeEventListener('resize', handleResize);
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

  // Swap only the surface mesh when the selection changes
  useEffect(() => {
    const state = sceneRef.current;
    if (!state) return;
    if (state.mesh) {
      state.scene.remove(state.mesh);
      disposeObject3D(state.mesh);
    }
    const singType = SINGULARITIES.find(s => s.key === selected) || SINGULARITIES[0];
    const mesh = buildMesh(singType.surface);
    state.scene.add(mesh);
    state.mesh = mesh;
  }, [selected, buildMesh]);

  const singType = SINGULARITIES.find(s => s.key === selected) || SINGULARITIES[0];

  return (
    <div className={`space-y-4 ${className}`}>
      <div className="flex flex-wrap gap-2">
        {SINGULARITIES.map((s) => (
          <ToggleButton
            pressed={selected === s.key}
            onPressedChange={() => setSelected(s.key)}
            size="default"
            key={s.key}
          >
            {s.label}
          </ToggleButton>
        ))}
      </div>

      <div
        ref={containerRef}
        className="w-full h-[400px] rounded-lg overflow-hidden border border-border"
      />

      <div className="grid grid-cols-3 gap-3">
        <div className="bg-muted/50 rounded-md p-3 font-mono text-xs">
          <span className="text-gray-500">Type:</span>{' '}
          <span className="text-module">{singType.classification}</span>
        </div>
        <div className="bg-muted/50 rounded-md p-3 font-mono text-xs">
          <span className="text-gray-500">Milnor #:</span>{' '}
          <span className="text-module">{singType.milnor}</span>
        </div>
        <div className="bg-muted/50 rounded-md p-3 font-mono text-xs">
          <span className="text-gray-500">Equation:</span>{' '}
          <span className="text-foreground/80">{singType.surface.description}</span>
        </div>
      </div>
      <p className="text-sm text-muted-foreground">{singType.description}</p>
    </div>
  );
}
