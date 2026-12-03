'use client';

import React, { useRef, useEffect, useState } from 'react';
import { FOUR_FORCES } from '@/lib/particle-physics/forces';
import { PARTICLE_COLORS } from '@/lib/particle-physics/constants';
import { fillMathText } from '@/lib/math-text';

type ForceType = 'em' | 'strong' | 'weak';

interface FermionState {
  x: number;
  baseX: number;
  y: number;
  label: string;
  sublabel: string;
  color: string;
  radius: number;
  colorCharge?: string; // for QCD
}

/**
 * ForceCarrierExchange -- Animated boson exchange between two fermions.
 * Select EM (photon exchange), Strong (gluon), or Weak (W/Z boson).
 * The carrier bounces back and forth with appropriate visual style:
 *   - Photon: wavy yellow line
 *   - Gluon: coiled red line
 *   - W boson: dashed purple line with flavor change
 * Particles move apart/together to show repulsion/attraction.
 */
export function ForceCarrierExchange() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const animRef = useRef<number>(0);
  const [forceType, setForceType] = useState<ForceType>('em');

  const WIDTH = 700;
  const HEIGHT = 440;

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let time = 0;

    // QCD color cycle for gluon exchange
    const qcdColors = ['#ef4444', '#22c55e', '#3b82f6'];
    const qcdColorNames = ['red', 'green', 'blue'];
    let leftColorIdx = 0;
    let rightColorIdx = 1;
    let lastFlipTime = 0;

    const draw = () => {
      time += 0.016;
      ctx.clearRect(0, 0, WIDTH, HEIGHT);

      // Background
      ctx.fillStyle = '#0a0a1a';
      ctx.fillRect(0, 0, WIDTH, HEIGHT);

      // Title
      const forceInfo = forceType === 'em'
        ? FOUR_FORCES[1]
        : forceType === 'strong'
          ? FOUR_FORCES[0]
          : FOUR_FORCES[2];
      const forceColor = forceInfo.color;

      ctx.fillStyle = forceColor;
      ctx.font = 'bold 15px sans-serif';
      ctx.fillText(`Force Carrier Exchange: ${forceInfo.name}`, 18, 28);
      ctx.fillStyle = 'rgba(255, 255, 255, 0.4)';
      ctx.font = '11px monospace';
      fillMathText(ctx, `Carrier: ${forceInfo.carrier} (${forceInfo.carrierSymbol})`, 18, 48);

      // Carrier animation: t goes 0->1->0 periodically
      const period = 2.5;
      const rawT = (time % period) / period;
      const carrierT = rawT < 0.5 ? rawT * 2 : 2 - rawT * 2; // ping-pong 0->1->0
      const goingRight = rawT < 0.5;

      // Determine fermion properties based on force type
      const centerY = HEIGHT / 2 + 10;
      const particleRadius = 28;
      const baseSpacing = 220;

      // Repulsion/attraction: particles drift based on carrier exchange
      const driftAmplitude = forceType === 'em' ? 15 : forceType === 'strong' ? -20 : 8;
      const drift = driftAmplitude * Math.sin(time * 1.2);

      let leftFermion: FermionState;
      let rightFermion: FermionState;

      // Color charge flip for strong force
      if (forceType === 'strong' && time - lastFlipTime > period / 2) {
        lastFlipTime = time;
        const temp = leftColorIdx;
        leftColorIdx = rightColorIdx;
        rightColorIdx = temp;
      }

      switch (forceType) {
        case 'em':
          leftFermion = {
            x: WIDTH / 2 - baseSpacing + drift,
            baseX: WIDTH / 2 - baseSpacing,
            y: centerY,
            label: 'e\u207B',
            sublabel: 'electron',
            color: PARTICLE_COLORS.lepton,
            radius: particleRadius,
          };
          rightFermion = {
            x: WIDTH / 2 + baseSpacing - drift,
            baseX: WIDTH / 2 + baseSpacing,
            y: centerY,
            label: 'e\u207B',
            sublabel: 'electron',
            color: PARTICLE_COLORS.lepton,
            radius: particleRadius,
          };
          break;
        case 'strong':
          leftFermion = {
            x: WIDTH / 2 - baseSpacing + drift,
            baseX: WIDTH / 2 - baseSpacing,
            y: centerY,
            label: 'q',
            sublabel: 'quark',
            color: qcdColors[leftColorIdx],
            radius: particleRadius,
            colorCharge: qcdColorNames[leftColorIdx],
          };
          rightFermion = {
            x: WIDTH / 2 + baseSpacing - drift,
            baseX: WIDTH / 2 + baseSpacing,
            y: centerY,
            label: 'q',
            sublabel: 'quark',
            color: qcdColors[rightColorIdx],
            radius: particleRadius,
            colorCharge: qcdColorNames[rightColorIdx],
          };
          break;
        case 'weak':
        default: {
          // W boson changes flavor: e.g., u <-> d
          const flavorFlipped = Math.floor(time / period) % 2 === 1;
          leftFermion = {
            x: WIDTH / 2 - baseSpacing + drift,
            baseX: WIDTH / 2 - baseSpacing,
            y: centerY,
            label: flavorFlipped ? 'd' : 'u',
            sublabel: flavorFlipped ? 'down quark' : 'up quark',
            color: PARTICLE_COLORS.quark,
            radius: particleRadius,
          };
          rightFermion = {
            x: WIDTH / 2 + baseSpacing - drift,
            baseX: WIDTH / 2 + baseSpacing,
            y: centerY,
            label: flavorFlipped ? 'u' : 'd',
            sublabel: flavorFlipped ? 'up quark' : 'down quark',
            color: PARTICLE_COLORS.weak,
            radius: particleRadius,
          };
          break;
        }
      }

      // Draw connecting region (faint background)
      const regionGrad = ctx.createLinearGradient(leftFermion.x, centerY, rightFermion.x, centerY);
      const cr = parseInt(forceColor.slice(1, 3), 16);
      const cg = parseInt(forceColor.slice(3, 5), 16);
      const cb = parseInt(forceColor.slice(5, 7), 16);
      regionGrad.addColorStop(0, `rgba(${cr}, ${cg}, ${cb}, 0.0)`);
      regionGrad.addColorStop(0.5, `rgba(${cr}, ${cg}, ${cb}, 0.04)`);
      regionGrad.addColorStop(1, `rgba(${cr}, ${cg}, ${cb}, 0.0)`);
      ctx.fillStyle = regionGrad;
      ctx.fillRect(leftFermion.x, centerY - 50, rightFermion.x - leftFermion.x, 100);

      // Draw carrier particle
      drawCarrier(ctx, leftFermion.x, rightFermion.x, carrierT, centerY, forceType, forceColor);

      // Draw fermions
      drawFermion(ctx, leftFermion, time);
      drawFermion(ctx, rightFermion, time);

      // Force description
      const descY = HEIGHT - 80;
      ctx.fillStyle = 'rgba(255, 255, 255, 0.5)';
      ctx.font = '11px sans-serif';

      if (forceType === 'em') {
        ctx.fillText('A virtual photon mediates the electromagnetic repulsion between two electrons.', 18, descY);
        ctx.fillText('The photon is massless, giving EM its infinite range (1/r potential).', 18, descY + 16);
      } else if (forceType === 'strong') {
        ctx.fillText('Gluons carry color charge themselves, exchanging color between quarks.', 18, descY);
        ctx.fillText('This self-interaction leads to confinement -- the force grows with distance.', 18, descY + 16);
      } else {
        ctx.fillText('The massive W boson changes quark flavor (u ↔ d) during the exchange.', 18, descY);
        fillMathText(ctx, 'The large W/Z mass (~80-91 GeV) limits the weak force to ~10^-18 m range.', 18, descY + 16);
      }

      // Direction arrow indicator
      ctx.fillStyle = 'rgba(255, 255, 255, 0.25)';
      ctx.font = '10px monospace';
      const arrowLabel = goingRight ? 'carrier --->' : '<--- carrier';
      ctx.fillText(arrowLabel, WIDTH / 2 - 35, centerY - 60);

      // Interaction label
      if (forceType === 'em') {
        ctx.fillStyle = 'rgba(255, 255, 255, 0.3)';
        ctx.font = '10px monospace';
        ctx.fillText('repulsion', WIDTH / 2 - 22, centerY + 65);
      } else if (forceType === 'strong') {
        ctx.fillStyle = 'rgba(255, 255, 255, 0.3)';
        ctx.font = '10px monospace';
        ctx.fillText('attraction (confinement)', WIDTH / 2 - 55, centerY + 65);
      }

      animRef.current = requestAnimationFrame(draw);
    };

    draw();
    return () => cancelAnimationFrame(animRef.current);
  }, [forceType]);

  return (
    <div className="bg-gray-900 rounded-lg overflow-hidden">
      <canvas ref={canvasRef} width={WIDTH} height={HEIGHT} className="w-full" />
      <div className="p-3 flex items-center gap-4 text-sm">
        <label className="text-gray-300 flex items-center gap-2">
          <span>Force:</span>
          <select
            value={forceType}
            onChange={(e) => setForceType(e.target.value as ForceType)}
            className="bg-gray-800 text-gray-200 px-2 py-1 rounded border border-gray-700"
          >
            <option value="em">Electromagnetic (Photon)</option>
            <option value="strong">Strong (Gluon)</option>
            <option value="weak">Weak (W Boson)</option>
          </select>
        </label>
        <span className="text-gray-500 text-xs">Watch the virtual boson exchange between fermions</span>
      </div>
    </div>
  );
}

/** Draw a fermion particle with glow */
function drawFermion(
  ctx: CanvasRenderingContext2D,
  f: FermionState,
  time: number,
) {
  const pulse = 0.85 + 0.15 * Math.sin(time * 2);
  const r = parseInt(f.color.slice(1, 3), 16);
  const g = parseInt(f.color.slice(3, 5), 16);
  const b = parseInt(f.color.slice(5, 7), 16);

  // Outer glow
  const glow = ctx.createRadialGradient(f.x, f.y, f.radius * 0.3, f.x, f.y, f.radius * 2);
  glow.addColorStop(0, `rgba(${r}, ${g}, ${b}, ${0.3 * pulse})`);
  glow.addColorStop(1, `rgba(${r}, ${g}, ${b}, 0)`);
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(f.x, f.y, f.radius * 2, 0, 2 * Math.PI);
  ctx.fill();

  // Main circle
  const grad = ctx.createRadialGradient(f.x - 5, f.y - 5, 2, f.x, f.y, f.radius);
  grad.addColorStop(0, `rgba(${Math.min(r + 80, 255)}, ${Math.min(g + 80, 255)}, ${Math.min(b + 80, 255)}, ${0.9 * pulse})`);
  grad.addColorStop(1, `rgba(${r}, ${g}, ${b}, ${0.7 * pulse})`);
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.arc(f.x, f.y, f.radius, 0, 2 * Math.PI);
  ctx.fill();

  // Border
  ctx.strokeStyle = `rgba(${r}, ${g}, ${b}, 0.8)`;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(f.x, f.y, f.radius, 0, 2 * Math.PI);
  ctx.stroke();

  // Symbol
  ctx.fillStyle = 'rgba(255, 255, 255, 0.95)';
  ctx.font = 'bold 18px serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(f.label, f.x, f.y - 2);

  // Sublabel
  ctx.fillStyle = 'rgba(255, 255, 255, 0.5)';
  ctx.font = '10px sans-serif';
  ctx.fillText(f.sublabel, f.x, f.y + f.radius + 14);

  // Color charge label for QCD
  if (f.colorCharge) {
    ctx.fillStyle = f.color;
    ctx.font = '9px monospace';
    ctx.fillText(f.colorCharge, f.x, f.y + f.radius + 28);
  }

  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
}

/** Draw the force carrier traveling between fermions */
function drawCarrier(
  ctx: CanvasRenderingContext2D,
  leftX: number,
  rightX: number,
  t: number,
  y: number,
  forceType: ForceType,
  forceColor: string,
) {
  const startX = leftX + 10;
  const endX = rightX - 10;
  const totalW = endX - startX;
  const carrierX = startX + totalW * t;

  const cr = parseInt(forceColor.slice(1, 3), 16);
  const cg = parseInt(forceColor.slice(3, 5), 16);
  const cb = parseInt(forceColor.slice(5, 7), 16);

  // Draw the path trace
  if (forceType === 'em') {
    // Wavy photon line
    drawWavyLine(ctx, startX, y, carrierX, y, 8, 12, `rgba(255, 220, 50, 0.6)`, 2);

    // Photon glow
    ctx.save();
    ctx.shadowColor = '#ffdd33';
    ctx.shadowBlur = 15;
    ctx.fillStyle = 'rgba(255, 220, 50, 0.9)';
    ctx.beginPath();
    ctx.arc(carrierX, y, 6, 0, 2 * Math.PI);
    ctx.fill();
    ctx.restore();

    // Photon symbol
    ctx.fillStyle = '#000';
    ctx.font = 'bold 10px serif';
    ctx.textAlign = 'center';
    ctx.fillText('\u03B3', carrierX, y + 3);
    ctx.textAlign = 'left';
  } else if (forceType === 'strong') {
    // Coiled gluon line
    drawCoiledLine(ctx, startX, y, carrierX, y, 10, 16, `rgba(${cr}, ${cg}, ${cb}, 0.6)`, 2.5);

    // Gluon blob
    ctx.save();
    ctx.shadowColor = forceColor;
    ctx.shadowBlur = 18;
    ctx.fillStyle = `rgba(${cr}, ${cg}, ${cb}, 0.9)`;
    ctx.beginPath();
    ctx.arc(carrierX, y, 7, 0, 2 * Math.PI);
    ctx.fill();
    ctx.restore();

    ctx.fillStyle = '#fff';
    ctx.font = 'bold 10px serif';
    ctx.textAlign = 'center';
    ctx.fillText('g', carrierX, y + 4);
    ctx.textAlign = 'left';
  } else {
    // Dashed W boson line
    ctx.strokeStyle = `rgba(${cr}, ${cg}, ${cb}, 0.5)`;
    ctx.lineWidth = 2.5;
    ctx.setLineDash([6, 4]);
    ctx.beginPath();
    ctx.moveTo(startX, y);
    ctx.lineTo(carrierX, y);
    ctx.stroke();
    ctx.setLineDash([]);

    // W boson circle
    ctx.save();
    ctx.shadowColor = forceColor;
    ctx.shadowBlur = 16;
    ctx.fillStyle = `rgba(${cr}, ${cg}, ${cb}, 0.9)`;
    ctx.beginPath();
    ctx.arc(carrierX, y, 8, 0, 2 * Math.PI);
    ctx.fill();
    ctx.restore();

    ctx.fillStyle = '#fff';
    ctx.font = 'bold 10px serif';
    ctx.textAlign = 'center';
    ctx.fillText('W', carrierX, y + 4);
    ctx.textAlign = 'left';
  }
}

/** Draw a wavy (sinusoidal) line between two points */
function drawWavyLine(
  ctx: CanvasRenderingContext2D,
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  amplitude: number,
  wavelength: number,
  color: string,
  lineWidth: number,
) {
  const dist = Math.hypot(x2 - x1, y2 - y1);
  if (dist < 2) return;
  const steps = Math.max(Math.floor(dist / 2), 10);
  const dx = (x2 - x1) / steps;
  const dy = (y2 - y1) / steps;
  const nx = -dy / Math.hypot(dx, dy);
  const ny = dx / Math.hypot(dx, dy);

  ctx.strokeStyle = color;
  ctx.lineWidth = lineWidth;
  ctx.beginPath();
  for (let i = 0; i <= steps; i++) {
    const frac = i / steps;
    const wave = Math.sin(frac * dist / wavelength * 2 * Math.PI) * amplitude;
    const px = x1 + dx * i + nx * wave;
    const py = y1 + dy * i + ny * wave;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.stroke();
}

/** Draw a coiled (spring-like) line between two points */
function drawCoiledLine(
  ctx: CanvasRenderingContext2D,
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  amplitude: number,
  wavelength: number,
  color: string,
  lineWidth: number,
) {
  const dist = Math.hypot(x2 - x1, y2 - y1);
  if (dist < 2) return;
  const steps = Math.max(Math.floor(dist / 1.5), 20);
  const dx = (x2 - x1) / steps;
  const dy = (y2 - y1) / steps;
  const nx = -dy / Math.hypot(dx, dy);
  const ny = dx / Math.hypot(dx, dy);

  ctx.strokeStyle = color;
  ctx.lineWidth = lineWidth;
  ctx.beginPath();
  for (let i = 0; i <= steps; i++) {
    const frac = i / steps;
    // Coil: combination of sin and cos gives loopy appearance
    const phase = frac * dist / wavelength * 2 * Math.PI;
    const wave = Math.sin(phase) * amplitude;
    const stretch = Math.cos(phase) * amplitude * 0.3;
    const px = x1 + dx * i + nx * wave;
    const py = y1 + dy * i + ny * stretch;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.stroke();
}
