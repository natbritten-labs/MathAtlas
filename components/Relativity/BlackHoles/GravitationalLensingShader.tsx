'use client';

import React, { useRef, useEffect, useState, useCallback } from 'react';
import { FULLSCREEN_QUAD_VERTEX } from '@/lib/relativity/shaders/vertex';
import { GRAVITATIONAL_LENSING_FRAGMENT } from '@/lib/relativity/shaders/gravitational-lensing';
import { ActionButton, RangeInput } from '@/components/shared/DemoControls';

export function GravitationalLensingShader() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const glRef = useRef<WebGLRenderingContext | null>(null);
  const programRef = useRef<WebGLProgram | null>(null);
  const animRef = useRef<number>(0);
  const timeRef = useRef(0);

  const [bhPos, setBhPos] = useState<[number, number]>([0.5, 0.5]);
  const [mass, setMass] = useState(1.0);
  const [showGlow, setShowGlow] = useState(true);
  const [showPhotonRing, setShowPhotonRing] = useState(false);
  const [isDragging, setIsDragging] = useState(false);

  const width = 700;
  const height = 500;

  // Track mutable state in refs for the animation loop
  const bhPosRef = useRef(bhPos);
  const massRef = useRef(mass);
  const showGlowRef = useRef(showGlow);
  const showPhotonRingRef = useRef(showPhotonRing);

  useEffect(() => { bhPosRef.current = bhPos; }, [bhPos]);
  useEffect(() => { massRef.current = mass; }, [mass]);
  useEffect(() => { showGlowRef.current = showGlow; }, [showGlow]);
  useEffect(() => { showPhotonRingRef.current = showPhotonRing; }, [showPhotonRing]);

  // Render function (called every frame for star twinkling)
  const render = useCallback(() => {
    const gl = glRef.current;
    const program = programRef.current;
    if (!gl || !program) return;

    gl.viewport(0, 0, width, height);
    gl.useProgram(program);

    gl.uniform2f(gl.getUniformLocation(program, 'u_resolution'), width, height);
    gl.uniform2f(gl.getUniformLocation(program, 'u_blackHolePos'), bhPosRef.current[0], bhPosRef.current[1]);
    gl.uniform1f(gl.getUniformLocation(program, 'u_mass'), massRef.current);
    gl.uniform1f(gl.getUniformLocation(program, 'u_time'), timeRef.current);
    gl.uniform1f(gl.getUniformLocation(program, 'u_zoom'), 1.0);
    gl.uniform1i(gl.getUniformLocation(program, 'u_showGlow'), showGlowRef.current ? 1 : 0);
    gl.uniform1i(gl.getUniformLocation(program, 'u_showPhotonRing'), showPhotonRingRef.current ? 1 : 0);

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
    gl.shaderSource(fragmentShader, GRAVITATIONAL_LENSING_FRAGMENT);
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

  // Mouse handlers for dragging the black hole
  const updateBHPosition = (e: React.MouseEvent) => {
    const rect = canvasRef.current?.getBoundingClientRect();
    if (!rect) return;
    const x = (e.clientX - rect.left) / rect.width;
    const y = 1 - (e.clientY - rect.top) / rect.height;
    setBhPos([
      Math.max(0.05, Math.min(0.95, x)),
      Math.max(0.05, Math.min(0.95, y)),
    ]);
  };

  const handleMouseDown = (e: React.MouseEvent) => {
    setIsDragging(true);
    updateBHPosition(e);
  };

  const handleMouseMove = (e: React.MouseEvent) => {
    if (isDragging) {
      updateBHPosition(e);
    }
  };

  const handleMouseUp = () => {
    setIsDragging(false);
  };

  // Touch handlers
  const updateBHPositionTouch = (touch: React.Touch) => {
    const rect = canvasRef.current?.getBoundingClientRect();
    if (!rect) return;
    const x = (touch.clientX - rect.left) / rect.width;
    const y = 1 - (touch.clientY - rect.top) / rect.height;
    setBhPos([
      Math.max(0.05, Math.min(0.95, x)),
      Math.max(0.05, Math.min(0.95, y)),
    ]);
  };

  const handleTouchStart = (e: React.TouchEvent) => {
    e.preventDefault();
    setIsDragging(true);
    updateBHPositionTouch(e.touches[0]);
  };

  const handleTouchMove = (e: React.TouchEvent) => {
    e.preventDefault();
    if (isDragging) {
      updateBHPositionTouch(e.touches[0]);
    }
  };

  const handleTouchEnd = () => {
    setIsDragging(false);
  };

  return (
    <div className="bg-black rounded-lg border border-gray-800 overflow-hidden">
      <canvas
        ref={canvasRef}
        width={width}
        height={height}
        onMouseDown={handleMouseDown}
        onMouseMove={handleMouseMove}
        onMouseUp={handleMouseUp}
        onMouseLeave={handleMouseUp}
        onTouchStart={handleTouchStart}
        onTouchMove={handleTouchMove}
        onTouchEnd={handleTouchEnd}
        className="w-full cursor-grab active:cursor-grabbing"
        style={{ maxWidth: width }}
      />

      <div className="p-4 border-t border-gray-800 space-y-4 bg-gray-950">
        {/* Info display */}
        <div className="flex flex-wrap gap-4 text-sm font-mono">
          <span className="text-amber-500">
            BH Position: ({bhPos[0].toFixed(2)}, {bhPos[1].toFixed(2)})
          </span>
          <span className="text-gray-400">
            Shadow radius: {(mass * 0.15 * 2.598).toFixed(3)}
          </span>
        </div>

        {/* Controls */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-300 mb-1">
              Black Hole Mass: {mass.toFixed(2)}
            </label>
            <RangeInput
              min={0.3}
              max={3.0}
              step={0.1}
              value={mass}
              onChange={(e) => setMass(Number(e.target.value))}
              className="w-full"
            />
          </div>

          <div className="flex items-center gap-4">
            <label className="flex items-center gap-2 text-sm text-gray-300 cursor-pointer">
              <input
                type="checkbox"
                checked={showGlow}
                onChange={(e) => setShowGlow(e.target.checked)}
                className="rounded accent-primary"
              />
              Accretion glow
            </label>

            <label className="flex items-center gap-2 text-sm text-gray-300 cursor-pointer">
              <input
                type="checkbox"
                checked={showPhotonRing}
                onChange={(e) => setShowPhotonRing(e.target.checked)}
                className="rounded accent-primary"
              />
              Photon sphere
            </label>
          </div>
        </div>

        <div className="flex flex-wrap gap-2">
          <ActionButton onClick={() => { setBhPos([0.5, 0.5]); setMass(1.0); }} size="default">
            Reset
          </ActionButton>
          <ActionButton onClick={() => setMass(0.5)} size="default">
            Stellar BH
          </ActionButton>
          <ActionButton onClick={() => setMass(2.0)} size="default">
            Supermassive
          </ActionButton>
          <ActionButton onClick={() => setMass(3.0)} size="default">
            Ultra-massive
          </ActionButton>
        </div>

        <p className="text-sm text-gray-500">
          <strong className="text-gray-400">Drag</strong> the black hole across the starfield.
          Stars warp around the photon sphere, forming Einstein rings and multiple images.
          The dark shadow is the photon capture radius — light that enters never escapes.
        </p>
      </div>
    </div>
  );
}
