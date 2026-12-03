'use client';

import React, { Suspense, useState, useRef } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { OrbitControls, Line, Text } from '@react-three/drei';
import * as THREE from 'three';
import { ActionButton, RangeInput } from '@/components/shared/DemoControls';

// ---- 3D Scene Components ----

function BlochWireSphere() {
  return (
    <group>
      {/* Transparent sphere shell */}
      <mesh>
        <sphereGeometry args={[1, 32, 32]} />
        <meshStandardMaterial
          color="#22d3ee"
          transparent
          opacity={0.06}
          side={THREE.DoubleSide}
        />
      </mesh>

      {/* Wireframe */}
      <mesh>
        <sphereGeometry args={[1, 24, 16]} />
        <meshBasicMaterial color="#1e293b" wireframe />
      </mesh>

      {/* Equator circle */}
      <Line
        points={Array.from({ length: 65 }, (_, i) => {
          const angle = (i / 64) * Math.PI * 2;
          return [Math.cos(angle), 0, Math.sin(angle)] as [number, number, number];
        })}
        color="#334155"
        lineWidth={1.5}
      />

      {/* Meridian circle (XZ) */}
      <Line
        points={Array.from({ length: 65 }, (_, i) => {
          const angle = (i / 64) * Math.PI * 2;
          return [Math.cos(angle), Math.sin(angle), 0] as [number, number, number];
        })}
        color="#334155"
        lineWidth={1}
      />

      {/* Meridian circle (YZ) */}
      <Line
        points={Array.from({ length: 65 }, (_, i) => {
          const angle = (i / 64) * Math.PI * 2;
          return [0, Math.sin(angle), Math.cos(angle)] as [number, number, number];
        })}
        color="#334155"
        lineWidth={1}
      />
    </group>
  );
}

function BlochAxes() {
  return (
    <group>
      {/* Z axis (|0⟩ to |1⟩) */}
      <Line points={[[0, -1.3, 0], [0, 1.3, 0]]} color="#94a3b8" lineWidth={1.5} />
      <Text position={[0, 1.45, 0]} fontSize={0.18} color="#818cf8" anchorX="center">
        |0⟩
      </Text>
      <Text position={[0, -1.45, 0]} fontSize={0.18} color="#22d3ee" anchorX="center">
        |1⟩
      </Text>

      {/* X axis (|+⟩ to |−⟩) */}
      <Line points={[[-1.3, 0, 0], [1.3, 0, 0]]} color="#94a3b8" lineWidth={1} />
      <Text position={[1.45, 0, 0]} fontSize={0.15} color="#4ade80" anchorX="center">
        |+⟩
      </Text>
      <Text position={[-1.45, 0, 0]} fontSize={0.15} color="#f87171" anchorX="center">
        |−⟩
      </Text>

      {/* Y axis (|i⟩ to |−i⟩) */}
      <Line points={[[0, 0, -1.3], [0, 0, 1.3]]} color="#94a3b8" lineWidth={1} />
      <Text position={[0, 0, 1.45]} fontSize={0.15} color="#fbbf24" anchorX="center">
        |i⟩
      </Text>
      <Text position={[0, 0, -1.45]} fontSize={0.15} color="#a78bfa" anchorX="center">
        |−i⟩
      </Text>

      {/* Axis endpoint dots */}
      {[
        [0, 1, 0], [0, -1, 0],
        [1, 0, 0], [-1, 0, 0],
        [0, 0, 1], [0, 0, -1],
      ].map((pos, i) => (
        <mesh key={i} position={pos as [number, number, number]}>
          <sphereGeometry args={[0.03, 8, 8]} />
          <meshBasicMaterial color="#64748b" />
        </mesh>
      ))}
    </group>
  );
}

const VECTOR_COLOR = '#22d3ee';
const PULSE_SPEED = 2;

interface StateVectorProps {
  theta: number;
  phi: number;
}

function StateVector({ theta, phi }: StateVectorProps) {
  const tipRef = useRef<THREE.Mesh>(null);
  const glowRef = useRef<THREE.Mesh>(null);

  // Bloch sphere coordinates: x = sinθ cosφ, y = cosθ, z = sinθ sinφ
  const x = Math.sin(theta) * Math.cos(phi);
  const y = Math.cos(theta);
  const z = Math.sin(theta) * Math.sin(phi);

  useFrame(({ clock }) => {
    if (glowRef.current) {
      const scale = 1 + 0.2 * Math.sin(clock.getElapsedTime() * PULSE_SPEED);
      glowRef.current.scale.setScalar(scale);
    }
  });

  return (
    <group>
      {/* Vector line from origin to state */}
      <Line
        points={[[0, 0, 0], [x, y, z]]}
        color={VECTOR_COLOR}
        lineWidth={3}
      />

      {/* State point (tip) */}
      <mesh ref={tipRef} position={[x, y, z]}>
        <sphereGeometry args={[0.06, 16, 16]} />
        <meshStandardMaterial color={VECTOR_COLOR} emissive={VECTOR_COLOR} emissiveIntensity={0.5} />
      </mesh>

      {/* Glow effect */}
      <mesh ref={glowRef} position={[x, y, z]}>
        <sphereGeometry args={[0.1, 16, 16]} />
        <meshStandardMaterial color={VECTOR_COLOR} transparent opacity={0.3} />
      </mesh>

      {/* Projection line to equator */}
      <Line
        points={[[x, y, z], [x, 0, z]]}
        color={VECTOR_COLOR}
        lineWidth={1}
        dashed
        dashSize={0.05}
        gapSize={0.05}
      />

      {/* Equator projection point */}
      {Math.abs(Math.sin(theta)) > 0.01 && (
        <mesh position={[x, 0, z]}>
          <sphereGeometry args={[0.03, 8, 8]} />
          <meshBasicMaterial color={VECTOR_COLOR} />
        </mesh>
      )}
    </group>
  );
}

function BlochScene({ theta, phi }: { theta: number; phi: number }) {
  return (
    <>
      <ambientLight intensity={0.6} />
      <pointLight position={[5, 5, 5]} intensity={0.8} />
      <pointLight position={[-5, -3, -5]} intensity={0.3} />

      <BlochWireSphere />
      <BlochAxes />
      <StateVector theta={theta} phi={phi} />

      <OrbitControls
        enablePan={false}
        enableZoom={true}
        minDistance={2}
        maxDistance={6}
        makeDefault
      />
    </>
  );
}

// ---- Main Component ----

export function InteractiveBlochSphere() {
  const [theta, setTheta] = useState(Math.PI / 3);
  const [phi, setPhi] = useState(Math.PI / 4);

  // Compute state info
  const alpha = Math.cos(theta / 2);
  const betaMag = Math.sin(theta / 2);
  const betaReal = betaMag * Math.cos(phi);
  const betaImag = betaMag * Math.sin(phi);

  const prob0 = alpha * alpha;
  const prob1 = betaMag * betaMag;

  // Bloch vector coordinates
  const bx = Math.sin(theta) * Math.cos(phi);
  const by = Math.sin(theta) * Math.sin(phi);
  const bz = Math.cos(theta);

  const presets: { name: string; theta: number; phi: number }[] = [
    { name: '|0⟩', theta: 0, phi: 0 },
    { name: '|1⟩', theta: Math.PI, phi: 0 },
    { name: '|+⟩', theta: Math.PI / 2, phi: 0 },
    { name: '|−⟩', theta: Math.PI / 2, phi: Math.PI },
    { name: '|i⟩', theta: Math.PI / 2, phi: Math.PI / 2 },
    { name: '|−i⟩', theta: Math.PI / 2, phi: 3 * Math.PI / 2 },
  ];

  return (
    <div className="bg-card rounded-lg border border-border overflow-hidden">
      {/* 3D Canvas */}
      <div className="w-full bg-[#0a0a1a]" style={{ height: 450 }}>
        <Suspense fallback={
          <div className="w-full h-full flex items-center justify-center text-gray-500">
            Loading 3D scene...
          </div>
        }>
          <Canvas camera={{ position: [2.5, 1.8, 2.5], fov: 40 }}>
            <BlochScene theta={theta} phi={phi} />
          </Canvas>
        </Suspense>
      </div>

      {/* State info panel */}
      <div className="p-4 border-t border-border bg-muted/50">
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3 text-sm font-mono">
          <div>
            <span className="text-muted-foreground text-xs">State</span>
            <div className="text-foreground">
              {alpha.toFixed(3)}|0⟩ + {Math.abs(betaImag) < 0.001
                ? `${betaReal.toFixed(3)}|1⟩`
                : `(${betaReal.toFixed(2)}+${betaImag.toFixed(2)}i)|1⟩`}
            </div>
          </div>
          <div>
            <span className="text-muted-foreground text-xs">Probabilities</span>
            <div>
              <span className="text-indigo-500">P(0)={(prob0 * 100).toFixed(1)}%</span>{' '}
              <span className="text-cyan-500">P(1)={(prob1 * 100).toFixed(1)}%</span>
            </div>
          </div>
          <div>
            <span className="text-muted-foreground text-xs">Bloch Vector</span>
            <div className="text-foreground">
              ({bx.toFixed(2)}, {by.toFixed(2)}, {bz.toFixed(2)})
            </div>
          </div>
          <div>
            <span className="text-muted-foreground text-xs">Angles</span>
            <div className="text-foreground">
              θ={((theta / Math.PI) * 180).toFixed(0)}° φ={((phi / Math.PI) * 180).toFixed(0)}°
            </div>
          </div>
        </div>
      </div>

      {/* Controls */}
      <div className="p-4 border-t border-border space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-foreground/80 mb-1">
              θ (polar): {((theta / Math.PI) * 180).toFixed(0)}°
            </label>
            <RangeInput
              min={0}
              max={Math.PI}
              step={0.01}
              value={theta}
              onChange={(e) => setTheta(Number(e.target.value))}
              className="w-full"
            />
            <div className="flex justify-between text-xs text-gray-500 mt-1">
              <span>|0⟩ (north)</span>
              <span>equator</span>
              <span>|1⟩ (south)</span>
            </div>
          </div>
          <div>
            <label className="block text-sm font-medium text-foreground/80 mb-1">
              φ (azimuthal): {((phi / Math.PI) * 180).toFixed(0)}°
            </label>
            <RangeInput
              min={0}
              max={2 * Math.PI}
              step={0.01}
              value={phi}
              onChange={(e) => setPhi(Number(e.target.value))}
              className="w-full"
            />
            <div className="flex justify-between text-xs text-gray-500 mt-1">
              <span>|+⟩</span>
              <span>|−⟩</span>
              <span>|+⟩</span>
            </div>
          </div>
        </div>

        {/* Preset states */}
        <div className="flex flex-wrap gap-2">
          <span className="text-sm text-muted-foreground self-center">States:</span>
          {presets.map((p) => (
            <ActionButton
              onClick={() => { setTheta(p.theta); setPhi(p.phi); }}
              size="default"
              key={p.name}
            >
              {p.name}
            </ActionButton>
          ))}
        </div>
      </div>
    </div>
  );
}
