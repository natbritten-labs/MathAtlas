'use client';

import { DemoShare } from '@/components/shared/DemoShare';
import { choice, numeric } from '@/lib/share/demo';
import React, { useRef, useEffect, useState, useCallback } from 'react';
import { FRACTAL_PALETTES, ColorPalette } from '@/lib/fractals/coloring';
import { ActionButton } from '@/components/shared/DemoControls';
import { useTouchAsMouse } from '@/hooks/useTouchDrag';

export function JuliaExplorer() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const glRef = useRef<WebGLRenderingContext | null>(null);
  const programRef = useRef<WebGLProgram | null>(null);

  const [c, setC] = useState<[number, number]>([-0.7, 0.27]);
  const [center, setCenter] = useState<[number, number]>([0, 0]);
  const [zoom, setZoom] = useState(200);
  const [maxIterations] = useState(200);
  const [palette, setPalette] = useState<ColorPalette>(FRACTAL_PALETTES[0]);
  const [isDraggingC, setIsDraggingC] = useState(false);
  const [isAnimating, setIsAnimating] = useState(false);
  const animationRef = useRef<number>(0);
  const timeRef = useRef(0);

  const width = 500;
  const height = 500;

  // Vertex shader
  const vertexShaderSource = `
    attribute vec2 a_position;
    void main() {
      gl_Position = vec4(a_position, 0.0, 1.0);
    }
  `;

  // Fragment shader for Julia set
  const getFragmentShaderSource = useCallback((pal: ColorPalette) => {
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
      uniform vec2 u_c;
      uniform float u_zoom;
      uniform int u_maxIterations;

      ${paletteCode}

      void main() {
        // Map pixel to complex plane - this is z, not c
        vec2 z = (gl_FragCoord.xy - u_resolution / 2.0) / u_zoom + u_center;

        int iterations = 0;

        for (int i = 0; i < 2000; i++) {
          if (i >= u_maxIterations) break;
          if (dot(z, z) > 4.0) break;

          // z = z² + c (c is constant for Julia set)
          z = vec2(z.x * z.x - z.y * z.y, 2.0 * z.x * z.y) + u_c;
          iterations++;
        }

        if (iterations >= u_maxIterations) {
          gl_FragColor = vec4(0.0, 0.0, 0.0, 1.0);
        } else {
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
    if (!gl) return;

    glRef.current = gl;

    const vertexShader = gl.createShader(gl.VERTEX_SHADER)!;
    gl.shaderSource(vertexShader, vertexShaderSource);
    gl.compileShader(vertexShader);

    const fragmentShader = gl.createShader(gl.FRAGMENT_SHADER)!;
    gl.shaderSource(fragmentShader, getFragmentShaderSource(palette));
    gl.compileShader(fragmentShader);

    const program = gl.createProgram()!;
    gl.attachShader(program, vertexShader);
    gl.attachShader(program, fragmentShader);
    gl.linkProgram(program);

    programRef.current = program;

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

    gl.uniform2f(gl.getUniformLocation(program, 'u_resolution'), width, height);
    gl.uniform2f(gl.getUniformLocation(program, 'u_center'), center[0], center[1]);
    gl.uniform2f(gl.getUniformLocation(program, 'u_c'), c[0], c[1]);
    gl.uniform1f(gl.getUniformLocation(program, 'u_zoom'), zoom);
    gl.uniform1i(gl.getUniformLocation(program, 'u_maxIterations'), maxIterations);

    gl.drawArrays(gl.TRIANGLES, 0, 6);
  }, [center, zoom, maxIterations, palette, c]);

  // Animation loop
  useEffect(() => {
    if (!isAnimating) {
      cancelAnimationFrame(animationRef.current);
      return;
    }

    const animate = () => {
      timeRef.current += 0.01;
      const t = timeRef.current;

      // Animate c in a circle
      const radius = 0.7885;
      setC([radius * Math.cos(t), radius * Math.sin(t)]);

      animationRef.current = requestAnimationFrame(animate);
    };

    animate();

    return () => cancelAnimationFrame(animationRef.current);
  }, [isAnimating]);

  // C parameter picker (small Mandelbrot preview)
  const pickerRef = useRef<HTMLCanvasElement | null>(null);
  useTouchAsMouse(pickerRef, { held: () => isDraggingC });

  const handleCPickerClick = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const x = (e.clientX - rect.left) / rect.width;
    const y = 1 - (e.clientY - rect.top) / rect.height;
    // Map to complex plane [-2, 2] x [-2, 2]
    const cx = x * 4 - 2;
    const cy = y * 4 - 2;
    setC([cx, cy]);
  };

  // Famous Julia sets
  const goToJulia = (cx: number, cy: number) => {
    setC([cx, cy]);
    setCenter([0, 0]);
    setZoom(200);
    setIsAnimating(false);
  };

  return (
    <div className="bg-card rounded-lg border border-border overflow-hidden">
      <div className="flex flex-col md:flex-row">
        {/* Main Julia view */}
        <canvas
          ref={canvasRef}
          width={width}
          height={height}
          className="flex-shrink-0"
          style={{ maxWidth: width }}
        />

        {/* C parameter picker */}
        <div className="p-4 flex-1 border-t md:border-t-0 md:border-l border-border">
          <div className="mb-4">
            <label className="block text-sm font-medium text-foreground/80 mb-2">
              Parameter c = ({c[0].toFixed(4)}, {c[1].toFixed(4)}i)
            </label>
            <canvas
              width={180}
              height={180}
              onClick={handleCPickerClick}
              onMouseMove={(e) => {
                if (isDraggingC) handleCPickerClick(e);
              }}
              onMouseDown={() => setIsDraggingC(true)}
              onMouseUp={() => setIsDraggingC(false)}
              onMouseLeave={() => setIsDraggingC(false)}
              className="border border-border rounded cursor-crosshair bg-gray-900"
              style={{ width: 180, height: 180 }}
              ref={(canvas) => {
                pickerRef.current = canvas;
                if (canvas) {
                  const ctx = canvas.getContext('2d');
                  if (ctx) {
                    // Draw simple Mandelbrot preview
                    const imgData = ctx.createImageData(180, 180);
                    for (let py = 0; py < 180; py++) {
                      for (let px = 0; px < 180; px++) {
                        const cx = (px / 180) * 4 - 2;
                        const cy = ((180 - py) / 180) * 4 - 2;
                        let zx = 0, zy = 0;
                        let iter = 0;
                        while (zx * zx + zy * zy < 4 && iter < 50) {
                          const tmp = zx * zx - zy * zy + cx;
                          zy = 2 * zx * zy + cy;
                          zx = tmp;
                          iter++;
                        }
                        const i = (py * 180 + px) * 4;
                        if (iter === 50) {
                          imgData.data[i] = 0;
                          imgData.data[i + 1] = 0;
                          imgData.data[i + 2] = 0;
                        } else {
                          const t = iter / 50;
                          imgData.data[i] = Math.floor(t * 100);
                          imgData.data[i + 1] = Math.floor(t * 150);
                          imgData.data[i + 2] = Math.floor(t * 255);
                        }
                        imgData.data[i + 3] = 255;
                      }
                    }
                    ctx.putImageData(imgData, 0, 0);

                    // Draw c position
                    const px = ((c[0] + 2) / 4) * 180;
                    const py = 180 - ((c[1] + 2) / 4) * 180;
                    ctx.strokeStyle = '#10b981';
                    ctx.lineWidth = 2;
                    ctx.beginPath();
                    ctx.arc(px, py, 5, 0, Math.PI * 2);
                    ctx.stroke();
                    ctx.fillStyle = '#10b981';
                    ctx.beginPath();
                    ctx.arc(px, py, 3, 0, Math.PI * 2);
                    ctx.fill();
                  }
                }
              }}
            />
            <p className="text-xs text-muted-foreground mt-1">
              Click to select c parameter
            </p>
          </div>

          {/* Famous Julia sets */}
          <div className="mb-4">
            <label className="block text-sm font-medium text-foreground/80 mb-2">
              Famous Julia Sets
            </label>
            <div className="grid grid-cols-2 gap-2">
              <ActionButton onClick={() => goToJulia(-0.7, 0.27015)}>
                Classic
              </ActionButton>
              <ActionButton onClick={() => goToJulia(0, 1)}>
                Dendrite
              </ActionButton>
              <ActionButton onClick={() => goToJulia(-0.123, 0.745)}>
                Douady Rabbit
              </ActionButton>
              <ActionButton onClick={() => goToJulia(0.285, 0.01)}>
                Spiral
              </ActionButton>
              <ActionButton onClick={() => goToJulia(-0.75, 0)}>
                San Marco
              </ActionButton>
              <ActionButton onClick={() => goToJulia(-0.390541, 0.586788)}>
                Siegel Disk
              </ActionButton>
            </div>
          </div>

          {/* Animation */}
          <ActionButton
            primary
            tone={isAnimating ? 'rose' : 'emerald'}
            size="default"
            onClick={() => setIsAnimating(!isAnimating)}
            className="w-full"
          >
            {isAnimating ? 'Stop Animation' : 'Animate c'}
          </ActionButton>

          {/* Palette selector */}
          <div className="mt-4">
            <label className="block text-sm font-medium text-foreground/80 mb-1">
              Palette
            </label>
            <select
              value={palette.name}
              onChange={(e) => {
                const p = FRACTAL_PALETTES.find((p) => p.name === e.target.value);
                if (p) setPalette(p);
              }}
              className="w-full px-2 py-1 text-sm rounded bg-secondary border border-border"
            >
              {FRACTAL_PALETTES.map((p) => (
                <option key={p.name} value={p.name}>
                  {p.name}
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      <div className="p-4 border-t border-border">
        <p className="text-sm text-muted-foreground">
          Each point on the Mandelbrot set corresponds to a unique Julia set.
          Click on the mini Mandelbrot to explore, or try the famous presets!
        </p>
      </div>
      <DemoShare name="julia" fields={() => [
        numeric('real', c[0], -4, 4, x => setC(([, y]) => [x, y])),
        numeric('imaginary', c[1], -4, 4, y => setC(([x]) => [x, y])),
        choice('palette', palette, FRACTAL_PALETTES, setPalette),
      ]} />
    </div>
  );
}
