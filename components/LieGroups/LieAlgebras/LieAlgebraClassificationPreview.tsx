'use client';

import React, { useRef, useEffect, useState, useCallback } from 'react';

/**
 * Lie Algebra Classification Preview — Constellation map showing the A_n, B_n,
 * C_n, D_n families as lines of dots (n=1,2,3,4...) and the five exceptional
 * algebras (G2, F4, E6, E7, E8) as brighter glowing dots. Click for info popup.
 * Twinkling star animation. Exceptionals glow rose/pink.
 */
export function LieAlgebraClassificationPreview() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const animRef = useRef<number>(0);
  const [selectedAlgebra, setSelectedAlgebra] = useState<string | null>(null);
  const [popupPos, setPopupPos] = useState({ x: 0, y: 0 });

  const WIDTH = 600;
  const HEIGHT = 380;

  // Algebra families data
  type AlgebraPoint = {
    x: number;
    y: number;
    label: string;
    family: string;
    dim: string;
    description: string;
    exceptional?: boolean;
  };

  const buildPoints = (): AlgebraPoint[] => {
    const points: AlgebraPoint[] = [];
    const familyY = { A: 60, B: 120, C: 180, D: 240 };
    const startX = 60;
    const spacing = 65;

    // A_n family (n=1..7): SU(n+1), dim = n(n+2)
    for (let n = 1; n <= 7; n++) {
      points.push({
        x: startX + (n - 1) * spacing,
        y: familyY.A,
        label: `A${n}`,
        family: 'A',
        dim: `${n * (n + 2)}`,
        description: `su(${n + 1}) — Special unitary group SU(${n + 1})`,
      });
    }

    // B_n family (n=1..6): SO(2n+1), dim = n(2n+1)
    for (let n = 1; n <= 6; n++) {
      points.push({
        x: startX + (n - 1) * spacing,
        y: familyY.B,
        label: `B${n}`,
        family: 'B',
        dim: `${n * (2 * n + 1)}`,
        description: `so(${2 * n + 1}) — Special orthogonal group SO(${2 * n + 1})`,
      });
    }

    // C_n family (n=1..6): Sp(2n), dim = n(2n+1)
    for (let n = 1; n <= 6; n++) {
      points.push({
        x: startX + (n - 1) * spacing,
        y: familyY.C,
        label: `C${n}`,
        family: 'C',
        dim: `${n * (2 * n + 1)}`,
        description: `sp(${2 * n}) — Symplectic group Sp(${2 * n})`,
      });
    }

    // D_n family (n=3..6): SO(2n), dim = n(2n-1)
    // Starts at n=3: D_2 = so(4) = su(2) x su(2) is not simple
    for (let n = 3; n <= 6; n++) {
      points.push({
        x: startX + (n - 3) * spacing,
        y: familyY.D,
        label: `D${n}`,
        family: 'D',
        dim: `${n * (2 * n - 1)}`,
        description: `so(${2 * n}) — Special orthogonal group SO(${2 * n})`,
      });
    }

    // Exceptional algebras
    const exceptionalData = [
      { label: 'G2', x: 100, y: 310, dim: '14', description: 'G2 — Automorphisms of the octonions (dim 14)' },
      { label: 'F4', x: 200, y: 310, dim: '52', description: 'F4 — Related to the exceptional Jordan algebra (dim 52)' },
      { label: 'E6', x: 320, y: 310, dim: '78', description: 'E6 — Connected to the magic square (dim 78)' },
      { label: 'E7', x: 420, y: 310, dim: '133', description: 'E7 — Arises in string theory (dim 133)' },
      { label: 'E8', x: 530, y: 310, dim: '248', description: 'E8 — The largest exceptional Lie algebra (dim 248)' },
    ];

    exceptionalData.forEach((e) => {
      points.push({ ...e, family: 'exceptional', exceptional: true });
    });

    return points;
  };

  const points = buildPoints();

  // Twinkling seeds for background stars
  const bgStars = useRef<{ x: number; y: number; phase: number; size: number }[]>([]);
  if (bgStars.current.length === 0) {
    for (let i = 0; i < 80; i++) {
      bgStars.current.push({
        x: Math.random() * WIDTH,
        y: Math.random() * HEIGHT,
        phase: Math.random() * Math.PI * 2,
        size: 0.5 + Math.random() * 1.5,
      });
    }
  }

  const getCanvasPos = useCallback((e: React.MouseEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return { x: 0, y: 0 };
    const rect = canvas.getBoundingClientRect();
    const scaleX = WIDTH / rect.width;
    const scaleY = HEIGHT / rect.height;
    return {
      x: (e.clientX - rect.left) * scaleX,
      y: (e.clientY - rect.top) * scaleY,
    };
  }, []);

  const handleClick = useCallback((e: React.MouseEvent<HTMLCanvasElement>) => {
    const pos = getCanvasPos(e);
    let bestDist = 20;
    let bestLabel: string | null = null;
    let bestPos = { x: 0, y: 0 };
    points.forEach((p) => {
      const d = Math.hypot(pos.x - p.x, pos.y - p.y);
      if (d < bestDist) {
        bestDist = d;
        bestLabel = p.label;
        bestPos = { x: p.x, y: p.y };
      }
    });
    if (bestLabel) {
      setSelectedAlgebra(bestLabel === selectedAlgebra ? null : bestLabel);
      setPopupPos(bestPos);
    } else {
      setSelectedAlgebra(null);
    }
  }, [points, selectedAlgebra, getCanvasPos]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let time = 0;

    const draw = () => {
      time += 0.016;
      ctx.clearRect(0, 0, WIDTH, HEIGHT);

      // Background
      ctx.fillStyle = '#0a0a1a';
      ctx.fillRect(0, 0, WIDTH, HEIGHT);

      // Background twinkling stars
      bgStars.current.forEach((star) => {
        const twinkle = 0.3 + 0.7 * Math.abs(Math.sin(time * 1.2 + star.phase));
        ctx.fillStyle = `rgba(255, 255, 255, ${0.15 * twinkle})`;
        ctx.beginPath();
        ctx.arc(star.x, star.y, star.size, 0, 2 * Math.PI);
        ctx.fill();
      });

      // Title
      ctx.fillStyle = 'rgba(244, 63, 94, 0.9)';
      ctx.font = 'bold 14px sans-serif';
      ctx.fillText('Classification of Simple Lie Algebras', 14, 24);

      // Family labels on left
      ctx.fillStyle = 'rgba(255, 255, 255, 0.4)';
      ctx.font = '12px monospace';
      ctx.fillText('An', 14, 64);
      ctx.fillText('Bn', 14, 124);
      ctx.fillText('Cn', 14, 184);
      ctx.fillText('Dn', 14, 244);

      // Connecting lines within families
      const familyColors: Record<string, string> = {
        A: 'rgba(96, 165, 250, 0.2)',
        B: 'rgba(74, 222, 128, 0.2)',
        C: 'rgba(250, 204, 21, 0.2)',
        D: 'rgba(192, 132, 252, 0.2)',
      };

      ['A', 'B', 'C', 'D'].forEach((fam) => {
        const famPoints = points.filter((p) => p.family === fam);
        if (famPoints.length < 2) return;
        ctx.strokeStyle = familyColors[fam];
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(famPoints[0].x, famPoints[0].y);
        famPoints.slice(1).forEach((p) => ctx.lineTo(p.x, p.y));
        ctx.stroke();
      });

      // Draw each algebra point
      const dotColors: Record<string, string> = {
        A: '#60a5fa',
        B: '#4ade80',
        C: '#facc15',
        D: '#c084fc',
        exceptional: '#f43f5e',
      };

      points.forEach((p) => {
        const isExceptional = p.exceptional;
        const isSelected = selectedAlgebra === p.label;
        const color = dotColors[p.family];

        // Twinkle
        const twinkle = 0.7 + 0.3 * Math.sin(time * (isExceptional ? 2.5 : 1.5) + p.x * 0.1 + p.y * 0.1);

        // Glow for exceptional or selected
        if (isExceptional || isSelected) {
          const glowRadius = isExceptional ? 18 : 14;
          const glowIntensity = isExceptional ? 0.4 : 0.3;
          const glow = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, glowRadius * twinkle);
          glow.addColorStop(0, `rgba(244, 63, 94, ${glowIntensity * twinkle})`);
          glow.addColorStop(0.5, `rgba(244, 63, 94, ${glowIntensity * 0.3 * twinkle})`);
          glow.addColorStop(1, 'rgba(244, 63, 94, 0)');
          ctx.fillStyle = glow;
          ctx.beginPath();
          ctx.arc(p.x, p.y, glowRadius * twinkle, 0, 2 * Math.PI);
          ctx.fill();
        }

        // Main dot
        const dotRadius = isExceptional ? 6 : (isSelected ? 6 : 4);
        ctx.fillStyle = color;
        ctx.globalAlpha = twinkle;
        ctx.beginPath();
        ctx.arc(p.x, p.y, dotRadius, 0, 2 * Math.PI);
        ctx.fill();
        ctx.globalAlpha = 1.0;

        // Label
        ctx.fillStyle = `rgba(255, 255, 255, ${isExceptional ? 0.8 : 0.5})`;
        ctx.font = isExceptional ? 'bold 11px monospace' : '10px monospace';
        ctx.fillText(p.label, p.x - 8, p.y - 10);
      });

      // Exceptional label
      ctx.fillStyle = 'rgba(244, 63, 94, 0.6)';
      ctx.font = '11px sans-serif';
      ctx.fillText('Exceptional algebras', 14, 310);

      // Info popup if selected
      if (selectedAlgebra) {
        const selPoint = points.find((p) => p.label === selectedAlgebra);
        if (selPoint) {
          const popX = Math.min(popupPos.x + 15, WIDTH - 280);
          const popY = Math.max(popupPos.y - 40, 20);

          ctx.fillStyle = 'rgba(20, 20, 40, 0.95)';
          ctx.fillRect(popX, popY, 260, 55);
          ctx.strokeStyle = 'rgba(244, 63, 94, 0.5)';
          ctx.lineWidth = 1;
          ctx.strokeRect(popX, popY, 260, 55);

          ctx.fillStyle = dotColors[selPoint.family];
          ctx.font = 'bold 13px monospace';
          ctx.fillText(selPoint.label, popX + 8, popY + 18);

          ctx.fillStyle = 'rgba(255, 255, 255, 0.7)';
          ctx.font = '11px sans-serif';
          ctx.fillText(selPoint.description, popX + 8, popY + 34);

          ctx.fillStyle = 'rgba(255, 255, 255, 0.4)';
          ctx.font = '10px monospace';
          ctx.fillText(`dim = ${selPoint.dim}`, popX + 8, popY + 48);
        }
      }

      animRef.current = requestAnimationFrame(draw);
    };

    draw();
    return () => cancelAnimationFrame(animRef.current);
  }, [selectedAlgebra, popupPos]);

  return (
    <div className="bg-gray-900 rounded-lg overflow-hidden">
      <canvas
        ref={canvasRef}
        width={WIDTH}
        height={HEIGHT}
        className="w-full cursor-pointer"
        onClick={handleClick}
      />
      <div className="p-3 flex items-center gap-4 text-sm">
        <span className="text-gray-500">Click any dot for details</span>
        <span className="text-gray-600">|</span>
        <span className="text-blue-400 text-xs">An</span>
        <span className="text-green-400 text-xs">Bn</span>
        <span className="text-yellow-400 text-xs">Cn</span>
        <span className="text-purple-400 text-xs">Dn</span>
        <span className="text-rose-400 text-xs">Exceptional</span>
      </div>
    </div>
  );
}
