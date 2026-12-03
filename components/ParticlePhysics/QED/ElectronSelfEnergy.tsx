'use client';

import React, { useRef, useEffect, useState, useCallback } from 'react';
import { drawPropagator, drawVertex, drawWavyLine } from '@/lib/particle-physics/feynman';
import { MASSES } from '@/lib/particle-physics/constants';
import { ActionButton } from '@/components/shared/DemoControls';
import { fillMathText } from '@/lib/math-text';

/**
 * ElectronSelfEnergy -- Step-by-step canvas showing the electron self-energy
 * loop diagram and its renormalization.
 *
 * Stage 1: Bare electron propagator (simple line)
 * Stage 2: One-loop correction (electron emits and reabsorbs a virtual photon)
 * Stage 3: Divergent integral shown symbolically
 * Stage 4: Renormalized result
 *
 * Animated transitions between stages with a "Next Step" button.
 */

const WIDTH = 720;
const HEIGHT = 440;

const CENTER_X = WIDTH / 2;
const CENTER_Y = 200;

const STAGE_TITLES = [
  'Stage 1: Bare Electron Propagator',
  'Stage 2: One-Loop Self-Energy Correction',
  'Stage 3: The Divergent Integral',
  'Stage 4: Renormalized Result',
];

const STAGE_DESCRIPTIONS = [
  'The free electron propagator: a simple fermion line from left to right.',
  'The electron emits a virtual photon, propagates, then reabsorbs it. This is the leading-order radiative correction.',
  'The loop integral diverges logarithmically. The self-energy \u03A3(p) contains an ultraviolet divergence \u221D \u039B.',
  'After renormalization, the divergence is absorbed into the physical mass and wavefunction. The observable result is finite.',
];

export function ElectronSelfEnergy() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const animRef = useRef<number>(0);
  const [stage, setStage] = useState(0);
  const [, setTransitionProgress] = useState(1); // 1 = fully shown
  const transitionRef = useRef(1);
  const targetStageRef = useRef(0);

  const goToStage = useCallback((newStage: number) => {
    if (newStage < 0 || newStage > 3) return;
    targetStageRef.current = newStage;
    transitionRef.current = 0;
    setStage(newStage);
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let time = 0;

    const draw = () => {
      time += 0.016;

      // Advance transition
      if (transitionRef.current < 1) {
        transitionRef.current = Math.min(1, transitionRef.current + 0.025);
        setTransitionProgress(transitionRef.current);
      }
      const tp = transitionRef.current;
      const ease = tp * tp * (3 - 2 * tp); // smoothstep

      ctx.clearRect(0, 0, WIDTH, HEIGHT);

      // Background
      ctx.fillStyle = '#0a0a1a';
      ctx.fillRect(0, 0, WIDTH, HEIGHT);

      // Stage title
      ctx.globalAlpha = ease;
      ctx.fillStyle = '#60a5fa';
      ctx.font = 'bold 14px sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'top';
      ctx.fillText(STAGE_TITLES[stage], CENTER_X, 16);

      // Diagram area
      const diagramAlpha = ease;
      ctx.globalAlpha = diagramAlpha;

      const lineY = CENTER_Y;
      const lineLeft = 120;
      const lineRight = WIDTH - 120;

      if (stage === 0) {
        // ---- STAGE 1: Bare propagator ----
        drawPropagator(ctx, lineLeft, lineY, lineRight, lineY, 'fermion', '#60a5fa', 2.5);

        // Label
        ctx.fillStyle = '#60a5fa';
        ctx.font = '13px serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'top';
        ctx.fillText('e\u207B', lineLeft - 16, lineY - 6);
        ctx.fillText('e\u207B', lineRight + 16, lineY - 6);

        // Momentum label
        ctx.fillStyle = 'rgba(255,255,255,0.4)';
        ctx.font = 'italic 13px serif';
        ctx.fillText('p \u2192', CENTER_X, lineY - 28);

        // Propagator expression
        ctx.fillStyle = 'rgba(255,255,255,0.6)';
        ctx.font = '14px serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'top';
        ctx.fillText('S\u2080(p) = i / (\u2215p - m\u2080)', CENTER_X, lineY + 50);

      } else if (stage === 1) {
        // ---- STAGE 2: One-loop correction ----
        const loopCX = CENTER_X;
        const loopW = 80;
        const v1x = loopCX - loopW;
        const v2x = loopCX + loopW;

        // Incoming fermion line
        drawPropagator(ctx, lineLeft, lineY, v1x, lineY, 'fermion', '#60a5fa', 2.5);

        // Outgoing fermion line
        drawPropagator(ctx, v2x, lineY, lineRight, lineY, 'fermion', '#60a5fa', 2.5);

        // Fermion in the loop (top arc)
        // We draw a curved fermion line through the top
        ctx.save();
        ctx.strokeStyle = '#60a5fa';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(v1x, lineY);
        ctx.quadraticCurveTo(loopCX, lineY - 70, v2x, lineY);
        ctx.stroke();
        ctx.restore();

        // Arrow on the upper line
        const arrowX = loopCX;
        const arrowY = lineY - 52;
        ctx.fillStyle = '#60a5fa';
        ctx.beginPath();
        ctx.moveTo(arrowX + 6, arrowY);
        ctx.lineTo(arrowX - 4, arrowY - 4);
        ctx.lineTo(arrowX - 4, arrowY + 4);
        ctx.closePath();
        ctx.fill();

        // Virtual photon (wavy line below, animated)
        ctx.save();
        ctx.strokeStyle = '#fbbf24';
        ctx.lineWidth = 2;
        drawWavyLine(ctx, v1x, lineY, v2x, lineY);
        ctx.restore();

        // But we want the photon below -- redraw correctly
        // Actually draw photon as a curved wavy arc below
        ctx.save();
        ctx.strokeStyle = '#fbbf24';
        ctx.lineWidth = 1.8;
        // Approximate wavy arc with segments
        const photonSteps = 40;
        const amp = 5;
        ctx.beginPath();
        for (let i = 0; i <= photonSteps; i++) {
          const frac = i / photonSteps;
          const bx = v1x + (v2x - v1x) * frac;
          const by = lineY + 50 * Math.sin(frac * Math.PI);
          const wave = Math.sin(frac * Math.PI * 8 + time * 4) * amp;
          if (i === 0) {
            ctx.moveTo(bx + wave * 0, by);
          } else {
            ctx.lineTo(bx, by + wave);
          }
        }
        ctx.stroke();
        ctx.restore();

        // Vertices
        drawVertex(ctx, v1x, lineY, 5, '#f43f5e');
        drawVertex(ctx, v2x, lineY, 5, '#f43f5e');

        // Labels
        ctx.fillStyle = '#60a5fa';
        ctx.font = '12px serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'bottom';
        ctx.fillText('e\u207B', loopCX, lineY - 72);

        ctx.fillStyle = '#fbbf24';
        ctx.font = 'italic 12px serif';
        ctx.textBaseline = 'top';
        ctx.fillText('\u03B3 (virtual)', loopCX, lineY + 56);

        ctx.fillStyle = 'rgba(255,255,255,0.4)';
        ctx.font = 'italic 13px serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'top';
        ctx.fillText('p \u2192', lineLeft + 30, lineY - 28);
        ctx.fillText('p \u2192', lineRight - 30, lineY - 28);
        ctx.fillText('k \u2192', loopCX, lineY - 44);

        // Vertex coupling label
        ctx.fillStyle = 'rgba(244, 63, 94, 0.6)';
        ctx.font = '10px sans-serif';
        ctx.textBaseline = 'top';
        ctx.fillText('-ie\u03B3\u1D58', v1x, lineY + 10);
        ctx.fillText('-ie\u03B3\u1D5B', v2x, lineY + 10);

      } else if (stage === 2) {
        // ---- STAGE 3: Divergent integral ----
        // Show the loop diagram smaller at top
        const smY = 120;
        const smLeft = CENTER_X - 60;
        const smRight = CENTER_X + 60;
        const sv1 = CENTER_X - 40;
        const sv2 = CENTER_X + 40;

        drawPropagator(ctx, smLeft, smY, sv1, smY, 'fermion', 'rgba(96,165,250,0.5)', 1.5);
        drawPropagator(ctx, sv2, smY, smRight, smY, 'fermion', 'rgba(96,165,250,0.5)', 1.5);

        // Upper arc
        ctx.strokeStyle = 'rgba(96,165,250,0.5)';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(sv1, smY);
        ctx.quadraticCurveTo(CENTER_X, smY - 35, sv2, smY);
        ctx.stroke();

        // Lower wavy
        ctx.save();
        ctx.strokeStyle = 'rgba(251,191,36,0.5)';
        ctx.lineWidth = 1.5;
        const steps = 30;
        ctx.beginPath();
        for (let i = 0; i <= steps; i++) {
          const f = i / steps;
          const bx = sv1 + (sv2 - sv1) * f;
          const by = smY + 25 * Math.sin(f * Math.PI);
          const wave = Math.sin(f * Math.PI * 6 + time * 3) * 3;
          if (i === 0) ctx.moveTo(bx, by);
          else ctx.lineTo(bx, by + wave);
        }
        ctx.stroke();
        ctx.restore();

        drawVertex(ctx, sv1, smY, 3, '#f43f5e');
        drawVertex(ctx, sv2, smY, 3, '#f43f5e');

        // Equals sign
        ctx.fillStyle = 'rgba(255,255,255,0.5)';
        ctx.font = '20px serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'top';
        ctx.fillText('=', CENTER_X, smY + 40);

        // The integral expression (symbolic)
        ctx.fillStyle = '#e2e8f0';
        ctx.font = '16px serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'top';
        const eqY = smY + 70;

        // Line 1: integral
        ctx.fillText('-i\u03A3(p) = (-ie)\u00B2 \u222B d\u2074k / (2\u03C0)\u2074', CENTER_X, eqY);

        // Line 2: propagators
        ctx.font = '14px serif';
        ctx.fillText('\u03B3\u1D58 \u00B7 i(\u2215k + m) / (k\u00B2 - m\u00B2) \u00B7 (-ig\u1D58\u1D5B) / (p-k)\u00B2 \u00B7 \u03B3\u1D5B', CENTER_X, eqY + 28);

        // Divergence warning
        const warningY = eqY + 70;
        const pulse = 0.6 + 0.4 * Math.sin(time * 3);
        ctx.fillStyle = `rgba(244, 63, 94, ${pulse})`;
        ctx.font = 'bold 14px sans-serif';
        ctx.fillText('\u26A0  Ultraviolet Divergence!', CENTER_X, warningY);

        ctx.fillStyle = 'rgba(244, 63, 94, 0.7)';
        ctx.font = '13px serif';
        ctx.fillText('\u03A3(p) ~ \u03B1 (A\u039B\u00B2 + B \u2215p ln\u039B + C m ln\u039B + finite)', CENTER_X, warningY + 24);

        ctx.fillStyle = 'rgba(255,255,255,0.4)';
        ctx.font = '11px sans-serif';
        ctx.fillText('\u039B \u2192 \u221E  diverges: the integral has no natural cutoff', CENTER_X, warningY + 50);

      } else if (stage === 3) {
        // ---- STAGE 4: Renormalized result ----

        // Show bare = renormalized + counterterm
        const rowY = 100;

        // Left: bare propagator with blob
        ctx.fillStyle = 'rgba(255,255,255,0.5)';
        ctx.font = '13px sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'bottom';
        ctx.fillText('Full propagator', CENTER_X, rowY - 10);

        drawPropagator(ctx, 160, rowY, CENTER_X - 20, rowY, 'fermion', '#60a5fa', 2);

        // Self-energy blob
        const blobGrad = ctx.createRadialGradient(CENTER_X, rowY, 0, CENTER_X, rowY, 18);
        blobGrad.addColorStop(0, 'rgba(244, 63, 94, 0.4)');
        blobGrad.addColorStop(1, 'rgba(244, 63, 94, 0.05)');
        ctx.fillStyle = blobGrad;
        ctx.beginPath();
        ctx.ellipse(CENTER_X, rowY, 20, 14, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = 'rgba(244, 63, 94, 0.6)';
        ctx.lineWidth = 1.5;
        ctx.stroke();
        ctx.fillStyle = '#f43f5e';
        ctx.font = '11px serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('\u03A3', CENTER_X, rowY);

        drawPropagator(ctx, CENTER_X + 20, rowY, WIDTH - 160, rowY, 'fermion', '#60a5fa', 2);

        // Arrow down to renormalized expression
        ctx.strokeStyle = 'rgba(255,255,255,0.3)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(CENTER_X, rowY + 20);
        ctx.lineTo(CENTER_X, rowY + 50);
        ctx.stroke();
        ctx.fillStyle = 'rgba(255,255,255,0.3)';
        ctx.beginPath();
        ctx.moveTo(CENTER_X - 4, rowY + 45);
        ctx.lineTo(CENTER_X + 4, rowY + 45);
        ctx.lineTo(CENTER_X, rowY + 52);
        ctx.closePath();
        ctx.fill();

        ctx.fillStyle = 'rgba(255,255,255,0.4)';
        ctx.font = '12px sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'top';
        ctx.fillText('Renormalization', CENTER_X, rowY + 54);

        // Renormalized result
        const renY = rowY + 90;

        ctx.fillStyle = '#10b981';
        ctx.font = 'bold 13px sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'top';
        ctx.fillText('Renormalized Propagator', CENTER_X, renY);

        ctx.fillStyle = '#e2e8f0';
        ctx.font = '15px serif';
        fillMathText(ctx, 'S(p) = iZ\u2082 / (\u2215p - m_phys + i\u03B5)', CENTER_X, renY + 24);

        // Explanation
        ctx.fillStyle = 'rgba(255,255,255,0.5)';
        ctx.font = '12px sans-serif';
        fillMathText(ctx, 'm\u2080 (bare mass) + \u03B4m (counterterm)  =  m_phys (physical mass)', CENTER_X, renY + 56);

        // Physical mass value
        ctx.fillStyle = 'rgba(16, 185, 129, 0.7)';
        ctx.font = '12px monospace';
        fillMathText(ctx, `m_phys = ${MASSES.electron} GeV/c\u00B2  (measured)`, CENTER_X, renY + 80);

        // Key insight box
        const boxX = CENTER_X - 180;
        const boxY = renY + 110;
        const boxW = 360;
        const boxH = 70;
        ctx.fillStyle = 'rgba(16, 185, 129, 0.06)';
        ctx.strokeStyle = 'rgba(16, 185, 129, 0.3)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.roundRect(boxX, boxY, boxW, boxH, 6);
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = 'rgba(16, 185, 129, 0.9)';
        ctx.font = 'bold 11px sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'top';
        ctx.fillText('Key Insight', CENTER_X, boxY + 8);

        ctx.fillStyle = 'rgba(255,255,255,0.6)';
        ctx.font = '11px sans-serif';
        ctx.fillText('The divergences are not physical. They are absorbed into', CENTER_X, boxY + 26);
        ctx.fillText('redefinitions of mass (m) and field strength (Z\u2082).', CENTER_X, boxY + 42);
        ctx.fillText('All measurable quantities remain finite.', CENTER_X, boxY + 56);
      }

      // Description below diagram
      ctx.globalAlpha = ease;
      ctx.fillStyle = 'rgba(255,255,255,0.45)';
      ctx.font = '12px sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'bottom';
      // Word-wrap the description
      const desc = STAGE_DESCRIPTIONS[stage];
      const words = desc.split(' ');
      let line = '';
      let descY = HEIGHT - 50;
      const maxLineW = WIDTH - 80;
      for (const word of words) {
        const test = line + (line ? ' ' : '') + word;
        if (ctx.measureText(test).width > maxLineW) {
          ctx.fillText(line, CENTER_X, descY);
          line = word;
          descY += 16;
        } else {
          line = test;
        }
      }
      if (line) ctx.fillText(line, CENTER_X, descY);

      ctx.globalAlpha = 1;

      // Stage indicator dots
      for (let i = 0; i < 4; i++) {
        const dotX = CENTER_X - 30 + i * 20;
        const dotY = HEIGHT - 18;
        ctx.fillStyle = i === stage ? '#60a5fa' : 'rgba(255,255,255,0.2)';
        ctx.beginPath();
        ctx.arc(dotX, dotY, 4, 0, Math.PI * 2);
        ctx.fill();
      }

      animRef.current = requestAnimationFrame(draw);
    };

    draw();
    return () => cancelAnimationFrame(animRef.current);
  }, [stage]);

  return (
    <div className="bg-gray-900 rounded-lg overflow-hidden">
      <canvas
        ref={canvasRef}
        width={WIDTH}
        height={HEIGHT}
        className="w-full"
      />
      <div className="p-3 flex items-center justify-between text-sm text-gray-400">
        <ActionButton onClick={() => goToStage(stage - 1)} size="default" disabled={stage === 0}>
          &larr; Previous
        </ActionButton>
        <span className="text-xs text-gray-500">
          Step {stage + 1} of 4
        </span>
        <ActionButton
          primary
          tone="blue"
          size="default"
          onClick={() => goToStage(stage + 1)}
          disabled={stage === 3}
        >
          Next Step &rarr;
        </ActionButton>
      </div>
    </div>
  );
}
