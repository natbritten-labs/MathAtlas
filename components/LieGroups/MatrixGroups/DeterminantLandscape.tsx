'use client';

import React, { useRef, useEffect, useState } from 'react';
import { RangeInput } from '@/components/shared/DemoControls';

/**
 * Determinant Landscape
 * 2D heatmap of det(A) for 2×2 matrices [[a, b], [c, d]] where a and d
 * are the axes and b, c are controlled by sliders. The det=0 boundary
 * glows orange/red, det=1 surface is rose/pink, det>0 is blue, det<0 is dark.
 * Gentle time-based animation shifts the color field.
 */
export function DeterminantLandscape() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const animRef = useRef<number>(0);
  const [bVal, setBVal] = useState(0.0);
  const [cVal, setCVal] = useState(0.0);
  const [showContours, setShowContours] = useState(true);
  const [showDetOne, setShowDetOne] = useState(true);

  const WIDTH = 700;
  const HEIGHT = 450;

  // Heatmap region
  const HMAP_X = 60;
  const HMAP_Y = 30;
  const HMAP_W = 480;
  const HMAP_H = 380;

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let time = 0;

    // Pre-create an ImageData for the heatmap
    const imgData = ctx.createImageData(HMAP_W, HMAP_H);

    const draw = () => {
      time += 0.012;
      ctx.clearRect(0, 0, WIDTH, HEIGHT);

      // Background
      ctx.fillStyle = '#0a0a1a';
      ctx.fillRect(0, 0, WIDTH, HEIGHT);

      // Range for a and d axes
      const aMin = -3, aMax = 3;
      const dMin = -3, dMax = 3;

      // Animated pulsation factor for the glow
      const pulse = 0.85 + 0.15 * Math.sin(time * 1.8);
      const drift = 0.05 * Math.sin(time * 0.7);

      // Fill the heatmap pixel-by-pixel
      for (let py = 0; py < HMAP_H; py++) {
        const d = dMax - (py / HMAP_H) * (dMax - dMin); // d on vertical axis, top=max
        for (let px = 0; px < HMAP_W; px++) {
          const a = aMin + (px / HMAP_W) * (aMax - aMin);

          // det([[a, b], [c, d]]) = a*d - b*c
          const det = a * d - bVal * cVal;

          const idx = (py * HMAP_W + px) * 4;
          let r = 0, g = 0, b = 0; const alpha = 255;

          const absDet = Math.abs(det);
          const distToZero = absDet;
          const distToOne = Math.abs(det - 1);

          if (det > 0) {
            // Blue-ish region for positive determinant
            const intensity = Math.min(1, absDet / 3);
            r = Math.floor(20 + 30 * intensity + drift * 20);
            g = Math.floor(40 + 60 * intensity);
            b = Math.floor(100 + 120 * intensity);

            // Rose/pink highlight near det=1
            if (distToOne < 0.3 && showDetOne) {
              const glow = (1 - distToOne / 0.3) * pulse;
              r = Math.floor(r + (244 - r) * glow * 0.8);
              g = Math.floor(g + (63 - g) * glow * 0.5);
              b = Math.floor(b + (94 - b) * glow * 0.6);
            }
          } else if (det < 0) {
            // Dark region for negative determinant
            const intensity = Math.min(1, absDet / 3);
            r = Math.floor(15 + 20 * intensity);
            g = Math.floor(8 + 10 * intensity);
            b = Math.floor(25 + 35 * intensity);
          } else {
            r = 10;
            g = 10;
            b = 20;
          }

          // Orange/red glow near det=0 boundary
          if (distToZero < 0.4) {
            const boundary = (1 - distToZero / 0.4) * pulse;
            r = Math.floor(r + (255 - r) * boundary * 0.9);
            g = Math.floor(g + (140 - g) * boundary * 0.6);
            b = Math.floor(Math.max(0, b - b * boundary * 0.5));
          }

          imgData.data[idx] = Math.min(255, Math.max(0, r));
          imgData.data[idx + 1] = Math.min(255, Math.max(0, g));
          imgData.data[idx + 2] = Math.min(255, Math.max(0, b));
          imgData.data[idx + 3] = alpha;
        }
      }

      ctx.putImageData(imgData, HMAP_X, HMAP_Y);

      // Contour lines for det = integer values
      if (showContours) {
        ctx.lineWidth = 1;
        for (let detVal = -6; detVal <= 6; detVal++) {
          // det = a*d - b*c => d = (detVal + b*c) / a
          // Draw the hyperbola a*d = detVal + b*c
          const bc = bVal * cVal;
          const target = detVal + bc;

          ctx.strokeStyle = detVal === 0
            ? `rgba(255, 160, 50, ${0.4 * pulse})`
            : detVal === 1
              ? `rgba(244, 63, 94, ${0.35 * pulse})`
              : 'rgba(255, 255, 255, 0.06)';

          if (detVal === 0) ctx.lineWidth = 2;
          else if (detVal === 1) ctx.lineWidth = 1.5;
          else ctx.lineWidth = 0.5;

          ctx.beginPath();
          let started = false;
          for (let px = 0; px < HMAP_W; px++) {
            const a = aMin + (px / HMAP_W) * (aMax - aMin);
            if (Math.abs(a) < 0.01) {
              started = false;
              continue;
            }
            const d = target / a;
            const py = HMAP_H - ((d - dMin) / (dMax - dMin)) * HMAP_H;

            if (py < 0 || py > HMAP_H) {
              started = false;
              continue;
            }

            if (!started) {
              ctx.moveTo(HMAP_X + px, HMAP_Y + py);
              started = true;
            } else {
              ctx.lineTo(HMAP_X + px, HMAP_Y + py);
            }
          }
          ctx.stroke();
        }
      }

      // Axes labels and ticks
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.3)';
      ctx.lineWidth = 1;

      // Horizontal axis (a)
      ctx.beginPath();
      ctx.moveTo(HMAP_X, HMAP_Y + HMAP_H);
      ctx.lineTo(HMAP_X + HMAP_W, HMAP_Y + HMAP_H);
      ctx.stroke();

      // Vertical axis (d)
      ctx.beginPath();
      ctx.moveTo(HMAP_X, HMAP_Y);
      ctx.lineTo(HMAP_X, HMAP_Y + HMAP_H);
      ctx.stroke();

      ctx.fillStyle = 'rgba(255, 255, 255, 0.5)';
      ctx.font = '11px monospace';

      // Tick labels
      for (let v = -3; v <= 3; v++) {
        // a axis (horizontal)
        const px = HMAP_X + ((v - aMin) / (aMax - aMin)) * HMAP_W;
        ctx.fillText(v.toString(), px - 4, HMAP_Y + HMAP_H + 15);

        // d axis (vertical)
        const py = HMAP_Y + HMAP_H - ((v - dMin) / (dMax - dMin)) * HMAP_H;
        ctx.fillText(v.toString(), HMAP_X - 20, py + 4);
      }

      // Axis names
      ctx.fillStyle = 'rgba(255, 255, 255, 0.6)';
      ctx.font = '13px sans-serif';
      ctx.fillText('a (entry [1,1])', HMAP_X + HMAP_W / 2 - 40, HMAP_Y + HMAP_H + 32);

      ctx.save();
      ctx.translate(HMAP_X - 40, HMAP_Y + HMAP_H / 2 + 40);
      ctx.rotate(-Math.PI / 2);
      ctx.fillText('d (entry [2,2])', 0, 0);
      ctx.restore();

      // Info panel on the right side
      const panelX = HMAP_X + HMAP_W + 20;
      const panelY = HMAP_Y + 10;

      ctx.fillStyle = 'rgba(244, 63, 94, 0.9)';
      ctx.font = 'bold 14px sans-serif';
      ctx.fillText('Determinant Landscape', panelX, panelY);

      ctx.fillStyle = 'rgba(255, 255, 255, 0.6)';
      ctx.font = '11px monospace';
      ctx.fillText('A = [a  b]', panelX, panelY + 30);
      ctx.fillText('    [c  d]', panelX, panelY + 45);

      ctx.fillText(`b = ${bVal.toFixed(2)}`, panelX, panelY + 75);
      ctx.fillText(`c = ${cVal.toFixed(2)}`, panelX, panelY + 92);
      ctx.fillText(`b·c = ${(bVal * cVal).toFixed(2)}`, panelX, panelY + 112);

      ctx.fillStyle = 'rgba(255, 255, 255, 0.45)';
      ctx.font = '11px sans-serif';
      ctx.fillText('det(A) = ad − bc', panelX, panelY + 142);

      // Legend
      const legY = panelY + 175;
      ctx.fillStyle = 'rgba(255, 255, 255, 0.5)';
      ctx.font = '11px sans-serif';
      ctx.fillText('Legend:', panelX, legY);

      // det > 0 swatch
      ctx.fillStyle = 'rgb(50, 100, 220)';
      ctx.fillRect(panelX, legY + 12, 14, 14);
      ctx.fillStyle = 'rgba(255, 255, 255, 0.5)';
      ctx.fillText('det > 0', panelX + 20, legY + 24);

      // det < 0 swatch
      ctx.fillStyle = 'rgb(35, 18, 60)';
      ctx.fillRect(panelX, legY + 32, 14, 14);
      ctx.fillStyle = 'rgba(255, 255, 255, 0.5)';
      ctx.fillText('det < 0', panelX + 20, legY + 44);

      // det = 0 swatch
      ctx.fillStyle = 'rgb(255, 160, 50)';
      ctx.fillRect(panelX, legY + 52, 14, 14);
      ctx.fillStyle = 'rgba(255, 255, 255, 0.5)';
      ctx.fillText('det = 0', panelX + 20, legY + 64);

      // det = 1 swatch
      ctx.fillStyle = 'rgb(244, 63, 94)';
      ctx.fillRect(panelX, legY + 72, 14, 14);
      ctx.fillStyle = 'rgba(255, 255, 255, 0.5)';
      ctx.fillText('det = 1 (SL₂)', panelX + 20, legY + 84);

      // Animated floating particles along det=1 curve
      for (let i = 0; i < 12; i++) {
        const t = time * 0.3 + (i / 12) * 2 * Math.PI;
        const a = 2.5 * Math.cos(t);
        if (Math.abs(a) < 0.05) continue;
        const bc = bVal * cVal;
        const d = (1 + bc) / a;

        const px = HMAP_X + ((a - aMin) / (aMax - aMin)) * HMAP_W;
        const py = HMAP_Y + HMAP_H - ((d - dMin) / (dMax - dMin)) * HMAP_H;

        if (px > HMAP_X && px < HMAP_X + HMAP_W && py > HMAP_Y && py < HMAP_Y + HMAP_H) {
          const grd = ctx.createRadialGradient(px, py, 0, px, py, 8);
          grd.addColorStop(0, `rgba(244, 63, 94, ${0.6 * pulse})`);
          grd.addColorStop(1, 'rgba(244, 63, 94, 0)');
          ctx.fillStyle = grd;
          ctx.beginPath();
          ctx.arc(px, py, 8, 0, 2 * Math.PI);
          ctx.fill();

          ctx.fillStyle = `rgba(244, 63, 94, ${0.9 * pulse})`;
          ctx.beginPath();
          ctx.arc(px, py, 2.5, 0, 2 * Math.PI);
          ctx.fill();
        }
      }

      animRef.current = requestAnimationFrame(draw);
    };

    draw();
    return () => cancelAnimationFrame(animRef.current);
  }, [bVal, cVal, showContours, showDetOne]);

  return (
    <div className="bg-gray-900 rounded-lg overflow-hidden">
      <canvas ref={canvasRef} width={WIDTH} height={HEIGHT} className="w-full" />
      <div className="p-3 grid grid-cols-2 gap-x-6 gap-y-2 text-sm">
        <label className="text-gray-300">
          <span className="block mb-1">Projection: b = {bVal.toFixed(2)}</span>
          <RangeInput
            min={-2}
            max={2}
            step={0.01}
            value={bVal}
            onChange={(e) => setBVal(parseFloat(e.target.value))}
            className="w-full"
          />
        </label>
        <label className="text-gray-300">
          <span className="block mb-1">Projection: c = {cVal.toFixed(2)}</span>
          <RangeInput
            min={-2}
            max={2}
            step={0.01}
            value={cVal}
            onChange={(e) => setCVal(parseFloat(e.target.value))}
            className="w-full"
          />
        </label>
        <label className="flex items-center gap-2 text-gray-300">
          <input
            type="checkbox"
            checked={showContours}
            onChange={(e) => setShowContours(e.target.checked)}
            className="rounded"
          />
          Show contour lines
        </label>
        <label className="flex items-center gap-2 text-gray-300">
          <input
            type="checkbox"
            checked={showDetOne}
            onChange={(e) => setShowDetOne(e.target.checked)}
            className="rounded"
          />
          Highlight det = 1 surface
        </label>
      </div>
    </div>
  );
}
