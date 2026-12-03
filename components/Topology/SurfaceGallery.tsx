'use client';

import React, { useState, useRef, useEffect } from 'react';
import * as THREE from 'three';


interface SurfaceOption {
  id: string;
  name: string;
  genus: number;
  orientable: boolean;
  description: string;
  color: number;
}

const SURFACES: SurfaceOption[] = [
  {
    id: 'sphere',
    name: 'Sphere',
    genus: 0,
    orientable: true,
    description: 'The simplest closed surface with no holes.',
    color: 0x60a5fa,
  },
  {
    id: 'torus',
    name: 'Torus',
    genus: 1,
    orientable: true,
    description: 'A surface with one hole, like a donut.',
    color: 0x8b5cf6,
  },
  {
    id: 'doubleTorus',
    name: 'Double Torus',
    genus: 2,
    orientable: true,
    description: 'A surface with two holes, like a pretzel.',
    color: 0xec4899,
  },
  {
    id: 'mobiusStrip',
    name: 'Möbius Strip',
    genus: 1,
    orientable: false,
    description: 'A non-orientable surface with one boundary.',
    color: 0x34d399,
  },
  {
    id: 'kleinBottle',
    name: 'Klein Bottle',
    genus: 1,
    orientable: false,
    description: 'A non-orientable closed surface with no boundary.',
    color: 0xf59e0b,
  },
];

/**
 * Demo 1: Surface Gallery
 * Interactive 3D gallery of standard surfaces
 */
export function SurfaceGallery() {
  const mountRef = useRef<HTMLDivElement>(null);
  const [selectedSurface, setSelectedSurface] = useState<SurfaceOption>(SURFACES[0]);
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
    camera.position.z = 5;

    // Renderer
    const renderer = new THREE.WebGLRenderer({ antialias: true });
    renderer.setSize(width, height);
    renderer.setPixelRatio(window.devicePixelRatio);
    mount.appendChild(renderer.domElement);

    // Lighting
    const ambientLight = new THREE.AmbientLight(0xffffff, 0.6);
    scene.add(ambientLight);

    const directionalLight = new THREE.DirectionalLight(0xffffff, 0.8);
    directionalLight.position.set(5, 5, 5);
    scene.add(directionalLight);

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

  // Update surface when selection changes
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

    // Create new mesh based on selected surface
    const geometry = createSurfaceGeometry(selectedSurface.id);
    const material = new THREE.MeshPhongMaterial({
      color: selectedSurface.color,
      side: THREE.DoubleSide,
      shininess: 30,
    });
    const mesh = new THREE.Mesh(geometry, material);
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
  }, [selectedSurface, isRotating]);

  return (
    <div>
      {/* Surface Selector */}
      <div className="mb-6">
        <label className="block text-sm font-medium text-foreground/80 mb-2">
          Choose a Surface
        </label>
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-3">
          {SURFACES.map((surface) => (
            <button
              key={surface.id}
              onClick={() => setSelectedSurface(surface)}
              className={`p-3 rounded-lg border-2 transition-all text-left ${
                selectedSurface.id === surface.id
                  ? 'border-purple-500 bg-primary/10'
                  : 'border-border hover:border-purple-300'
              }`}
            >
              <div className="text-sm font-semibold text-foreground">
                {surface.name}
              </div>
              <div className="text-xs text-muted-foreground mt-1">
                g = {surface.genus}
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
      <div className="flex justify-center mb-6">
        <button
          onClick={() => setIsRotating(!isRotating)}
          className={`px-6 py-3 font-semibold rounded-lg transition-colors ${
            isRotating
              ? 'bg-purple-600 hover:bg-primary/90 text-white'
              : 'bg-gray-200 hover:bg-gray-300 dark:bg-gray-700 dark:hover:bg-gray-600 text-foreground'
          }`}
        >
          {isRotating ? 'Pause Rotation' : 'Resume Rotation'}
        </button>
      </div>

    </div>
  );
}

/**
 * Create Three.js geometry for different surfaces
 */
function createSurfaceGeometry(surfaceId: string): THREE.BufferGeometry {
  switch (surfaceId) {
    case 'sphere':
      return new THREE.SphereGeometry(1.5, 32, 32);

    case 'torus':
      return new THREE.TorusGeometry(1.2, 0.5, 16, 32);

    case 'doubleTorus': {
      // Create double torus by combining two tori
      const geometry1 = new THREE.TorusGeometry(0.8, 0.35, 16, 32);
      const geometry2 = new THREE.TorusGeometry(0.8, 0.35, 16, 32);
      geometry2.translate(1.5, 0, 0);

      const mergedGeometry = new THREE.BufferGeometry();
      const positions1 = geometry1.attributes.position.array;
      const positions2 = geometry2.attributes.position.array;
      const combinedPositions = new Float32Array(positions1.length + positions2.length);
      combinedPositions.set(positions1);
      combinedPositions.set(positions2, positions1.length);

      mergedGeometry.setAttribute('position', new THREE.BufferAttribute(combinedPositions, 3));
      mergedGeometry.computeVertexNormals();

      return mergedGeometry;
    }

    case 'mobiusStrip': {
      // Parametric Möbius strip
      const geometry = new THREE.BufferGeometry();
      const vertices: number[] = [];
      const indices: number[] = [];

      const uSegments = 64;
      const vSegments = 16;

      for (let i = 0; i <= uSegments; i++) {
        const u = (i / uSegments) * Math.PI * 2;
        for (let j = 0; j <= vSegments; j++) {
          const v = ((j / vSegments) - 0.5) * 0.4;

          const x = (1 + v * Math.cos(u / 2)) * Math.cos(u);
          const y = (1 + v * Math.cos(u / 2)) * Math.sin(u);
          const z = v * Math.sin(u / 2);

          vertices.push(x * 1.5, y * 1.5, z * 1.5);
        }
      }

      for (let i = 0; i < uSegments; i++) {
        for (let j = 0; j < vSegments; j++) {
          const a = i * (vSegments + 1) + j;
          const b = a + vSegments + 1;

          indices.push(a, b, a + 1);
          indices.push(b, b + 1, a + 1);
        }
      }

      geometry.setAttribute('position', new THREE.Float32BufferAttribute(vertices, 3));
      geometry.setIndex(indices);
      geometry.computeVertexNormals();

      return geometry;
    }

    case 'kleinBottle': {
      // Parametric Klein bottle (figure-8 immersion)
      const geometry = new THREE.BufferGeometry();
      const vertices: number[] = [];
      const indices: number[] = [];

      const uSegments = 64;
      const vSegments = 32;

      for (let i = 0; i <= uSegments; i++) {
        const u = (i / uSegments) * Math.PI * 2;
        for (let j = 0; j <= vSegments; j++) {
          const v = (j / vSegments) * Math.PI * 2;

          const r = 2 + Math.cos(u / 2) * Math.sin(v) - Math.sin(u / 2) * Math.sin(2 * v);
          const x = r * Math.cos(u);
          const y = r * Math.sin(u);
          const z = Math.sin(u / 2) * Math.sin(v) + Math.cos(u / 2) * Math.sin(2 * v);

          vertices.push(x * 0.4, y * 0.4, z * 0.4);
        }
      }

      for (let i = 0; i < uSegments; i++) {
        for (let j = 0; j < vSegments; j++) {
          const a = i * (vSegments + 1) + j;
          const b = a + vSegments + 1;

          indices.push(a, b, a + 1);
          indices.push(b, b + 1, a + 1);
        }
      }

      geometry.setAttribute('position', new THREE.Float32BufferAttribute(vertices, 3));
      geometry.setIndex(indices);
      geometry.computeVertexNormals();

      return geometry;
    }

    default:
      return new THREE.SphereGeometry(1.5, 32, 32);
  }
}
