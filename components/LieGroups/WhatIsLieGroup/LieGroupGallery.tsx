'use client';

import React, { useRef, useEffect, useState } from 'react';
import { fillMathText } from '@/lib/math-text';

interface GroupCard {
  name: string;
  symbol: string;
  dim: number;
  compact: boolean;
  description: string;
  color: string;
  subgroupOf?: string[];
}

const GROUPS: GroupCard[] = [
  {
    name: 'U(1)',
    symbol: 'U(1)',
    dim: 1,
    compact: true,
    description: 'Complex phases e^{iθ} — the circle group',
    color: '#60a5fa',
  },
  {
    name: 'SO(2)',
    symbol: 'SO(2)',
    dim: 1,
    compact: true,
    description: '2D rotations — isomorphic to U(1)',
    color: '#4ade80',
    subgroupOf: ['SO(3)', 'GL(2,R)'],
  },
  {
    name: 'SO(3)',
    symbol: 'SO(3)',
    dim: 3,
    compact: true,
    description: '3D rotations — the ball with antipodal identification',
    color: '#f43f5e',
  },
  {
    name: 'SU(2)',
    symbol: 'SU(2)',
    dim: 3,
    compact: true,
    description: 'Unit quaternions — double covers SO(3)',
    color: '#c084fc',
  },
  {
    name: 'GL(2,R)',
    symbol: 'GL(2,ℝ)',
    dim: 4,
    compact: false,
    description: 'All invertible 2×2 real matrices',
    color: '#f59e0b',
  },
];

/**
 * Lie Group Gallery — card-based catalog with animated mini-visualizations
 * and subgroup arrows forming a constellation layout.
 */
export function LieGroupGallery() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const animRef = useRef<number>(0);
  const [selectedGroup, setSelectedGroup] = useState<string | null>(null);

  const WIDTH = 600;
  const HEIGHT = 420;

  // Card positions in constellation layout
  const positions: Record<string, { x: number; y: number }> = {
    'U(1)': { x: 100, y: 80 },
    'SO(2)': { x: 100, y: 230 },
    'SO(3)': { x: 300, y: 230 },
    'SU(2)': { x: 300, y: 80 },
    'GL(2,R)': { x: 500, y: 155 },
  };

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let time = 0;

    const drawMiniViz = (name: string, x: number, y: number, t: number) => {
      const r = 18;
      ctx.save();
      ctx.translate(x, y + 30);

      switch (name) {
        case 'U(1)':
        case 'SO(2)': {
          // Rotating point on circle
          const angle = t * 1.5;
          ctx.strokeStyle = 'rgba(255,255,255,0.2)';
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.arc(0, 0, r, 0, 2 * Math.PI);
          ctx.stroke();
          ctx.fillStyle = name === 'U(1)' ? '#60a5fa' : '#4ade80';
          ctx.beginPath();
          ctx.arc(r * Math.cos(angle), -r * Math.sin(angle), 4, 0, 2 * Math.PI);
          ctx.fill();
          break;
        }
        case 'SO(3)': {
          // Rotating ball
          ctx.strokeStyle = 'rgba(244, 63, 94, 0.3)';
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.arc(0, 0, r, 0, 2 * Math.PI);
          ctx.stroke();
          // Axis line
          const ax = Math.cos(t * 0.7) * r * 0.8;
          const ay = Math.sin(t * 0.7) * r * 0.8;
          ctx.strokeStyle = '#f43f5e';
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.moveTo(-ax, -ay);
          ctx.lineTo(ax, ay);
          ctx.stroke();
          break;
        }
        case 'SU(2)': {
          // Sphere with extra loop
          ctx.strokeStyle = 'rgba(192, 132, 252, 0.3)';
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.arc(0, 0, r, 0, 2 * Math.PI);
          ctx.stroke();
          ctx.beginPath();
          ctx.ellipse(0, 0, r, r * 0.4, t * 0.5, 0, 2 * Math.PI);
          ctx.strokeStyle = '#c084fc';
          ctx.stroke();
          break;
        }
        case 'GL(2,R)': {
          // Grid transformation
          ctx.strokeStyle = 'rgba(245, 158, 11, 0.3)';
          ctx.lineWidth = 1;
          for (let i = -1; i <= 1; i++) {
            const stretch = 1 + 0.3 * Math.sin(t);
            ctx.beginPath();
            ctx.moveTo(-r, i * r * 0.6 * stretch);
            ctx.lineTo(r, i * r * 0.6 * stretch);
            ctx.stroke();
            ctx.beginPath();
            ctx.moveTo(i * r * 0.6, -r);
            ctx.lineTo(i * r * 0.6, r);
            ctx.stroke();
          }
          break;
        }
      }

      ctx.restore();
    };

    const draw = () => {
      time += 0.016;
      ctx.clearRect(0, 0, WIDTH, HEIGHT);

      ctx.fillStyle = '#0a0a1a';
      ctx.fillRect(0, 0, WIDTH, HEIGHT);

      // Draw subgroup arrows
      const arrows: [string, string][] = [
        ['SO(2)', 'SO(3)'],
        ['U(1)', 'SU(2)'],
        ['SO(2)', 'GL(2,R)'],
      ];

      for (const [from, to] of arrows) {
        const p1 = positions[from];
        const p2 = positions[to];
        if (!p1 || !p2) continue;

        ctx.strokeStyle = 'rgba(255,255,255,0.1)';
        ctx.lineWidth = 1;
        ctx.setLineDash([4, 6]);
        ctx.beginPath();
        ctx.moveTo(p1.x, p1.y);
        ctx.lineTo(p2.x, p2.y);
        ctx.stroke();
        ctx.setLineDash([]);

        // Arrow head
        const dx = p2.x - p1.x;
        const dy = p2.y - p1.y;
        const len = Math.sqrt(dx * dx + dy * dy);
        const ux = dx / len;
        const uy = dy / len;
        const midX = (p1.x + p2.x) / 2;
        const midY = (p1.y + p2.y) / 2;

        ctx.fillStyle = 'rgba(255,255,255,0.15)';
        ctx.beginPath();
        ctx.moveTo(midX + ux * 6, midY + uy * 6);
        ctx.lineTo(midX - ux * 2 - uy * 4, midY - uy * 2 + ux * 4);
        ctx.lineTo(midX - ux * 2 + uy * 4, midY - uy * 2 - ux * 4);
        ctx.closePath();
        ctx.fill();
      }

      // Draw group cards
      for (const group of GROUPS) {
        const pos = positions[group.name];
        if (!pos) continue;

        const isSelected = selectedGroup === group.name;
        const cardW = 130;
        const cardH = 90;

        // Card background
        ctx.fillStyle = isSelected ? 'rgba(255,255,255,0.08)' : 'rgba(255,255,255,0.03)';
        ctx.strokeStyle = isSelected ? group.color : 'rgba(255,255,255,0.1)';
        ctx.lineWidth = isSelected ? 2 : 1;
        ctx.beginPath();
        ctx.roundRect(pos.x - cardW / 2, pos.y - cardH / 2, cardW, cardH, 8);
        ctx.fill();
        ctx.stroke();

        // Group symbol
        ctx.fillStyle = group.color;
        ctx.font = 'bold 16px monospace';
        ctx.textAlign = 'center';
        fillMathText(ctx, group.symbol, pos.x, pos.y - 20);

        // Dimension
        ctx.fillStyle = 'rgba(255,255,255,0.4)';
        ctx.font = '10px monospace';
        fillMathText(ctx, `dim = ${group.dim}`, pos.x, pos.y - 5);
        fillMathText(ctx, group.compact ? 'compact' : 'non-compact', pos.x, pos.y + 8);

        // Mini visualization
        drawMiniViz(group.name, pos.x, pos.y, time);

        ctx.textAlign = 'left';
      }

      // Info panel for selected group
      if (selectedGroup) {
        const group = GROUPS.find((g) => g.name === selectedGroup);
        if (group) {
          ctx.fillStyle = 'rgba(255,255,255,0.6)';
          ctx.font = '12px sans-serif';
          fillMathText(ctx, group.description, 15, HEIGHT - 20);
        }
      }

      animRef.current = requestAnimationFrame(draw);
    };

    draw();
    return () => cancelAnimationFrame(animRef.current);
  }, [selectedGroup]);

  const handleClick = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const scaleX = WIDTH / rect.width;
    const scaleY = HEIGHT / rect.height;
    const mx = (e.clientX - rect.left) * scaleX;
    const my = (e.clientY - rect.top) * scaleY;

    for (const group of GROUPS) {
      const pos = positions[group.name];
      if (!pos) continue;
      if (Math.abs(mx - pos.x) < 65 && Math.abs(my - pos.y) < 45) {
        setSelectedGroup(selectedGroup === group.name ? null : group.name);
        return;
      }
    }
    setSelectedGroup(null);
  };

  return (
    <div className="bg-gray-900 rounded-lg overflow-hidden">
      <canvas
        ref={canvasRef}
        width={WIDTH}
        height={HEIGHT}
        className="w-full cursor-pointer"
        onClick={handleClick}
      />
      <div className="p-3 text-sm text-gray-400">
        Click a group card for details. Dashed arrows show subgroup relationships.
      </div>
    </div>
  );
}
