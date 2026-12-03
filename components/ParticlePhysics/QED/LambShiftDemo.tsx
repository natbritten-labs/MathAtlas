'use client';

import React, { useRef, useEffect, useState, useCallback } from 'react';
import { drawPropagator, drawVertex, drawWavyLine } from '@/lib/particle-physics/feynman';
import { RangeInput } from '@/components/shared/DemoControls';
import { fillMathText } from '@/lib/math-text';

/**
 * LambShiftDemo -- Energy level splitting visualization showing how QED
 * corrections lift the degeneracy between the 2S_{1/2} and 2P_{1/2} states
 * in hydrogen. The Lamb shift (~1058 MHz) was first measured by Willis Lamb
 * in 1947 and provided one of the earliest precision tests of QED.
 *
 * Animated transition from "Dirac theory" (degenerate) to "QED corrected"
 * (split) controlled by a slider.
 */

const WIDTH = 720;
const HEIGHT = 500;

const CENTER_X = WIDTH / 2;

// Energy level drawing region
const LEVEL_LEFT = 100;
const LEVEL_RIGHT = WIDTH - 100;

// Vertical positions for energy levels (base, before splitting)
const N1_Y = 400;       // n=1 ground state
const N2_BASE_Y = 140;  // n=2 states (before splitting)

// The Lamb shift in MHz
const LAMB_SHIFT_MHZ = 1057.845;

// Colors
const LEVEL_COLOR = '#3b82f6';      // blue
const SHIFT_COLOR = '#f43f5e';      // rose
const LABEL_COLOR = 'rgba(255,255,255,0.7)';

export function LambShiftDemo() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const animRef = useRef<number>(0);
  const [qedMix, setQedMix] = useState(0); // 0 = Dirac theory, 1 = QED corrected

  const handleSlider = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    setQedMix(parseFloat(e.target.value));
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let time = 0;

    const draw = () => {
      time += 0.016;
      ctx.clearRect(0, 0, WIDTH, HEIGHT);

      // Background
      ctx.fillStyle = '#0a0a1a';
      ctx.fillRect(0, 0, WIDTH, HEIGHT);

      // Title
      ctx.fillStyle = 'rgba(255,255,255,0.7)';
      ctx.font = 'bold 14px sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'top';
      ctx.fillText('Lamb Shift: QED Correction to Hydrogen Energy Levels', CENTER_X, 12);

      // Current mode label
      const modeLabel = qedMix < 0.3 ? 'Dirac Theory' : qedMix > 0.7 ? 'QED Corrected' : 'Transitioning...';
      ctx.fillStyle = qedMix > 0.7 ? '#f43f5e' : qedMix < 0.3 ? '#3b82f6' : 'rgba(255,255,255,0.5)';
      ctx.font = '13px sans-serif';
      ctx.fillText(modeLabel, CENTER_X, 34);

      // -------------------------------------------------------
      // n = 1 ground state
      // -------------------------------------------------------
      ctx.strokeStyle = LEVEL_COLOR;
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(LEVEL_LEFT, N1_Y);
      ctx.lineTo(LEVEL_RIGHT, N1_Y);
      ctx.stroke();

      ctx.fillStyle = LABEL_COLOR;
      ctx.font = '13px sans-serif';
      ctx.textAlign = 'right';
      ctx.textBaseline = 'middle';
      ctx.fillText('n = 1', LEVEL_LEFT - 12, N1_Y);

      ctx.textAlign = 'left';
      ctx.font = '12px serif';
      fillMathText(ctx, '1S_{1/2}', LEVEL_RIGHT + 10, N1_Y);

      // Energy label
      ctx.fillStyle = 'rgba(255,255,255,0.35)';
      ctx.font = '10px monospace';
      ctx.textAlign = 'center';
      ctx.fillText('-13.6 eV', CENTER_X, N1_Y + 16);

      // -------------------------------------------------------
      // n = 2 states -- split by Lamb shift
      // -------------------------------------------------------
      // The maximum visual splitting in pixels
      const maxSplit = 60;
      const split = qedMix * maxSplit;

      // 2S_{1/2} goes UP (higher energy with QED)
      const s2_y = N2_BASE_Y - split / 2;
      // 2P_{1/2} goes DOWN (lower energy with QED)
      const p2_half_y = N2_BASE_Y + split / 2;
      // 2P_{3/2} is higher still (fine structure), show it separately
      const p2_3half_y = N2_BASE_Y - 30;

      // n = 2 label
      ctx.fillStyle = LABEL_COLOR;
      ctx.font = '13px sans-serif';
      ctx.textAlign = 'right';
      ctx.textBaseline = 'middle';
      ctx.fillText('n = 2', LEVEL_LEFT - 12, N2_BASE_Y - 15);

      // 2P_{3/2} (always shown higher -- fine structure, not Lamb shift)
      ctx.strokeStyle = 'rgba(59, 130, 246, 0.5)';
      ctx.lineWidth = 1.5;
      ctx.setLineDash([6, 4]);
      ctx.beginPath();
      ctx.moveTo(LEVEL_LEFT + 20, p2_3half_y);
      ctx.lineTo(LEVEL_RIGHT - 20, p2_3half_y);
      ctx.stroke();
      ctx.setLineDash([]);

      ctx.fillStyle = 'rgba(255,255,255,0.4)';
      ctx.font = '11px serif';
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      fillMathText(ctx, '2P_{3/2}', LEVEL_RIGHT - 14, p2_3half_y);

      ctx.fillStyle = 'rgba(255,255,255,0.25)';
      ctx.font = '9px sans-serif';
      ctx.textAlign = 'right';
      ctx.fillText('(fine structure)', LEVEL_LEFT + 16, p2_3half_y - 12);

      // 2S_{1/2} level
      ctx.strokeStyle = LEVEL_COLOR;
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(LEVEL_LEFT + 20, s2_y);
      ctx.lineTo(CENTER_X - 10, s2_y);
      ctx.stroke();

      ctx.fillStyle = LEVEL_COLOR;
      ctx.font = '12px serif';
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      fillMathText(ctx, '2S_{1/2}', LEVEL_LEFT + 6, s2_y - 14);

      // 2P_{1/2} level
      ctx.strokeStyle = LEVEL_COLOR;
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(CENTER_X + 10, p2_half_y);
      ctx.lineTo(LEVEL_RIGHT - 20, p2_half_y);
      ctx.stroke();

      ctx.fillStyle = LEVEL_COLOR;
      ctx.font = '12px serif';
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      fillMathText(ctx, '2P_{1/2}', LEVEL_RIGHT - 14, p2_half_y);

      // Degeneracy / splitting indicator
      if (qedMix < 0.05) {
        // Show degenerate label
        ctx.fillStyle = 'rgba(255,255,255,0.4)';
        ctx.font = '11px sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'bottom';
        ctx.fillText('Degenerate in Dirac theory', CENTER_X, N2_BASE_Y - 8);
        // Brace or bracket
        ctx.strokeStyle = 'rgba(255,255,255,0.2)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(CENTER_X - 60, N2_BASE_Y - 2);
        ctx.lineTo(CENTER_X + 60, N2_BASE_Y - 2);
        ctx.stroke();
      }

      // Splitting arrow and label (show when split > small threshold)
      if (qedMix > 0.05) {
        const arrowX = CENTER_X;
        const arrowTop = s2_y;
        const arrowBot = p2_half_y;

        // Double-headed arrow
        ctx.strokeStyle = SHIFT_COLOR;
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(arrowX, arrowTop + 4);
        ctx.lineTo(arrowX, arrowBot - 4);
        ctx.stroke();

        // Arrow heads
        ctx.fillStyle = SHIFT_COLOR;
        // Top arrow
        ctx.beginPath();
        ctx.moveTo(arrowX, arrowTop + 2);
        ctx.lineTo(arrowX - 4, arrowTop + 8);
        ctx.lineTo(arrowX + 4, arrowTop + 8);
        ctx.closePath();
        ctx.fill();
        // Bottom arrow
        ctx.beginPath();
        ctx.moveTo(arrowX, arrowBot - 2);
        ctx.lineTo(arrowX - 4, arrowBot - 8);
        ctx.lineTo(arrowX + 4, arrowBot - 8);
        ctx.closePath();
        ctx.fill();

        // Shift amount
        const shiftLabel = `${(LAMB_SHIFT_MHZ * qedMix).toFixed(0)} MHz`;
        ctx.fillStyle = SHIFT_COLOR;
        ctx.font = 'bold 13px monospace';
        ctx.textAlign = 'left';
        ctx.textBaseline = 'middle';
        ctx.fillText(shiftLabel, arrowX + 10, (arrowTop + arrowBot) / 2);

        if (qedMix > 0.5) {
          ctx.fillStyle = 'rgba(244, 63, 94, 0.5)';
          ctx.font = '10px sans-serif';
          ctx.fillText('Lamb shift', arrowX + 10, (arrowTop + arrowBot) / 2 + 16);
        }
      }

      // Energy scale arrow (left side)
      ctx.strokeStyle = 'rgba(255,255,255,0.15)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(50, N1_Y - 10);
      ctx.lineTo(50, N2_BASE_Y - 40);
      ctx.stroke();
      ctx.fillStyle = 'rgba(255,255,255,0.15)';
      ctx.beginPath();
      ctx.moveTo(50, N2_BASE_Y - 40);
      ctx.lineTo(46, N2_BASE_Y - 34);
      ctx.lineTo(54, N2_BASE_Y - 34);
      ctx.closePath();
      ctx.fill();

      ctx.save();
      ctx.translate(38, (N1_Y + N2_BASE_Y) / 2);
      ctx.rotate(-Math.PI / 2);
      ctx.fillStyle = 'rgba(255,255,255,0.2)';
      ctx.font = '10px sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('Energy', 0, 0);
      ctx.restore();

      // Transition photon between n=1 and n=2 (decorative, animated)
      const photonAlpha = 0.15 + 0.1 * Math.sin(time * 2);
      ctx.save();
      ctx.strokeStyle = `rgba(251, 191, 36, ${photonAlpha})`;
      ctx.lineWidth = 1;
      const photonX = LEVEL_LEFT + 40;
      drawWavyLine(ctx, photonX, N1_Y - 6, photonX, N2_BASE_Y + 6);
      ctx.restore();

      ctx.fillStyle = `rgba(251, 191, 36, ${photonAlpha + 0.1})`;
      ctx.font = '9px serif';
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillText('Ly\u03B1', photonX + 8, (N1_Y + N2_BASE_Y) / 2);

      // -------------------------------------------------------
      // QED Feynman diagram inset (bottom-right)
      // -------------------------------------------------------
      const insetX = WIDTH - 210;
      const insetY = HEIGHT - 145;
      const insetW = 190;
      const insetH = 110;

      ctx.fillStyle = 'rgba(10, 10, 26, 0.85)';
      ctx.strokeStyle = 'rgba(255,255,255,0.12)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.roundRect(insetX, insetY, insetW, insetH, 6);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = 'rgba(255,255,255,0.4)';
      ctx.font = '9px sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'top';
      ctx.fillText('QED vertex correction', insetX + insetW / 2, insetY + 4);
      ctx.fillText('(dominant contribution)', insetX + insetW / 2, insetY + 16);

      // Small Feynman diagram: vertex correction triangle
      const dcx = insetX + insetW / 2;
      const dcy = insetY + insetH / 2 + 10;
      const dr = 28;

      // Incoming fermion
      drawPropagator(ctx, insetX + 16, dcy, dcx - dr, dcy, 'fermion', 'rgba(96,165,250,0.7)', 1.5);
      // Outgoing fermion
      drawPropagator(ctx, dcx + dr, dcy, insetX + insetW - 16, dcy, 'fermion', 'rgba(96,165,250,0.7)', 1.5);

      // Triangle loop
      const triTop = dcy - 22;
      // Left side of triangle
      ctx.strokeStyle = 'rgba(96,165,250,0.6)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(dcx - dr, dcy);
      ctx.lineTo(dcx, triTop);
      ctx.stroke();
      // Right side of triangle
      ctx.beginPath();
      ctx.moveTo(dcx, triTop);
      ctx.lineTo(dcx + dr, dcy);
      ctx.stroke();

      // Photon from external (wavy, comes from above)
      ctx.save();
      ctx.strokeStyle = 'rgba(251,191,36,0.6)';
      ctx.lineWidth = 1.5;
      drawWavyLine(ctx, dcx, insetY + 30, dcx, triTop);
      ctx.restore();

      // Virtual photon in triangle (wavy, bottom)
      ctx.save();
      ctx.strokeStyle = 'rgba(251,191,36,0.5)';
      ctx.lineWidth = 1;
      drawWavyLine(ctx, dcx - dr, dcy, dcx + dr, dcy);
      ctx.restore();

      drawVertex(ctx, dcx - dr, dcy, 3, '#f43f5e');
      drawVertex(ctx, dcx + dr, dcy, 3, '#f43f5e');
      drawVertex(ctx, dcx, triTop, 3, '#f43f5e');

      // -------------------------------------------------------
      // Historical note (bottom-left)
      // -------------------------------------------------------
      const noteX = 20;
      const noteY = HEIGHT - 145;
      const noteW = 230;
      const noteH = 110;

      ctx.fillStyle = 'rgba(10, 10, 26, 0.85)';
      ctx.strokeStyle = 'rgba(255,255,255,0.12)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.roundRect(noteX, noteY, noteW, noteH, 6);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = 'rgba(251, 191, 36, 0.7)';
      ctx.font = 'bold 10px sans-serif';
      ctx.textAlign = 'left';
      ctx.textBaseline = 'top';
      ctx.fillText('Historical Note', noteX + 10, noteY + 8);

      ctx.fillStyle = 'rgba(255,255,255,0.5)';
      ctx.font = '10px sans-serif';
      const noteLines = [
        'Willis Lamb & Robert Retherford (1947)',
        'measured the 2S_{1/2} \u2013 2P_{1/2} splitting',
        'using microwave spectroscopy.',
        '',
        'This was one of the key experiments',
        'that spurred the development of',
        'renormalized QED by Feynman,',
        'Schwinger, and Tomonaga.',
      ];
      let ly = noteY + 24;
      for (const line of noteLines) {
        fillMathText(ctx, line, noteX + 10, ly);
        ly += 12;
      }

      animRef.current = requestAnimationFrame(draw);
    };

    draw();
    return () => cancelAnimationFrame(animRef.current);
  }, [qedMix]);

  return (
    <div className="bg-gray-900 rounded-lg overflow-hidden">
      <canvas
        ref={canvasRef}
        width={WIDTH}
        height={HEIGHT}
        className="w-full"
      />
      <div className="p-3 flex items-center gap-4 text-sm text-gray-400">
        <span className="text-xs whitespace-nowrap text-blue-400">Dirac</span>
        <RangeInput
          min={0}
          max={1}
          step={0.01}
          value={qedMix}
          onChange={handleSlider}
          className="flex-1"
        />
        <span className="text-xs whitespace-nowrap text-rose-400">QED</span>
        <span className="text-xs text-gray-500 ml-2">
          Shift: {(LAMB_SHIFT_MHZ * qedMix).toFixed(0)} / {LAMB_SHIFT_MHZ.toFixed(0)} MHz
        </span>
      </div>
    </div>
  );
}
