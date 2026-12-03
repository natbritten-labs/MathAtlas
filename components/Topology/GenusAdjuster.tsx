'use client';

import React, { useState, useRef, useEffect } from 'react';
import * as THREE from 'three';
import { Plus, Minus } from 'lucide-react';

/**
 * Demo 3: Genus Adjuster
 * Interactively add/remove handles to see how genus affects topology
 */
export function GenusAdjuster() {
  const mountRef = useRef<HTMLDivElement>(null);
  const [genus, setGenus] = useState(0);
  const sceneRef = useRef<{
    scene: THREE.Scene;
    camera: THREE.PerspectiveCamera;
    renderer: THREE.WebGLRenderer;
    mesh: THREE.Mesh | null;
    animationId: number | null;
  } | null>(null);

  const eulerCharacteristic = 2 - 2 * genus;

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

  // Update surface when genus changes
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

    // Create new mesh based on genus
    const geometry = createGenusGeometry(genus);
    const material = new THREE.MeshPhongMaterial({
      color: 0x8b5cf6,
      side: THREE.DoubleSide,
      shininess: 30,
    });
    const mesh = new THREE.Mesh(geometry, material);
    scene.add(mesh);
    sceneRef.current.mesh = mesh;

    // Animation loop
    const animate = () => {
      if (!sceneRef.current) return;

      if (sceneRef.current.mesh) {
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
  }, [genus]);

  const handleIncrease = () => {
    if (genus < 5) {
      setGenus(genus + 1);
    }
  };

  const handleDecrease = () => {
    if (genus > 0) {
      setGenus(genus - 1);
    }
  };

  const getSurfaceName = (g: number): string => {
    switch (g) {
      case 0:
        return 'Sphere';
      case 1:
        return 'Torus';
      case 2:
        return 'Double Torus';
      case 3:
        return 'Triple Torus';
      default:
        return `${g}-Torus`;
    }
  };

  return (
    <div>
      {/* 3D Viewer */}
      <div className="mb-6 bg-gradient-to-br from-purple-50 to-pink-50 dark:from-purple-950 dark:to-pink-950 rounded-lg p-4 border-2 border-primary/30">
        <div ref={mountRef} className="w-full rounded overflow-hidden" />
      </div>

      {/* Genus Controls */}
      <div className="mb-6">
        <div className="flex items-center justify-center gap-6">
          <button
            onClick={handleDecrease}
            disabled={genus === 0}
            className={`w-12 h-12 flex items-center justify-center rounded-full font-bold text-xl transition-colors ${
              genus === 0
                ? 'bg-muted text-muted-foreground cursor-not-allowed'
                : 'bg-purple-600 hover:bg-primary/90 text-white'
            }`}
            aria-label="Decrease genus"
          >
            <Minus className="w-6 h-6" />
          </button>

          <div className="text-center">
            <div className="text-sm font-medium text-foreground/80 mb-1">Genus</div>
            <div className="text-5xl font-bold text-purple-900 dark:text-purple-200">{genus}</div>
            <div className="text-sm text-muted-foreground mt-1">
              {getSurfaceName(genus)}
            </div>
          </div>

          <button
            onClick={handleIncrease}
            disabled={genus === 5}
            className={`w-12 h-12 flex items-center justify-center rounded-full font-bold text-xl transition-colors ${
              genus === 5
                ? 'bg-muted text-muted-foreground cursor-not-allowed'
                : 'bg-purple-600 hover:bg-primary/90 text-white'
            }`}
            aria-label="Increase genus"
          >
            <Plus className="w-6 h-6" />
          </button>
        </div>
      </div>

      {/* Topology Properties */}
      <div className="grid md:grid-cols-2 gap-4 mb-6">
        {/* Euler Characteristic */}
        <div className="p-4 bg-blue-50 dark:bg-blue-900/20 rounded-lg border border-blue-200 dark:border-blue-800">
          <div className="text-sm font-medium text-blue-700 dark:text-blue-300 mb-1">
            Euler Characteristic (χ)
          </div>
          <div className="text-3xl font-bold text-blue-900 dark:text-blue-200">
            {eulerCharacteristic}
          </div>
          <div className="text-xs text-blue-600 dark:text-blue-400 mt-1 font-mono">
            χ = 2 - 2g = 2 - 2({genus}) = {eulerCharacteristic}
          </div>
        </div>

        {/* Number of Holes */}
        <div className="p-4 bg-pink-50 dark:bg-pink-900/20 rounded-lg border border-pink-200 dark:border-pink-800">
          <div className="text-sm font-medium text-pink-700 dark:text-pink-300 mb-1">
            Number of Holes
          </div>
          <div className="text-3xl font-bold text-pink-900 dark:text-pink-200">{genus}</div>
          <div className="text-xs text-pink-600 dark:text-pink-400 mt-1">
            {genus === 0
              ? 'No holes (topological sphere)'
              : genus === 1
                ? '1 hole (like a donut)'
                : `${genus} holes (like a pretzel)`}
          </div>
        </div>
      </div>

      {/* Visual Examples */}
      <div className="mb-6 p-4 bg-gradient-to-r from-purple-50 to-pink-50 dark:from-purple-950 dark:to-pink-950 rounded-lg border border-primary/30">
        <h4 className="font-semibold text-purple-900 dark:text-purple-200 mb-3">
          Real-World Examples
        </h4>
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 text-sm">
          {genus === 0 && (
            <>
              <div className="p-2 bg-card rounded">
                <div className="font-medium text-foreground">Ball</div>
                <div className="text-xs text-muted-foreground">Sports equipment</div>
              </div>
              <div className="p-2 bg-card rounded">
                <div className="font-medium text-foreground">Balloon</div>
                <div className="text-xs text-muted-foreground">Inflated surface</div>
              </div>
              <div className="p-2 bg-card rounded">
                <div className="font-medium text-foreground">Orange</div>
                <div className="text-xs text-muted-foreground">Fruit surface</div>
              </div>
            </>
          )}
          {genus === 1 && (
            <>
              <div className="p-2 bg-card rounded">
                <div className="font-medium text-foreground">Donut</div>
                <div className="text-xs text-muted-foreground">Classic torus</div>
              </div>
              <div className="p-2 bg-card rounded">
                <div className="font-medium text-foreground">Coffee Cup</div>
                <div className="text-xs text-muted-foreground">With handle</div>
              </div>
              <div className="p-2 bg-card rounded">
                <div className="font-medium text-foreground">Life Preserver</div>
                <div className="text-xs text-muted-foreground">Ring shape</div>
              </div>
            </>
          )}
          {genus === 2 && (
            <>
              <div className="p-2 bg-card rounded">
                <div className="font-medium text-foreground">Pretzel</div>
                <div className="text-xs text-muted-foreground">Two holes</div>
              </div>
              <div className="p-2 bg-card rounded">
                <div className="font-medium text-foreground">Figure-8</div>
                <div className="text-xs text-muted-foreground">Double loop</div>
              </div>
              <div className="p-2 bg-card rounded">
                <div className="font-medium text-foreground">Two-Handle Mug</div>
                <div className="text-xs text-muted-foreground">Fancy cup</div>
              </div>
            </>
          )}
          {genus >= 3 && (
            <div className="col-span-2 sm:col-span-3 p-3 bg-card rounded text-center">
              <div className="text-foreground/80">
                Surfaces with {genus} holes are rare in everyday life, but common in mathematics!
              </div>
            </div>
          )}
        </div>
      </div>

    </div>
  );
}

/**
 * Create geometry for surfaces with different genus values
 */
function createGenusGeometry(genus: number): THREE.BufferGeometry {
  if (genus === 0) {
    // Sphere
    return new THREE.SphereGeometry(1.5, 32, 32);
  } else if (genus === 1) {
    // Torus
    return new THREE.TorusGeometry(1.2, 0.5, 16, 32);
  } else {
    // Multiple tori connected
    const geometries: THREE.BufferGeometry[] = [];
    const spacing = 1.6;
    const radius = 0.8;
    const tube = 0.35;

    for (let i = 0; i < genus; i++) {
      const torusGeometry = new THREE.TorusGeometry(radius, tube, 16, 32);
      const xOffset = (i - (genus - 1) / 2) * spacing;
      torusGeometry.translate(xOffset, 0, 0);
      geometries.push(torusGeometry);
    }

    // Merge all geometries
    const mergedGeometry = new THREE.BufferGeometry();
    const positionArrays: Float32Array[] = [];
    let totalVertices = 0;

    geometries.forEach((geom) => {
      const positions = geom.attributes.position.array as Float32Array;
      positionArrays.push(positions);
      totalVertices += positions.length;
    });

    const combinedPositions = new Float32Array(totalVertices);
    let offset = 0;
    positionArrays.forEach((arr) => {
      combinedPositions.set(arr, offset);
      offset += arr.length;
    });

    mergedGeometry.setAttribute('position', new THREE.BufferAttribute(combinedPositions, 3));
    mergedGeometry.computeVertexNormals();

    return mergedGeometry;
  }
}
