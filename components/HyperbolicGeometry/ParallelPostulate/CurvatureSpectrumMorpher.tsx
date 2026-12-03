'use client';

import React, { useRef, useEffect, useState, useCallback } from 'react';
import { FULLSCREEN_QUAD_VERTEX } from '@/lib/hyperbolic-geometry/shaders/vertex';
import { CURVATURE_MORPH_FRAGMENT } from '@/lib/hyperbolic-geometry/shaders/curvature-morph';
import { ActionButton, RangeInput, ToggleButton } from '@/components/shared/DemoControls';

/**
 * CurvatureSpectrumMorpher -- WebGL shader demo.
 * Renders a fullscreen quad with a slider controlling the curvature parameter K from -1 to +1.
 * The shader shows a grid that bends from spherical through Euclidean to hyperbolic.
 */
export function CurvatureSpectrumMorpher() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const glRef = useRef<WebGLRenderingContext | null>(null);
  const programRef = useRef<WebGLProgram | null>(null);
  const animRef = useRef<number>(0);
  const timeRef = useRef(0);

  const [curvature, setCurvature] = useState(0);
  const [gridDensity, setGridDensity] = useState(3.0);
  const [isAnimating, setIsAnimating] = useState(false);

  const width = 700;
  const height = 400;

  // Mutable refs for animation loop
  const curvatureRef = useRef(curvature);
  const gridDensityRef = useRef(gridDensity);
  const isAnimatingRef = useRef(isAnimating);

  useEffect(() => { curvatureRef.current = curvature; }, [curvature]);
  useEffect(() => { gridDensityRef.current = gridDensity; }, [gridDensity]);
  useEffect(() => { isAnimatingRef.current = isAnimating; }, [isAnimating]);

  // Render function
  const render = useCallback(() => {
    const gl = glRef.current;
    const program = programRef.current;
    if (!gl || !program) return;

    gl.viewport(0, 0, width, height);
    gl.useProgram(program);

    gl.uniform2f(gl.getUniformLocation(program, 'u_resolution'), width, height);
    gl.uniform1f(gl.getUniformLocation(program, 'u_curvature'), curvatureRef.current);
    gl.uniform1f(gl.getUniformLocation(program, 'u_time'), timeRef.current);
    gl.uniform1f(gl.getUniformLocation(program, 'u_gridDensity'), gridDensityRef.current);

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
    gl.shaderSource(fragmentShader, CURVATURE_MORPH_FRAGMENT);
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

    // Create fullscreen quad (two triangles)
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

      // Auto-oscillate curvature if animating
      if (isAnimatingRef.current) {
        const oscillation = Math.sin(timeRef.current * 0.5);
        curvatureRef.current = oscillation;
        // We don't call setCurvature here to avoid re-renders on every frame;
        // but we update the ref. The slider won't track during animation.
      }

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

  const getCurvatureLabel = (K: number): string => {
    if (K < -0.01) return 'Hyperbolic';
    if (K > 0.01) return 'Spherical';
    return 'Euclidean';
  };

  const getCurvatureColor = (K: number): string => {
    if (K < -0.01) return 'text-blue-400';
    if (K > 0.01) return 'text-red-400';
    return 'text-gray-300';
  };

  return (
    <div className="bg-black rounded-lg border border-gray-800 overflow-hidden">
      <canvas
        ref={canvasRef}
        width={width}
        height={height}
        className="w-full h-[400px]"
        style={{ maxWidth: width }}
      />

      <div className="p-4 border-t border-gray-800 space-y-4 bg-gray-950">
        {/* Info display */}
        <div className="flex flex-wrap gap-4 text-sm font-mono">
          <span className={getCurvatureColor(curvature)}>
            Geometry: {getCurvatureLabel(curvature)}
          </span>
          <span className="text-gray-400">
            K = {curvature.toFixed(2)}
          </span>
          <span className="text-gray-500">
            Grid density: {gridDensity.toFixed(1)}
          </span>
        </div>

        {/* Controls */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-300 mb-1">
              Gaussian Curvature K: {curvature.toFixed(2)}
            </label>
            <RangeInput
              min={-1}
              max={1}
              step={0.01}
              value={curvature}
              onChange={(e) => {
                setCurvature(Number(e.target.value));
                setIsAnimating(false);
              }}
              className="w-full"
            />
            <div className="flex justify-between text-xs text-gray-500 mt-1">
              <span className="text-blue-500">K = -1 (Hyperbolic)</span>
              <span>K = 0</span>
              <span className="text-red-500">K = +1 (Spherical)</span>
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-300 mb-1">
              Grid Density: {gridDensity.toFixed(1)}
            </label>
            <RangeInput
              min={1}
              max={8}
              step={0.5}
              value={gridDensity}
              onChange={(e) => setGridDensity(Number(e.target.value))}
              className="w-full"
            />
          </div>
        </div>

        <div className="flex flex-wrap gap-2">
          <ToggleButton
            pressed={isAnimating}
            onPressedChange={() => setIsAnimating(!isAnimating)}
            tone="rose"
            size="default"
          >
            {isAnimating ? 'Stop Animation' : 'Animate K'}
          </ToggleButton>

          <ActionButton onClick={() => { setCurvature(-1); setIsAnimating(false); }} size="default">
            Hyperbolic (K = -1)
          </ActionButton>
          <ActionButton onClick={() => { setCurvature(0); setIsAnimating(false); }} size="default">
            Euclidean (K = 0)
          </ActionButton>
          <ActionButton onClick={() => { setCurvature(1); setIsAnimating(false); }} size="default">
            Spherical (K = +1)
          </ActionButton>
        </div>

        <p className="text-sm text-gray-500">
          <strong className="text-gray-400">Drag the slider</strong> to smoothly transition
          between spherical (K &gt; 0), flat Euclidean (K = 0), and hyperbolic (K &lt; 0) geometry.
          Watch how the grid lines warp and the Poincar&eacute; disk boundary emerges as K goes negative.
          The color encodes metric distortion: brighter regions have larger conformal factor.
        </p>
      </div>
    </div>
  );
}
