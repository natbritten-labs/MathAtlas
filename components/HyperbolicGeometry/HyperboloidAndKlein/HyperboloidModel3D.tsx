'use client';

import React, { Suspense, useMemo } from 'react';
import { Canvas } from '@react-three/fiber';
import { OrbitControls, Line } from '@react-three/drei';
import * as THREE from 'three';
import { generateHyperboloidMesh } from '@/lib/hyperbolic-geometry/visualization';
import { hyperboloidGeodesic } from '@/lib/hyperbolic-geometry/geodesics';
import type { HyperboloidPoint } from '@/lib/hyperbolic-geometry/types';

// ---------------------------------------------------------------------------
// Hyperboloid surface mesh
// ---------------------------------------------------------------------------

function HyperboloidSurface() {
  const geometry = useMemo(() => {
    const { positions, normals, indices, uvs } = generateHyperboloidMesh(40, 64, 1.8);
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geo.setAttribute('normal', new THREE.BufferAttribute(normals, 3));
    geo.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
    geo.setIndex(new THREE.BufferAttribute(indices, 1));
    return geo;
  }, []);

  // Custom vertex-colored material: indigo at the apex, lighter at the rim
  const material = useMemo(() => {
    return new THREE.ShaderMaterial({
      side: THREE.DoubleSide,
      transparent: true,
      uniforms: {
        colorApex: { value: new THREE.Color('#4f46e5') },  // indigo-600
        colorRim: { value: new THREE.Color('#a5b4fc') },   // indigo-300
        lightDir: { value: new THREE.Vector3(0.5, 1, 0.3).normalize() },
      },
      vertexShader: /* glsl */ `
        varying vec3 vNormal;
        varying float vHeight;
        varying vec3 vWorldPos;
        void main() {
          vNormal = normalize(normalMatrix * normal);
          vHeight = position.y;  // t-coordinate (cosh u) -> 1 at apex
          vWorldPos = (modelMatrix * vec4(position, 1.0)).xyz;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: /* glsl */ `
        uniform vec3 colorApex;
        uniform vec3 colorRim;
        uniform vec3 lightDir;
        varying vec3 vNormal;
        varying float vHeight;
        varying vec3 vWorldPos;
        void main() {
          float t = clamp((vHeight - 1.0) / 2.5, 0.0, 1.0);
          vec3 baseColor = mix(colorApex, colorRim, t);
          float diff = max(dot(normalize(vNormal), lightDir), 0.0);
          float ambient = 0.35;
          vec3 litColor = baseColor * (ambient + (1.0 - ambient) * diff);
          gl_FragColor = vec4(litColor, 0.85);
        }
      `,
    });
  }, []);

  return <mesh geometry={geometry} material={material} />;
}

// ---------------------------------------------------------------------------
// Geodesic lines on the hyperboloid
// ---------------------------------------------------------------------------

interface GeodesicLineProps {
  p: HyperboloidPoint;
  q: HyperboloidPoint;
  color: string;
}

function GeodesicLine({ p, q, color }: GeodesicLineProps) {
  const linePoints = useMemo((): [number, number, number][] => {
    const pts = hyperboloidGeodesic(p, q, 80);
    return pts.map((pt) => [pt.x, pt.t, pt.y] as [number, number, number]);
  }, [p, q]);

  return (
    <group>
      {/* Core line */}
      <Line points={linePoints} color={color} lineWidth={2} />
      {/* Glow line (wider, transparent) */}
      <Line points={linePoints} color={color} lineWidth={4} transparent opacity={0.35} />
    </group>
  );
}

// ---------------------------------------------------------------------------
// Axis helpers
// ---------------------------------------------------------------------------

function AxisLines() {
  const len = 3;
  return (
    <group>
      <Line points={[[-len, 0, 0], [len, 0, 0]]} color="#ef4444" lineWidth={1} transparent opacity={0.4} />
      <Line points={[[0, 0, 0], [0, len, 0]]} color="#22c55e" lineWidth={1} transparent opacity={0.4} />
      <Line points={[[0, 0, -len], [0, 0, len]]} color="#3b82f6" lineWidth={1} transparent opacity={0.4} />
    </group>
  );
}

// ---------------------------------------------------------------------------
// Scene composition
// ---------------------------------------------------------------------------

function Scene() {
  // Define a few sample geodesics on the hyperboloid
  const geodesicPairs: { p: HyperboloidPoint; q: HyperboloidPoint; color: string }[] = useMemo(() => {
    // Helper: point on hyperboloid at angle theta, distance u from apex
    const mkPt = (u: number, theta: number): HyperboloidPoint => ({
      x: Math.sinh(u) * Math.cos(theta),
      y: Math.sinh(u) * Math.sin(theta),
      t: Math.cosh(u),
    });
    return [
      { p: mkPt(0.3, 0), q: mkPt(1.5, Math.PI), color: '#f472b6' },
      { p: mkPt(0.5, Math.PI / 2), q: mkPt(1.4, -Math.PI / 2), color: '#34d399' },
      { p: mkPt(0.4, Math.PI / 4), q: mkPt(1.6, Math.PI + Math.PI / 4), color: '#fbbf24' },
      { p: mkPt(0.8, Math.PI * 0.8), q: mkPt(1.2, Math.PI * 1.6), color: '#60a5fa' },
    ];
  }, []);

  return (
    <>
      <ambientLight intensity={0.4} />
      <pointLight position={[5, 8, 5]} intensity={0.8} />
      <pointLight position={[-3, 4, -5]} intensity={0.3} />

      <AxisLines />
      <HyperboloidSurface />

      {geodesicPairs.map((gp, i) => (
        <GeodesicLine key={i} p={gp.p} q={gp.q} color={gp.color} />
      ))}
    </>
  );
}

function LoadingFallback() {
  return (
    <div className="w-full h-full flex items-center justify-center bg-gray-100 dark:bg-gray-900 rounded-lg">
      <div className="text-muted-foreground">Loading 3D view...</div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Exported component
// ---------------------------------------------------------------------------

export function HyperboloidModel3D() {
  return (
    <div className="w-full space-y-3">
      <div className="w-full h-[500px] rounded-lg overflow-hidden border border-border bg-gray-950">
        <Suspense fallback={<LoadingFallback />}>
          <Canvas camera={{ position: [3, 3.5, 3], fov: 50 }}>
            <Scene />
            <OrbitControls
              enableDamping
              dampingFactor={0.05}
              minDistance={2.5}
              maxDistance={12}
            />
          </Canvas>
        </Suspense>
      </div>
      <p className="text-xs text-muted-foreground">
        Drag to rotate, scroll to zoom. Colored lines are geodesics on the hyperboloid
        surface (intersections of planes through the origin).
      </p>
    </div>
  );
}
