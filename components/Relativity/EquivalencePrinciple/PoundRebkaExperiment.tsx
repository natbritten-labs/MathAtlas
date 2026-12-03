'use client';

import React, { useRef, useEffect, useState, useCallback } from 'react';
import { ToggleButton } from '@/components/shared/DemoControls';

/**
 * Pound-Rebka Experiment (1959) visualization.
 * Recreates the Harvard Tower experiment showing gamma rays traveling
 * down the Jefferson Tower, gaining energy (blueshift).
 * Measured fractional frequency shift: ~2.5 x 10^-15.
 */
export function PoundRebkaExperiment() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const animRef = useRef<number>(0);
  const [showResult, setShowResult] = useState(false);

  const WIDTH = 700;
  const HEIGHT = 520;

  const draw = useCallback(
    (time: number) => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      ctx.clearRect(0, 0, WIDTH, HEIGHT);

      // Background — night sky
      ctx.fillStyle = '#0a0e1a';
      ctx.fillRect(0, 0, WIDTH, HEIGHT);

      // Stars
      ctx.fillStyle = 'rgba(255,255,255,0.2)';
      for (let i = 0; i < 50; i++) {
        const sx = (i * 139 + 30) % WIDTH;
        const sy = (i * 83 + 10) % (HEIGHT * 0.3);
        ctx.fillRect(sx, sy, 1, 1);
      }

      // Title
      ctx.fillStyle = '#e5e7eb';
      ctx.font = 'bold 14px monospace';
      ctx.textAlign = 'center';
      ctx.fillText('Pound-Rebka Experiment (1959)', WIDTH / 2, 24);

      ctx.fillStyle = '#9ca3af';
      ctx.font = '11px monospace';
      ctx.fillText(
        'First terrestrial confirmation of gravitational redshift',
        WIDTH / 2,
        42
      );

      // ── Jefferson Tower (Harvard) ──
      const towerX = 160;
      const towerW = 120;
      const towerTop = 65;
      const towerBot = 430;
      const towerH = towerBot - towerTop;

      // Tower building — brick-like appearance
      ctx.fillStyle = '#3d1a0e';
      ctx.fillRect(towerX, towerTop, towerW, towerH);

      // Brick pattern
      ctx.strokeStyle = '#2a1008';
      ctx.lineWidth = 0.5;
      const brickH = 10;
      const brickW = 20;
      for (let row = 0; row < towerH / brickH; row++) {
        const y = towerTop + row * brickH;
        // Horizontal line
        ctx.beginPath();
        ctx.moveTo(towerX, y);
        ctx.lineTo(towerX + towerW, y);
        ctx.stroke();
        // Vertical lines (offset every other row)
        const offset = row % 2 === 0 ? 0 : brickW / 2;
        for (let col = 0; col <= towerW / brickW + 1; col++) {
          const x = towerX + offset + col * brickW;
          if (x >= towerX && x <= towerX + towerW) {
            ctx.beginPath();
            ctx.moveTo(x, y);
            ctx.lineTo(x, y + brickH);
            ctx.stroke();
          }
        }
      }

      // Tower outline
      ctx.strokeStyle = '#d97706';
      ctx.lineWidth = 2;
      ctx.strokeRect(towerX, towerTop, towerW, towerH);

      // Roof / cap
      ctx.fillStyle = '#4a2510';
      ctx.beginPath();
      ctx.moveTo(towerX - 5, towerTop);
      ctx.lineTo(towerX + towerW / 2, towerTop - 20);
      ctx.lineTo(towerX + towerW + 5, towerTop);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = '#d97706';
      ctx.lineWidth = 1.5;
      ctx.stroke();

      // Windows
      ctx.fillStyle = 'rgba(251,191,36,0.15)';
      const windowRows = [0.15, 0.35, 0.55, 0.75];
      for (const wr of windowRows) {
        const wy = towerTop + towerH * wr;
        ctx.fillRect(towerX + 15, wy, 18, 24);
        ctx.fillRect(towerX + towerW - 33, wy, 18, 24);
        // Window frame
        ctx.strokeStyle = '#d97706';
        ctx.lineWidth = 0.5;
        ctx.strokeRect(towerX + 15, wy, 18, 24);
        ctx.strokeRect(towerX + towerW - 33, wy, 18, 24);
      }

      // Ground
      ctx.fillStyle = '#1a2e1a';
      ctx.fillRect(towerX - 80, towerBot, towerW + 160, 40);
      ctx.fillStyle = '#2d4a2d';
      ctx.fillRect(towerX - 80, towerBot, towerW + 160, 3);

      // ── Height annotation ──
      const annotX = towerX - 15;
      ctx.setLineDash([3, 3]);
      ctx.strokeStyle = 'rgba(251,191,36,0.4)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(annotX, towerTop + 20);
      ctx.lineTo(annotX, towerBot - 10);
      ctx.stroke();
      ctx.setLineDash([]);

      // Arrow heads
      ctx.fillStyle = '#fbbf24';
      ctx.beginPath();
      ctx.moveTo(annotX - 4, towerTop + 28);
      ctx.lineTo(annotX, towerTop + 20);
      ctx.lineTo(annotX + 4, towerTop + 28);
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(annotX - 4, towerBot - 18);
      ctx.lineTo(annotX, towerBot - 10);
      ctx.lineTo(annotX + 4, towerBot - 18);
      ctx.fill();

      ctx.fillStyle = '#fbbf24';
      ctx.font = 'bold 11px monospace';
      ctx.textAlign = 'center';
      ctx.save();
      ctx.translate(annotX - 14, towerTop + towerH / 2);
      ctx.rotate(-Math.PI / 2);
      ctx.fillText('22.6 m', 0, 0);
      ctx.restore();

      // ── Source at top ──
      const sourceY = towerTop + 25;
      const sourceX = towerX + towerW / 2;

      // Source box
      ctx.fillStyle = '#1a1a2e';
      ctx.strokeStyle = '#d97706';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.roundRect(sourceX - 25, sourceY - 10, 50, 20, 4);
      ctx.fill();
      ctx.stroke();

      // Source label
      ctx.fillStyle = '#fbbf24';
      ctx.font = '9px monospace';
      ctx.textAlign = 'center';
      ctx.fillText('\u2076\u2077Co source', sourceX, sourceY + 4);

      // ── Detector at bottom ──
      const detectorY = towerBot - 25;
      const detectorX = towerX + towerW / 2;

      // Detector box
      ctx.fillStyle = '#1a1a2e';
      ctx.strokeStyle = '#d97706';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.roundRect(detectorX - 25, detectorY - 10, 50, 20, 4);
      ctx.fill();
      ctx.stroke();

      // Detector label
      ctx.fillStyle = '#fbbf24';
      ctx.font = '9px monospace';
      ctx.textAlign = 'center';
      ctx.fillText('\u2076\u2077Fe absorber', detectorX, detectorY + 4);

      // ── Animated gamma ray photons falling down ──
      const photonPath = towerH - 80; // vertical travel distance
      const numPhotons = 5;
      const speed = 0.0004; // controls animation speed

      for (let i = 0; i < numPhotons; i++) {
        const offset = i / numPhotons;
        const rawPhase = ((time * speed + offset) % 1);
        const photonFrac = rawPhase; // 0 = top, 1 = bottom

        const py = sourceY + 15 + photonFrac * photonPath;
        const px = sourceX;

        // Color: starts slightly red/amber at top, shifts to blue at bottom (blueshift)
        const r = Math.round(255 * (1 - photonFrac * 0.6));
        const g = Math.round(180 * (1 - photonFrac * 0.3));
        const b = Math.round(100 + 155 * photonFrac);
        const color = `rgb(${r},${g},${b})`;

        // Photon glow
        ctx.fillStyle = color;
        ctx.shadowColor = color;
        ctx.shadowBlur = 10;
        ctx.beginPath();
        ctx.arc(px, py, 3.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.shadowBlur = 0;

        // Small wave visualization around photon
        const waveLen = 8 - photonFrac * 3; // wavelength decreases (blueshift)
        ctx.strokeStyle = color;
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        for (let w = -12; w <= 12; w += 1) {
          const wx = px + w;
          const wy = py + Math.sin((w / waveLen) * Math.PI * 2) * 3;
          if (w === -12) ctx.moveTo(wx, wy);
          else ctx.lineTo(wx, wy);
        }
        ctx.stroke();
      }

      // ── Direction arrow in tower ──
      ctx.strokeStyle = 'rgba(251,191,36,0.2)';
      ctx.lineWidth = 1;
      const arrowMidX = sourceX + 35;
      ctx.beginPath();
      ctx.moveTo(arrowMidX, sourceY + 30);
      ctx.lineTo(arrowMidX, detectorY - 20);
      ctx.stroke();
      ctx.fillStyle = 'rgba(251,191,36,0.3)';
      ctx.beginPath();
      ctx.moveTo(arrowMidX - 4, detectorY - 26);
      ctx.lineTo(arrowMidX, detectorY - 20);
      ctx.lineTo(arrowMidX + 4, detectorY - 26);
      ctx.fill();

      ctx.fillStyle = 'rgba(251,191,36,0.3)';
      ctx.font = '8px monospace';
      ctx.textAlign = 'center';
      ctx.fillText('\u03B3 rays', arrowMidX, sourceY + 24);

      // ── Right side: Explanation panel ──
      const panelX = 340;
      const panelY = 65;
      const panelW = 330;

      // Experiment description
      ctx.fillStyle = 'rgba(15,23,42,0.9)';
      ctx.strokeStyle = '#d97706';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.roundRect(panelX, panelY, panelW, 130, 8);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#fbbf24';
      ctx.font = 'bold 12px monospace';
      ctx.textAlign = 'left';
      ctx.fillText('The Experiment', panelX + 14, panelY + 22);

      ctx.fillStyle = '#d1d5db';
      ctx.font = '10px monospace';
      const lines = [
        'R.V. Pound & G.A. Rebka Jr. (1959)',
        'Harvard University, Jefferson Tower',
        '',
        '\u2076\u2077Co \u03B3-ray source at top of tower',
        '\u2076\u2077Fe M\u00F6ssbauer absorber at bottom',
        'Photons fall 22.6 m in Earth\'s gravity',
        'Falling photons gain energy \u2192 blueshift',
      ];
      lines.forEach((line, i) => {
        ctx.fillText(line, panelX + 14, panelY + 40 + i * 13);
      });

      // ── Formula panel ──
      const formulaY = 210;
      ctx.fillStyle = 'rgba(15,23,42,0.9)';
      ctx.strokeStyle = '#d97706';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.roundRect(panelX, formulaY, panelW, 110, 8);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#fbbf24';
      ctx.font = 'bold 12px monospace';
      ctx.textAlign = 'left';
      ctx.fillText('Predicted Shift (GR)', panelX + 14, formulaY + 22);

      ctx.fillStyle = '#e5e7eb';
      ctx.font = '14px monospace';
      ctx.textAlign = 'center';
      ctx.fillText('\u0394f / f = gh / c\u00B2', panelX + panelW / 2, formulaY + 48);

      ctx.fillStyle = '#9ca3af';
      ctx.font = '10px monospace';
      ctx.textAlign = 'left';
      ctx.fillText('g = 9.8 m/s\u00B2', panelX + 14, formulaY + 68);
      ctx.fillText('h = 22.6 m', panelX + 14, formulaY + 82);
      ctx.fillText('c = 3 \u00D7 10\u2078 m/s', panelX + 14, formulaY + 96);

      // Computed value
      ctx.fillStyle = '#fbbf24';
      ctx.font = 'bold 11px monospace';
      ctx.textAlign = 'right';
      ctx.fillText(
        '\u0394f/f = 2.46 \u00D7 10\u207B\u00B9\u2075',
        panelX + panelW - 14,
        formulaY + 96
      );

      // ── Results panel ──
      const resultY = 335;
      ctx.fillStyle = 'rgba(15,23,42,0.9)';
      ctx.strokeStyle = showResult ? '#d97706' : '#4b5563';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.roundRect(panelX, resultY, panelW, 130, 8);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#fbbf24';
      ctx.font = 'bold 12px monospace';
      ctx.textAlign = 'left';
      ctx.fillText('Experimental Results', panelX + 14, resultY + 22);

      if (showResult) {
        ctx.fillStyle = '#d1d5db';
        ctx.font = '10px monospace';
        ctx.fillText('Measured shift:', panelX + 14, resultY + 44);

        ctx.fillStyle = '#34d399'; // green for success
        ctx.font = 'bold 13px monospace';
        ctx.textAlign = 'center';
        ctx.fillText(
          '(2.57 \u00B1 0.26) \u00D7 10\u207B\u00B9\u2075',
          panelX + panelW / 2,
          resultY + 66
        );

        ctx.fillStyle = '#9ca3af';
        ctx.font = '10px monospace';
        ctx.textAlign = 'left';
        ctx.fillText('Predicted:  2.46 \u00D7 10\u207B\u00B9\u2075', panelX + 14, resultY + 86);
        ctx.fillText('Measured:   2.57 \u00D7 10\u207B\u00B9\u2075', panelX + 14, resultY + 100);

        // Agreement ratio
        ctx.fillStyle = '#34d399';
        ctx.font = 'bold 11px monospace';
        ctx.textAlign = 'right';
        ctx.fillText(
          'Ratio: 1.04 \u00B1 0.11  \u2713',
          panelX + panelW - 14,
          resultY + 118
        );

        // Agreement bar
        const barX = panelX + 14;
        const barY = resultY + 110;
        const barW = 180;
        ctx.fillStyle = '#1f2937';
        ctx.fillRect(barX, barY, barW, 8);
        // Predicted mark
        const predPos = barX + barW * 0.48;
        ctx.fillStyle = '#fbbf24';
        ctx.fillRect(predPos - 1, barY - 2, 2, 12);
        // Measured mark with error
        const measPos = barX + barW * 0.50;
        const errW = barW * 0.05;
        ctx.fillStyle = 'rgba(52,211,153,0.3)';
        ctx.fillRect(measPos - errW, barY, errW * 2, 8);
        ctx.fillStyle = '#34d399';
        ctx.fillRect(measPos - 1, barY - 2, 2, 12);
      } else {
        ctx.fillStyle = '#6b7280';
        ctx.font = '11px monospace';
        ctx.textAlign = 'center';
        ctx.fillText(
          'Click "Show Results" to reveal',
          panelX + panelW / 2,
          resultY + 70
        );
      }

      // ── Tower label ──
      ctx.fillStyle = '#d1d5db';
      ctx.font = 'bold 10px monospace';
      ctx.textAlign = 'center';
      ctx.fillText('Jefferson Tower', towerX + towerW / 2, towerBot + 22);
      ctx.fillStyle = '#9ca3af';
      ctx.font = '9px monospace';
      ctx.fillText('Harvard University', towerX + towerW / 2, towerBot + 34);

      // ── Bottom note ──
      ctx.fillStyle = '#6b7280';
      ctx.font = '10px monospace';
      ctx.textAlign = 'center';
      ctx.fillText(
        'First precision test of gravitational redshift \u2014 confirmed General Relativity',
        WIDTH / 2,
        HEIGHT - 10
      );
    },
    [showResult]
  );

  // Continuous animation loop for photon animation
  useEffect(() => {
    let running = true;
    const animate = (time: number) => {
      if (!running) return;
      draw(time);
      animRef.current = requestAnimationFrame(animate);
    };
    animRef.current = requestAnimationFrame(animate);
    return () => {
      running = false;
      if (animRef.current) cancelAnimationFrame(animRef.current);
    };
  }, [draw]);

  return (
    <div className="w-full bg-gray-900 rounded-lg p-4">
      <canvas
        ref={canvasRef}
        width={WIDTH}
        height={HEIGHT}
        className="w-full rounded-md"
        style={{ maxWidth: WIDTH }}
      />

      <div className="flex flex-wrap items-center gap-3 mt-3">
        <ToggleButton
          pressed={showResult}
          onPressedChange={() => setShowResult((v) => !v)}
          className="font-mono"
        >
          {showResult ? 'Hide Results' : 'Show Results'}
        </ToggleButton>

        <span className="text-xs font-mono text-gray-500">
          Gamma rays continuously animate from source to detector
        </span>
      </div>
    </div>
  );
}
