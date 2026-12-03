'use client';

import React, { useRef, useEffect, useState, useCallback } from 'react';
import { drawPropagator, drawVertex } from '@/lib/particle-physics/feynman';
import { PARTICLE_COLORS, MASSES } from '@/lib/particle-physics/constants';
import { ActionButton, ToggleButton } from '@/components/shared/DemoControls';
import { fillMathText } from '@/lib/math-text';

const WIDTH = 700;
const HEIGHT = 520;

const STAGE_COUNT = 5;

const STAGE_TITLES = [
  'Stage 1: Neutron (udd)',
  'Stage 2: d \u2192 u + W\u207B emission',
  'Stage 3: W\u207B propagates',
  'Stage 4: W\u207B \u2192 e\u207B + \u03BD\u0304\u2091',
  'Final: Proton + e\u207B + \u03BD\u0304\u2091',
];

const STAGE_DESCRIPTIONS = [
  'A neutron is made of two down quarks and one up quark (udd). One of the down quarks is about to undergo a weak interaction.',
  'The highlighted down quark emits a virtual W\u207B boson and transforms into an up quark. The quark flavor has changed: d \u2192 u. Now we have uud = proton!',
  'The massive W\u207B boson (80.4 GeV) propagates a very short distance (~10\u207B\u00B9\u2078 m) before decaying. Its huge mass explains why the weak force is short-ranged.',
  'The W\u207B decays into an electron (e\u207B) and an electron antineutrino (\u03BD\u0304\u2091). Lepton number is conserved at this vertex.',
  'Complete beta decay: n \u2192 p + e\u207B + \u03BD\u0304\u2091. The neutron has become a proton, emitting an electron and antineutrino. Energy released: 0.782 MeV.',
];

/**
 * BetaDecayAnimation -- Step-by-step animated neutron beta decay.
 * Shows the quark-level process: d -> u + W^- -> u + e^- + nu_e_bar.
 * Supports auto-play and manual step-through.
 */
export function BetaDecayAnimation() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const animRef = useRef<number>(0);

  const [stage, setStage] = useState(0);
  const [autoPlay, setAutoPlay] = useState(false);
  const autoPlayRef = useRef(false);

  // Keep ref in sync with state for the animation loop
  useEffect(() => {
    autoPlayRef.current = autoPlay;
  }, [autoPlay]);

  const nextStage = useCallback(() => {
    setStage((s) => Math.min(s + 1, STAGE_COUNT - 1));
  }, []);

  const prevStage = useCallback(() => {
    setStage((s) => Math.max(s - 1, 0));
  }, []);

  const reset = useCallback(() => {
    setStage(0);
    setAutoPlay(false);
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let time = 0;
    let stageTimer = 0;

    const draw = () => {
      time += 0.016;
      stageTimer += 0.016;
      ctx.clearRect(0, 0, WIDTH, HEIGHT);

      // Background
      ctx.fillStyle = '#0a0a1a';
      ctx.fillRect(0, 0, WIDTH, HEIGHT);

      // Background glow
      const bgGlow = ctx.createRadialGradient(350, 280, 0, 350, 280, 350);
      bgGlow.addColorStop(0, 'rgba(168, 85, 247, 0.03)');
      bgGlow.addColorStop(1, 'rgba(10, 10, 26, 0)');
      ctx.fillStyle = bgGlow;
      ctx.fillRect(0, 0, WIDTH, HEIGHT);

      // Title
      ctx.fillStyle = 'rgba(168, 85, 247, 0.9)';
      ctx.font = 'bold 15px sans-serif';
      ctx.fillText('Neutron Beta Decay (Quark Level)', 16, 28);

      // Stage indicator
      ctx.fillStyle = 'rgba(255, 255, 255, 0.7)';
      ctx.font = 'bold 13px sans-serif';
      ctx.fillText(STAGE_TITLES[stage], 16, 52);

      // Stage progress dots
      for (let i = 0; i < STAGE_COUNT; i++) {
        const dotX = 16 + i * 24;
        const dotY = 68;
        if (i === stage) {
          const pulse = 5 + 1.5 * Math.sin(time * 4);
          ctx.fillStyle = PARTICLE_COLORS.weak;
          ctx.beginPath();
          ctx.arc(dotX, dotY, pulse, 0, Math.PI * 2);
          ctx.fill();
        } else if (i < stage) {
          ctx.fillStyle = 'rgba(168, 85, 247, 0.6)';
          ctx.beginPath();
          ctx.arc(dotX, dotY, 4, 0, Math.PI * 2);
          ctx.fill();
        } else {
          ctx.strokeStyle = 'rgba(255, 255, 255, 0.2)';
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.arc(dotX, dotY, 4, 0, Math.PI * 2);
          ctx.stroke();
        }
      }

      // --- Draw the physics ---
      // Diagram area
      const diagramY = 100;
      const diagramH = 300;
      const centerY = diagramY + diagramH / 2;

      // Quark positions inside nucleon
      const neutronX = 140;

      // Colors
      const upColor = '#f43f5e';     // rose
      const downColor = '#fb923c';   // orange
      const wColor = PARTICLE_COLORS.weak;
      const electronColor = PARTICLE_COLORS.lepton;
      const neutrinoColor = '#94a3b8';

      // Helper: draw quark blob
      const drawQuark = (x: number, y: number, label: string, color: string, highlight: boolean = false) => {
        if (highlight) {
          const glowR = 18 + 3 * Math.sin(time * 5);
          const glow = ctx.createRadialGradient(x, y, 0, x, y, glowR);
          glow.addColorStop(0, color + 'aa');
          glow.addColorStop(1, color + '00');
          ctx.fillStyle = glow;
          ctx.beginPath();
          ctx.arc(x, y, glowR, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.fillStyle = color;
        ctx.beginPath();
        ctx.arc(x, y, 10, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = '#ffffff';
        ctx.font = 'bold 12px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(label, x, y + 4);
      };

      // Helper: draw nucleon boundary
      const drawNucleonBound = (x: number, y: number, label: string, color: string) => {
        ctx.strokeStyle = color + '33';
        ctx.lineWidth = 2;
        ctx.setLineDash([4, 4]);
        ctx.beginPath();
        ctx.ellipse(x, y, 60, 70, 0, 0, Math.PI * 2);
        ctx.stroke();
        ctx.setLineDash([]);

        ctx.fillStyle = color + '88';
        ctx.font = 'bold 14px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(label, x, y + 90);
      };

      if (stage === 0) {
        // Neutron with udd quarks, highlight the d that will decay
        drawNucleonBound(neutronX, centerY, 'Neutron (n)', downColor);
        drawQuark(neutronX - 25, centerY - 30, 'u', upColor);
        drawQuark(neutronX + 25, centerY - 30, 'd', downColor);
        drawQuark(neutronX, centerY + 20, 'd', downColor, true); // highlighted

        ctx.fillStyle = 'rgba(255, 255, 255, 0.4)';
        ctx.font = '11px sans-serif';
        ctx.textAlign = 'left';
        ctx.fillText('This down quark will undergo', neutronX + 70, centerY + 10);
        ctx.fillText('a weak interaction...', neutronX + 70, centerY + 26);

        // Arrow pointing to highlighted quark
        const arrowX = neutronX + 60;
        const arrowY = centerY + 20;
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.4)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(arrowX, arrowY);
        ctx.lineTo(neutronX + 14, centerY + 20);
        ctx.stroke();
      }

      if (stage === 1) {
        // d -> u transition, W- emitted
        drawNucleonBound(neutronX, centerY, 'Proton (p) forming...', upColor);
        drawQuark(neutronX - 25, centerY - 30, 'u', upColor);
        drawQuark(neutronX + 25, centerY - 30, 'd', downColor);

        // The transforming quark
        const tqX = neutronX;
        const tqY = centerY + 20;
        drawQuark(tqX, tqY, 'u', upColor, true); // now u!

        // Vertex
        const vx = neutronX + 70;
        const vy = centerY + 20;
        drawVertex(ctx, vx, vy, 5, '#ffffff');

        // Fermion line: d -> vertex (showing the d that was)
        ctx.globalAlpha = 0.4;
        drawPropagator(ctx, tqX + 12, tqY, vx, vy, 'fermion', downColor, 2);
        ctx.globalAlpha = 1.0;

        // W- boson starting to leave
        const wEndX = vx + 80;
        const wEndY = vy + 40;
        drawPropagator(ctx, vx, vy, wEndX, wEndY, 'weak_boson', wColor, 2.5);

        // W label
        ctx.fillStyle = wColor;
        ctx.font = 'bold 13px sans-serif';
        ctx.textAlign = 'left';
        ctx.fillText('W\u207B', vx + 40, vy + 10);

        // Coupling label
        ctx.fillStyle = 'rgba(255, 255, 255, 0.4)';
        ctx.font = '10px monospace';
        fillMathText(ctx, 'g\u2082V_ud', vx + 6, vy - 10);

        // Arrow showing transformation
        ctx.fillStyle = 'rgba(244, 63, 94, 0.8)';
        ctx.font = 'bold 12px sans-serif';
        ctx.fillText('d \u2192 u', tqX + 16, tqY - 20);
      }

      if (stage === 2) {
        // W- propagating
        drawNucleonBound(neutronX, centerY, 'Proton (p)', upColor);
        drawQuark(neutronX - 25, centerY - 30, 'u', upColor);
        drawQuark(neutronX + 25, centerY - 30, 'd', downColor);
        drawQuark(neutronX, centerY + 20, 'u', upColor);

        const vx1 = neutronX + 70;
        const vy1 = centerY + 20;
        const vx2 = 420;
        const vy2 = centerY + 60;

        drawVertex(ctx, vx1, vy1, 4, 'rgba(255,255,255,0.5)');

        // W propagator
        drawPropagator(ctx, vx1, vy1, vx2, vy2, 'weak_boson', wColor, 2.5);

        // Animated W blob traveling
        const wT = (Math.sin(time * 2) + 1) / 2;
        const wBlobX = vx1 + (vx2 - vx1) * wT;
        const wBlobY = vy1 + (vy2 - vy1) * wT;

        const wGlow = ctx.createRadialGradient(wBlobX, wBlobY, 0, wBlobX, wBlobY, 22);
        wGlow.addColorStop(0, 'rgba(168, 85, 247, 0.8)');
        wGlow.addColorStop(0.5, 'rgba(168, 85, 247, 0.2)');
        wGlow.addColorStop(1, 'rgba(168, 85, 247, 0)');
        ctx.fillStyle = wGlow;
        ctx.beginPath();
        ctx.arc(wBlobX, wBlobY, 22, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = wColor;
        ctx.beginPath();
        ctx.arc(wBlobX, wBlobY, 6, 0, Math.PI * 2);
        ctx.fill();

        // Label
        ctx.fillStyle = wColor;
        ctx.font = 'bold 14px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('W\u207B', (vx1 + vx2) / 2, (vy1 + vy2) / 2 - 18);
        ctx.fillStyle = 'rgba(255, 255, 255, 0.4)';
        ctx.font = '11px monospace';
        fillMathText(ctx, `M_W = ${MASSES.wBoson} GeV`, (vx1 + vx2) / 2, (vy1 + vy2) / 2 - 2);

        // Distance scale note
        ctx.fillStyle = 'rgba(255, 255, 255, 0.3)';
        ctx.font = '10px sans-serif';
        ctx.textAlign = 'left';
        ctx.fillText('Virtual W\u207B: propagates ~10\u207B\u00B9\u2078 m', vx1, vy2 + 40);
        ctx.fillText('(very short range due to large mass)', vx1, vy2 + 55);
      }

      if (stage === 3) {
        // W- decays to electron + antineutrino
        drawNucleonBound(neutronX, centerY, 'Proton (p)', upColor);
        drawQuark(neutronX - 25, centerY - 30, 'u', upColor);
        drawQuark(neutronX + 25, centerY - 30, 'd', downColor);
        drawQuark(neutronX, centerY + 20, 'u', upColor);

        const vx1 = neutronX + 70;
        const vy1 = centerY + 20;
        const vx2 = 380;
        const vy2 = centerY + 50;

        drawVertex(ctx, vx1, vy1, 4, 'rgba(255,255,255,0.4)');
        drawVertex(ctx, vx2, vy2, 5, '#ffffff');

        // W propagator (fading)
        ctx.globalAlpha = 0.5;
        drawPropagator(ctx, vx1, vy1, vx2, vy2, 'weak_boson', wColor, 2);
        ctx.globalAlpha = 1.0;

        ctx.fillStyle = wColor + '88';
        ctx.font = '11px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('W\u207B', (vx1 + vx2) / 2, (vy1 + vy2) / 2 - 12);

        // Electron output
        const eEndX = 550;
        const eEndY = centerY + 110;
        drawPropagator(ctx, vx2, vy2, eEndX, eEndY, 'fermion', electronColor, 2.5);

        // Antineutrino output (arrow reversed for antiparticle)
        const nuEndX = 550;
        const nuEndY = centerY - 20;
        drawPropagator(ctx, nuEndX, nuEndY, vx2, vy2, 'fermion', neutrinoColor, 2.5);

        // Labels
        ctx.font = 'bold 13px sans-serif';
        ctx.textAlign = 'left';
        ctx.fillStyle = electronColor;
        ctx.fillText('e\u207B', eEndX + 10, eEndY + 5);
        ctx.fillStyle = neutrinoColor;
        ctx.fillText('\u03BD\u0304\u2091', nuEndX + 10, nuEndY + 5);

        // Coupling at vertex
        ctx.fillStyle = 'rgba(255, 255, 255, 0.4)';
        ctx.font = '10px monospace';
        ctx.fillText('g\u2082 / (2\u221A2)', vx2 + 8, vy2 - 12);

        // Decay label
        ctx.fillStyle = wColor;
        ctx.font = 'bold 12px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('W\u207B \u2192 e\u207B + \u03BD\u0304\u2091', vx2, vy2 + 50);
      }

      if (stage === 4) {
        // Final state: proton + electron + antineutrino
        drawNucleonBound(neutronX, centerY - 20, 'Proton (p)', upColor);
        drawQuark(neutronX - 25, centerY - 50, 'u', upColor);
        drawQuark(neutronX + 25, centerY - 50, 'u', upColor);
        drawQuark(neutronX, centerY, 'd', downColor);

        // Full Feynman diagram (faded as background)
        const vx1 = 280;
        const vy1 = centerY;
        const vx2 = 420;
        const vy2 = centerY + 30;

        ctx.globalAlpha = 0.3;
        // d -> u line (quark level)
        drawPropagator(ctx, 200, centerY + 30, vx1, vy1, 'fermion', downColor, 1.5);
        drawPropagator(ctx, vx1, vy1, 340, centerY - 30, 'fermion', upColor, 1.5);
        // W propagator
        drawPropagator(ctx, vx1, vy1, vx2, vy2, 'weak_boson', wColor, 1.5);
        // Lepton outputs
        drawPropagator(ctx, vx2, vy2, 530, centerY + 90, 'fermion', electronColor, 1.5);
        drawPropagator(ctx, 530, centerY - 40, vx2, vy2, 'fermion', neutrinoColor, 1.5);
        drawVertex(ctx, vx1, vy1, 3, 'rgba(255,255,255,0.5)');
        drawVertex(ctx, vx2, vy2, 3, 'rgba(255,255,255,0.5)');
        ctx.globalAlpha = 1.0;

        // Final state labels with orbiting particles
        const eOrbitR = 30;
        const eAngle = time * 2;
        const eX = 500 + eOrbitR * Math.cos(eAngle);
        const eY = centerY + 80 + eOrbitR * Math.sin(eAngle) * 0.3;

        ctx.fillStyle = electronColor;
        ctx.beginPath();
        ctx.arc(eX, eY, 8, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#ffffff';
        ctx.font = 'bold 10px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('e\u207B', eX, eY + 4);

        ctx.fillStyle = electronColor;
        ctx.font = 'bold 13px sans-serif';
        ctx.fillText('Electron (e\u207B)', 500, centerY + 130);

        const nuOrbitR = 25;
        const nuAngle = time * 2.5;
        const nuX = 500 + nuOrbitR * Math.cos(nuAngle);
        const nuY = centerY - 60 + nuOrbitR * Math.sin(nuAngle) * 0.3;

        ctx.fillStyle = neutrinoColor;
        ctx.beginPath();
        ctx.arc(nuX, nuY, 7, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#ffffff';
        ctx.font = 'bold 9px sans-serif';
        ctx.fillText('\u03BD\u0304\u2091', nuX, nuY + 3);

        ctx.fillStyle = neutrinoColor;
        ctx.font = 'bold 13px sans-serif';
        ctx.fillText('Antineutrino (\u03BD\u0304\u2091)', 500, centerY - 90);

        // Summary equation
        ctx.fillStyle = 'rgba(168, 85, 247, 0.9)';
        ctx.font = 'bold 16px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('n \u2192 p + e\u207B + \u03BD\u0304\u2091', WIDTH / 2, HEIGHT - 60);

        ctx.fillStyle = 'rgba(255, 255, 255, 0.4)';
        ctx.font = '12px sans-serif';
        ctx.fillText('Q = 0.782 MeV    \u03C4 = 879 seconds', WIDTH / 2, HEIGHT - 40);
      }

      // Description box at bottom
      ctx.textAlign = 'left';
      ctx.fillStyle = 'rgba(255, 255, 255, 0.07)';
      ctx.beginPath();
      ctx.roundRect(16, HEIGHT - 108, WIDTH - 32, 44, 6);
      ctx.fill();

      ctx.fillStyle = 'rgba(255, 255, 255, 0.55)';
      ctx.font = '11px sans-serif';
      const desc = STAGE_DESCRIPTIONS[stage];
      // Word wrap
      const maxW = WIDTH - 64;
      const words = desc.split(' ');
      let line = '';
      let lineY = HEIGHT - 90;
      for (const word of words) {
        const test = line + (line ? ' ' : '') + word;
        if (ctx.measureText(test).width > maxW) {
          ctx.fillText(line, 28, lineY);
          line = word;
          lineY += 15;
        } else {
          line = test;
        }
      }
      if (line) ctx.fillText(line, 28, lineY);

      // Auto-play logic
      if (autoPlayRef.current && stageTimer > 3.0) {
        stageTimer = 0;
        setStage((s) => {
          if (s >= STAGE_COUNT - 1) {
            setAutoPlay(false);
            return s;
          }
          return s + 1;
        });
      }

      animRef.current = requestAnimationFrame(draw);
    };

    draw();
    return () => cancelAnimationFrame(animRef.current);
  }, [stage, autoPlay]);

  return (
    <div className="bg-gray-900 rounded-lg overflow-hidden">
      <canvas ref={canvasRef} width={WIDTH} height={HEIGHT} className="w-full" />
      <div className="p-3 flex flex-wrap items-center gap-3">
        <ActionButton onClick={prevStage} disabled={stage === 0}>
          &larr; Previous
        </ActionButton>
        <ActionButton onClick={nextStage} disabled={stage === STAGE_COUNT - 1}>
          Next &rarr;
        </ActionButton>
        <ToggleButton
          pressed={autoPlay}
          onPressedChange={() => setAutoPlay(!autoPlay)}
          tone="purple"
        >
          {autoPlay ? 'Pause' : 'Auto-play'}
        </ToggleButton>
        <ActionButton onClick={reset}>
          Reset
        </ActionButton>
        <div className="flex-1" />
        <span className="text-gray-500 text-xs">
          Stage {stage + 1} / {STAGE_COUNT}
        </span>
      </div>
    </div>
  );
}
