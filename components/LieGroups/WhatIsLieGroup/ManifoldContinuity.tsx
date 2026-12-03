'use client';

import React, { useRef, useEffect, useState } from 'react';
import { RangeInput } from '@/components/shared/DemoControls';

/**
 * Manifold Continuity — pick a rotation + epsilon, see a "cloud" of nearby
 * rotations applied to a shape, visualizing smoothness.
 */
export function ManifoldContinuity() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const animRef = useRef<number>(0);
  const [baseAngle, setBaseAngle] = useState(Math.PI / 3);
  const [epsilon, setEpsilon] = useState(0.3);
  const [cloudCount, setCloudCount] = useState(20);

  const WIDTH = 500;
  const HEIGHT = 380;

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let time = 0;

    const drawTriangle = (cx: number, cy: number, angle: number, size: number, color: string, alpha: number) => {
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(angle);
      ctx.globalAlpha = alpha;
      ctx.strokeStyle = color;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(0, -size);
      ctx.lineTo(-size * 0.866, size * 0.5);
      ctx.lineTo(size * 0.866, size * 0.5);
      ctx.closePath();
      ctx.stroke();
      ctx.restore();
    };

    const draw = () => {
      time += 0.01;
      ctx.clearRect(0, 0, WIDTH, HEIGHT);

      ctx.fillStyle = '#0a0a1a';
      ctx.fillRect(0, 0, WIDTH, HEIGHT);

      const cx = WIDTH / 2;
      const cy = HEIGHT / 2 + 10;
      const size = 60;

      // Draw the cloud of nearby rotations
      // Use deterministic "random" positions for stability
      for (let i = 0; i < cloudCount; i++) {
        const t = i / cloudCount;
        const perturbation = epsilon * Math.sin(t * 17.3 + 2.1) * Math.cos(t * 7.7 + time * 0.3);
        const neighborAngle = baseAngle + perturbation;

        const hue = 340 + perturbation * 30; // rose spectrum
        const lightness = 60 + perturbation * 20;
        drawTriangle(cx, cy, neighborAngle, size, `hsl(${hue}, 80%, ${lightness}%)`, 0.15 + 0.1 * Math.abs(perturbation / epsilon));
      }

      // Draw the base rotation (bright)
      drawTriangle(cx, cy, baseAngle, size, '#f43f5e', 1.0);

      // Draw the original (un-rotated) triangle faintly
      drawTriangle(cx, cy, 0, size, 'rgba(255,255,255,0.15)', 0.3);

      // Epsilon arc
      ctx.strokeStyle = 'rgba(244, 63, 94, 0.4)';
      ctx.lineWidth = 1;
      ctx.setLineDash([4, 4]);
      ctx.beginPath();
      ctx.arc(cx, cy, size + 20, -(baseAngle + epsilon), -(baseAngle - epsilon), false);
      ctx.stroke();
      ctx.setLineDash([]);

      // Labels
      ctx.fillStyle = '#f43f5e';
      ctx.font = '13px sans-serif';
      ctx.fillText(`Base rotation: ${(baseAngle * 180 / Math.PI).toFixed(0)}°`, 12, 24);
      ctx.fillStyle = 'rgba(255,255,255,0.6)';
      ctx.fillText(`ε = ${epsilon.toFixed(2)} rad`, 12, 44);
      ctx.fillText(`${cloudCount} nearby rotations`, 12, 64);

      ctx.fillStyle = 'rgba(255,255,255,0.4)';
      ctx.font = '11px sans-serif';
      ctx.fillText('Smooth = nearby inputs → nearby outputs', 12, HEIGHT - 15);

      animRef.current = requestAnimationFrame(draw);
    };

    draw();
    return () => cancelAnimationFrame(animRef.current);
  }, [baseAngle, epsilon, cloudCount]);

  return (
    <div className="bg-gray-900 rounded-lg overflow-hidden">
      <canvas ref={canvasRef} width={WIDTH} height={HEIGHT} className="w-full" />
      <div className="p-3 grid grid-cols-3 gap-3 text-sm">
        <label className="text-gray-300">
          <span className="block mb-1">Rotation θ</span>
          <RangeInput
            min={0}
            max={6.28}
            step={0.01}
            value={baseAngle}
            onChange={(e) => setBaseAngle(parseFloat(e.target.value))}
            className="w-full"
          />
        </label>
        <label className="text-gray-300">
          <span className="block mb-1">Epsilon ε</span>
          <RangeInput
            min={0.01}
            max={1.5}
            step={0.01}
            value={epsilon}
            onChange={(e) => setEpsilon(parseFloat(e.target.value))}
            className="w-full"
          />
        </label>
        <label className="text-gray-300">
          <span className="block mb-1">Cloud size</span>
          <RangeInput
            min={5}
            max={80}
            step={1}
            value={cloudCount}
            onChange={(e) => setCloudCount(parseInt(e.target.value))}
            className="w-full"
          />
        </label>
      </div>
    </div>
  );
}
