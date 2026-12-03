'use client';

import React, { Suspense, useMemo, useState } from 'react';
import { Canvas } from '@react-three/fiber';
import { OrbitControls, Line } from '@react-three/drei';
import * as THREE from 'three';
import { generateHyperboloidMesh } from '@/lib/hyperbolic-geometry/visualization';
import { ActionButton, RangeInput } from '@/components/shared/DemoControls';

// ---------------------------------------------------------------------------
// Lorentz boost: apply a boost along the x-axis with rapidity phi
// (x, y, t) -> (cosh(phi)*x + sinh(phi)*t, y, sinh(phi)*x + cosh(phi)*t)
// ---------------------------------------------------------------------------

function lorentzBoostX(
  x: number, y: number, t: number, phi: number,
): [number, number, number] {
  const ch = Math.cosh(phi);
  const sh = Math.sinh(phi);
  return [ch * x + sh * t, y, sh * x + ch * t];
}

// ---------------------------------------------------------------------------
// Hyperboloid surface (same as HyperboloidModel3D but slightly translucent)
// ---------------------------------------------------------------------------

function HyperboloidSurface() {
  const geometry = useMemo(() => {
    const { positions, normals, indices, uvs } = generateHyperboloidMesh(36, 56, 1.6);
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geo.setAttribute('normal', new THREE.BufferAttribute(normals, 3));
    geo.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
    geo.setIndex(new THREE.BufferAttribute(indices, 1));
    return geo;
  }, []);

  const material = useMemo(() => {
    return new THREE.ShaderMaterial({
      side: THREE.DoubleSide,
      transparent: true,
      uniforms: {
        colorApex: { value: new THREE.Color('#4f46e5') },
        colorRim: { value: new THREE.Color('#a5b4fc') },
        lightDir: { value: new THREE.Vector3(0.5, 1, 0.3).normalize() },
      },
      vertexShader: /* glsl */ `
        varying vec3 vNormal;
        varying float vHeight;
        void main() {
          vNormal = normalize(normalMatrix * normal);
          vHeight = position.y;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: /* glsl */ `
        uniform vec3 colorApex;
        uniform vec3 colorRim;
        uniform vec3 lightDir;
        varying vec3 vNormal;
        varying float vHeight;
        void main() {
          float t = clamp((vHeight - 1.0) / 2.2, 0.0, 1.0);
          vec3 baseColor = mix(colorApex, colorRim, t);
          float diff = max(dot(normalize(vNormal), lightDir), 0.0);
          vec3 litColor = baseColor * (0.35 + 0.65 * diff);
          gl_FragColor = vec4(litColor, 0.55);
        }
      `,
    });
  }, []);

  return <mesh geometry={geometry} material={material} />;
}

// ---------------------------------------------------------------------------
// Light cone (two transparent cones at the origin)
// ---------------------------------------------------------------------------

function LightCone() {
  const coneH = 3.2;
  const coneR = 3.2; // 45-degree cone for speed-of-light

  return (
    <group>
      {/* Future light cone */}
      <mesh position={[0, coneH / 2, 0]}>
        <coneGeometry args={[coneR, coneH, 48, 1, true]} />
        <meshStandardMaterial
          color="#fbbf24"
          transparent
          opacity={0.08}
          side={THREE.DoubleSide}
          depthWrite={false}
        />
      </mesh>
      {/* Past light cone (inverted) */}
      <mesh position={[0, -coneH / 2, 0]} rotation={[Math.PI, 0, 0]}>
        <coneGeometry args={[coneR, coneH, 48, 1, true]} />
        <meshStandardMaterial
          color="#fbbf24"
          transparent
          opacity={0.08}
          side={THREE.DoubleSide}
          depthWrite={false}
        />
      </mesh>
      {/* Light cone wireframe edges for visibility */}
      <mesh position={[0, coneH / 2, 0]}>
        <coneGeometry args={[coneR, coneH, 24, 1, true]} />
        <meshBasicMaterial color="#fbbf24" wireframe transparent opacity={0.12} />
      </mesh>
      <mesh position={[0, -coneH / 2, 0]} rotation={[Math.PI, 0, 0]}>
        <coneGeometry args={[coneR, coneH, 24, 1, true]} />
        <meshBasicMaterial color="#fbbf24" wireframe transparent opacity={0.12} />
      </mesh>
    </group>
  );
}

// ---------------------------------------------------------------------------
// Boosted points on the hyperboloid
// ---------------------------------------------------------------------------

interface BoostedPointsProps {
  rapidity: number;
}

const INITIAL_POINTS: { x: number; y: number; t: number; color: string }[] = [
  { x: 0, y: 0, t: 1, color: '#f472b6' },         // apex
  { x: 0.8, y: 0, t: Math.cosh(Math.asinh(0.8)), color: '#34d399' },
  { x: -0.6, y: 0.5, t: Math.sqrt(1 + 0.36 + 0.25), color: '#60a5fa' },
  { x: 0.3, y: -0.7, t: Math.sqrt(1 + 0.09 + 0.49), color: '#fbbf24' },
  { x: -0.9, y: -0.3, t: Math.sqrt(1 + 0.81 + 0.09), color: '#c084fc' },
  { x: 0.5, y: 0.6, t: Math.sqrt(1 + 0.25 + 0.36), color: '#fb923c' },
];

function BoostedPoints({ rapidity }: BoostedPointsProps) {
  // Compute boosted positions and trail point arrays
  const { boostedPositions, trailPoints } = useMemo(() => {
    const bp: [number, number, number][] = [];
    const tp: [number, number, number][][] = [];

    for (const pt of INITIAL_POINTS) {
      const [bx, by, bt] = lorentzBoostX(pt.x, pt.y, pt.t, rapidity);
      bp.push([bx, bt, by]); // y <-> t for display

      // Trail: sample along rapidity from 0 to current value
      const nSteps = 40;
      const trail: [number, number, number][] = [];
      for (let i = 0; i < nSteps; i++) {
        const phi = (i / (nSteps - 1)) * rapidity;
        const [tx, ty, tt] = lorentzBoostX(pt.x, pt.y, pt.t, phi);
        trail.push([tx, tt, ty]); // t as vertical
      }
      tp.push(trail);
    }
    return { boostedPositions: bp, trailPoints: tp };
  }, [rapidity]);

  return (
    <group>
      {INITIAL_POINTS.map((pt, i) => (
        <group key={i}>
          {/* Trail line */}
          {Math.abs(rapidity) > 0.01 && (
            <Line
              points={trailPoints[i]}
              color={pt.color}
              lineWidth={1.5}
              transparent
              opacity={0.5}
            />
          )}
          {/* Point sphere */}
          <mesh position={boostedPositions[i]}>
            <sphereGeometry args={[0.06, 12, 12]} />
            <meshStandardMaterial color={pt.color} emissive={pt.color} emissiveIntensity={0.4} />
          </mesh>
        </group>
      ))}
    </group>
  );
}

// ---------------------------------------------------------------------------
// Axis lines
// ---------------------------------------------------------------------------

function AxisLines() {
  const len = 3;
  return (
    <group>
      <Line points={[[-len, 0, 0], [len, 0, 0]]} color="#ef4444" lineWidth={1} transparent opacity={0.35} />
      <Line points={[[0, 0, 0], [0, len, 0]]} color="#22c55e" lineWidth={1} transparent opacity={0.35} />
      <Line points={[[0, 0, -len], [0, 0, len]]} color="#3b82f6" lineWidth={1} transparent opacity={0.35} />
    </group>
  );
}

// ---------------------------------------------------------------------------
// Scene
// ---------------------------------------------------------------------------

interface SceneProps {
  rapidity: number;
}

function Scene({ rapidity }: SceneProps) {
  return (
    <>
      <ambientLight intensity={0.4} />
      <pointLight position={[5, 8, 5]} intensity={0.7} />
      <pointLight position={[-4, 3, -4]} intensity={0.3} />

      <AxisLines />
      <LightCone />
      <HyperboloidSurface />
      <BoostedPoints rapidity={rapidity} />
    </>
  );
}

// ---------------------------------------------------------------------------
// Loading fallback
// ---------------------------------------------------------------------------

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

export function MinkowskiConnectionDemo() {
  const [rapidity, setRapidity] = useState(0);

  // Compute corresponding velocity beta = tanh(rapidity)
  const beta = Math.tanh(rapidity);
  const gamma = rapidity !== 0 ? Math.cosh(rapidity) : 1;

  return (
    <div className="w-full space-y-4">
      {/* Controls */}
      <div className="bg-card rounded-lg p-4 border border-border">
        <div className="flex flex-wrap items-center gap-6">
          <div className="flex-1 min-w-[200px]">
            <label className="block text-sm font-medium text-foreground/80 mb-1">
              Rapidity (&#x03C6;) = {rapidity.toFixed(2)}
            </label>
            <RangeInput
              min={-2}
              max={2}
              step={0.01}
              value={rapidity}
              onChange={(e) => setRapidity(parseFloat(e.target.value))}
              className="w-full"
            />
          </div>
          <div className="text-sm text-foreground/80 space-y-1">
            <div>
              <span className="font-mono text-module">
                &#x03B2; = tanh(&#x03C6;) = {beta.toFixed(4)}
              </span>
            </div>
            <div>
              <span className="font-mono text-module">
                &#x03B3; = cosh(&#x03C6;) = {gamma.toFixed(4)}
              </span>
            </div>
          </div>
          <ActionButton onClick={() => setRapidity(0)}>
            Reset
          </ActionButton>
        </div>
      </div>

      {/* 3D Canvas */}
      <div className="w-full h-[500px] rounded-lg overflow-hidden border border-border bg-gray-950">
        <Suspense fallback={<LoadingFallback />}>
          <Canvas camera={{ position: [3.5, 3, 3.5], fov: 50 }}>
            <Scene rapidity={rapidity} />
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
        The transparent yellow cones represent the light cone at the origin.
        Colored dots are points on the hyperboloid; their trails show the path
        traced by the Lorentz boost as rapidity increases from 0. The hyperboloid
        surface is invariant under this transformation.
      </p>
    </div>
  );
}
