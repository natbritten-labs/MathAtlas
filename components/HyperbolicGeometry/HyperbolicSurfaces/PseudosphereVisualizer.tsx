'use client';

import React, { useRef, useMemo, useEffect, useState } from 'react';
import { Canvas, useThree } from '@react-three/fiber';
import { OrbitControls } from '@react-three/drei';
import * as THREE from 'three';
import { generatePseudosphereMesh } from '@/lib/hyperbolic-geometry/visualization';

// ============================================================================
// Pseudosphere mesh component
// ============================================================================

function PseudosphereMesh() {
  const meshRef = useRef<THREE.Mesh>(null);
  const geometry = useMemo(() => {
    const { positions, normals, indices } = generatePseudosphereMesh(64, 48);
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geo.setAttribute('normal', new THREE.BufferAttribute(normals, 3));
    geo.setIndex(new THREE.BufferAttribute(indices, 1));

    // Add vertex colors: uniform blue for K=-1
    const colors = new Float32Array(positions.length);
    for (let i = 0; i < positions.length / 3; i++) {
      colors[i * 3] = 0.23;     // r
      colors[i * 3 + 1] = 0.51; // g
      colors[i * 3 + 2] = 0.96; // b
    }
    geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));

    return geo;
  }, []);

  return (
    <mesh ref={meshRef} geometry={geometry}>
      <meshPhongMaterial vertexColors side={THREE.DoubleSide} shininess={60} />
    </mesh>
  );
}

// ============================================================================
// Sphere mesh component (K=+1 for comparison)
// ============================================================================

function SphereMesh() {
  const meshRef = useRef<THREE.Mesh>(null);
  const geometry = useMemo(() => {
    const geo = new THREE.SphereGeometry(1, 64, 48);

    // Add vertex colors: uniform red for K=+1
    const count = geo.attributes.position.count;
    const colors = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      colors[i * 3] = 0.94;     // r
      colors[i * 3 + 1] = 0.27; // g
      colors[i * 3 + 2] = 0.27; // b
    }
    geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));

    return geo;
  }, []);

  return (
    <mesh ref={meshRef} geometry={geometry}>
      <meshPhongMaterial vertexColors side={THREE.DoubleSide} shininess={60} />
    </mesh>
  );
}

// ============================================================================
// Scene lighting
// ============================================================================

function Lights() {
  return (
    <>
      <ambientLight intensity={0.4} />
      <directionalLight position={[5, 5, 5]} intensity={0.8} />
      <directionalLight position={[-3, -2, 4]} intensity={0.3} />
    </>
  );
}

// ============================================================================
// Camera setup
// ============================================================================

function CameraSetup() {
  const { camera } = useThree();
  useEffect(() => {
    camera.position.set(0, 1.5, 3.5);
    camera.lookAt(0, 0, 0);
  }, [camera]);
  return null;
}

// ============================================================================
// Main component
// ============================================================================

export function PseudosphereVisualizer() {
  const [isDark, setIsDark] = useState(false);

  useEffect(() => {
    const mql = window.matchMedia('(prefers-color-scheme: dark)');
    setIsDark(mql.matches || document.documentElement.classList.contains('dark'));
    const handler = () => {
      setIsDark(mql.matches || document.documentElement.classList.contains('dark'));
    };
    mql.addEventListener('change', handler);
    const observer = new MutationObserver(() => {
      setIsDark(document.documentElement.classList.contains('dark'));
    });
    observer.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ['class'],
    });
    return () => {
      mql.removeEventListener('change', handler);
      observer.disconnect();
    };
  }, []);

  const bgColor = isDark ? '#111827' : '#fafafa';

  return (
    <div className="w-full space-y-4">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {/* Pseudosphere */}
        <div className="relative overflow-hidden rounded-lg border border-border">
          <div className="absolute top-2 left-2 z-10 px-2 py-1 rounded text-xs font-medium bg-blue-100 dark:bg-blue-900/40 text-blue-800 dark:text-blue-200">
            Pseudosphere (K = &minus;1)
          </div>
          <div className="w-full" style={{ height: 340 }}>
            <Canvas gl={{ antialias: true }} style={{ background: bgColor }}>
              <CameraSetup />
              <Lights />
              <PseudosphereMesh />
              <OrbitControls enablePan={false} enableZoom={true} />
            </Canvas>
          </div>
        </div>

        {/* Sphere */}
        <div className="relative overflow-hidden rounded-lg border border-border">
          <div className="absolute top-2 left-2 z-10 px-2 py-1 rounded text-xs font-medium bg-red-100 dark:bg-red-900/40 text-red-800 dark:text-red-200">
            Sphere (K = +1)
          </div>
          <div className="w-full" style={{ height: 340 }}>
            <Canvas gl={{ antialias: true }} style={{ background: bgColor }}>
              <CameraSetup />
              <Lights />
              <SphereMesh />
              <OrbitControls enablePan={false} enableZoom={true} />
            </Canvas>
          </div>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-6 text-xs text-muted-foreground">
        <span className="flex items-center gap-1.5">
          <span className="inline-block w-3 h-3 rounded-full bg-blue-500" />
          Negative curvature (K = &minus;1)
        </span>
        <span className="flex items-center gap-1.5">
          <span className="inline-block w-3 h-3 rounded-full bg-red-500" />
          Positive curvature (K = +1)
        </span>
      </div>
    </div>
  );
}
