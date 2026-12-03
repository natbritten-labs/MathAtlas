'use client';

import React, { useRef, useEffect, useState, useCallback } from 'react';
import { FOUR_FORCES } from '@/lib/particle-physics/forces';
import { PARTICLE_COLORS, FORCE_STRENGTHS } from '@/lib/particle-physics/constants';
import { fillMathText } from '@/lib/math-text';

/**
 * FourForcesComparison -- Dramatic log-scale horizontal bar chart comparing
 * the four fundamental forces. Bars grow from left on mount, glow effects,
 * and clicking a bar reveals detailed force information.
 */
export function FourForcesComparison() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const animRef = useRef<number>(0);
  const startTimeRef = useRef<number>(0);
  const [selectedForce, setSelectedForce] = useState<number | null>(null);

  const WIDTH = 700;
  const HEIGHT = 480;

  // Force order: Strong, EM, Weak, Gravity (matching FOUR_FORCES)
  const forceColors = [
    PARTICLE_COLORS.strong,
    PARTICLE_COLORS.electromagnetic,
    PARTICLE_COLORS.weak,
    PARTICLE_COLORS.gravity,
  ];

  const logStrengths = [
    Math.log10(FORCE_STRENGTHS.strong),         // 0
    Math.log10(FORCE_STRENGTHS.electromagnetic), // ~-2.14
    Math.log10(FORCE_STRENGTHS.weak),            // -6
    Math.log10(FORCE_STRENGTHS.gravity),         // ~-38.2
  ];

  const handleClick = useCallback(
    (e: React.MouseEvent<HTMLCanvasElement>) => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      const rect = canvas.getBoundingClientRect();
      const scaleX = WIDTH / rect.width;
      const scaleY = HEIGHT / rect.height;
      const mx = (e.clientX - rect.left) * scaleX;
      const my = (e.clientY - rect.top) * scaleY;

      const barStartY = 80;
      const barHeight = 44;
      const barGap = 20;

      for (let i = 0; i < 4; i++) {
        const by = barStartY + i * (barHeight + barGap);
        if (my >= by && my <= by + barHeight && mx >= 160 && mx <= WIDTH - 30) {
          setSelectedForce(selectedForce === i ? null : i);
          return;
        }
      }
      setSelectedForce(null);
    },
    [selectedForce],
  );

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    startTimeRef.current = performance.now();

    const barStartX = 180;
    const barMaxWidth = WIDTH - barStartX - 40;
    const barStartY = 80;
    const barHeight = 44;
    const barGap = 20;
    const minLog = -40;
    const maxLog = 1;

    const hexToRGB = (hex: string) => {
      const r = parseInt(hex.slice(1, 3), 16);
      const g = parseInt(hex.slice(3, 5), 16);
      const b = parseInt(hex.slice(5, 7), 16);
      return { r, g, b };
    };

    const draw = () => {
      const elapsed = (performance.now() - startTimeRef.current) / 1000;
      const growT = Math.min(elapsed / 1.8, 1); // bars grow over 1.8s
      const eased = 1 - Math.pow(1 - growT, 3); // ease-out cubic

      ctx.clearRect(0, 0, WIDTH, HEIGHT);

      // Background
      ctx.fillStyle = '#0a0a1a';
      ctx.fillRect(0, 0, WIDTH, HEIGHT);

      // Title
      ctx.fillStyle = 'rgba(255, 255, 255, 0.9)';
      ctx.font = 'bold 16px sans-serif';
      ctx.fillText('The Four Fundamental Forces', 18, 30);
      ctx.fillStyle = 'rgba(255, 255, 255, 0.4)';
      ctx.font = '11px monospace';
      ctx.fillText('Relative strengths (log scale) -- click a bar for details', 18, 50);

      // Log scale ticks
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.08)';
      ctx.lineWidth = 1;
      ctx.fillStyle = 'rgba(255, 255, 255, 0.25)';
      ctx.font = '9px monospace';

      for (let lg = -40; lg <= 0; lg += 5) {
        const frac = (lg - minLog) / (maxLog - minLog);
        const x = barStartX + frac * barMaxWidth;
        ctx.beginPath();
        ctx.moveTo(x, barStartY - 10);
        ctx.lineTo(x, barStartY + 4 * (barHeight + barGap) - barGap + 10);
        ctx.stroke();
        fillMathText(ctx, `10^${lg}`, x - 12, barStartY + 4 * (barHeight + barGap) + 8);
      }

      // Draw bars
      for (let i = 0; i < 4; i++) {
        const force = FOUR_FORCES[i];
        const color = forceColors[i];
        const { r, g, b } = hexToRGB(color);
        const logVal = logStrengths[i];
        const frac = (logVal - minLog) / (maxLog - minLog);
        const barW = frac * barMaxWidth * eased;
        const by = barStartY + i * (barHeight + barGap);

        const isSelected = selectedForce === i;
        const pulse = isSelected ? 0.8 + 0.2 * Math.sin(elapsed * 4) : 1;

        // Bar glow
        const glow = ctx.createLinearGradient(barStartX, by, barStartX + barW, by);
        glow.addColorStop(0, `rgba(${r}, ${g}, ${b}, 0.0)`);
        glow.addColorStop(0.3, `rgba(${r}, ${g}, ${b}, 0.15)`);
        glow.addColorStop(1, `rgba(${r}, ${g}, ${b}, 0.4)`);

        // Outer glow layer
        ctx.save();
        ctx.shadowColor = color;
        ctx.shadowBlur = isSelected ? 20 : 12;
        ctx.fillStyle = glow;
        ctx.fillRect(barStartX, by, barW, barHeight);
        ctx.restore();

        // Main bar fill
        const barGrad = ctx.createLinearGradient(barStartX, by, barStartX + barW, by);
        barGrad.addColorStop(0, `rgba(${r}, ${g}, ${b}, 0.2)`);
        barGrad.addColorStop(0.5, `rgba(${r}, ${g}, ${b}, ${0.55 * pulse})`);
        barGrad.addColorStop(1, `rgba(${r}, ${g}, ${b}, ${0.85 * pulse})`);
        ctx.fillStyle = barGrad;
        ctx.fillRect(barStartX, by, barW, barHeight);

        // Bar border
        ctx.strokeStyle = `rgba(${r}, ${g}, ${b}, ${0.7 * pulse})`;
        ctx.lineWidth = isSelected ? 2 : 1;
        ctx.strokeRect(barStartX, by, barW, barHeight);

        // Bright cap at end of bar
        if (barW > 5) {
          const capGrad = ctx.createLinearGradient(barStartX + barW - 6, by, barStartX + barW, by);
          capGrad.addColorStop(0, `rgba(${r}, ${g}, ${b}, 0.4)`);
          capGrad.addColorStop(1, `rgba(255, 255, 255, ${0.7 * pulse})`);
          ctx.fillStyle = capGrad;
          ctx.fillRect(barStartX + barW - 4, by + 2, 4, barHeight - 4);
        }

        // Force name label (left side)
        ctx.fillStyle = `rgba(${r}, ${g}, ${b}, 0.95)`;
        ctx.font = 'bold 13px sans-serif';
        ctx.textAlign = 'right';
        ctx.fillText(force.name.replace(' Force', '').replace(' Nuclear', ''), barStartX - 10, by + 18);

        // Carrier info
        ctx.fillStyle = 'rgba(255, 255, 255, 0.45)';
        ctx.font = '10px monospace';
        fillMathText(ctx, `${force.carrier} (${force.carrierSymbol})`, barStartX - 10, by + 34);
        ctx.textAlign = 'left';

        // Strength label on bar
        if (barW > 60) {
          ctx.fillStyle = 'rgba(255, 255, 255, 0.85)';
          ctx.font = 'bold 12px monospace';
          const strengthStr = force.relativeStrength === 1
            ? '1'
            : force.relativeStrength.toExponential(0);
          ctx.fillText(strengthStr, barStartX + barW - 50, by + barHeight / 2 + 4);
        }
      }

      // Detail panel (if selected)
      if (selectedForce !== null) {
        const force = FOUR_FORCES[selectedForce];
        const color = forceColors[selectedForce];
        const { r, g, b } = hexToRGB(color);
        const panelY = barStartY + 4 * (barHeight + barGap) + 20;
        const panelH = HEIGHT - panelY - 10;

        // Panel background
        ctx.fillStyle = `rgba(${r}, ${g}, ${b}, 0.06)`;
        ctx.fillRect(18, panelY, WIDTH - 36, panelH);
        ctx.strokeStyle = `rgba(${r}, ${g}, ${b}, 0.3)`;
        ctx.lineWidth = 1;
        ctx.strokeRect(18, panelY, WIDTH - 36, panelH);

        const px = 30;
        let py = panelY + 22;

        ctx.fillStyle = `rgba(${r}, ${g}, ${b}, 0.95)`;
        ctx.font = 'bold 14px sans-serif';
        ctx.fillText(force.name, px, py);
        py += 22;

        ctx.fillStyle = 'rgba(255, 255, 255, 0.7)';
        ctx.font = '12px sans-serif';

        fillMathText(ctx, `Carrier: ${force.carrier} (${force.carrierSymbol})`, px, py);
        py += 18;

        const rangeStr = force.range === Infinity
          ? 'Infinite'
          : `~${force.range.toExponential(0)} m`;
        ctx.fillText(`Range: ${rangeStr}`, px, py);
        py += 18;

        ctx.fillText(
          `Relative Strength: ${force.relativeStrength === 1 ? '1' : force.relativeStrength.toExponential(1)}`,
          px,
          py,
        );
        py += 18;

        const particles = force.affectedParticles.join(', ');
        ctx.fillText(`Affected Particles: ${particles}`, px, py);
        py += 22;

        // Description (wrap text)
        ctx.fillStyle = 'rgba(255, 255, 255, 0.5)';
        ctx.font = '11px sans-serif';
        const words = force.description.split(' ');
        let line = '';
        const maxLineW = WIDTH - 80;
        for (const word of words) {
          const test = line + word + ' ';
          if (ctx.measureText(test).width > maxLineW && line.length > 0) {
            ctx.fillText(line.trim(), px, py);
            py += 16;
            line = word + ' ';
          } else {
            line = test;
          }
        }
        if (line.trim()) ctx.fillText(line.trim(), px, py);
      } else {
        // Hint
        const hintY = barStartY + 4 * (barHeight + barGap) + 30;
        ctx.fillStyle = 'rgba(255, 255, 255, 0.2)';
        ctx.font = '11px sans-serif';
        const blink = 0.5 + 0.5 * Math.sin(elapsed * 2);
        ctx.globalAlpha = blink;
        ctx.fillText('Click a bar to explore force details', 18, hintY);
        ctx.globalAlpha = 1;
      }

      animRef.current = requestAnimationFrame(draw);
    };

    draw();
    return () => cancelAnimationFrame(animRef.current);
  }, [selectedForce]);

  return (
    <div className="bg-gray-900 rounded-lg overflow-hidden">
      <canvas
        ref={canvasRef}
        width={WIDTH}
        height={HEIGHT}
        className="w-full cursor-pointer"
        onClick={handleClick}
      />
    </div>
  );
}
