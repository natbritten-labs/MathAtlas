'use client';

import React, { useRef, useEffect, useState } from 'react';
import { SYMMETRY_BREAKING_EPOCHS } from '@/lib/particle-physics/higgs';
import { ActionButton } from '@/components/shared/DemoControls';

/**
 * SymmetryBreakingTimeline — Cosmological timeline of symmetry breaking events.
 * Horizontal log-scale timeline from the Big Bang to the present day.
 * An animated cursor sweeps through time, temperature drops, and forces separate.
 * Each epoch is marked with a colored dot, label, and description.
 */
export function SymmetryBreakingTimeline() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const animRef = useRef<number>(0);
  const [playing, setPlaying] = useState(true);
  const [cursorFrac] = useState(0);

  const WIDTH = 750;
  const HEIGHT = 460;

  // Epoch colors
  const EPOCH_COLORS = [
    '#f43f5e',  // GUT — rose
    '#a855f7',  // EWSB — purple
    '#ef4444',  // QCD — red
    '#3b82f6',  // neutrino decoupling — blue
    '#fbbf24',  // recombination — amber
  ];

  // Force colors for the "separation" visual

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let time = 0;
    let cursor = cursorFrac;

    // Log-scale positions for each epoch (normalized 0-1)
    // We map log10(energy/GeV) from ~19 to ~-10
    const logEnergyRange = { min: -10, max: 19 };
    const totalRange = logEnergyRange.max - logEnergyRange.min;

    const epochPositions = SYMMETRY_BREAKING_EPOCHS.map((e) => {
      const logE = Math.log10(e.energyGeV);
      return (logEnergyRange.max - logE) / totalRange;
    });

    // Timeline geometry
    const tlLeft = 60;
    const tlRight = WIDTH - 40;
    const tlY = 200;
    const tlW = tlRight - tlLeft;

    const draw = () => {
      time += 0.016;
      ctx.clearRect(0, 0, WIDTH, HEIGHT);

      // Background with dramatic gradient
      const bgGrad = ctx.createLinearGradient(0, 0, WIDTH, 0);
      bgGrad.addColorStop(0, '#1a0520');
      bgGrad.addColorStop(0.15, '#0f0a1a');
      bgGrad.addColorStop(0.5, '#0a0a1a');
      bgGrad.addColorStop(0.85, '#0a0f1a');
      bgGrad.addColorStop(1, '#0a1520');
      ctx.fillStyle = bgGrad;
      ctx.fillRect(0, 0, WIDTH, HEIGHT);

      // Advance cursor
      if (playing) {
        cursor += 0.0012;
        if (cursor > 1.15) cursor = -0.05;
      }

      // ---- Temperature gradient bar (top) ----
      const tempBarY = 50;
      const tempBarH = 18;
      const tempGrad = ctx.createLinearGradient(tlLeft, 0, tlRight, 0);
      tempGrad.addColorStop(0, '#fff7ed');   // hot white
      tempGrad.addColorStop(0.05, '#fbbf24'); // hot yellow
      tempGrad.addColorStop(0.15, '#f97316'); // orange
      tempGrad.addColorStop(0.35, '#ef4444'); // red
      tempGrad.addColorStop(0.6, '#7c3aed');  // violet
      tempGrad.addColorStop(0.85, '#1e3a5f'); // cold blue
      tempGrad.addColorStop(1, '#0f172a');     // near black
      ctx.fillStyle = tempGrad;

      // Rounded rect for temp bar
      const tempBarRadius = 4;
      ctx.beginPath();
      ctx.moveTo(tlLeft + tempBarRadius, tempBarY);
      ctx.lineTo(tlRight - tempBarRadius, tempBarY);
      ctx.quadraticCurveTo(tlRight, tempBarY, tlRight, tempBarY + tempBarRadius);
      ctx.lineTo(tlRight, tempBarY + tempBarH - tempBarRadius);
      ctx.quadraticCurveTo(tlRight, tempBarY + tempBarH, tlRight - tempBarRadius, tempBarY + tempBarH);
      ctx.lineTo(tlLeft + tempBarRadius, tempBarY + tempBarH);
      ctx.quadraticCurveTo(tlLeft, tempBarY + tempBarH, tlLeft, tempBarY + tempBarH - tempBarRadius);
      ctx.lineTo(tlLeft, tempBarY + tempBarRadius);
      ctx.quadraticCurveTo(tlLeft, tempBarY, tlLeft + tempBarRadius, tempBarY);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = 'rgba(255, 255, 255, 0.7)';
      ctx.font = '10px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('Temperature', (tlLeft + tlRight) / 2, tempBarY - 6);
      ctx.textAlign = 'left';
      ctx.fillStyle = 'rgba(255, 255, 255, 0.5)';
      ctx.font = '9px monospace';
      ctx.fillText('10\u00B9\u2079 GeV', tlLeft, tempBarY - 5);
      ctx.textAlign = 'right';
      ctx.fillText('2.7 K', tlRight, tempBarY - 5);
      ctx.textAlign = 'left';

      // ---- Force separation diagram (above timeline) ----
      const forceY = 100;
      const forceH = 70;

      // Draw force "rivers" that split apart at each epoch
      // All start unified at left, then split

      // Gravity separates at Planck scale (far left, off screen or at 0)
      // Strong separates at GUT (epoch 0)
      // Weak separates from EM at EWSB (epoch 1)

      const gutX = tlLeft + epochPositions[0] * tlW;
      const ewsbX = tlLeft + epochPositions[1] * tlW;

      // Draw force lines
      const drawForceLine = (
        startX: number, startY: number,
        endX: number, endY: number,
        color: string, lineWidth: number,
      ) => {
        ctx.strokeStyle = color;
        ctx.lineWidth = lineWidth;
        ctx.beginPath();
        ctx.moveTo(startX, startY);
        ctx.lineTo(endX, endY);
        ctx.stroke();
      };

      // Unified force (before GUT)
      const unifiedY = forceY + forceH / 2;
      drawForceLine(tlLeft, unifiedY, gutX, unifiedY, 'rgba(244, 63, 94, 0.6)', 6);
      ctx.fillStyle = 'rgba(244, 63, 94, 0.7)';
      ctx.font = '9px sans-serif';
      ctx.fillText('Unified', tlLeft + 4, unifiedY - 10);

      // After GUT: strong splits off, electroweak continues
      const strongY = unifiedY - 18;
      const ewY = unifiedY + 18;

      // Strong force line
      ctx.strokeStyle = 'rgba(239, 68, 68, 0.5)';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(gutX, unifiedY);
      ctx.quadraticCurveTo(gutX + 30, strongY, gutX + 60, strongY);
      ctx.lineTo(tlRight, strongY);
      ctx.stroke();
      ctx.fillStyle = 'rgba(239, 68, 68, 0.6)';
      ctx.font = '9px sans-serif';
      ctx.fillText('Strong', gutX + 65, strongY - 6);

      // Electroweak line (GUT to EWSB)
      ctx.strokeStyle = 'rgba(168, 85, 247, 0.5)';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(gutX, unifiedY);
      ctx.quadraticCurveTo(gutX + 30, ewY, gutX + 60, ewY);
      ctx.lineTo(ewsbX, ewY);
      ctx.stroke();
      ctx.fillStyle = 'rgba(168, 85, 247, 0.6)';
      ctx.font = '9px sans-serif';
      ctx.fillText('Electroweak', gutX + 65, ewY + 14);

      // After EWSB: weak and EM split
      const weakY = ewY - 10;
      const emY = ewY + 14;

      // Weak line
      ctx.strokeStyle = 'rgba(139, 92, 246, 0.5)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(ewsbX, ewY);
      ctx.quadraticCurveTo(ewsbX + 20, weakY, ewsbX + 40, weakY);
      ctx.lineTo(tlRight, weakY);
      ctx.stroke();
      ctx.fillStyle = 'rgba(139, 92, 246, 0.6)';
      ctx.font = '9px sans-serif';
      ctx.fillText('Weak', ewsbX + 45, weakY - 5);

      // EM line
      ctx.strokeStyle = 'rgba(59, 130, 246, 0.5)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(ewsbX, ewY);
      ctx.quadraticCurveTo(ewsbX + 20, emY, ewsbX + 40, emY);
      ctx.lineTo(tlRight, emY);
      ctx.stroke();
      ctx.fillStyle = 'rgba(59, 130, 246, 0.6)';
      ctx.font = '9px sans-serif';
      ctx.fillText('EM', ewsbX + 45, emY + 12);

      // Gravity line (always separate)
      const gravY = unifiedY + 40;
      ctx.strokeStyle = 'rgba(107, 114, 128, 0.3)';
      ctx.lineWidth = 1.5;
      ctx.setLineDash([4, 4]);
      ctx.beginPath();
      ctx.moveTo(tlLeft, gravY);
      ctx.lineTo(tlRight, gravY);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.fillStyle = 'rgba(107, 114, 128, 0.5)';
      ctx.font = '9px sans-serif';
      ctx.fillText('Gravity (always separate)', tlLeft + 4, gravY + 12);

      // ---- Main timeline bar ----
      ctx.fillStyle = 'rgba(255, 255, 255, 0.08)';
      ctx.fillRect(tlLeft, tlY - 2, tlW, 4);

      // Big Bang marker
      ctx.fillStyle = '#fbbf24';
      ctx.beginPath();
      ctx.arc(tlLeft, tlY, 8, 0, 2 * Math.PI);
      ctx.fill();
      const bangGlow = ctx.createRadialGradient(tlLeft, tlY, 0, tlLeft, tlY, 25);
      bangGlow.addColorStop(0, 'rgba(251, 191, 36, 0.4)');
      bangGlow.addColorStop(1, 'rgba(251, 191, 36, 0)');
      ctx.fillStyle = bangGlow;
      ctx.beginPath();
      ctx.arc(tlLeft, tlY, 25, 0, 2 * Math.PI);
      ctx.fill();
      ctx.fillStyle = '#fbbf24';
      ctx.font = 'bold 11px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('Big Bang', tlLeft, tlY + 24);
      ctx.textAlign = 'left';

      // "Now" marker
      ctx.fillStyle = 'rgba(255, 255, 255, 0.4)';
      ctx.beginPath();
      ctx.arc(tlRight, tlY, 4, 0, 2 * Math.PI);
      ctx.fill();
      ctx.fillStyle = 'rgba(255, 255, 255, 0.5)';
      ctx.font = '10px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('Now', tlRight, tlY + 20);
      ctx.textAlign = 'left';

      // ---- Epoch markers ----
      for (let i = 0; i < SYMMETRY_BREAKING_EPOCHS.length; i++) {
        const epoch = SYMMETRY_BREAKING_EPOCHS[i];
        const eX = tlLeft + epochPositions[i] * tlW;
        const color = EPOCH_COLORS[i];
        const reached = cursor >= epochPositions[i];

        // Connecting line to timeline
        ctx.strokeStyle = `${color}${reached ? '80' : '30'}`;
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(eX, tlY - 10);
        ctx.lineTo(eX, tlY + 10);
        ctx.stroke();

        // Epoch dot
        const dotSize = reached ? 8 : 5;
        if (reached) {
          const eGlow = ctx.createRadialGradient(eX, tlY, 0, eX, tlY, dotSize * 2.5);
          eGlow.addColorStop(0, `${color}60`);
          eGlow.addColorStop(1, `${color}00`);
          ctx.fillStyle = eGlow;
          ctx.beginPath();
          ctx.arc(eX, tlY, dotSize * 2.5, 0, 2 * Math.PI);
          ctx.fill();
        }

        ctx.fillStyle = reached ? color : `${color}60`;
        ctx.beginPath();
        ctx.arc(eX, tlY, dotSize, 0, 2 * Math.PI);
        ctx.fill();

        // Ring for active epoch (cursor near it)
        if (Math.abs(cursor - epochPositions[i]) < 0.03) {
          ctx.strokeStyle = color;
          ctx.lineWidth = 2;
          const pulseR = dotSize + 6 + Math.sin(time * 5) * 3;
          ctx.beginPath();
          ctx.arc(eX, tlY, pulseR, 0, 2 * Math.PI);
          ctx.stroke();
        }

        // Event label (alternating above/below)
        const above = i % 2 === 0;
        const labelY = above ? tlY - 28 : tlY + 38;
        const descY = above ? labelY - 16 : labelY + 14;
        const timeY = above ? descY - 14 : descY + 14;

        ctx.fillStyle = reached ? color : `${color}80`;
        ctx.font = 'bold 11px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(epoch.event, eX, labelY);

        ctx.fillStyle = reached ? 'rgba(255, 255, 255, 0.6)' : 'rgba(255, 255, 255, 0.25)';
        ctx.font = '9px monospace';
        ctx.fillText(`t ~ ${epoch.time}`, eX, descY);
        ctx.fillText(`T ~ ${epoch.temperature}`, eX, timeY);
        ctx.textAlign = 'left';

        // Draw connecting line from dot to label
        ctx.strokeStyle = `${color}30`;
        ctx.lineWidth = 0.5;
        ctx.setLineDash([2, 2]);
        ctx.beginPath();
        if (above) {
          ctx.moveTo(eX, tlY - dotSize - 2);
          ctx.lineTo(eX, labelY + 5);
        } else {
          ctx.moveTo(eX, tlY + dotSize + 2);
          ctx.lineTo(eX, labelY - 12);
        }
        ctx.stroke();
        ctx.setLineDash([]);
      }

      // ---- Animated cursor ----
      if (cursor >= 0 && cursor <= 1) {
        const cursorX = tlLeft + cursor * tlW;

        // Cursor glow
        const cGlow = ctx.createRadialGradient(cursorX, tlY, 0, cursorX, tlY, 30);
        cGlow.addColorStop(0, 'rgba(251, 191, 36, 0.5)');
        cGlow.addColorStop(0.4, 'rgba(251, 191, 36, 0.15)');
        cGlow.addColorStop(1, 'rgba(251, 191, 36, 0)');
        ctx.fillStyle = cGlow;
        ctx.beginPath();
        ctx.arc(cursorX, tlY, 30, 0, 2 * Math.PI);
        ctx.fill();

        // Cursor line (vertical)
        ctx.strokeStyle = 'rgba(251, 191, 36, 0.4)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(cursorX, tlY - 50);
        ctx.lineTo(cursorX, tlY + 50);
        ctx.stroke();

        // Cursor dot
        ctx.fillStyle = '#fbbf24';
        ctx.beginPath();
        ctx.arc(cursorX, tlY, 5, 0, 2 * Math.PI);
        ctx.fill();

        // "Spark" particles emanating from cursor
        for (let s = 0; s < 6; s++) {
          const sparkAngle = time * 3 + s * (Math.PI / 3);
          const sparkR = 10 + Math.sin(time * 5 + s * 1.3) * 8;
          const sx = cursorX + sparkR * Math.cos(sparkAngle);
          const sy = tlY + sparkR * Math.sin(sparkAngle);
          ctx.fillStyle = `rgba(251, 191, 36, ${0.2 + Math.sin(time * 4 + s) * 0.15})`;
          ctx.beginPath();
          ctx.arc(sx, sy, 1.5, 0, 2 * Math.PI);
          ctx.fill();
        }
      }

      // ---- Description panel (bottom) ----
      // Show description of the nearest epoch the cursor has passed
      let activeEpoch = -1;
      for (let i = SYMMETRY_BREAKING_EPOCHS.length - 1; i >= 0; i--) {
        if (cursor >= epochPositions[i] - 0.02) {
          activeEpoch = i;
          break;
        }
      }

      const descBoxY = HEIGHT - 90;
      const descBoxH = 70;

      if (activeEpoch >= 0) {
        const epoch = SYMMETRY_BREAKING_EPOCHS[activeEpoch];
        const color = EPOCH_COLORS[activeEpoch];

        // Background box
        ctx.fillStyle = 'rgba(20, 20, 40, 0.7)';
        ctx.fillRect(30, descBoxY, WIDTH - 60, descBoxH);
        ctx.strokeStyle = `${color}40`;
        ctx.lineWidth = 1;
        ctx.strokeRect(30, descBoxY, WIDTH - 60, descBoxH);

        // Accent bar
        ctx.fillStyle = color;
        ctx.fillRect(30, descBoxY, 3, descBoxH);

        // Text
        ctx.fillStyle = color;
        ctx.font = 'bold 13px sans-serif';
        ctx.fillText(epoch.event, 44, descBoxY + 20);

        ctx.fillStyle = 'rgba(255, 255, 255, 0.7)';
        ctx.font = '12px sans-serif';
        ctx.fillText(epoch.description, 44, descBoxY + 40);

        ctx.fillStyle = 'rgba(255, 255, 255, 0.4)';
        ctx.font = '10px monospace';
        ctx.fillText(`Time: ${epoch.time}   Temperature: ${epoch.temperature}   Energy: ${epoch.energyGeV} GeV`, 44, descBoxY + 58);
      } else {
        // Before any epoch
        ctx.fillStyle = 'rgba(20, 20, 40, 0.7)';
        ctx.fillRect(30, descBoxY, WIDTH - 60, descBoxH);
        ctx.fillStyle = 'rgba(251, 191, 36, 0.6)';
        ctx.font = 'bold 13px sans-serif';
        ctx.fillText('The Very Early Universe', 44, descBoxY + 20);
        ctx.fillStyle = 'rgba(255, 255, 255, 0.5)';
        ctx.font = '12px sans-serif';
        ctx.fillText('All forces are unified. Temperature is unimaginably high.', 44, descBoxY + 40);
        ctx.fillText('As the universe cools, symmetries will break one by one...', 44, descBoxY + 56);
      }

      // ---- Title ----
      ctx.fillStyle = 'rgba(244, 63, 94, 0.9)';
      ctx.font = 'bold 15px sans-serif';
      ctx.fillText('Cosmological Symmetry Breaking Timeline', 16, 28);

      animRef.current = requestAnimationFrame(draw);
    };

    draw();
    return () => cancelAnimationFrame(animRef.current);
  }, [playing]);

  return (
    <div className="bg-gray-900 rounded-lg overflow-hidden">
      <canvas ref={canvasRef} width={WIDTH} height={HEIGHT} className="w-full" />
      <div className="p-3 flex items-center gap-4 text-sm">
        <ActionButton onClick={() => setPlaying((p) => !p)}>
          {playing ? 'Pause' : 'Play'}
        </ActionButton>
        <span className="text-gray-500 text-xs">
          Watch forces separate as the universe cools from the Big Bang to present day.
        </span>
      </div>
    </div>
  );
}
