'use client';

import React, { Suspense, useState, useRef } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { OrbitControls, Line, Text } from '@react-three/drei';
import * as THREE from 'three';

// ---- Named States ----

interface NamedState {
  name: string;
  ket: string;
  theta: number;
  phi: number;
  color: string;
  description: string;
  category: 'computational' | 'hadamard' | 'circular';
}

const NAMED_STATES: NamedState[] = [
  // Computational basis
  { name: '|0⟩', ket: '|0⟩', theta: 0, phi: 0, color: '#818cf8', description: 'North pole — ground state', category: 'computational' },
  { name: '|1⟩', ket: '|1⟩', theta: Math.PI, phi: 0, color: '#22d3ee', description: 'South pole — excited state', category: 'computational' },

  // Hadamard basis (X eigenstates)
  { name: '|+⟩', ket: '(|0⟩+|1⟩)/√2', theta: Math.PI / 2, phi: 0, color: '#4ade80', description: 'X+ eigenstate — positive equator', category: 'hadamard' },
  { name: '|−⟩', ket: '(|0⟩−|1⟩)/√2', theta: Math.PI / 2, phi: Math.PI, color: '#f87171', description: 'X− eigenstate — negative equator', category: 'hadamard' },

  // Circular basis (Y eigenstates)
  { name: '|i⟩', ket: '(|0⟩+i|1⟩)/√2', theta: Math.PI / 2, phi: Math.PI / 2, color: '#fbbf24', description: 'Y+ eigenstate — right-circular', category: 'circular' },
  { name: '|−i⟩', ket: '(|0⟩−i|1⟩)/√2', theta: Math.PI / 2, phi: 3 * Math.PI / 2, color: '#a78bfa', description: 'Y− eigenstate — left-circular', category: 'circular' },
];

// ---- 3D Components ----

function WireSphere() {
  return (
    <group>
      <mesh>
        <sphereGeometry args={[1, 32, 32]} />
        <meshStandardMaterial color="#22d3ee" transparent opacity={0.04} side={THREE.DoubleSide} />
      </mesh>
      <mesh>
        <sphereGeometry args={[1, 20, 12]} />
        <meshBasicMaterial color="#0f172a" wireframe />
      </mesh>
      <Line
        points={Array.from({ length: 65 }, (_, i) => {
          const a = (i / 64) * Math.PI * 2;
          return [Math.cos(a), 0, Math.sin(a)] as [number, number, number];
        })}
        color="#334155"
        lineWidth={1.5}
      />
    </group>
  );
}

function StatePoint({ state, active, onClick }: {
  state: NamedState;
  active: boolean;
  onClick: () => void;
}) {
  const meshRef = useRef<THREE.Mesh>(null);
  const glowRef = useRef<THREE.Mesh>(null);

  const x = Math.sin(state.theta) * Math.cos(state.phi);
  const y = Math.cos(state.theta);
  const z = Math.sin(state.theta) * Math.sin(state.phi);

  useFrame(({ clock }) => {
    if (glowRef.current && active) {
      const s = 1 + 0.3 * Math.sin(clock.getElapsedTime() * 3);
      glowRef.current.scale.setScalar(s);
    }
  });

  return (
    <group>
      {/* Line from origin */}
      {active && (
        <Line
          points={[[0, 0, 0], [x, y, z]]}
          color={state.color}
          lineWidth={2.5}
        />
      )}

      {/* Point */}
      <mesh
        ref={meshRef}
        position={[x, y, z]}
        onClick={(e) => { e.stopPropagation(); onClick(); }}
      >
        <sphereGeometry args={[active ? 0.07 : 0.05, 16, 16]} />
        <meshStandardMaterial
          color={state.color}
          emissive={state.color}
          emissiveIntensity={active ? 0.6 : 0.2}
        />
      </mesh>

      {/* Glow for active */}
      {active && (
        <mesh ref={glowRef} position={[x, y, z]}>
          <sphereGeometry args={[0.12, 16, 16]} />
          <meshStandardMaterial color={state.color} transparent opacity={0.25} />
        </mesh>
      )}

      {/* Label */}
      <Text
        position={[
          x * 1.2 + (Math.abs(x) < 0.1 ? 0.15 : 0),
          y * 1.2,
          z * 1.2,
        ]}
        fontSize={0.13}
        color={active ? state.color : '#64748b'}
        anchorX="center"
      >
        {state.name}
      </Text>
    </group>
  );
}

function StatesScene({ activeState, onSelectState }: {
  activeState: NamedState | null;
  onSelectState: (s: NamedState) => void;
}) {
  return (
    <>
      <ambientLight intensity={0.6} />
      <pointLight position={[5, 5, 5]} intensity={0.8} />
      <pointLight position={[-3, -2, -3]} intensity={0.3} />

      <WireSphere />

      {/* Axes */}
      <Line points={[[0, -1.15, 0], [0, 1.15, 0]]} color="#475569" lineWidth={1} />
      <Line points={[[-1.15, 0, 0], [1.15, 0, 0]]} color="#475569" lineWidth={0.7} />
      <Line points={[[0, 0, -1.15], [0, 0, 1.15]]} color="#475569" lineWidth={0.7} />

      {/* Axis labels */}
      <Text position={[0, 1.3, 0]} fontSize={0.1} color="#64748b">Z</Text>
      <Text position={[1.3, 0, 0]} fontSize={0.1} color="#64748b">X</Text>
      <Text position={[0, 0, 1.3]} fontSize={0.1} color="#64748b">Y</Text>

      {/* All states as clickable points */}
      {NAMED_STATES.map((state) => (
        <StatePoint
          key={state.name}
          state={state}
          active={activeState?.name === state.name}
          onClick={() => onSelectState(state)}
        />
      ))}

      {/* Connection lines between paired states */}
      {activeState && (
        <group>
          {/* Show the antipodal state connection */}
          {(() => {
            const antiTheta = Math.PI - activeState.theta;
            const antiPhi = (activeState.phi + Math.PI) % (2 * Math.PI);
            const ax = Math.sin(antiTheta) * Math.cos(antiPhi);
            const ay = Math.cos(antiTheta);
            const az = Math.sin(antiTheta) * Math.sin(antiPhi);
            const sx = Math.sin(activeState.theta) * Math.cos(activeState.phi);
            const sy = Math.cos(activeState.theta);
            const sz = Math.sin(activeState.theta) * Math.sin(activeState.phi);
            return (
              <Line
                points={[[sx, sy, sz], [ax, ay, az]]}
                color={activeState.color}
                lineWidth={1}
                dashed
                dashSize={0.06}
                gapSize={0.06}
                transparent
                opacity={0.3}
              />
            );
          })()}
        </group>
      )}

      <OrbitControls enablePan={false} enableZoom={true} minDistance={2} maxDistance={6} />
    </>
  );
}

// ---- Main Component ----

export function BlochSphereStates() {
  const [activeState, setActiveState] = useState<NamedState>(NAMED_STATES[0]);

  const categories = [
    { key: 'computational', label: 'Z basis (computational)', description: 'Eigenstates of the Z gate / measurement' },
    { key: 'hadamard', label: 'X basis (Hadamard)', description: 'Eigenstates of the X gate — created by H from Z basis' },
    { key: 'circular', label: 'Y basis (circular)', description: 'Eigenstates of the Y gate — related to circular polarization' },
  ] as const;

  return (
    <div className="bg-card rounded-lg border border-border overflow-hidden">
      <div className="w-full bg-[#0a0a1a]" style={{ height: 400 }}>
        <Suspense fallback={
          <div className="w-full h-full flex items-center justify-center text-gray-500">
            Loading 3D scene...
          </div>
        }>
          <Canvas camera={{ position: [2.5, 1.5, 2.5], fov: 40 }}>
            <StatesScene activeState={activeState} onSelectState={setActiveState} />
          </Canvas>
        </Suspense>
      </div>

      <div className="p-4 border-t border-border space-y-4">
        {/* Active state info */}
        <div className="bg-muted/50 rounded-lg p-4">
          <div className="flex items-center gap-3 mb-2">
            <div
              className="w-4 h-4 rounded-full"
              style={{ backgroundColor: activeState.color }}
            />
            <span className="font-mono font-bold text-lg text-foreground">
              {activeState.name}
            </span>
            <span className="text-sm text-muted-foreground">
              = {activeState.ket}
            </span>
          </div>
          <p className="text-sm text-muted-foreground">
            {activeState.description}
          </p>
          <div className="mt-2 flex gap-4 text-xs font-mono text-gray-500">
            <span>θ = {((activeState.theta / Math.PI) * 180).toFixed(0)}°</span>
            <span>φ = {((activeState.phi / Math.PI) * 180).toFixed(0)}°</span>
            <span>P(0) = {(Math.cos(activeState.theta / 2) ** 2 * 100).toFixed(0)}%</span>
            <span>P(1) = {(Math.sin(activeState.theta / 2) ** 2 * 100).toFixed(0)}%</span>
          </div>
        </div>

        {/* State buttons grouped by basis */}
        {categories.map((cat) => (
          <div key={cat.key}>
            <label className="block text-xs font-medium text-muted-foreground mb-1.5">
              {cat.label}
            </label>
            <div className="flex flex-wrap gap-2">
              {NAMED_STATES.filter((s) => s.category === cat.key).map((s) => (
                <button
                  key={s.name}
                  onClick={() => setActiveState(s)}
                  className={`px-4 py-2 rounded-md text-sm font-mono font-bold transition-all ${
                    activeState.name === s.name
                      ? 'ring-2 scale-105'
                      : 'hover:scale-105'
                  }`}
                  style={{
                    backgroundColor: activeState.name === s.name ? `${s.color}30` : `${s.color}10`,
                    color: s.color,
                    borderWidth: 1,
                    borderColor: activeState.name === s.name ? s.color : `${s.color}30`,
                    // @ts-expect-error ring color via CSS custom property
                    '--tw-ring-color': s.color,
                  }}
                >
                  {s.name}
                </button>
              ))}
            </div>
            <p className="text-xs text-gray-400 mt-1">{cat.description}</p>
          </div>
        ))}
      </div>
    </div>
  );
}
