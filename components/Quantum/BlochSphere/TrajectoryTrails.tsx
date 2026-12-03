'use client';

import React, { Suspense, useState, useRef, useCallback } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { OrbitControls, Line, Text } from '@react-three/drei';
import * as THREE from 'three';
import { ActionButton } from '@/components/shared/DemoControls';

// ---- Math ----

interface BlochState {
  theta: number;
  phi: number;
}

function toCartesian(s: BlochState): [number, number, number] {
  return [
    Math.sin(s.theta) * Math.cos(s.phi),
    Math.cos(s.theta),
    Math.sin(s.theta) * Math.sin(s.phi),
  ];
}

function applyRotation(state: BlochState, axis: [number, number, number], angle: number): BlochState {
  const [x, y, z] = toCartesian(state);
  const [ax, ay, az] = axis;
  const cosA = Math.cos(angle);
  const sinA = Math.sin(angle);
  const dot = ax * x + ay * y + az * z;
  const rx = x * cosA + (ay * z - az * y) * sinA + ax * dot * (1 - cosA);
  const ry = y * cosA + (az * x - ax * z) * sinA + ay * dot * (1 - cosA);
  const rz = z * cosA + (ax * y - ay * x) * sinA + az * dot * (1 - cosA);
  const newTheta = Math.acos(Math.max(-1, Math.min(1, rz)));
  const newPhi = Math.atan2(ry, rx);
  return { theta: newTheta, phi: newPhi < 0 ? newPhi + 2 * Math.PI : newPhi };
}

// Generate arc points for a rotation on the Bloch sphere
function generateArc(from: BlochState, axis: [number, number, number], angle: number, steps: number = 30): [number, number, number][] {
  const points: [number, number, number][] = [];
  for (let i = 0; i <= steps; i++) {
    const t = (i / steps) * angle;
    const intermediate = applyRotation(from, axis, t);
    points.push(toCartesian(intermediate));
  }
  return points;
}

interface GateDef {
  name: string;
  color: string;
  axis: [number, number, number];
  angle: number;
}

const GATES: Record<string, GateDef> = {
  X: { name: 'X', color: '#f87171', axis: [1, 0, 0], angle: Math.PI },
  Y: { name: 'Y', color: '#4ade80', axis: [0, 1, 0], angle: Math.PI },
  Z: { name: 'Z', color: '#60a5fa', axis: [0, 0, 1], angle: Math.PI },
  H: { name: 'H', color: '#fbbf24', axis: [1 / Math.SQRT2, 0, 1 / Math.SQRT2], angle: Math.PI },
  S: { name: 'S', color: '#a78bfa', axis: [0, 0, 1], angle: Math.PI / 2 },
  T: { name: 'T', color: '#f472b6', axis: [0, 0, 1], angle: Math.PI / 4 },
};

const SEQUENCES: { name: string; gates: string[]; description: string }[] = [
  { name: 'HZH = X', gates: ['H', 'Z', 'H'], description: 'Hadamard conjugation: HZH implements X gate' },
  { name: 'HXH = Z', gates: ['H', 'X', 'H'], description: 'Hadamard conjugation: HXH implements Z gate' },
  { name: 'THTH', gates: ['T', 'H', 'T', 'H'], description: 'T-H-T-H sequence — traces a complex path' },
  { name: 'S S = Z', gates: ['S', 'S'], description: 'Two S gates compose to Z' },
  { name: 'XXX = X', gates: ['X', 'X', 'X'], description: 'X³ = X (X is its own inverse, so XXX = X)' },
  { name: 'H loop', gates: ['H', 'S', 'H', 'S', 'H', 'S', 'H', 'S'], description: 'H and S repeated — traces a symmetric path' },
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

function SmallAxes() {
  return (
    <group>
      <Line points={[[0, -1.15, 0], [0, 1.15, 0]]} color="#64748b" lineWidth={1} />
      <Line points={[[-1.15, 0, 0], [1.15, 0, 0]]} color="#64748b" lineWidth={0.5} />
      <Line points={[[0, 0, -1.15], [0, 0, 1.15]]} color="#64748b" lineWidth={0.5} />
      <Text position={[0, 1.25, 0]} fontSize={0.12} color="#818cf8">|0⟩</Text>
      <Text position={[0, -1.25, 0]} fontSize={0.12} color="#22d3ee">|1⟩</Text>
    </group>
  );
}

function TrailScene({ trails, currentPos }: {
  trails: { points: [number, number, number][]; color: string }[];
  currentPos: [number, number, number];
}) {
  const tipRef = useRef<THREE.Mesh>(null);
  const glowRef = useRef<THREE.Mesh>(null);

  useFrame(({ clock }) => {
    if (glowRef.current) {
      const s = 1 + 0.2 * Math.sin(clock.getElapsedTime() * 3);
      glowRef.current.scale.setScalar(s);
    }
  });

  return (
    <>
      <ambientLight intensity={0.6} />
      <pointLight position={[5, 5, 5]} intensity={0.8} />

      <WireSphere />
      <SmallAxes />

      {/* Trail arcs */}
      {trails.map((trail, i) => (
        <Line
          key={i}
          points={trail.points}
          color={trail.color}
          lineWidth={2.5}
          transparent
          opacity={0.6 + 0.4 * (i / Math.max(1, trails.length))}
        />
      ))}

      {/* Start point */}
      {trails.length > 0 && (
        <mesh position={trails[0].points[0]}>
          <sphereGeometry args={[0.04, 8, 8]} />
          <meshBasicMaterial color="#94a3b8" />
        </mesh>
      )}

      {/* Current state */}
      <Line points={[[0, 0, 0], currentPos]} color="#ffffff" lineWidth={2} />
      <mesh ref={tipRef} position={currentPos}>
        <sphereGeometry args={[0.065, 16, 16]} />
        <meshStandardMaterial color="#ffffff" emissive="#22d3ee" emissiveIntensity={0.8} />
      </mesh>
      <mesh ref={glowRef} position={currentPos}>
        <sphereGeometry args={[0.12, 16, 16]} />
        <meshStandardMaterial color="#22d3ee" transparent opacity={0.3} />
      </mesh>

      <OrbitControls enablePan={false} enableZoom={true} minDistance={2} maxDistance={6} />
    </>
  );
}

// ---- Main Component ----

export function TrajectoryTrails() {
  const [state, setState] = useState<BlochState>({ theta: 0, phi: 0 });
  const [trails, setTrails] = useState<{ points: [number, number, number][]; color: string }[]>([]);
  const [history, setHistory] = useState<string[]>([]);

  const applyGate = useCallback((gateName: string) => {
    const gate = GATES[gateName];
    if (!gate) return;

    const arcPoints = generateArc(state, gate.axis, gate.angle);
    const newState = applyRotation(state, gate.axis, gate.angle);

    setTrails((prev) => [...prev, { points: arcPoints, color: gate.color }]);
    setState(newState);
    setHistory((prev) => [...prev, gateName]);
  }, [state]);

  const applySequence = useCallback((seq: typeof SEQUENCES[0]) => {
    let current = { theta: 0, phi: 0 } as BlochState;
    const newTrails: { points: [number, number, number][]; color: string }[] = [];
    const newHistory: string[] = [];

    for (const gName of seq.gates) {
      const gate = GATES[gName];
      if (!gate) continue;
      const arc = generateArc(current, gate.axis, gate.angle);
      newTrails.push({ points: arc, color: gate.color });
      current = applyRotation(current, gate.axis, gate.angle);
      newHistory.push(gName);
    }

    setState(current);
    setTrails(newTrails);
    setHistory(newHistory);
  }, []);

  const reset = useCallback(() => {
    setState({ theta: 0, phi: 0 });
    setTrails([]);
    setHistory([]);
  }, []);

  const currentPos = toCartesian(state);

  return (
    <div className="bg-card rounded-lg border border-border overflow-hidden">
      <div className="w-full bg-[#0a0a1a]" style={{ height: 400 }}>
        <Suspense fallback={
          <div className="w-full h-full flex items-center justify-center text-gray-500">
            Loading 3D scene...
          </div>
        }>
          <Canvas camera={{ position: [2.2, 1.5, 2.2], fov: 40 }}>
            <TrailScene trails={trails} currentPos={currentPos} />
          </Canvas>
        </Suspense>
      </div>

      <div className="p-4 border-t border-border space-y-4">
        {/* Individual gates */}
        <div>
          <label className="block text-sm font-medium text-foreground/80 mb-2">
            Add Gate (traces arc on sphere)
          </label>
          <div className="flex flex-wrap gap-2">
            {Object.values(GATES).map((gate) => (
              <button
                key={gate.name}
                onClick={() => applyGate(gate.name)}
                className="px-3 py-1.5 rounded-md text-sm font-mono font-bold transition-all hover:scale-105"
                style={{
                  backgroundColor: `${gate.color}22`,
                  color: gate.color,
                  borderWidth: 1,
                  borderColor: `${gate.color}44`,
                }}
              >
                {gate.name}
              </button>
            ))}
            <ActionButton onClick={reset} size="default" className="ml-auto">
              Clear All
            </ActionButton>
          </div>
        </div>

        {/* Preset sequences */}
        <div>
          <label className="block text-sm font-medium text-foreground/80 mb-2">
            Famous Sequences
          </label>
          <div className="flex flex-wrap gap-2">
            {SEQUENCES.map((seq) => (
              <ActionButton
                onClick={() => applySequence(seq)}
                key={seq.name}
                title={seq.description}
              >
                {seq.name}
              </ActionButton>
            ))}
          </div>
        </div>

        {/* Trail history */}
        {history.length > 0 && (
          <div className="flex items-center gap-1 flex-wrap text-xs">
            <span className="text-gray-500">Trail:</span>
            <span className="text-gray-400">|0⟩</span>
            {history.map((g, i) => {
              const gate = GATES[g];
              return (
                <React.Fragment key={i}>
                  <span className="text-gray-500">→</span>
                  <span className="font-mono font-bold" style={{ color: gate?.color }}>{g}</span>
                </React.Fragment>
              );
            })}
            <span className="text-gray-400 ml-1">
              = ({currentPos[0].toFixed(2)}, {currentPos[1].toFixed(2)}, {currentPos[2].toFixed(2)})
            </span>
          </div>
        )}
      </div>
    </div>
  );
}
