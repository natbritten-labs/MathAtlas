'use client';

import React, { useRef, useEffect, useState, useCallback } from 'react';
import { FULLSCREEN_QUAD_VERTEX } from '@/lib/hyperbolic-geometry/shaders/vertex';
import { H3_RAYMARCHER_FRAGMENT } from '@/lib/hyperbolic-geometry/shaders/h3-raymarcher';
import { ActionButton, RangeInput } from '@/components/shared/DemoControls';
import { useTouchAsMouse } from '@/hooks/useTouchDrag';

const WIDTH = 700;
const HEIGHT = 450;

function createShader(
  gl: WebGLRenderingContext,
  type: number,
  source: string
): WebGLShader | null {
  const shader = gl.createShader(type);
  if (!shader) return null;
  gl.shaderSource(shader, source);
  gl.compileShader(shader);
  if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
    console.error('Shader compile error:', gl.getShaderInfoLog(shader));
    gl.deleteShader(shader);
    return null;
  }
  return shader;
}

function createProgram(
  gl: WebGLRenderingContext,
  vertSrc: string,
  fragSrc: string
): WebGLProgram | null {
  const vert = createShader(gl, gl.VERTEX_SHADER, vertSrc);
  const frag = createShader(gl, gl.FRAGMENT_SHADER, fragSrc);
  if (!vert || !frag) return null;

  const program = gl.createProgram();
  if (!program) return null;
  gl.attachShader(program, vert);
  gl.attachShader(program, frag);
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    console.error('Program link error:', gl.getProgramInfoLog(program));
    gl.deleteProgram(program);
    return null;
  }
  return program;
}

export function HyperbolicVRFlythrough() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [speed, setSpeed] = useState(1.0);
  const [isActive, setIsActive] = useState(false);
  // Camera state refs for the render loop
  const camPosRef = useRef<[number, number, number]>([0, 0, 1.5]);
  const yawRef = useRef(0);
  const pitchRef = useRef(0);
  const keysRef = useRef<Set<string>>(new Set());
  const speedRef = useRef(speed);
  const isActiveRef = useRef(isActive);
  const animRef = useRef<number>(0);

  useEffect(() => {
    speedRef.current = speed;
  }, [speed]);

  useEffect(() => {
    isActiveRef.current = isActive;
  }, [isActive]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const gl = canvas.getContext('webgl', { antialias: false });
    if (!gl) return;

    const program = createProgram(gl, FULLSCREEN_QUAD_VERTEX, H3_RAYMARCHER_FRAGMENT);
    if (!program) return;

    // Fullscreen quad
    const posBuffer = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, posBuffer);
    gl.bufferData(
      gl.ARRAY_BUFFER,
      new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]),
      gl.STATIC_DRAW
    );

    const aPos = gl.getAttribLocation(program, 'a_position');
    const uResolution = gl.getUniformLocation(program, 'u_resolution');
    const uCameraPos = gl.getUniformLocation(program, 'u_cameraPos');
    const uCameraDir = gl.getUniformLocation(program, 'u_cameraDir');
    const uCameraRight = gl.getUniformLocation(program, 'u_cameraRight');
    const uCameraUp = gl.getUniformLocation(program, 'u_cameraUp');
    const uTime = gl.getUniformLocation(program, 'u_time');
    const uFov = gl.getUniformLocation(program, 'u_fov');

    const startTime = performance.now();

    function render() {
      if (!gl || !program) return;

      const moveSpeed = speedRef.current * 0.03;

      // Update camera based on keys
      const yaw = yawRef.current;
      const pitch = pitchRef.current;

      const cosY = Math.cos(yaw);
      const sinY = Math.sin(yaw);
      const cosP = Math.cos(pitch);
      const sinP = Math.sin(pitch);

      // Forward direction
      const fwd: [number, number, number] = [
        sinY * cosP,
        sinP,
        cosY * cosP,
      ];
      // Right direction
      const right: [number, number, number] = [cosY, 0, -sinY];
      // Up direction
      const up: [number, number, number] = [
        -sinY * sinP,
        cosP,
        -cosY * sinP,
      ];

      const pos = camPosRef.current;
      const keys = keysRef.current;

      if (isActiveRef.current) {
        if (keys.has('w') || keys.has('W')) {
          pos[0] += fwd[0] * moveSpeed;
          pos[1] += fwd[1] * moveSpeed;
          pos[2] += fwd[2] * moveSpeed;
        }
        if (keys.has('s') || keys.has('S')) {
          pos[0] -= fwd[0] * moveSpeed;
          pos[1] -= fwd[1] * moveSpeed;
          pos[2] -= fwd[2] * moveSpeed;
        }
        if (keys.has('a') || keys.has('A')) {
          pos[0] -= right[0] * moveSpeed;
          pos[1] -= right[1] * moveSpeed;
          pos[2] -= right[2] * moveSpeed;
        }
        if (keys.has('d') || keys.has('D')) {
          pos[0] += right[0] * moveSpeed;
          pos[1] += right[1] * moveSpeed;
          pos[2] += right[2] * moveSpeed;
        }
      }

      gl.viewport(0, 0, WIDTH, HEIGHT);
      gl.useProgram(program);

      gl.enableVertexAttribArray(aPos);
      gl.bindBuffer(gl.ARRAY_BUFFER, posBuffer);
      gl.vertexAttribPointer(aPos, 2, gl.FLOAT, false, 0, 0);

      gl.uniform2f(uResolution, WIDTH, HEIGHT);
      gl.uniform3f(uCameraPos, pos[0], pos[1], pos[2]);
      gl.uniform3f(uCameraDir, fwd[0], fwd[1], fwd[2]);
      gl.uniform3f(uCameraRight, right[0], right[1], right[2]);
      gl.uniform3f(uCameraUp, up[0], up[1], up[2]);
      gl.uniform1f(uTime, (performance.now() - startTime) / 1000);
      gl.uniform1f(uFov, 1.0);

      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);

      animRef.current = requestAnimationFrame(render);
    }

    render();

    return () => {
      cancelAnimationFrame(animRef.current);
    };
  }, []);

  // Keyboard listeners
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (!isActive) return;
      keysRef.current.add(e.key);
    };
    const handleKeyUp = (e: KeyboardEvent) => {
      keysRef.current.delete(e.key);
    };

    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('keyup', handleKeyUp);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('keyup', handleKeyUp);
    };
  }, [isActive]);

  // Mouse drag for rotation
  const isDragging = useRef(false);
  const lastMouse = useRef<{ x: number; y: number }>({ x: 0, y: 0 });

  const handleMouseDown = useCallback(
    (e: React.MouseEvent) => {
      if (!isActive) {
        setIsActive(true);
        return;
      }
      isDragging.current = true;
      lastMouse.current = { x: e.clientX, y: e.clientY };
    },
    [isActive]
  );

  const handleMouseMove = useCallback(
    (e: React.MouseEvent) => {
      if (!isDragging.current || !isActive) return;
      const dx = e.clientX - lastMouse.current.x;
      const dy = e.clientY - lastMouse.current.y;
      lastMouse.current = { x: e.clientX, y: e.clientY };

      yawRef.current += dx * 0.005;
      pitchRef.current = Math.max(
        -Math.PI * 0.45,
        Math.min(Math.PI * 0.45, pitchRef.current - dy * 0.005)
      );
    },
    [isActive]
  );

  useTouchAsMouse(canvasRef, { grabs: () => isActive });

  const handleMouseUp = useCallback(() => {
    isDragging.current = false;
  }, []);

  return (
    <div className="w-full space-y-4">
      <div className="relative w-full overflow-hidden rounded-lg border border-border">
        <canvas
          ref={canvasRef}
          width={WIDTH}
          height={HEIGHT}
          className="w-full cursor-pointer"
          onMouseDown={handleMouseDown}
          onMouseMove={handleMouseMove}
          onMouseUp={handleMouseUp}
          onMouseLeave={handleMouseUp}
        />

        {/* Instructions overlay */}
        {!isActive && (
          <div className="pointer-events-none absolute inset-0 flex items-center justify-center bg-black/40">
            <div className="text-center text-white">
              <p className="text-lg font-semibold mb-2">Click to Activate</p>
              <p className="text-sm opacity-80">
                WASD to move, drag to look around
              </p>
            </div>
          </div>
        )}

        {isActive && (
          <div className="absolute top-2 left-2 px-2 py-1 rounded text-xs font-medium bg-black/50 text-white/80">
            WASD: move | Drag: look | Click outside to deactivate
          </div>
        )}
      </div>

      <div className="flex flex-wrap items-center gap-4">
        <label className="text-xs font-medium text-foreground/80">
          Speed
        </label>
        <RangeInput
          min={0.2}
          max={3.0}
          step={0.1}
          value={speed}
          onChange={(e) => setSpeed(parseFloat(e.target.value))}
          className="w-36"
        />
        <span className="text-xs tabular-nums text-muted-foreground">
          {speed.toFixed(1)}x
        </span>

        {isActive && (
          <ActionButton
            onClick={() => {
              setIsActive(false);
              keysRef.current.clear();
            }}
          >
            Deactivate
          </ActionButton>
        )}

        <ActionButton
          onClick={() => {
            camPosRef.current = [0, 0, 1.5];
            yawRef.current = 0;
            pitchRef.current = 0;
          }}
        >
          Reset Position
        </ActionButton>
      </div>
    </div>
  );
}
