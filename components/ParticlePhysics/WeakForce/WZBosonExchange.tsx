'use client';

import React, { useRef, useEffect, useState } from 'react';
import { drawPropagator, drawVertex } from '@/lib/particle-physics/feynman';
import { PARTICLE_COLORS, MASSES } from '@/lib/particle-physics/constants';
import { fillMathText } from '@/lib/math-text';

const WIDTH = 700;
const HEIGHT = 500;

type BosonMode = 'W' | 'Z';

interface ModeConfig {
  bosonLabel: string;
  bosonMass: string;
  inTop: string;
  outTop: string;
  inBottom: string;
  outBottom: string;
  inTopColor: string;
  outTopColor: string;
  inBottomColor: string;
  outBottomColor: string;
  coupling: string;
  flavorChange: boolean;
  description: string;
}

const MODE_CONFIGS: Record<BosonMode, ModeConfig> = {
  W: {
    bosonLabel: 'W\u207B',
    bosonMass: `${MASSES.wBoson} GeV`,
    inTop: 'u (up)',
    outTop: 'd (down)',
    inBottom: '\u03BD\u2091',
    outBottom: 'e\u207B',
    inTopColor: PARTICLE_COLORS.quark,
    outTopColor: PARTICLE_COLORS.quark,
    inBottomColor: PARTICLE_COLORS.lepton,
    outBottomColor: PARTICLE_COLORS.lepton,
    coupling: 'g\u2082 / (2\u221A2)',
    flavorChange: true,
    description: 'W boson changes quark flavor (u \u2192 d) and lepton flavor (\u03BD\u2091 \u2192 e\u207B)',
  },
  Z: {
    bosonLabel: 'Z\u2070',
    bosonMass: `${MASSES.zBoson} GeV`,
    inTop: 'e\u207B',
    outTop: 'e\u207B',
    inBottom: 'e\u207B',
    outBottom: 'e\u207B',
    inTopColor: PARTICLE_COLORS.lepton,
    outTopColor: PARTICLE_COLORS.lepton,
    inBottomColor: PARTICLE_COLORS.lepton,
    outBottomColor: PARTICLE_COLORS.lepton,
    coupling: 'g\u2082 / cos\u03B8_W',
    flavorChange: false,
    description: 'Z boson: neutral current, no flavor change. Elastic scattering.',
  },
};

/**
 * WZBosonExchange -- Animated W and Z boson exchange Feynman diagram.
 * Toggle between W exchange (flavor-changing charged current) and Z exchange
 * (flavor-preserving neutral current). The boson is animated traveling
 * between the two vertices.
 */
export function WZBosonExchange() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const animRef = useRef<number>(0);
  const [mode, setMode] = useState<BosonMode>('W');

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let time = 0;
    const cfg = MODE_CONFIGS[mode];

    // Vertex positions
    const v1x = 250, v1y = 170;  // top vertex
    const v2x = 250, v2y = 330;  // bottom vertex

    // External line endpoints
    const inTopX = 80, inTopY = 100;
    const outTopX = 420, outTopY = 100;
    const inBotX = 80, inBotY = 400;
    const outBotX = 420, outBotY = 400;

    const draw = () => {
      time += 0.016;
      ctx.clearRect(0, 0, WIDTH, HEIGHT);

      // Background
      ctx.fillStyle = '#0a0a1a';
      ctx.fillRect(0, 0, WIDTH, HEIGHT);

      // Subtle glow behind diagram
      const bgGlow = ctx.createRadialGradient(250, 250, 0, 250, 250, 300);
      bgGlow.addColorStop(0, 'rgba(168, 85, 247, 0.04)');
      bgGlow.addColorStop(1, 'rgba(10, 10, 26, 0)');
      ctx.fillStyle = bgGlow;
      ctx.fillRect(0, 0, WIDTH, HEIGHT);

      // Title
      ctx.fillStyle = 'rgba(168, 85, 247, 0.9)';
      ctx.font = 'bold 15px sans-serif';
      fillMathText(ctx, `${cfg.bosonLabel} Boson Exchange`, 16, 28);

      ctx.fillStyle = 'rgba(255, 255, 255, 0.5)';
      ctx.font = '12px sans-serif';
      fillMathText(ctx, cfg.description, 16, 48);

      // Time arrow
      ctx.fillStyle = 'rgba(255, 255, 255, 0.15)';
      ctx.font = '11px sans-serif';
      ctx.save();
      ctx.translate(WIDTH - 30, HEIGHT / 2);
      ctx.rotate(-Math.PI / 2);
      ctx.textAlign = 'center';
      ctx.fillText('time \u2192', 0, 0);
      ctx.restore();

      // Draw fermion lines (incoming top)
      drawPropagator(ctx, inTopX, inTopY, v1x, v1y, 'fermion', cfg.inTopColor, 2.5);
      // Outgoing top
      drawPropagator(ctx, v1x, v1y, outTopX, outTopY, 'fermion', cfg.outTopColor, 2.5);
      // Incoming bottom
      drawPropagator(ctx, inBotX, inBotY, v2x, v2y, 'fermion', cfg.inBottomColor, 2.5);
      // Outgoing bottom
      drawPropagator(ctx, v2x, v2y, outBotX, outBotY, 'fermion', cfg.outBottomColor, 2.5);

      // Draw boson propagator (static)
      drawPropagator(ctx, v1x, v1y, v2x, v2y, 'weak_boson', PARTICLE_COLORS.weak, 2.5);

      // Animated boson blob traveling along the propagator
      const bosonT = (Math.sin(time * 2.5) + 1) / 2; // oscillates 0..1
      const blobX = v1x + (v2x - v1x) * bosonT;
      const blobY = v1y + (v2y - v1y) * bosonT;

      // Glow
      const blobGlow = ctx.createRadialGradient(blobX, blobY, 0, blobX, blobY, 28);
      blobGlow.addColorStop(0, 'rgba(168, 85, 247, 0.7)');
      blobGlow.addColorStop(0.5, 'rgba(168, 85, 247, 0.2)');
      blobGlow.addColorStop(1, 'rgba(168, 85, 247, 0)');
      ctx.fillStyle = blobGlow;
      ctx.beginPath();
      ctx.arc(blobX, blobY, 28, 0, Math.PI * 2);
      ctx.fill();

      // Boson dot
      const bBodyGrad = ctx.createRadialGradient(blobX - 2, blobY - 2, 1, blobX, blobY, 8);
      bBodyGrad.addColorStop(0, '#d8b4fe');
      bBodyGrad.addColorStop(0.6, '#a855f7');
      bBodyGrad.addColorStop(1, '#7c3aed');
      ctx.fillStyle = bBodyGrad;
      ctx.beginPath();
      ctx.arc(blobX, blobY, 7, 0, Math.PI * 2);
      ctx.fill();

      // Draw vertices
      drawVertex(ctx, v1x, v1y, 5, '#ffffff');
      drawVertex(ctx, v2x, v2y, 5, '#ffffff');

      // Vertex coupling labels
      ctx.fillStyle = 'rgba(255, 255, 255, 0.6)';
      ctx.font = '11px monospace';
      fillMathText(ctx, cfg.coupling, v1x + 10, v1y - 8);
      fillMathText(ctx, cfg.coupling, v2x + 10, v2y + 18);

      // Particle labels -- incoming
      ctx.font = 'bold 13px sans-serif';
      ctx.textAlign = 'right';
      ctx.fillStyle = cfg.inTopColor;
      fillMathText(ctx, cfg.inTop, inTopX - 8, inTopY + 5);
      ctx.fillStyle = cfg.inBottomColor;
      fillMathText(ctx, cfg.inBottom, inBotX - 8, inBotY + 5);

      // Particle labels -- outgoing
      ctx.textAlign = 'left';
      ctx.fillStyle = cfg.outTopColor;
      fillMathText(ctx, cfg.outTop, outTopX + 10, outTopY + 5);
      ctx.fillStyle = cfg.outBottomColor;
      fillMathText(ctx, cfg.outBottom, outBotX + 10, outBotY + 5);

      // Boson label on the propagator
      ctx.textAlign = 'left';
      ctx.fillStyle = PARTICLE_COLORS.weak;
      ctx.font = 'bold 14px sans-serif';
      fillMathText(ctx, cfg.bosonLabel, v1x + 14, (v1y + v2y) / 2 + 4);
      ctx.font = '11px monospace';
      ctx.fillStyle = 'rgba(255, 255, 255, 0.4)';
      fillMathText(ctx, `M = ${cfg.bosonMass}`, v1x + 14, (v1y + v2y) / 2 + 20);

      // Flavor change indicator
      if (cfg.flavorChange) {
        ctx.fillStyle = 'rgba(244, 63, 94, 0.9)';
        ctx.font = 'bold 12px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('FLAVOR CHANGES!', 330, 140);

        // Flash indicator
        const flash = 0.5 + 0.5 * Math.sin(time * 4);
        ctx.fillStyle = `rgba(244, 63, 94, ${flash * 0.3})`;
        ctx.beginPath();
        ctx.arc(330, 132, 40, 0, Math.PI * 2);
        ctx.fill();
      } else {
        ctx.fillStyle = 'rgba(52, 211, 153, 0.8)';
        ctx.font = 'bold 12px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('No flavor change', 330, 140);
      }

      // Before/After panel
      ctx.textAlign = 'left';
      const panelX = 470, panelY = 100;
      ctx.fillStyle = 'rgba(255, 255, 255, 0.08)';
      ctx.beginPath();
      ctx.roundRect(panelX, panelY, 210, 300, 8);
      ctx.fill();

      ctx.fillStyle = 'rgba(255, 255, 255, 0.7)';
      ctx.font = 'bold 13px sans-serif';
      ctx.fillText('Before \u2192 After', panelX + 16, panelY + 28);

      ctx.font = '12px sans-serif';
      ctx.fillStyle = 'rgba(255, 255, 255, 0.5)';
      ctx.fillText('Top line:', panelX + 16, panelY + 56);
      ctx.fillStyle = cfg.inTopColor;
      fillMathText(ctx, `${cfg.inTop}`, panelX + 26, panelY + 76);
      ctx.fillStyle = 'rgba(255, 255, 255, 0.4)';
      ctx.fillText('\u2192', panelX + 100, panelY + 76);
      ctx.fillStyle = cfg.outTopColor;
      fillMathText(ctx, `${cfg.outTop}`, panelX + 120, panelY + 76);

      ctx.fillStyle = 'rgba(255, 255, 255, 0.5)';
      ctx.fillText('Bottom line:', panelX + 16, panelY + 110);
      ctx.fillStyle = cfg.inBottomColor;
      fillMathText(ctx, `${cfg.inBottom}`, panelX + 26, panelY + 130);
      ctx.fillStyle = 'rgba(255, 255, 255, 0.4)';
      ctx.fillText('\u2192', panelX + 100, panelY + 130);
      ctx.fillStyle = cfg.outBottomColor;
      fillMathText(ctx, `${cfg.outBottom}`, panelX + 120, panelY + 130);

      ctx.fillStyle = 'rgba(255, 255, 255, 0.5)';
      ctx.fillText('Mediator:', panelX + 16, panelY + 164);
      ctx.fillStyle = PARTICLE_COLORS.weak;
      ctx.font = 'bold 13px sans-serif';
      fillMathText(ctx, cfg.bosonLabel, panelX + 26, panelY + 184);

      ctx.font = '11px sans-serif';
      ctx.fillStyle = 'rgba(255, 255, 255, 0.35)';
      const lines = [
        mode === 'W' ? 'Charged current:' : 'Neutral current:',
        mode === 'W' ? 'W carries electric charge' : 'Z is electrically neutral',
        mode === 'W' ? 'Changes quark/lepton flavor' : 'Preserves flavor identity',
        '',
        `Coupling: ${cfg.coupling}`,
      ];
      lines.forEach((line, i) => {
        fillMathText(ctx, line, panelX + 16, panelY + 212 + i * 16);
      });

      ctx.textAlign = 'left';
      animRef.current = requestAnimationFrame(draw);
    };

    draw();
    return () => cancelAnimationFrame(animRef.current);
  }, [mode]);

  return (
    <div className="bg-gray-900 rounded-lg overflow-hidden">
      <canvas ref={canvasRef} width={WIDTH} height={HEIGHT} className="w-full" />
      <div className="p-3 flex flex-wrap items-center gap-3">
        <span className="text-gray-400 text-xs mr-1">Boson type:</span>
        {(['W', 'Z'] as BosonMode[]).map((m) => (
          <button
            key={m}
            onClick={() => setMode(m)}
            className={`px-4 py-1.5 rounded text-xs font-medium transition-colors ${
              mode === m
                ? 'ring-2 ring-offset-1 ring-offset-gray-900'
                : 'opacity-60 hover:opacity-90'
            }`}
            style={{
              backgroundColor:
                mode === m ? PARTICLE_COLORS.weak + '33' : 'rgba(255,255,255,0.08)',
              color: PARTICLE_COLORS.weak,
            }}
          >
            {m === 'W' ? 'W\u207B (charged current)' : 'Z\u2070 (neutral current)'}
          </button>
        ))}
        <div className="flex-1" />
        <span className="text-gray-500 text-xs">
          {mode === 'W' ? 'Flavor-changing interaction' : 'Flavor-conserving interaction'}
        </span>
      </div>
    </div>
  );
}
