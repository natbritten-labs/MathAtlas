'use client';

import React, { useRef, useEffect, useState, useCallback } from 'react';
import { FULLSCREEN_QUAD_VERTEX } from '@/lib/hyperbolic-geometry/shaders/vertex';
import { POINCARE_TILING_FRAGMENT } from '@/lib/hyperbolic-geometry/shaders/poincare-tiling';
import { ActionButton, RangeInput, ToggleButton } from '@/components/shared/DemoControls';

type MorphMode = 'dual' | 'curvature';

export function AnimatedTilingMorphing() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const glRef = useRef<WebGLRenderingContext | null>(null);
  const programRef = useRef<WebGLProgram | null>(null);
  const animRef = useRef<number>(0);
  const timeRef = useRef(0);

  const [morphMode, setMorphMode] = useState<MorphMode>('dual');
  const [speed, setSpeed] = useState(0.5);
  const [isAnimating, setIsAnimating] = useState(false);
  const [currentP, setCurrentP] = useState(4);
  const [currentQ, setCurrentQ] = useState(5);

  // Animation state stored in refs for the render loop
  const morphModeRef = useRef(morphMode);
  const speedRef = useRef(speed);
  const isAnimatingRef = useRef(isAnimating);
  const morphTRef = useRef(0); // 0..1 interpolation parameter
  const morphDirectionRef = useRef(1); // 1 = forward, -1 = backward
  const currentPRef = useRef(currentP);
  const currentQRef = useRef(currentQ);

  useEffect(() => { morphModeRef.current = morphMode; }, [morphMode]);
  useEffect(() => { speedRef.current = speed; }, [speed]);
  useEffect(() => { isAnimatingRef.current = isAnimating; }, [isAnimating]);

  const width = 600;
  const height = 600;

  const render = useCallback(() => {
    const gl = glRef.current;
    const program = programRef.current;
    if (!gl || !program) return;

    // Update animation
    if (isAnimatingRef.current) {
      const dt = 0.016 * speedRef.current;
      morphTRef.current += dt * morphDirectionRef.current;

      if (morphTRef.current >= 1) {
        morphTRef.current = 1;
        morphDirectionRef.current = -1;
      } else if (morphTRef.current <= 0) {
        morphTRef.current = 0;
        morphDirectionRef.current = 1;
      }
    }

    // Compute animated p, q based on mode
    let pVal: number;
    let qVal: number;
    const t = morphTRef.current;

    if (morphModeRef.current === 'dual') {
      // Morph {4,5} -> {5,4}: p goes from 4 to 5, q goes from 5 to 4
      pVal = 4 + t;
      qVal = 5 - t;
    } else {
      // Curvature morph: {4,4} -> {4,5}: q goes from 4.01 toward 5
      // Start just above Euclidean to stay in hyperbolic territory
      pVal = 4;
      qVal = 4.01 + t * 0.99;
    }

    currentPRef.current = pVal;
    currentQRef.current = qVal;

    // Update display state (throttled to avoid excessive rerenders)
    // Only update every ~10 frames
    timeRef.current += 0.016;

    gl.viewport(0, 0, width, height);
    gl.useProgram(program);

    gl.uniform2f(gl.getUniformLocation(program, 'u_resolution'), width, height);
    gl.uniform1f(gl.getUniformLocation(program, 'u_p'), pVal);
    gl.uniform1f(gl.getUniformLocation(program, 'u_q'), qVal);
    gl.uniform1f(gl.getUniformLocation(program, 'u_time'), timeRef.current);
    gl.uniform2f(gl.getUniformLocation(program, 'u_mobiusA'), 1.0, 0.0);
    gl.uniform2f(gl.getUniformLocation(program, 'u_mobiusB'), 0.0, 0.0);
    gl.uniform1i(gl.getUniformLocation(program, 'u_colorMode'), 1); // depth gradient
    gl.uniform1i(gl.getUniformLocation(program, 'u_maxIter'), 100);

    gl.drawArrays(gl.TRIANGLES, 0, 6);
  }, []);

  // Periodic state update for display (separate from render loop)
  useEffect(() => {
    if (!isAnimating) return;
    const interval = setInterval(() => {
      setCurrentP(Math.round(currentPRef.current * 100) / 100);
      setCurrentQ(Math.round(currentQRef.current * 100) / 100);
    }, 100);
    return () => clearInterval(interval);
  }, [isAnimating]);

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

    // Compile vertex shader
    const vertexShader = gl.createShader(gl.VERTEX_SHADER)!;
    gl.shaderSource(vertexShader, FULLSCREEN_QUAD_VERTEX);
    gl.compileShader(vertexShader);
    if (!gl.getShaderParameter(vertexShader, gl.COMPILE_STATUS)) {
      console.error('Vertex shader error:', gl.getShaderInfoLog(vertexShader));
    }

    // Compile fragment shader
    const fragmentShader = gl.createShader(gl.FRAGMENT_SHADER)!;
    gl.shaderSource(fragmentShader, POINCARE_TILING_FRAGMENT);
    gl.compileShader(fragmentShader);
    if (!gl.getShaderParameter(fragmentShader, gl.COMPILE_STATUS)) {
      console.error('Fragment shader error:', gl.getShaderInfoLog(fragmentShader));
    }

    // Link program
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

  const handleStartStop = () => {
    if (isAnimating) {
      setIsAnimating(false);
    } else {
      // Reset to start
      morphTRef.current = 0;
      morphDirectionRef.current = 1;
      setIsAnimating(true);
    }
  };

  const handleReset = () => {
    setIsAnimating(false);
    morphTRef.current = 0;
    morphDirectionRef.current = 1;
    if (morphMode === 'dual') {
      setCurrentP(4);
      setCurrentQ(5);
    } else {
      setCurrentP(4);
      setCurrentQ(4.01);
    }
  };

  // When switching modes, reset
  useEffect(() => {
    handleReset();
  }, [morphMode]);

  // Progress for display

  // Determine the label for the current tiling
  const schlafliLabel = `{${currentP.toFixed(2)}, ${currentQ.toFixed(2)}}`;
  const modeDescription =
    morphMode === 'dual'
      ? '{4,5} \u2194 {5,4} (dual pair)'
      : '{4,~4} \u2192 {4,5} (Euclidean to hyperbolic)';

  return (
    <div className="w-full space-y-4">
      <div className="relative w-full overflow-hidden rounded-lg border border-border bg-gray-900">
        <canvas
          ref={canvasRef}
          width={width}
          height={height}
          className="w-full"
          style={{ maxWidth: width }}
        />

        {/* Overlay label */}
        <div className="absolute top-3 left-3 bg-black/60 backdrop-blur-sm rounded-md px-3 py-1.5">
          <span className="text-indigo-300 font-mono text-sm">{schlafliLabel}</span>
        </div>
      </div>

      {/* Status */}
      <div className="flex items-center gap-4 text-sm font-mono">
        <span className="text-indigo-500 dark:text-indigo-400 font-semibold">
          {modeDescription}
        </span>
        {isAnimating && (
          <span className="text-muted-foreground">
            Animating...
          </span>
        )}
      </div>

      {/* Controls */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div>
          <label className="block text-sm font-medium text-foreground/80 mb-1">
            Morph Mode
          </label>
          <select
            value={morphMode}
            onChange={(e) => setMorphMode(e.target.value as MorphMode)}
            className="w-full rounded-md border border-border bg-card text-foreground px-3 py-1.5 text-sm"
          >
            <option value="dual">Dual morph: {'{4,5}'} to {'{5,4}'}</option>
            <option value="curvature">Curvature morph: {'{4,~4}'} to {'{4,5}'}</option>
          </select>
        </div>

        <div>
          <label className="block text-sm font-medium text-foreground/80 mb-1">
            Animation Speed: {speed.toFixed(1)}x
          </label>
          <RangeInput
            min={0.1}
            max={2.0}
            step={0.1}
            value={speed}
            onChange={(e) => setSpeed(Number(e.target.value))}
            className="w-full"
          />
        </div>

        <div className="flex items-end gap-2">
          <ToggleButton
            pressed={isAnimating}
            onPressedChange={() => handleStartStop()}
            tone="rose"
            size="default"
            className="flex-1"
          >
            {isAnimating ? 'Stop' : 'Morph'}
          </ToggleButton>
          <ActionButton onClick={handleReset} size="default">
            Reset
          </ActionButton>
        </div>
      </div>

      {/* Explanation */}
      <p className="text-sm text-muted-foreground">
        {morphMode === 'dual' ? (
          <>
            The dual morph continuously interpolates the Schlafli parameters between
            {' {4,5}'} and {'{5,4}'}. At t=0.5 the tiling passes through the self-dual
            configuration. The animation bounces back and forth.
          </>
        ) : (
          <>
            The curvature morph starts from a near-Euclidean {'{4,4}'} tiling (where
            tiles fill the disk sparsely) and increases q toward 5, entering deeply
            hyperbolic territory where tiles cascade infinitely toward the boundary.
          </>
        )}
      </p>
    </div>
  );
}
