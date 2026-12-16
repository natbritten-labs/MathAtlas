'use client';

import React, { useRef, useEffect, useState, useCallback } from 'react';
import { FRACTAL_PALETTES, ColorPalette } from '@/lib/fractals/coloring';
import { ActionButton, RangeInput } from '@/components/shared/DemoControls';
import { getCanvasPoint } from '@/lib/canvas-pointer';
import { useSinglePointerDrag } from '@/hooks/useSinglePointerDrag';

export function MandelbrotExplorer() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const glRef = useRef<WebGLRenderingContext | null>(null);
  const programRef = useRef<WebGLProgram | null>(null);

  const [center, setCenter] = useState<[number, number]>([-0.5, 0]);
  const [zoom, setZoom] = useState(200);
  const [maxIterations, setMaxIterations] = useState(200);
  const [palette, setPalette] = useState<ColorPalette>(FRACTAL_PALETTES[0]);
  const [isDragging, setIsDragging] = useState(false);
  const [dragStart, setDragStart] = useState<[number, number]>([0, 0]);
  const [dragCenterStart, setDragCenterStart] = useState<[number, number]>([0, 0]);
  const [mousePos, setMousePos] = useState<[number, number] | null>(null);

  const width = 700;
  const height = 500;

  // Vertex shader - simple fullscreen quad
  const vertexShaderSource = `
    attribute vec2 a_position;
    void main() {
      gl_Position = vec4(a_position, 0.0, 1.0);
    }
  `;

  // Fragment shader - Mandelbrot computation with smooth coloring
  const getFragmentShaderSource = useCallback((pal: ColorPalette) => {
    // Generate palette function
    const stops = pal.stops;
    let paletteCode = 'vec3 getPaletteColor(float t) {\n';
    paletteCode += '  t = fract(t);\n';

    for (let i = 0; i < stops.length - 1; i++) {
      const c1 = stops[i].color.map((c) => (c / 255).toFixed(4));
      const c2 = stops[i + 1].color.map((c) => (c / 255).toFixed(4));
      const p1 = stops[i].position.toFixed(4);
      const p2 = stops[i + 1].position.toFixed(4);

      if (i === 0) {
        paletteCode += `  if (t < ${p2}) {\n`;
      } else if (i === stops.length - 2) {
        paletteCode += `  } else {\n`;
      } else {
        paletteCode += `  } else if (t < ${p2}) {\n`;
      }

      paletteCode += `    float localT = (t - ${p1}) / (${p2} - ${p1});\n`;
      paletteCode += `    return mix(vec3(${c1.join(', ')}), vec3(${c2.join(', ')}), localT);\n`;
    }
    paletteCode += '  }\n';
    paletteCode += '}\n';

    return `
      precision highp float;

      uniform vec2 u_resolution;
      uniform vec2 u_center;
      uniform float u_zoom;
      uniform int u_maxIterations;

      ${paletteCode}

      void main() {
        // Map pixel to complex plane
        vec2 c = (gl_FragCoord.xy - u_resolution / 2.0) / u_zoom + u_center;

        vec2 z = vec2(0.0);
        int iterations = 0;

        for (int i = 0; i < 2000; i++) {
          if (i >= u_maxIterations) break;
          if (dot(z, z) > 4.0) break;

          // z = z² + c
          z = vec2(z.x * z.x - z.y * z.y, 2.0 * z.x * z.y) + c;
          iterations++;
        }

        if (iterations >= u_maxIterations) {
          // Inside the set - black
          gl_FragColor = vec4(0.0, 0.0, 0.0, 1.0);
        } else {
          // Smooth coloring using escape time
          float smoothIter = float(iterations) - log2(log2(dot(z, z))) + 4.0;
          float t = smoothIter / float(u_maxIterations);

          vec3 color = getPaletteColor(t * 5.0);
          gl_FragColor = vec4(color, 1.0);
        }
      }
    `;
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
    gl.shaderSource(vertexShader, vertexShaderSource);
    gl.compileShader(vertexShader);

    const fragmentShader = gl.createShader(gl.FRAGMENT_SHADER)!;
    gl.shaderSource(fragmentShader, getFragmentShaderSource(palette));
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

    return () => {
      gl.deleteShader(vertexShader);
      gl.deleteShader(fragmentShader);
      gl.deleteProgram(program);
    };
  }, [palette, getFragmentShaderSource, vertexShaderSource]);

  // Render
  useEffect(() => {
    const gl = glRef.current;
    const program = programRef.current;
    if (!gl || !program) return;

    gl.viewport(0, 0, width, height);
    gl.useProgram(program);

    // Set uniforms
    gl.uniform2f(gl.getUniformLocation(program, 'u_resolution'), width, height);
    gl.uniform2f(gl.getUniformLocation(program, 'u_center'), center[0], center[1]);
    gl.uniform1f(gl.getUniformLocation(program, 'u_zoom'), zoom);
    gl.uniform1i(gl.getUniformLocation(program, 'u_maxIterations'), maxIterations);

    // Draw
    gl.drawArrays(gl.TRIANGLES, 0, 6);
  }, [center, zoom, maxIterations, palette]);

  // Pointer handlers. Positions are in canvas pixels, which the shader's zoom is
  // measured in, so a shrunk canvas still pans with the pointer. One pointer
  // pans; a pinch (second finger, or the browser cancelling the pointer)
  // returns the view to where the pan started.
  const pan = useSinglePointerDrag({
    onStart: (e) => {
      const { x, y } = getCanvasPoint(e, e.currentTarget);
      setIsDragging(true);
      setDragStart([x, y]);
      setDragCenterStart(center);
      return true;
    },
    onMove: (e) => {
      if (!isDragging) return;
      const { x, y } = getCanvasPoint(e, e.currentTarget);
      const dx = (x - dragStart[0]) / zoom;
      const dy = (y - dragStart[1]) / zoom;
      setCenter([dragCenterStart[0] - dx, dragCenterStart[1] + dy]);
    },
    onEnd: () => setIsDragging(false),
    onCancel: () => {
      setCenter(dragCenterStart);
      setIsDragging(false);
    },
  });

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const { x, y } = getCanvasPoint(e, e.currentTarget);
    const cx = (x - width / 2) / zoom + center[0];
    const cy = (height - y - height / 2) / zoom + center[1]; // Flip Y
    setMousePos([cx, cy]);
    pan.onPointerMove(e);
  };

  const handleWheel = (e: React.WheelEvent) => {
    e.preventDefault();
    const factor = e.deltaY > 0 ? 0.8 : 1.25;
    setZoom((prev) => Math.max(10, prev * factor));

    // Increase iterations at high zoom
    if (factor > 1 && zoom > 1000) {
      setMaxIterations((prev) => Math.min(2000, prev + 50));
    }
  };

  const resetView = () => {
    setCenter([-0.5, 0]);
    setZoom(200);
    setMaxIterations(200);
  };

  // Famous locations
  const goToLocation = (cx: number, cy: number, z: number, iter: number) => {
    setCenter([cx, cy]);
    setZoom(z);
    setMaxIterations(iter);
  };

  return (
    <div className="bg-card rounded-lg border border-border overflow-hidden">
      <canvas
        ref={canvasRef}
        width={width}
        height={height}
        onPointerDown={pan.onPointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={pan.onPointerUp}
        onPointerCancel={pan.onPointerCancel}
        onLostPointerCapture={pan.onLostPointerCapture}
        onWheel={handleWheel}
        className="w-full cursor-crosshair"
        // One finger pans instead of scrolling; two fingers still pinch-zoom the page.
        style={{ maxWidth: width, touchAction: 'pinch-zoom' }}
      />

      <div className="p-4 border-t border-border space-y-4">
        {/* Info display */}
        <div className="flex flex-wrap gap-4 text-sm font-mono">
          <span className="text-muted-foreground">
            Center: ({center[0].toFixed(6)}, {center[1].toFixed(6)})
          </span>
          <span className="text-muted-foreground">
            Zoom: {zoom.toFixed(0)}x
          </span>
          {mousePos && (
            <span className="text-emerald-600 dark:text-emerald-400">
              Cursor: ({mousePos[0].toFixed(6)}, {mousePos[1].toFixed(6)})
            </span>
          )}
        </div>

        {/* Controls */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-foreground/80 mb-1">
              Max Iterations: {maxIterations}
            </label>
            <RangeInput
              min={50}
              max={1000}
              step={50}
              value={maxIterations}
              onChange={(e) => setMaxIterations(Number(e.target.value))}
              className="w-full"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-foreground/80 mb-1">
              Color Palette
            </label>
            <select
              value={palette.name}
              onChange={(e) => {
                const p = FRACTAL_PALETTES.find((p) => p.name === e.target.value);
                if (p) setPalette(p);
              }}
              className="w-full px-3 py-1.5 rounded-md bg-secondary text-foreground border border-border"
            >
              {FRACTAL_PALETTES.map((p) => (
                <option key={p.name} value={p.name}>
                  {p.name}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Famous locations */}
        <div>
          <label className="block text-sm font-medium text-foreground/80 mb-2">
            Famous Locations
          </label>
          <div className="flex flex-wrap gap-2">
            <ActionButton onClick={resetView} size="default">
              Full View
            </ActionButton>
            <ActionButton
              onClick={() => goToLocation(-0.7436438870371587, 0.1318259043091895, 100000, 500)}
              size="default"
            >
              Seahorse Valley
            </ActionButton>
            <ActionButton onClick={() => goToLocation(0.275, 0.007, 5000, 400)} size="default">
              Elephant Valley
            </ActionButton>
            <ActionButton
              onClick={() => goToLocation(-1.25066, 0.02012, 50000, 500)}
              size="default"
            >
              Spiral
            </ActionButton>
            <ActionButton
              onClick={() => goToLocation(-0.761574, -0.0847596, 20000, 400)}
              size="default"
            >
              Mini Mandelbrot
            </ActionButton>
          </div>
        </div>

        <p className="text-sm text-muted-foreground">
          <strong>Drag</strong> to pan, <strong>scroll</strong> to zoom. GPU-accelerated
          rendering allows smooth exploration of infinite fractal detail.
        </p>
      </div>
    </div>
  );
}
