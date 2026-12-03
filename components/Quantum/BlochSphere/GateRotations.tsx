'use client';

import React, { Suspense, useState, useRef, useCallback } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { OrbitControls, Line, Text } from '@react-three/drei';
import * as THREE from 'three';
import { ActionButton } from '@/components/shared/DemoControls';

// ---- Quantum Gate Math ----

interface BlochState {
  theta: number;
  phi: number;
}

type GateName = 'X' | 'Y' | 'Z' | 'H' | 'S' | 'T' | 'Rx' | 'Ry' | 'Rz';

interface GateInfo {
  name: GateName;
  label: string;
  description: string;
  color: string;
  axis: [number, number, number]; // Rotation axis on Bloch sphere
  angle: number; // Rotation angle (π for X, Y, Z)
}

const GATES: GateInfo[] = [
  { name: 'X', label: 'X (NOT)', description: 'π rotation around X-axis', color: '#f87171', axis: [1, 0, 0], angle: Math.PI },
  { name: 'Y', label: 'Y', description: 'π rotation around Y-axis', color: '#4ade80', axis: [0, 1, 0], angle: Math.PI },
  { name: 'Z', label: 'Z', description: 'π rotation around Z-axis', color: '#60a5fa', axis: [0, 0, 1], angle: Math.PI },
  { name: 'H', label: 'Hadamard', description: 'π rotation around (X+Z)/√2 axis', color: '#fbbf24', axis: [1 / Math.SQRT2, 0, 1 / Math.SQRT2], angle: Math.PI },
  { name: 'S', label: 'S (√Z)', description: 'π/2 rotation around Z-axis', color: '#a78bfa', axis: [0, 0, 1], angle: Math.PI / 2 },
  { name: 'T', label: 'T (⁴√Z)', description: 'π/4 rotation around Z-axis', color: '#f472b6', axis: [0, 0, 1], angle: Math.PI / 4 },
];

function applyRotation(state: BlochState, axis: [number, number, number], angle: number): BlochState {
  // Convert Bloch sphere angles to Cartesian
  const x = Math.sin(state.theta) * Math.cos(state.phi);
  const y = Math.sin(state.theta) * Math.sin(state.phi);
  const z = Math.cos(state.theta);

  // Rodrigues' rotation formula
  const [ax, ay, az] = axis;
  const cosA = Math.cos(angle);
  const sinA = Math.sin(angle);
  const dot = ax * x + ay * y + az * z;

  const rx = x * cosA + (ay * z - az * y) * sinA + ax * dot * (1 - cosA);
  const ry = y * cosA + (az * x - ax * z) * sinA + ay * dot * (1 - cosA);
  const rz = z * cosA + (ax * y - ay * x) * sinA + az * dot * (1 - cosA);

  // Convert back to Bloch angles
  const newTheta = Math.acos(Math.max(-1, Math.min(1, rz)));
  const newPhi = Math.atan2(ry, rx);

  return {
    theta: newTheta,
    phi: newPhi < 0 ? newPhi + 2 * Math.PI : newPhi,
  };
}

// ---- 3D Components ----

function WireSphere() {
  return (
    <group>
      <mesh>
        <sphereGeometry args={[1, 32, 32]} />
        <meshStandardMaterial color="#22d3ee" transparent opacity={0.05} side={THREE.DoubleSide} />
      </mesh>
      <mesh>
        <sphereGeometry args={[1, 24, 16]} />
        <meshBasicMaterial color="#1e293b" wireframe />
      </mesh>
      {/* Equator */}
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

function Axes() {
  return (
    <group>
      <Line points={[[0, -1.2, 0], [0, 1.2, 0]]} color="#94a3b8" lineWidth={1.5} />
      <Line points={[[-1.2, 0, 0], [1.2, 0, 0]]} color="#94a3b8" lineWidth={1} />
      <Line points={[[0, 0, -1.2], [0, 0, 1.2]]} color="#94a3b8" lineWidth={1} />

      <Text position={[0, 1.35, 0]} fontSize={0.15} color="#818cf8">|0⟩</Text>
      <Text position={[0, -1.35, 0]} fontSize={0.15} color="#22d3ee">|1⟩</Text>
      <Text position={[1.35, 0, 0]} fontSize={0.13} color="#4ade80">|+⟩</Text>
      <Text position={[-1.35, 0, 0]} fontSize={0.13} color="#f87171">|−⟩</Text>
    </group>
  );
}

function AnimatedStateVector({ state, targetState, color }: {
  state: BlochState;
  targetState: BlochState | null;
  color: string;
}) {
  const meshRef = useRef<THREE.Mesh>(null);
  const glowRef = useRef<THREE.Mesh>(null);
  const currentRef = useRef({ theta: state.theta, phi: state.phi });
  const targetRef = useRef<BlochState | null>(targetState);

  // Update target ref when props change
  targetRef.current = targetState;

  useFrame(({ clock }) => {
    // Smooth interpolation toward target
    const target = targetRef.current;
    if (target) {
      currentRef.current.theta += (target.theta - currentRef.current.theta) * 0.12;
      currentRef.current.phi += (target.phi - currentRef.current.phi) * 0.12;
    } else {
      currentRef.current.theta += (state.theta - currentRef.current.theta) * 0.12;
      currentRef.current.phi += (state.phi - currentRef.current.phi) * 0.12;
    }

    const t = currentRef.current.theta;
    const p = currentRef.current.phi;
    const x = Math.sin(t) * Math.cos(p);
    const y = Math.cos(t);
    const z = Math.sin(t) * Math.sin(p);

    if (meshRef.current) {
      meshRef.current.position.set(x, y, z);
    }
    if (glowRef.current) {
      glowRef.current.position.set(x, y, z);
      const scale = 1 + 0.15 * Math.sin(clock.getElapsedTime() * 2);
      glowRef.current.scale.setScalar(scale);
    }
  });

  const x = Math.sin(state.theta) * Math.cos(state.phi);
  const y = Math.cos(state.theta);
  const z = Math.sin(state.theta) * Math.sin(state.phi);

  return (
    <group>
      <Line points={[[0, 0, 0], [x, y, z]]} color={color} lineWidth={3} />
      <mesh ref={meshRef} position={[x, y, z]}>
        <sphereGeometry args={[0.06, 16, 16]} />
        <meshStandardMaterial color={color} emissive={color} emissiveIntensity={0.5} />
      </mesh>
      <mesh ref={glowRef} position={[x, y, z]}>
        <sphereGeometry args={[0.1, 16, 16]} />
        <meshStandardMaterial color={color} transparent opacity={0.25} />
      </mesh>
    </group>
  );
}

function RotationAxisIndicator({ axis, color }: { axis: [number, number, number]; color: string }) {
  // In our Bloch sphere, the gate axis maps to 3D as: x→x, y→z, z→y
  const p1: [number, number, number] = [
    -axis[0] * 1.4,
    -axis[2] * 1.4,
    -axis[1] * 1.4,
  ];
  const p2: [number, number, number] = [
    axis[0] * 1.4,
    axis[2] * 1.4,
    axis[1] * 1.4,
  ];

  return (
    <Line
      points={[p1, p2]}
      color={color}
      lineWidth={2}
      dashed
      dashSize={0.08}
      gapSize={0.06}
    />
  );
}

function GateScene({ state, targetState, activeGate }: {
  state: BlochState;
  targetState: BlochState | null;
  activeGate: GateInfo | null;
}) {
  return (
    <>
      <ambientLight intensity={0.6} />
      <pointLight position={[5, 5, 5]} intensity={0.8} />

      <WireSphere />
      <Axes />
      <AnimatedStateVector state={state} targetState={targetState} color="#22d3ee" />

      {activeGate && (
        <RotationAxisIndicator axis={activeGate.axis} color={activeGate.color} />
      )}

      <OrbitControls enablePan={false} enableZoom={true} minDistance={2} maxDistance={6} />
    </>
  );
}

// ---- Main Component ----

export function GateRotations() {
  const [state, setState] = useState<BlochState>({ theta: 0, phi: 0 }); // Start at |0⟩
  const [targetState, setTargetState] = useState<BlochState | null>(null);
  const [activeGate, setActiveGate] = useState<GateInfo | null>(null);
  const [history, setHistory] = useState<string[]>([]);

  const applyGate = useCallback((gate: GateInfo) => {
    const currentState = targetState ?? state;
    const newState = applyRotation(currentState, gate.axis, gate.angle);
    setState(currentState);
    setTargetState(newState);
    setActiveGate(gate);
    setHistory((prev) => [...prev, gate.name]);

    // After animation completes, make target the current state
    setTimeout(() => {
      setState(newState);
      setTargetState(null);
    }, 500);
  }, [state, targetState]);

  const reset = useCallback(() => {
    setState({ theta: 0, phi: 0 });
    setTargetState(null);
    setActiveGate(null);
    setHistory([]);
  }, []);

  const currentState = targetState ?? state;
  const prob0 = Math.cos(currentState.theta / 2) ** 2;

  return (
    <div className="bg-card rounded-lg border border-border overflow-hidden">
      <div className="w-full bg-[#0a0a1a]" style={{ height: 400 }}>
        <Suspense fallback={
          <div className="w-full h-full flex items-center justify-center text-gray-500">
            Loading 3D scene...
          </div>
        }>
          <Canvas camera={{ position: [2.5, 1.8, 2.5], fov: 40 }}>
            <GateScene state={state} targetState={targetState} activeGate={activeGate} />
          </Canvas>
        </Suspense>
      </div>

      <div className="p-4 border-t border-border space-y-4">
        {/* Gate buttons */}
        <div>
          <label className="block text-sm font-medium text-foreground/80 mb-2">
            Apply Gate
          </label>
          <div className="flex flex-wrap gap-2">
            {GATES.map((gate) => (
              <button
                key={gate.name}
                onClick={() => applyGate(gate)}
                className="px-4 py-2 rounded-md text-sm font-mono font-bold transition-colors hover:scale-105"
                style={{
                  backgroundColor: `${gate.color}22`,
                  color: gate.color,
                  borderWidth: 1,
                  borderColor: `${gate.color}44`,
                }}
                title={gate.description}
              >
                {gate.name}
              </button>
            ))}
            <ActionButton onClick={reset} size="default" className="ml-auto">
              Reset to |0⟩
            </ActionButton>
          </div>
        </div>

        {/* Active gate info */}
        {activeGate && (
          <div className="text-sm text-muted-foreground">
            <span style={{ color: activeGate.color }} className="font-mono font-bold">
              {activeGate.label}
            </span>
            {' — '}{activeGate.description}
          </div>
        )}

        {/* State info */}
        <div className="flex flex-wrap gap-4 text-sm font-mono">
          <span className="text-muted-foreground">
            P(0) = {(prob0 * 100).toFixed(1)}%
          </span>
          <span className="text-muted-foreground">
            θ = {((currentState.theta / Math.PI) * 180).toFixed(0)}°
          </span>
          <span className="text-muted-foreground">
            φ = {((currentState.phi / Math.PI) * 180).toFixed(0)}°
          </span>
        </div>

        {/* Gate history */}
        {history.length > 0 && (
          <div className="flex items-center gap-1 flex-wrap">
            <span className="text-xs text-muted-foreground">Sequence:</span>
            <span className="text-xs text-gray-400">|0⟩</span>
            {history.map((g, i) => {
              const gate = GATES.find((gt) => gt.name === g);
              return (
                <React.Fragment key={i}>
                  <span className="text-gray-400">→</span>
                  <span
                    className="px-1.5 py-0.5 rounded text-xs font-mono font-bold"
                    style={{ color: gate?.color, backgroundColor: `${gate?.color}15` }}
                  >
                    {g}
                  </span>
                </React.Fragment>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
