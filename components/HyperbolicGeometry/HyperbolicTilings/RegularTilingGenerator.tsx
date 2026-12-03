'use client';

import React, { useRef, useEffect, useState, useCallback } from 'react';
import { FULLSCREEN_QUAD_VERTEX } from '@/lib/hyperbolic-geometry/shaders/vertex';
import { POINCARE_TILING_FRAGMENT } from '@/lib/hyperbolic-geometry/shaders/poincare-tiling';
import { isHyperbolicTiling } from '@/lib/hyperbolic-geometry';
import { ActionButton, RangeInput } from '@/components/shared/DemoControls';

export function RegularTilingGenerator() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const glRef = useRef<WebGLRenderingContext | null>(null);
  const programRef = useRef<WebGLProgram | null>(null);
  const animRef = useRef<number>(0);
  const timeRef = useRef(0);

  const [p, setP] = useState(5);
  const [q, setQ] = useState(4);
  const [colorMode, setColorMode] = useState(0);

  // Keep mutable refs in sync for the render loop
  const pRef = useRef(p);
  const qRef = useRef(q);
  const colorModeRef = useRef(colorMode);

  useEffect(() => { pRef.current = p; }, [p]);
  useEffect(() => { qRef.current = q; }, [q]);
  useEffect(() => { colorModeRef.current = colorMode; }, [colorMode]);

  const valid = isHyperbolicTiling(p, q);

  // Constrain q so 1/p + 1/q < 0.5, i.e. q > 1/(0.5 - 1/p)
  const minQ = (p: number): number => {
    const bound = 1 / (0.5 - 1 / p);
    return Math.max(3, Math.ceil(bound + 0.001));
  };

  const handlePChange = (newP: number) => {
    setP(newP);
    const mq = minQ(newP);
    if (q < mq) setQ(mq);
  };

  const handleQChange = (newQ: number) => {
    const mq = minQ(p);
    setQ(Math.max(mq, newQ));
  };

  const width = 600;
  const height = 600;

  const render = useCallback(() => {
    const gl = glRef.current;
    const program = programRef.current;
    if (!gl || !program) return;

    gl.viewport(0, 0, width, height);
    gl.useProgram(program);

    gl.uniform2f(gl.getUniformLocation(program, 'u_resolution'), width, height);
    gl.uniform1f(gl.getUniformLocation(program, 'u_p'), pRef.current);
    gl.uniform1f(gl.getUniformLocation(program, 'u_q'), qRef.current);
    gl.uniform1f(gl.getUniformLocation(program, 'u_time'), timeRef.current);
    gl.uniform2f(gl.getUniformLocation(program, 'u_mobiusA'), 1.0, 0.0);
    gl.uniform2f(gl.getUniformLocation(program, 'u_mobiusB'), 0.0, 0.0);
    gl.uniform1i(gl.getUniformLocation(program, 'u_colorMode'), colorModeRef.current);
    gl.uniform1i(gl.getUniformLocation(program, 'u_maxIter'), 120);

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
      </div>

      {/* Schlafli symbol display */}
      <div className="flex items-center gap-4 text-sm font-mono">
        <span className={`text-lg font-semibold ${valid ? 'text-indigo-500 dark:text-indigo-400' : 'text-red-500 dark:text-red-400'}`}>
          {'{' + p + ',' + q + '}'}
        </span>
        <span className={`px-2 py-0.5 rounded text-xs font-medium ${
          valid
            ? 'bg-indigo-100 text-indigo-700 dark:bg-indigo-900/40 dark:text-indigo-300'
            : 'bg-red-100 text-red-700 dark:bg-red-900/40 dark:text-red-300'
        }`}>
          {valid ? 'Valid hyperbolic' : 'Not hyperbolic'}
        </span>
        <span className="text-muted-foreground">
          1/{p} + 1/{q} = {(1/p + 1/q).toFixed(4)} {valid ? '< 0.5' : '>= 0.5'}
        </span>
      </div>

      {/* Controls */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div>
          <label className="block text-sm font-medium text-foreground/80 mb-1">
            Sides per polygon (p): {p}
          </label>
          <RangeInput
            min={3}
            max={12}
            step={1}
            value={p}
            onChange={(e) => handlePChange(Number(e.target.value))}
            className="w-full"
          />
        </div>

        <div>
          <label className="block text-sm font-medium text-foreground/80 mb-1">
            Polygons at each vertex (q): {q}
          </label>
          <RangeInput
            min={minQ(p)}
            max={12}
            step={1}
            value={q}
            onChange={(e) => handleQChange(Number(e.target.value))}
            className="w-full"
          />
        </div>

        <div>
          <label className="block text-sm font-medium text-foreground/80 mb-1">
            Color Mode
          </label>
          <select
            value={colorMode}
            onChange={(e) => setColorMode(Number(e.target.value))}
            className="w-full rounded-md border border-border bg-card text-foreground px-3 py-1.5 text-sm"
          >
            <option value={0}>Alternating</option>
            <option value={1}>Depth gradient</option>
            <option value={2}>Rainbow</option>
          </select>
        </div>
      </div>

      {/* Presets */}
      <div className="flex flex-wrap gap-2">
        {[
          { p: 5, q: 4, label: '{5,4} Pentagon' },
          { p: 7, q: 3, label: '{7,3} Heptagon' },
          { p: 4, q: 5, label: '{4,5} Square' },
          { p: 3, q: 7, label: '{3,7} Triangle' },
          { p: 6, q: 4, label: '{6,4} Hexagon' },
          { p: 8, q: 3, label: '{8,3} Octagon' },
        ].map(({ p: pp, q: qq, label }) => (
          <ActionButton onClick={() => { setP(pp); setQ(qq); }} size="default" key={label}>
            {label}
          </ActionButton>
        ))}
      </div>
    </div>
  );
}
