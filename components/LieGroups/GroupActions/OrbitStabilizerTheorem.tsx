'use client';

import React, { useRef, useEffect, useState } from 'react';
import { ToggleButton } from '@/components/shared/DemoControls';

/**
 * Orbit-Stabilizer Theorem — animated bar chart: dim(G) = dim(Orbit) + dim(Stabilizer).
 * Multiple presets. Animated bar splits with colored segments.
 */
interface Preset {
  label: string;
  description: string;
  group: string;
  space: string;
  dimG: number;
  dimOrbit: number;
  dimStab: number;
}

const PRESETS: Preset[] = [
  {
    label: 'SO(3) on S\u00b2',
    description: 'Rotate a point on the sphere',
    group: 'SO(3)',
    space: 'S\u00b2',
    dimG: 3,
    dimOrbit: 2,
    dimStab: 1,
  },
  {
    label: 'SO(3) on origin',
    description: 'Rotate the origin (fixed)',
    group: 'SO(3)',
    space: '{0}',
    dimG: 3,
    dimOrbit: 0,
    dimStab: 3,
  },
  {
    label: 'SO(2) on R\u00b2 point',
    description: 'Rotate a point in the plane',
    group: 'SO(2)',
    space: 'R\u00b2 \\ {0}',
    dimG: 1,
    dimOrbit: 1,
    dimStab: 0,
  },
  {
    label: 'SU(2) on S\u00b3',
    description: 'Left-multiply on the 3-sphere',
    group: 'SU(2)',
    space: 'S\u00b3',
    dimG: 3,
    dimOrbit: 3,
    dimStab: 0,
  },
  {
    label: 'SO(4) on S\u00b3',
    description: 'Rotate a point on S\u00b3',
    group: 'SO(4)',
    space: 'S\u00b3',
    dimG: 6,
    dimOrbit: 3,
    dimStab: 3,
  },
];

export function OrbitStabilizerTheorem() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const animRef = useRef<number>(0);
  const [presetIndex, setPresetIndex] = useState(0);
  const [animProgress, setAnimProgress] = useState(0);

  const WIDTH = 550;
  const HEIGHT = 380;

  // Reset animation when preset changes
  useEffect(() => {
    setAnimProgress(0);
  }, [presetIndex]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let time = 0;
    const draw = () => {
      time += 0.016;

      // Animate progress
      if (animProgress < 1) {
        setAnimProgress((p) => Math.min(p + 0.02, 1));
      }

      ctx.clearRect(0, 0, WIDTH, HEIGHT);
      ctx.fillStyle = '#0a0a1a';
      ctx.fillRect(0, 0, WIDTH, HEIGHT);

      const preset = PRESETS[presetIndex];
      const ease = animProgress * animProgress * (3 - 2 * animProgress); // smoothstep

      // Title
      ctx.fillStyle = 'rgba(244, 63, 94, 0.9)';
      ctx.font = 'bold 15px sans-serif';
      ctx.fillText('Orbit-Stabilizer Theorem', 16, 28);
      ctx.fillStyle = 'rgba(255, 255, 255, 0.45)';
      ctx.font = '12px sans-serif';
      ctx.fillText('dim(G) = dim(Orbit) + dim(Stabilizer)', 16, 48);

      // Current preset info
      ctx.fillStyle = 'rgba(255, 255, 255, 0.7)';
      ctx.font = '13px sans-serif';
      ctx.fillText(preset.label, 16, 80);
      ctx.fillStyle = 'rgba(255, 255, 255, 0.4)';
      ctx.font = '11px sans-serif';
      ctx.fillText(preset.description, 16, 98);

      // Bar chart
      const barX = 60;
      const barMaxW = 380;
      const barH = 50;
      const barY = 140;
      const maxDim = Math.max(...PRESETS.map((p) => p.dimG), 1);
      const unitW = barMaxW / maxDim;

      // Total bar (G)
      const totalW = preset.dimG * unitW;

      // Background bar
      ctx.fillStyle = 'rgba(255, 255, 255, 0.05)';
      ctx.fillRect(barX, barY, barMaxW, barH);

      // Split animation: first show total, then split
      if (ease < 0.4) {
        // Unified bar
        const t = ease / 0.4;
        ctx.fillStyle = 'rgba(255, 255, 255, 0.15)';
        ctx.fillRect(barX, barY, totalW * t, barH);
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.3)';
        ctx.lineWidth = 1;
        ctx.strokeRect(barX, barY, totalW * t, barH);

        ctx.fillStyle = '#fff';
        ctx.font = 'bold 14px monospace';
        ctx.textAlign = 'center';
        ctx.fillText(`dim(${preset.group}) = ${preset.dimG}`, barX + totalW / 2, barY + barH / 2 + 5);
        ctx.textAlign = 'left';
      } else {
        // Split into orbit + stabilizer
        const t = (ease - 0.4) / 0.6;
        const gap = t * 4; // small gap between segments

        const orbitW = preset.dimOrbit * unitW;
        const stabW = preset.dimStab * unitW;

        // Orbit segment (rose)
        if (orbitW > 0) {
          ctx.fillStyle = `rgba(244, 63, 94, ${0.3 + t * 0.3})`;
          ctx.fillRect(barX, barY, orbitW, barH);
          ctx.strokeStyle = '#f43f5e';
          ctx.lineWidth = 2;
          ctx.strokeRect(barX, barY, orbitW, barH);

          ctx.fillStyle = '#f43f5e';
          ctx.font = 'bold 13px monospace';
          ctx.textAlign = 'center';
          ctx.fillText(`Orbit`, barX + orbitW / 2, barY + 20);
          ctx.fillText(`dim = ${preset.dimOrbit}`, barX + orbitW / 2, barY + 38);
          ctx.textAlign = 'left';
        }

        // Stabilizer segment (blue)
        if (stabW > 0) {
          const stabX = barX + orbitW + gap;
          ctx.fillStyle = `rgba(96, 165, 250, ${0.3 + t * 0.3})`;
          ctx.fillRect(stabX, barY, stabW, barH);
          ctx.strokeStyle = '#60a5fa';
          ctx.lineWidth = 2;
          ctx.strokeRect(stabX, barY, stabW, barH);

          ctx.fillStyle = '#60a5fa';
          ctx.font = 'bold 13px monospace';
          ctx.textAlign = 'center';
          ctx.fillText(`Stab`, stabX + stabW / 2, barY + 20);
          ctx.fillText(`dim = ${preset.dimStab}`, stabX + stabW / 2, barY + 38);
          ctx.textAlign = 'left';
        }

        // "+" sign
        if (orbitW > 0 && stabW > 0) {
          ctx.fillStyle = 'rgba(255, 255, 255, 0.6)';
          ctx.font = 'bold 18px sans-serif';
          ctx.textAlign = 'center';
          ctx.fillText('+', barX + orbitW + gap / 2, barY + barH / 2 + 6);
          ctx.textAlign = 'left';
        }
      }

      // Equation display
      const eqY = barY + barH + 40;
      ctx.fillStyle = 'rgba(255, 255, 255, 0.7)';
      ctx.font = '16px monospace';
      ctx.textAlign = 'center';

      if (ease > 0.5) {
        const eqAlpha = Math.min((ease - 0.5) * 4, 1);
        ctx.fillStyle = `rgba(255, 255, 255, ${eqAlpha * 0.8})`;
        ctx.fillText(
          `dim(${preset.group}) = dim(Orbit) + dim(Stab)`,
          WIDTH / 2,
          eqY
        );
        ctx.font = 'bold 20px monospace';
        ctx.fillStyle = `rgba(74, 222, 128, ${eqAlpha})`;
        ctx.fillText(
          `${preset.dimG} = ${preset.dimOrbit} + ${preset.dimStab}`,
          WIDTH / 2,
          eqY + 30
        );
      }
      ctx.textAlign = 'left';

      // Visual diagram on the right
      const diagX = WIDTH - 160;
      const diagY = eqY + 60;
      const diagR = 40;

      // Draw orbit (circle or point)
      if (preset.dimOrbit > 0) {
        ctx.strokeStyle = 'rgba(244, 63, 94, 0.4)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(diagX, diagY, diagR, 0, 2 * Math.PI);
        ctx.stroke();

        // Animated point on orbit
        const angle = time * 1.2;
        const opx = diagX + diagR * Math.cos(angle);
        const opy = diagY + diagR * Math.sin(angle);
        const orbitGlow = ctx.createRadialGradient(opx, opy, 0, opx, opy, 8);
        orbitGlow.addColorStop(0, 'rgba(244, 63, 94, 0.8)');
        orbitGlow.addColorStop(1, 'rgba(244, 63, 94, 0)');
        ctx.fillStyle = orbitGlow;
        ctx.beginPath();
        ctx.arc(opx, opy, 8, 0, 2 * Math.PI);
        ctx.fill();
      } else {
        // Point orbit
        const ptGlow = ctx.createRadialGradient(diagX, diagY, 0, diagX, diagY, 10);
        ptGlow.addColorStop(0, 'rgba(244, 63, 94, 0.8)');
        ptGlow.addColorStop(1, 'rgba(244, 63, 94, 0)');
        ctx.fillStyle = ptGlow;
        ctx.beginPath();
        ctx.arc(diagX, diagY, 10, 0, 2 * Math.PI);
        ctx.fill();

        ctx.fillStyle = '#f43f5e';
        ctx.beginPath();
        ctx.arc(diagX, diagY, 4, 0, 2 * Math.PI);
        ctx.fill();
      }

      ctx.fillStyle = 'rgba(255, 255, 255, 0.4)';
      ctx.font = '10px monospace';
      ctx.textAlign = 'center';
      ctx.fillText('Orbit', diagX, diagY + diagR + 18);
      ctx.textAlign = 'left';

      // Stabilizer diagram (left side)
      const stabDiagX = 100;
      if (preset.dimStab > 0) {
        ctx.strokeStyle = 'rgba(96, 165, 250, 0.4)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(stabDiagX, diagY, diagR * (preset.dimStab / Math.max(preset.dimG, 1)), 0, 2 * Math.PI);
        ctx.stroke();

        // Orbiting stabilizer particles
        for (let i = 0; i < Math.min(preset.dimStab, 3); i++) {
          const sa = time * 0.8 + (i * 2 * Math.PI) / 3;
          const sr = diagR * (preset.dimStab / Math.max(preset.dimG, 1));
          const spx = stabDiagX + sr * Math.cos(sa);
          const spy = diagY + sr * Math.sin(sa);
          ctx.fillStyle = '#60a5fa';
          ctx.beginPath();
          ctx.arc(spx, spy, 3, 0, 2 * Math.PI);
          ctx.fill();
        }
      } else {
        ctx.fillStyle = 'rgba(96, 165, 250, 0.5)';
        ctx.font = '10px monospace';
        ctx.textAlign = 'center';
        ctx.fillText('{e}', stabDiagX, diagY + 4);
      }

      ctx.fillStyle = 'rgba(255, 255, 255, 0.4)';
      ctx.font = '10px monospace';
      ctx.textAlign = 'center';
      ctx.fillText('Stabilizer', stabDiagX, diagY + diagR + 18);
      ctx.textAlign = 'left';

      animRef.current = requestAnimationFrame(draw);
    };

    draw();
    return () => cancelAnimationFrame(animRef.current);
  }, [presetIndex, animProgress]);

  return (
    <div className="bg-gray-900 rounded-lg overflow-hidden">
      <canvas ref={canvasRef} width={WIDTH} height={HEIGHT} className="w-full" />
      <div className="p-3 flex items-center gap-2 flex-wrap">
        {PRESETS.map((p, i) => (
          <ToggleButton
            pressed={presetIndex === i}
            onPressedChange={() => setPresetIndex(i)}
            key={i}
          >
            {p.label}
          </ToggleButton>
        ))}
      </div>
    </div>
  );
}
