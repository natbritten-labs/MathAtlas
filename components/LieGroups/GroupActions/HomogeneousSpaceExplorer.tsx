'use client';

import React, { useRef, useEffect, useState } from 'react';
import { ToggleButton } from '@/components/shared/DemoControls';

/**
 * Homogeneous Space Explorer — famous spaces as tabs: S2=SO(3)/SO(2),
 * RP2=SO(3)/O(2), S3=SU(2), CP1=SU(2)/U(1). For each, a visualization
 * with animated group action and the quotient formula.
 */
type SpaceKey = 'S2' | 'RP2' | 'S3' | 'CP1';

interface SpaceDef {
  label: string;
  formula: string;
  description: string;
  groupDim: number;
  stabDim: number;
  spaceDim: number;
}

const SPACES: Record<SpaceKey, SpaceDef> = {
  S2: {
    label: 'S\u00b2',
    formula: 'S\u00b2 = SO(3) / SO(2)',
    description: 'The 2-sphere as a homogeneous space',
    groupDim: 3,
    stabDim: 1,
    spaceDim: 2,
  },
  RP2: {
    label: 'RP\u00b2',
    formula: 'RP\u00b2 = SO(3) / O(2)',
    description: 'Real projective plane',
    groupDim: 3,
    stabDim: 1,
    spaceDim: 2,
  },
  S3: {
    label: 'S\u00b3',
    formula: 'S\u00b3 \u2245 SU(2)',
    description: 'The 3-sphere IS the group SU(2)',
    groupDim: 3,
    stabDim: 0,
    spaceDim: 3,
  },
  CP1: {
    label: 'CP\u00b9',
    formula: 'CP\u00b9 = SU(2) / U(1)',
    description: 'Complex projective line \u2245 S\u00b2',
    groupDim: 3,
    stabDim: 1,
    spaceDim: 2,
  },
};

export function HomogeneousSpaceExplorer() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const animRef = useRef<number>(0);
  const [activeSpace, setActiveSpace] = useState<SpaceKey>('S2');

  const WIDTH = 600;
  const HEIGHT = 400;
  const CX = WIDTH / 2;
  const CY = HEIGHT / 2 + 10;

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let time = 0;
    const draw = () => {
      time += 0.016;
      ctx.clearRect(0, 0, WIDTH, HEIGHT);
      ctx.fillStyle = '#0a0a1a';
      ctx.fillRect(0, 0, WIDTH, HEIGHT);

      const space = SPACES[activeSpace];

      // Title
      ctx.fillStyle = 'rgba(244, 63, 94, 0.9)';
      ctx.font = 'bold 15px sans-serif';
      ctx.fillText('Homogeneous Spaces', 16, 28);
      ctx.fillStyle = 'rgba(255, 255, 255, 0.45)';
      ctx.font = '12px sans-serif';
      ctx.fillText(space.description, 16, 48);

      // Formula box
      ctx.fillStyle = 'rgba(244, 63, 94, 0.1)';
      ctx.fillRect(16, 58, 250, 30);
      ctx.strokeStyle = 'rgba(244, 63, 94, 0.3)';
      ctx.strokeRect(16, 58, 250, 30);
      ctx.fillStyle = '#f43f5e';
      ctx.font = 'bold 14px monospace';
      ctx.fillText(space.formula, 26, 78);

      // Dimension info
      ctx.fillStyle = 'rgba(255, 255, 255, 0.4)';
      ctx.font = '11px monospace';
      ctx.fillText(`dim = ${space.groupDim} - ${space.stabDim} = ${space.spaceDim}`, 280, 78);

      // Space-specific visualization
      if (activeSpace === 'S2') {
        drawS2(ctx, time);
      } else if (activeSpace === 'RP2') {
        drawRP2(ctx, time);
      } else if (activeSpace === 'S3') {
        drawS3(ctx, time);
      } else if (activeSpace === 'CP1') {
        drawCP1(ctx, time);
      }

      animRef.current = requestAnimationFrame(draw);
    };

    const drawS2 = (ctx: CanvasRenderingContext2D, t: number) => {
      const R = 110;

      // Sphere
      const grad = ctx.createRadialGradient(CX - 20, CY - 20, 10, CX, CY, R);
      grad.addColorStop(0, 'rgba(30, 30, 60, 0.7)');
      grad.addColorStop(1, 'rgba(15, 15, 35, 0.3)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(CX, CY, R, 0, 2 * Math.PI);
      ctx.fill();

      ctx.strokeStyle = 'rgba(255, 255, 255, 0.2)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(CX, CY, R, 0, 2 * Math.PI);
      ctx.stroke();

      // Grid lines
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.06)';
      ctx.lineWidth = 0.5;
      for (let i = -2; i <= 2; i++) {
        const y = CY + i * 30;
        const r = Math.sqrt(Math.max(0, R * R - i * i * 900));
        ctx.beginPath();
        ctx.ellipse(CX, y, r, r * 0.25, 0, 0, 2 * Math.PI);
        ctx.stroke();
      }

      // Rotating particles (SO(3) action)
      const particleCount = 12;
      for (let i = 0; i < particleCount; i++) {
        const lat = ((i % 4) - 1.5) * 0.5;
        const lon = t * 0.8 + (i / particleCount) * 2 * Math.PI;
        const px = CX + R * 0.85 * Math.cos(lon) * Math.cos(lat);
        const py = CY + R * 0.85 * Math.sin(lat) * 0.8 + R * 0.2 * Math.sin(lon) * Math.cos(lat);

        const glow = ctx.createRadialGradient(px, py, 0, px, py, 8);
        glow.addColorStop(0, 'rgba(244, 63, 94, 0.6)');
        glow.addColorStop(1, 'rgba(244, 63, 94, 0)');
        ctx.fillStyle = glow;
        ctx.beginPath();
        ctx.arc(px, py, 8, 0, 2 * Math.PI);
        ctx.fill();

        ctx.fillStyle = '#f43f5e';
        ctx.beginPath();
        ctx.arc(px, py, 2.5, 0, 2 * Math.PI);
        ctx.fill();
      }
    };

    const drawRP2 = (ctx: CanvasRenderingContext2D, t: number) => {
      const R = 100;

      // RP2: sphere with antipodal identification
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.2)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(CX, CY, R, 0, 2 * Math.PI);
      ctx.stroke();

      // Draw identified points
      const pairCount = 8;
      for (let i = 0; i < pairCount; i++) {
        const angle = t * 0.4 + (i / pairCount) * Math.PI;

        // Point and its antipode
        const p1x = CX + R * 0.8 * Math.cos(angle);
        const p1y = CY + R * 0.8 * Math.sin(angle);
        const p2x = CX - R * 0.8 * Math.cos(angle);
        const p2y = CY - R * 0.8 * Math.sin(angle);

        const color = i % 2 === 0 ? '#f43f5e' : '#60a5fa';
        const glowColor = i % 2 === 0 ? 'rgba(244, 63, 94,' : 'rgba(96, 165, 250,';

        // Dashed line connecting identified points
        ctx.strokeStyle = `${glowColor}0.2)`;
        ctx.lineWidth = 1;
        ctx.setLineDash([4, 4]);
        ctx.beginPath();
        ctx.moveTo(p1x, p1y);
        ctx.lineTo(p2x, p2y);
        ctx.stroke();
        ctx.setLineDash([]);

        // Points
        for (const [px, py] of [[p1x, p1y], [p2x, p2y]]) {
          const glow = ctx.createRadialGradient(px, py, 0, px, py, 8);
          glow.addColorStop(0, `${glowColor}0.6)`);
          glow.addColorStop(1, `${glowColor}0)`);
          ctx.fillStyle = glow;
          ctx.beginPath();
          ctx.arc(px, py, 8, 0, 2 * Math.PI);
          ctx.fill();

          ctx.fillStyle = color;
          ctx.beginPath();
          ctx.arc(px, py, 3, 0, 2 * Math.PI);
          ctx.fill();
        }
      }

      // Label
      ctx.fillStyle = 'rgba(255, 255, 255, 0.4)';
      ctx.font = '10px monospace';
      ctx.textAlign = 'center';
      ctx.fillText('p ~ -p (antipodal identification)', CX, CY + R + 25);
      ctx.textAlign = 'left';
    };

    const drawS3 = (ctx: CanvasRenderingContext2D, t: number) => {
      const R = 100;

      // S3 visualization: nested circles (Hopf-like)
      for (let ring = 0; ring < 4; ring++) {
        const r = R * (0.3 + ring * 0.2);
        const phase = t * (0.5 + ring * 0.3);
        ctx.strokeStyle = `rgba(96, 165, 250, ${0.15 + ring * 0.05})`;
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.ellipse(CX, CY, r, r * 0.5, phase, 0, 2 * Math.PI);
        ctx.stroke();
      }

      // Flowing particles on different fibers
      const flowCount = 16;
      for (let i = 0; i < flowCount; i++) {
        const ring = i % 4;
        const r = R * (0.3 + ring * 0.2);
        const phase = t * (0.5 + ring * 0.3);
        const angle = t * 1.2 + (i / flowCount) * 2 * Math.PI;

        const px = CX + r * Math.cos(angle) * Math.cos(phase) - r * 0.5 * Math.sin(angle) * Math.sin(phase);
        const py = CY + r * Math.cos(angle) * Math.sin(phase) + r * 0.5 * Math.sin(angle) * Math.cos(phase);

        const colors = ['#f43f5e', '#60a5fa', '#4ade80', '#fbbf24'];
        const color = colors[ring];

        ctx.fillStyle = color;
        ctx.globalAlpha = 0.7;
        ctx.beginPath();
        ctx.arc(px, py, 3, 0, 2 * Math.PI);
        ctx.fill();
        ctx.globalAlpha = 1;
      }

      ctx.fillStyle = 'rgba(255, 255, 255, 0.4)';
      ctx.font = '10px monospace';
      ctx.textAlign = 'center';
      ctx.fillText('S\u00b3 \u2245 SU(2): the group IS the space', CX, CY + R + 25);
      ctx.textAlign = 'left';
    };

    const drawCP1 = (ctx: CanvasRenderingContext2D, t: number) => {
      const R = 100;

      // CP1 = SU(2)/U(1) = S2 (Hopf fibration visualization)
      // Draw the base sphere
      const sGrad = ctx.createRadialGradient(CX - 15, CY - 15, 5, CX, CY, R);
      sGrad.addColorStop(0, 'rgba(40, 30, 60, 0.5)');
      sGrad.addColorStop(1, 'rgba(15, 15, 35, 0.2)');
      ctx.fillStyle = sGrad;
      ctx.beginPath();
      ctx.arc(CX, CY, R, 0, 2 * Math.PI);
      ctx.fill();

      ctx.strokeStyle = 'rgba(255, 255, 255, 0.2)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.arc(CX, CY, R, 0, 2 * Math.PI);
      ctx.stroke();

      // U(1) fiber circles at various points on S2
      const fiberPoints = 6;
      for (let i = 0; i < fiberPoints; i++) {
        const angle = (i / fiberPoints) * 2 * Math.PI + t * 0.3;
        const fpx = CX + R * 0.65 * Math.cos(angle);
        const fpy = CY + R * 0.65 * Math.sin(angle);
        const fiberR = 14;

        // Small fiber circle
        ctx.strokeStyle = 'rgba(251, 191, 36, 0.3)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.arc(fpx, fpy, fiberR, 0, 2 * Math.PI);
        ctx.stroke();

        // Particle on fiber
        const fAngle = t * 2 + i * 1.5;
        const ffx = fpx + fiberR * Math.cos(fAngle);
        const ffy = fpy + fiberR * Math.sin(fAngle);

        ctx.fillStyle = '#fbbf24';
        ctx.beginPath();
        ctx.arc(ffx, ffy, 2.5, 0, 2 * Math.PI);
        ctx.fill();

        // Base point
        ctx.fillStyle = '#f43f5e';
        ctx.beginPath();
        ctx.arc(fpx, fpy, 3, 0, 2 * Math.PI);
        ctx.fill();
      }

      ctx.fillStyle = 'rgba(255, 255, 255, 0.4)';
      ctx.font = '10px monospace';
      ctx.textAlign = 'center';
      ctx.fillText('CP\u00b9 = SU(2)/U(1) \u2245 S\u00b2 (Hopf fibration)', CX, CY + R + 25);
      ctx.fillStyle = 'rgba(251, 191, 36, 0.5)';
      ctx.fillText('Yellow circles = U(1) fibers', CX, CY + R + 42);
      ctx.textAlign = 'left';
    };

    draw();
    return () => cancelAnimationFrame(animRef.current);
  }, [activeSpace]);

  return (
    <div className="bg-gray-900 rounded-lg overflow-hidden">
      <canvas ref={canvasRef} width={WIDTH} height={HEIGHT} className="w-full" />
      <div className="p-3 flex items-center gap-2 flex-wrap">
        {(Object.keys(SPACES) as SpaceKey[]).map((key) => (
          <ToggleButton
            pressed={activeSpace === key}
            onPressedChange={() => setActiveSpace(key)}
            key={key}
          >
            {SPACES[key].label} = {SPACES[key].formula.split('=')[1]?.trim() || SPACES[key].formula}
          </ToggleButton>
        ))}
      </div>
    </div>
  );
}
