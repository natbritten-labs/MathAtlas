'use client';

import React, { useRef, useEffect, useState } from 'react';
import { STANDARD_MODEL_PARTICLES, formatMass, formatLifetime } from '@/lib/particle-physics/particles';
import { PARTICLE_COLORS } from '@/lib/particle-physics/constants';
import { Particle } from '@/lib/particle-physics/types';
import { ActionButton } from '@/components/shared/DemoControls';
import { fillMathText } from '@/lib/math-text';

/**
 * ParticlePropertyCard -- Animated stat card for a selected particle.
 * Draws the symbol prominently with animated bars for mass, charge, and spin.
 */

function getTypeColor(p: Particle): string {
  if (p.type === 'quark') return PARTICLE_COLORS.quark;
  if (p.type === 'lepton') return PARTICLE_COLORS.lepton;
  if (p.type === 'gauge_boson') return PARTICLE_COLORS.gaugeBoson;
  if (p.type === 'scalar_boson') return PARTICLE_COLORS.higgs;
  return '#9ca3af';
}

function typeLabel(p: Particle): string {
  if (p.type === 'quark') return 'Quark';
  if (p.type === 'lepton') return 'Lepton';
  if (p.type === 'gauge_boson') return 'Gauge Boson';
  if (p.type === 'scalar_boson') return 'Scalar Boson';
  return p.type;
}

// Log-scale normalizer for mass (0..1).  Top quark ~173 GeV is max.
const LOG_MAX = Math.log10(173 + 1);
function massNorm(mass: number): number {
  if (mass <= 0) return 0;
  return Math.log10(mass + 1) / LOG_MAX;
}

export function ParticlePropertyCard() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const animRef = useRef<number>(0);
  const [selectedIdx, setSelectedIdx] = useState(0);

  // Animation progress (0..1)
  const progressRef = useRef(0);
  const prevIdxRef = useRef(0);

  const WIDTH = 500;
  const HEIGHT = 380;

  const particle = STANDARD_MODEL_PARTICLES[selectedIdx];

  // Reset animation when selection changes
  useEffect(() => {
    if (prevIdxRef.current !== selectedIdx) {
      progressRef.current = 0;
      prevIdxRef.current = selectedIdx;
    }
  }, [selectedIdx]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let time = 0;

    const draw = () => {
      time += 0.016;
      if (progressRef.current < 1) {
        progressRef.current = Math.min(1, progressRef.current + 0.03);
      }
      const ease = 1 - Math.pow(1 - progressRef.current, 3); // ease-out cubic

      ctx.clearRect(0, 0, WIDTH, HEIGHT);

      // Background
      ctx.fillStyle = '#0a0a1a';
      ctx.fillRect(0, 0, WIDTH, HEIGHT);

      const color = getTypeColor(particle);

      // --- Large symbol in the left area ---
      const symX = 100;
      const symY = 120;

      // Background glow
      const glowR = 70 + 8 * Math.sin(time * 1.5);
      const glow = ctx.createRadialGradient(symX, symY, 0, symX, symY, glowR);
      glow.addColorStop(0, color + '55');
      glow.addColorStop(0.6, color + '18');
      glow.addColorStop(1, color + '00');
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(symX, symY, glowR, 0, Math.PI * 2);
      ctx.fill();

      // Symbol sphere
      const sR = 50;
      const sGrad = ctx.createRadialGradient(symX - sR * 0.3, symY - sR * 0.3, sR * 0.05, symX, symY, sR);
      sGrad.addColorStop(0, '#ffffff');
      sGrad.addColorStop(0.3, color);
      sGrad.addColorStop(1, '#111');
      ctx.fillStyle = sGrad;
      ctx.beginPath();
      ctx.arc(symX, symY, sR, 0, Math.PI * 2);
      ctx.fill();

      // Specular
      const spec = ctx.createRadialGradient(symX - sR * 0.35, symY - sR * 0.35, 0, symX - sR * 0.35, symY - sR * 0.35, sR * 0.45);
      spec.addColorStop(0, 'rgba(255,255,255,0.5)');
      spec.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = spec;
      ctx.beginPath();
      ctx.arc(symX - sR * 0.35, symY - sR * 0.35, sR * 0.45, 0, Math.PI * 2);
      ctx.fill();

      // Symbol text
      ctx.fillStyle = '#fff';
      ctx.font = 'bold 32px serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      fillMathText(ctx, particle.symbol, symX, symY + 2);

      // --- Name & type (right of symbol) ---
      ctx.textAlign = 'left';
      ctx.textBaseline = 'alphabetic';
      ctx.fillStyle = '#fff';
      ctx.font = 'bold 20px sans-serif';
      ctx.fillText(particle.name, 180, 85);

      ctx.fillStyle = color;
      ctx.font = '13px sans-serif';
      ctx.fillText(typeLabel(particle), 180, 105);

      if (particle.generation) {
        ctx.fillStyle = 'rgba(255,255,255,0.4)';
        ctx.font = '11px monospace';
        ctx.fillText(`Generation ${particle.generation}`, 180, 122);
      }

      // Description
      ctx.fillStyle = 'rgba(255,255,255,0.55)';
      ctx.font = '11px sans-serif';
      const desc = particle.description;
      // Simple word-wrap
      const maxW = WIDTH - 200;
      const words = desc.split(' ');
      let line = '';
      let ly = 145;
      for (const word of words) {
        const test = line + (line ? ' ' : '') + word;
        if (ctx.measureText(test).width > maxW && line) {
          ctx.fillText(line, 180, ly);
          line = word;
          ly += 15;
        } else {
          line = test;
        }
      }
      if (line) ctx.fillText(line, 180, ly);

      // --- Stat Bars ---
      const barX = 40;
      const barW = WIDTH - 80;
      const barH = 22;
      let barY = 200;

      const drawBar = (label: string, value: number, displayText: string, barColor: string) => {
        // Label
        ctx.fillStyle = 'rgba(255,255,255,0.6)';
        ctx.font = '11px monospace';
        ctx.textAlign = 'left';
        ctx.fillText(label, barX, barY - 4);
        // Value text
        ctx.textAlign = 'right';
        ctx.fillStyle = 'rgba(255,255,255,0.75)';
        ctx.fillText(displayText, barX + barW, barY - 4);

        // Bar background
        ctx.fillStyle = 'rgba(255,255,255,0.06)';
        ctx.beginPath();
        ctx.roundRect(barX, barY, barW, barH, 4);
        ctx.fill();

        // Bar fill (animated)
        const fillW = Math.max(0, barW * Math.min(value, 1) * ease);
        if (fillW > 0) {
          const barGrad = ctx.createLinearGradient(barX, barY, barX + fillW, barY);
          barGrad.addColorStop(0, barColor + 'cc');
          barGrad.addColorStop(1, barColor + '66');
          ctx.fillStyle = barGrad;
          ctx.beginPath();
          ctx.roundRect(barX, barY, fillW, barH, 4);
          ctx.fill();
        }

        barY += barH + 24;
      };

      // Mass (log scale)
      drawBar('Mass', massNorm(particle.mass), formatMass(particle.mass), color);

      // Charge (map -1..+1 to 0..1, visual proportion)
      const chargeVal = (Math.abs(particle.charge));
      const chargeStr = particle.charge > 0
        ? `+${particle.charge === 1 ? '1' : particle.charge === 2 / 3 ? '2/3' : '1/3'} e`
        : particle.charge < 0
        ? `${particle.charge === -1 ? '-1' : particle.charge === -1 / 3 ? '-1/3' : '-2/3'} e`
        : '0';
      drawBar('|Charge|', chargeVal, chargeStr, '#a78bfa');

      // Spin
      const spinNorm = particle.spin; // 0, 0.5, or 1
      drawBar('Spin', spinNorm, `${particle.spin}`, '#22d3ee');

      // Lifetime
      const ltStr = formatLifetime(particle.lifetime);
      const ltNorm = particle.lifetime === Infinity || particle.lifetime === undefined
        ? 1
        : Math.min(1, (Math.log10(particle.lifetime + 1e-25) + 25) / 25);
      drawBar('Lifetime', ltNorm, ltStr, '#34d399');

      animRef.current = requestAnimationFrame(draw);
    };

    draw();
    return () => cancelAnimationFrame(animRef.current);
  }, [particle, selectedIdx]);

  return (
    <div className="bg-gray-900 rounded-lg overflow-hidden">
      <canvas
        ref={canvasRef}
        width={WIDTH}
        height={HEIGHT}
        className="w-full"
      />
      <div className="p-3 flex flex-wrap items-center gap-2">
        <label className="text-sm text-gray-400 mr-2">Particle:</label>
        <select
          value={selectedIdx}
          onChange={(e) => setSelectedIdx(Number(e.target.value))}
          className="bg-gray-800 text-gray-200 border border-gray-700 rounded px-2 py-1 text-sm"
        >
          {STANDARD_MODEL_PARTICLES.map((p, i) => (
            <option key={p.id} value={i}>
              {p.symbol.replace(/[_^{}]/g, '')} {p.name}
            </option>
          ))}
        </select>
        <div className="ml-auto flex gap-1">
          <ActionButton
            onClick={() => setSelectedIdx((i) => Math.max(0, i - 1))}
            disabled={selectedIdx === 0}
          >
            Prev
          </ActionButton>
          <ActionButton
            onClick={() => setSelectedIdx((i) => Math.min(STANDARD_MODEL_PARTICLES.length - 1, i + 1))}
            disabled={selectedIdx === STANDARD_MODEL_PARTICLES.length - 1}
          >
            Next
          </ActionButton>
        </div>
      </div>
    </div>
  );
}
