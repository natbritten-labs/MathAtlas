'use client';

import React, { useState, useRef, useEffect } from 'react';
import * as THREE from 'three';
import { Play, Pause, RotateCcw } from 'lucide-react';
import { FAMOUS_KNOTS, createKnotMesh } from '@/lib/topology/knot';

interface KnotOption {
  id: keyof typeof FAMOUS_KNOTS;
  name: string;
  crossings: number;
  description: string;
  color: number;
}

const KNOTS: KnotOption[] = [
  {
    id: 'unknot',
    name: 'Unknot',
    crossings: 0,
    description: 'The simplest knot - just a circle with no crossings.',
    color: 0x60a5fa,
  },
  {
    id: 'trefoil',
    name: 'Trefoil Knot',
    crossings: 3,
    description: 'The simplest non-trivial knot with 3 crossings.',
    color: 0x8b5cf6,
  },
  {
    id: 'figureEight',
    name: 'Figure-Eight Knot',
    crossings: 4,
    description: 'A knot with 4 crossings, shaped like the number 8.',
    color: 0xec4899,
  },
  {
    id: 'cinquefoil',
    name: 'Cinquefoil Knot',
    crossings: 5,
    description: 'A torus knot with 5 crossings.',
    color: 0x34d399,
  },
  {
    id: 'hopfLink',
    name: 'Hopf Link',
    crossings: 2,
    description: 'Two circles linked together - the simplest link.',
    color: 0xf59e0b,
  },
];

/**
 * Demo 1: 3D Knot Viewer
 * Interactive 3D visualization of famous knots
 */
export function KnotViewer3D() {
  const mountRef = useRef<HTMLDivElement>(null);
  const [selectedKnot, setSelectedKnot] = useState<KnotOption>(KNOTS[1]); // Start with trefoil
  const [isRotating, setIsRotating] = useState(true);
  const sceneRef = useRef<{
    scene: THREE.Scene;
    camera: THREE.PerspectiveCamera;
    renderer: THREE.WebGLRenderer;
    mesh: THREE.Mesh | null;
    animationId: number | null;
  } | null>(null);

  // Initialize Three.js scene
  useEffect(() => {
    if (!mountRef.current) return;

    const mount = mountRef.current;
    const width = mount.clientWidth;
    const height = 400;

    // Scene
    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0xf8fafc);

    // Camera
    const camera = new THREE.PerspectiveCamera(50, width / height, 0.1, 1000);
    camera.position.set(0, 0, 6);

    // Renderer
    const renderer = new THREE.WebGLRenderer({ antialias: true });
    renderer.setSize(width, height);
    renderer.setPixelRatio(window.devicePixelRatio);
    mount.appendChild(renderer.domElement);

    // Lighting
    const ambientLight = new THREE.AmbientLight(0xffffff, 0.6);
    scene.add(ambientLight);

    const directionalLight1 = new THREE.DirectionalLight(0xffffff, 0.8);
    directionalLight1.position.set(5, 5, 5);
    scene.add(directionalLight1);

    const directionalLight2 = new THREE.DirectionalLight(0xffffff, 0.4);
    directionalLight2.position.set(-5, -5, -5);
    scene.add(directionalLight2);

    sceneRef.current = {
      scene,
      camera,
      renderer,
      mesh: null,
      animationId: null,
    };

    // Handle window resize
    const handleResize = () => {
      if (!mountRef.current || !sceneRef.current) return;
      const newWidth = mountRef.current.clientWidth;
      sceneRef.current.camera.aspect = newWidth / height;
      sceneRef.current.camera.updateProjectionMatrix();
      sceneRef.current.renderer.setSize(newWidth, height);
    };

    window.addEventListener('resize', handleResize);

    return () => {
      window.removeEventListener('resize', handleResize);
      if (sceneRef.current) {
        if (sceneRef.current.animationId) {
          cancelAnimationFrame(sceneRef.current.animationId);
        }
        if (mount && sceneRef.current.renderer.domElement) {
          mount.removeChild(sceneRef.current.renderer.domElement);
        }
        sceneRef.current.renderer.dispose();
      }
    };
  }, []);

  // Update knot when selection changes
  useEffect(() => {
    if (!sceneRef.current) return;

    const { scene, camera, renderer } = sceneRef.current;

    // Remove old mesh
    if (sceneRef.current.mesh) {
      scene.remove(sceneRef.current.mesh);
      if (sceneRef.current.mesh.geometry) {
        sceneRef.current.mesh.geometry.dispose();
      }
      if (sceneRef.current.mesh.material instanceof THREE.Material) {
        sceneRef.current.mesh.material.dispose();
      }
    }

    // Create new knot mesh
    const knotData = FAMOUS_KNOTS[selectedKnot.id];
    const mesh = createKnotMesh(knotData.parametric, 200, 0.15, 8, selectedKnot.color);
    scene.add(mesh);
    sceneRef.current.mesh = mesh;

    // Animation loop
    const animate = () => {
      if (!sceneRef.current) return;

      if (isRotating && sceneRef.current.mesh) {
        sceneRef.current.mesh.rotation.x += 0.005;
        sceneRef.current.mesh.rotation.y += 0.01;
      }

      renderer.render(scene, camera);
      sceneRef.current.animationId = requestAnimationFrame(animate);
    };

    animate();

    return () => {
      if (sceneRef.current?.animationId) {
        cancelAnimationFrame(sceneRef.current.animationId);
      }
    };
  }, [selectedKnot, isRotating]);

  const handleReset = () => {
    if (!sceneRef.current?.mesh) return;
    sceneRef.current.mesh.rotation.set(0, 0, 0);
  };

  return (
    <div>
      {/* Knot Selector */}
      <div className="mb-6">
        <label className="block text-sm font-medium text-foreground/80 mb-2">
          Choose a Knot
        </label>
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-3">
          {KNOTS.map((knot) => (
            <button
              key={knot.id}
              onClick={() => setSelectedKnot(knot)}
              className={`p-3 rounded-lg border-2 transition-all text-left ${
                selectedKnot.id === knot.id
                  ? 'border-purple-500 bg-primary/10'
                  : 'border-border hover:border-purple-300'
              }`}
            >
              <div className="text-sm font-semibold text-foreground">
                {knot.name}
              </div>
              <div className="text-xs text-muted-foreground mt-1">
                {knot.crossings} {knot.crossings === 1 ? 'crossing' : 'crossings'}
              </div>
            </button>
          ))}
        </div>
      </div>

      {/* 3D Viewer */}
      <div className="mb-6 bg-gradient-to-br from-purple-50 to-pink-50 dark:from-purple-950 dark:to-pink-950 rounded-lg p-4 border-2 border-primary/30">
        <div ref={mountRef} className="w-full rounded overflow-hidden" />
      </div>

      {/* Controls */}
      <div className="flex justify-center gap-3 mb-6">
        <button
          onClick={() => setIsRotating(!isRotating)}
          className={`flex items-center gap-2 px-6 py-3 font-semibold rounded-lg transition-colors ${
            isRotating
              ? 'bg-purple-600 hover:bg-primary/90 text-white'
              : 'bg-gray-200 hover:bg-gray-300 dark:bg-gray-700 dark:hover:bg-gray-600 text-foreground'
          }`}
        >
          {isRotating ? (
            <>
              <Pause className="w-5 h-5" />
              Pause Rotation
            </>
          ) : (
            <>
              <Play className="w-5 h-5" />
              Resume Rotation
            </>
          )}
        </button>
        <button
          onClick={handleReset}
          className="flex items-center gap-2 px-6 py-3 bg-gray-200 hover:bg-gray-300 dark:bg-gray-700 dark:hover:bg-gray-600 text-foreground font-semibold rounded-lg transition-colors"
        >
          <RotateCcw className="w-5 h-5" />
          Reset View
        </button>
      </div>

    </div>
  );
}
