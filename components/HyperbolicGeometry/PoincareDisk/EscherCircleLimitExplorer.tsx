'use client';

import React, { useRef, useEffect, useState, useCallback } from 'react';
import { FULLSCREEN_QUAD_VERTEX } from '@/lib/hyperbolic-geometry/shaders/vertex';
import { ESCHER_CIRCLE_LIMIT_FRAGMENT } from '@/lib/hyperbolic-geometry/shaders/escher-limit';
import { ActionButton, RangeInput, ToggleButton } from '@/components/shared/DemoControls';

interface Palette {
  name: string;
  color1: [number, number, number];
  color2: [number, number, number];
  color3: [number, number, number];
}

const PALETTES: Palette[] = [
  {
    name: 'Indigo Night',
    color1: [0.39, 0.41, 0.95],
    color2: [0.16, 0.14, 0.42],
    color3: [0.76, 0.71, 0.98],
  },
  {
    name: 'Ocean',
    color1: [0.13, 0.53, 0.80],
    color2: [0.04, 0.18, 0.35],
    color3: [0.50, 0.85, 0.94],
  },
  {
    name: 'Ember',
    color1: [0.90, 0.35, 0.15],
    color2: [0.30, 0.08, 0.05],
    color3: [0.98, 0.75, 0.30],
  },
  {
    name: 'Forest',
    color1: [0.13, 0.55, 0.35],
    color2: [0.05, 0.20, 0.12],
    color3: [0.56, 0.85, 0.56],
  },
  {
    name: 'Monochrome',
    color1: [0.85, 0.85, 0.85],
    color2: [0.10, 0.10, 0.10],
    color3: [0.55, 0.55, 0.55],
  },
];

const MOTIF_TYPES = [
  { value: 0, label: 'Geometric' },
  { value: 1, label: 'Fish' },
  { value: 2, label: 'Angular' },
];

const WIDTH = 700;
const HEIGHT = 700;

export function EscherCircleLimitExplorer() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const glRef = useRef<WebGLRenderingContext | null>(null);
  const programRef = useRef<WebGLProgram | null>(null);
  const animRef = useRef<number>(0);
  const timeRef = useRef(0);

  const [p, setP] = useState(4);
  const [q, setQ] = useState(6);
  const [motifType, setMotifType] = useState(0);
  const [paletteIndex, setPaletteIndex] = useState(0);
  const [rotationSpeed, setRotationSpeed] = useState(0.3);
  const [isAutoRotating, setIsAutoRotating] = useState(true);

  // Track mutable state in refs for the animation loop
  const pRef = useRef(p);
  const qRef = useRef(q);
  const motifTypeRef = useRef(motifType);
  const paletteIndexRef = useRef(paletteIndex);
  const rotationSpeedRef = useRef(rotationSpeed);
  const isAutoRotatingRef = useRef(isAutoRotating);

  useEffect(() => { pRef.current = p; }, [p]);
  useEffect(() => { qRef.current = q; }, [q]);
  useEffect(() => { motifTypeRef.current = motifType; }, [motifType]);
  useEffect(() => { paletteIndexRef.current = paletteIndex; }, [paletteIndex]);
  useEffect(() => { rotationSpeedRef.current = rotationSpeed; }, [rotationSpeed]);
  useEffect(() => { isAutoRotatingRef.current = isAutoRotating; }, [isAutoRotating]);

  // Constrain q to valid hyperbolic values: 1/p + 1/q < 1/2
  const getMinQ = useCallback((pVal: number) => {
    // 1/p + 1/q < 1/2 => 1/q < 1/2 - 1/p => q > 1/(1/2 - 1/p) = 2p/(p-2)
    if (pVal <= 2) return 7; // degenerate
    const minQ = Math.ceil(2 * pVal / (pVal - 2)) + 1;
    return Math.max(3, minQ);
  }, []);

  // When p changes, ensure q is still valid
  useEffect(() => {
    const minQ = getMinQ(p);
    if (q < minQ) {
      setQ(minQ);
    }
  }, [p, q, getMinQ]);

  const render = useCallback(() => {
    const gl = glRef.current;
    const program = programRef.current;
    if (!gl || !program) return;

    gl.viewport(0, 0, WIDTH, HEIGHT);
    gl.useProgram(program);

    const palette = PALETTES[paletteIndexRef.current];

    gl.uniform2f(gl.getUniformLocation(program, 'u_resolution'), WIDTH, HEIGHT);
    gl.uniform1f(gl.getUniformLocation(program, 'u_p'), pRef.current);
    gl.uniform1f(gl.getUniformLocation(program, 'u_q'), qRef.current);
    gl.uniform1f(gl.getUniformLocation(program, 'u_time'), timeRef.current);
    gl.uniform1i(gl.getUniformLocation(program, 'u_motifType'), motifTypeRef.current);
    gl.uniform3f(
      gl.getUniformLocation(program, 'u_color1'),
      palette.color1[0], palette.color1[1], palette.color1[2]
    );
    gl.uniform3f(
      gl.getUniformLocation(program, 'u_color2'),
      palette.color2[0], palette.color2[1], palette.color2[2]
    );
    gl.uniform3f(
      gl.getUniformLocation(program, 'u_color3'),
      palette.color3[0], palette.color3[1], palette.color3[2]
    );

    // Compute Mobius rotation parameters for auto-rotation
    if (isAutoRotatingRef.current) {
      const angle = timeRef.current * rotationSpeedRef.current;
      const cosA = Math.cos(angle);
      const sinA = Math.sin(angle);
      gl.uniform2f(gl.getUniformLocation(program, 'u_mobiusA'), cosA, sinA);
      gl.uniform2f(gl.getUniformLocation(program, 'u_mobiusB'), 0, 0);
    } else {
      gl.uniform2f(gl.getUniformLocation(program, 'u_mobiusA'), 1, 0);
      gl.uniform2f(gl.getUniformLocation(program, 'u_mobiusB'), 0, 0);
    }

    gl.drawArrays(gl.TRIANGLES, 0, 6);
  }, []);

  // Initialize WebGL
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const gl = canvas.getContext('webgl', { antialias: false });
    if (!gl) {
      console.error('WebGL not supported');
      return;
    }

    glRef.current = gl;

    // Create shaders
    const vertexShader = gl.createShader(gl.VERTEX_SHADER)!;
    gl.shaderSource(vertexShader, FULLSCREEN_QUAD_VERTEX);
    gl.compileShader(vertexShader);

    if (!gl.getShaderParameter(vertexShader, gl.COMPILE_STATUS)) {
      console.error('Vertex shader error:', gl.getShaderInfoLog(vertexShader));
    }

    const fragmentShader = gl.createShader(gl.FRAGMENT_SHADER)!;
    gl.shaderSource(fragmentShader, ESCHER_CIRCLE_LIMIT_FRAGMENT);
    gl.compileShader(fragmentShader);

    if (!gl.getShaderParameter(fragmentShader, gl.COMPILE_STATUS)) {
      console.error('Fragment shader error:', gl.getShaderInfoLog(fragmentShader));
    }

    // Create program
    const program = gl.createProgram()!;
    gl.attachShader(program, vertexShader);
    gl.attachShader(program, fragmentShader);
    gl.linkProgram(program);

    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
      console.error('Program link error:', gl.getProgramInfoLog(program));
    }

    programRef.current = program;

    // Create fullscreen quad
    const positions = new Float32Array([
      -1, -1, 1, -1, -1, 1,
      -1, 1, 1, -1, 1, 1,
    ]);

    const positionBuffer = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, positionBuffer);
    gl.bufferData(gl.ARRAY_BUFFER, positions, gl.STATIC_DRAW);

    const positionLocation = gl.getAttribLocation(program, 'a_position');
    gl.enableVertexAttribArray(positionLocation);
    gl.vertexAttribPointer(positionLocation, 2, gl.FLOAT, false, 0, 0);

    // Animation loop
    const animate = () => {
      timeRef.current += 0.016;
      render();
      animRef.current = requestAnimationFrame(animate);
    };
    animRef.current = requestAnimationFrame(animate);

    return () => {
      cancelAnimationFrame(animRef.current);
      gl.deleteShader(vertexShader);
      gl.deleteShader(fragmentShader);
      gl.deleteProgram(program);
    };
  }, [render]);

  const minQ = getMinQ(p);

  return (
    <div className="bg-black rounded-lg border border-border overflow-hidden">
      <canvas
        ref={canvasRef}
        width={WIDTH}
        height={HEIGHT}
        className="w-full"
        style={{ maxWidth: WIDTH }}
      />

      <div className="p-4 border-t border-border space-y-4 bg-gray-50 dark:bg-gray-950">
        {/* Info display */}
        <div className="flex flex-wrap gap-4 text-sm font-mono">
          <span className="text-module">
            {'{'}p, q{'}'} = {'{'}{p}, {q}{'}'}
          </span>
          <span className="text-muted-foreground">
            {p}-gons, {q} at each vertex
          </span>
          <span className="text-muted-foreground">
            1/p + 1/q = {(1/p + 1/q).toFixed(4)} {'<'} 0.5
          </span>
        </div>

        {/* Controls grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-foreground/80 mb-1">
              p (polygon sides): {p}
            </label>
            <RangeInput
              min={3}
              max={12}
              step={1}
              value={p}
              onChange={(e) => setP(Number(e.target.value))}
              className="w-full"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-foreground/80 mb-1">
              q (per vertex): {q}
            </label>
            <RangeInput
              min={minQ}
              max={12}
              step={1}
              value={Math.max(q, minQ)}
              onChange={(e) => setQ(Number(e.target.value))}
              className="w-full"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-foreground/80 mb-1">
              Motif
            </label>
            <select
              value={motifType}
              onChange={(e) => setMotifType(Number(e.target.value))}
              className="w-full rounded-md border border-border bg-card text-foreground px-3 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
            >
              {MOTIF_TYPES.map((m) => (
                <option key={m.value} value={m.value}>
                  {m.label}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-foreground/80 mb-1">
              Rotation Speed: {rotationSpeed.toFixed(2)}
            </label>
            <RangeInput
              min={0}
              max={2}
              step={0.05}
              value={rotationSpeed}
              onChange={(e) => setRotationSpeed(Number(e.target.value))}
              className="w-full"
            />
          </div>
        </div>

        {/* Palette and toggles */}
        <div className="flex flex-wrap gap-3 items-center">
          <label className="text-sm font-medium text-foreground/80">
            Palette:
          </label>
          {PALETTES.map((pal, i) => (
            <ToggleButton
              pressed={paletteIndex === i}
              onPressedChange={() => setPaletteIndex(i)}
              key={pal.name}
            >
              {pal.name}
            </ToggleButton>
          ))}
        </div>

        <div className="flex flex-wrap gap-4 items-center">
          <label className="flex items-center gap-2 text-sm text-foreground/80 cursor-pointer">
            <input
              type="checkbox"
              checked={isAutoRotating}
              onChange={(e) => setIsAutoRotating(e.target.checked)}
              className="rounded accent-primary"
            />
            Auto-rotate
          </label>

          <ActionButton
            onClick={() => {
              setP(4);
              setQ(6);
              setMotifType(0);
              setPaletteIndex(0);
              setRotationSpeed(0.3);
              setIsAutoRotating(true);
            }}
            size="default"
          >
            Reset
          </ActionButton>

          {/* Preset tilings */}
          <ActionButton onClick={() => { setP(4); setQ(6); }} size="default">
            {'{'}4,6{'}'}
          </ActionButton>
          <ActionButton onClick={() => { setP(3); setQ(7); }} size="default">
            {'{'}3,7{'}'}
          </ActionButton>
          <ActionButton onClick={() => { setP(5); setQ(4); }} size="default">
            {'{'}5,4{'}'}
          </ActionButton>
          <ActionButton onClick={() => { setP(7); setQ(3); }} size="default">
            {'{'}7,3{'}'}
          </ActionButton>
        </div>

        <p className="text-sm text-muted-foreground">
          <strong className="text-foreground/80">Escher Circle Limit</strong>{' '}
          — A GPU-rendered {'{'}p,q{'}'} hyperbolic tiling. The motifs are congruent in
          hyperbolic geometry but shrink in the Euclidean picture as they approach the
          boundary circle. Change p and q to explore different tilings (valid when 1/p + 1/q {'<'} 1/2).
        </p>
      </div>
    </div>
  );
}
