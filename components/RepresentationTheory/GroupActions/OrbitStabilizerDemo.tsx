'use client';

import React, { useRef, useEffect, useState, useCallback } from 'react';
import { ToggleButton } from '@/components/shared/DemoControls';

const W = 700;
const H = 480;

// D4 acting on vertices/edges/diagonals of a square
interface ActionTarget {
  name: string;
  points: { x: number; y: number; label: string }[];
  orbits: { elements: number[]; color: string }[];
  stabilizerSize: number[];
  description: string;
}

const TARGETS: ActionTarget[] = [
  {
    name: 'Vertices of Square',
    points: [
      { x: 1, y: 1, label: '1' },
      { x: -1, y: 1, label: '2' },
      { x: -1, y: -1, label: '3' },
      { x: 1, y: -1, label: '4' },
    ],
    orbits: [{ elements: [0, 1, 2, 3], color: '#f472b6' }],
    stabilizerSize: [2, 2, 2, 2],
    description: 'D₄ acts transitively: all 4 vertices are in one orbit. |orbit| x |stabilizer| = 4 x 2 = 8 = |D₄|',
  },
  {
    name: 'Edges of Square',
    points: [
      { x: 0, y: 1, label: 'top' },
      { x: -1, y: 0, label: 'left' },
      { x: 0, y: -1, label: 'bot' },
      { x: 1, y: 0, label: 'right' },
    ],
    orbits: [{ elements: [0, 1, 2, 3], color: '#a78bfa' }],
    stabilizerSize: [2, 2, 2, 2],
    description: 'D₄ acts transitively on edges too. |orbit| x |stabilizer| = 4 x 2 = 8 = |D₄|',
  },
  {
    name: 'Diagonals of Square',
    points: [
      { x: 0.3, y: 0.3, label: 'd1' },
      { x: -0.3, y: 0.3, label: 'd2' },
    ],
    orbits: [{ elements: [0, 1], color: '#22d3ee' }],
    stabilizerSize: [4, 4],
    description: 'Only 2 diagonals, so the orbit has 2 elements. |orbit| x |stabilizer| = 2 x 4 = 8 = |D₄|',
  },
  {
    name: 'Center of Square',
    points: [
      { x: 0, y: 0, label: 'O' },
    ],
    orbits: [{ elements: [0], color: '#34d399' }],
    stabilizerSize: [8],
    description: 'The center is fixed by ALL elements of D₄. |orbit| x |stabilizer| = 1 x 8 = 8 = |D₄|',
  },
];

export function OrbitStabilizerDemo() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [targetIdx, setTargetIdx] = useState(0);
  const [animAngle, setAnimAngle] = useState(0);
  const animRef = useRef<number>(0);

  const target = TARGETS[targetIdx];

  const draw = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.clearRect(0, 0, W, H);
    ctx.fillStyle = '#0a0a1a';
    ctx.fillRect(0, 0, W, H);

    // Title
    ctx.fillStyle = '#e2e8f0';
    ctx.font = '14px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(`Orbit-Stabilizer Theorem: D₄ acting on ${target.name}`, W / 2, 28);

    // Draw square outline
    const cx = 200, cy = 220, scale = 100;

    // Square
    ctx.strokeStyle = '#334155';
    ctx.lineWidth = 1.5;
    const sqVerts = [
      { x: cx + scale, y: cy - scale },
      { x: cx - scale, y: cy - scale },
      { x: cx - scale, y: cy + scale },
      { x: cx + scale, y: cy + scale },
    ];
    ctx.beginPath();
    sqVerts.forEach((v, i) => {
      if (i === 0) ctx.moveTo(v.x, v.y);
      else ctx.lineTo(v.x, v.y);
    });
    ctx.closePath();
    ctx.stroke();

    // Draw action targets with orbit coloring
    target.orbits.forEach((orbit) => {
      orbit.elements.forEach((elemIdx) => {
        const pt = target.points[elemIdx];
        const px = cx + pt.x * scale;
        const py = cy - pt.y * scale;

        // Pulse animation
        const pulse = 1 + 0.12 * Math.sin(animAngle + elemIdx * 1.5);

        // Expanding ring animation
        const ringPhase = (animAngle * 0.5 + elemIdx * 0.8) % (Math.PI * 2);
        const ringScale = 0.5 + 0.5 * Math.abs(Math.sin(ringPhase));
        ctx.strokeStyle = orbit.color + '20';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.arc(px, py, 20 + ringScale * 12, 0, Math.PI * 2);
        ctx.stroke();

        // Outer glow
        ctx.shadowColor = orbit.color;
        ctx.shadowBlur = 12;
        ctx.fillStyle = orbit.color;
        ctx.beginPath();
        ctx.arc(px, py, 11 * pulse, 0, Math.PI * 2);
        ctx.fill();
        ctx.shadowBlur = 0;

        // Inner dark circle
        ctx.fillStyle = '#0a0a1a';
        ctx.beginPath();
        ctx.arc(px, py, 7, 0, Math.PI * 2);
        ctx.fill();

        // Label
        ctx.fillStyle = orbit.color;
        ctx.font = 'bold 9px monospace';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(pt.label, px, py);
        ctx.textBaseline = 'alphabetic';
      });
    });

    // Draw orbit arrows (connecting orbit elements)
    if (target.points.length > 1) {
      const orbit = target.orbits[0];
      ctx.strokeStyle = orbit.color + '40';
      ctx.lineWidth = 1;
      ctx.setLineDash([4, 4]);
      for (let i = 0; i < orbit.elements.length; i++) {
        const j = (i + 1) % orbit.elements.length;
        const p1 = target.points[orbit.elements[i]];
        const p2 = target.points[orbit.elements[j]];
        ctx.beginPath();
        ctx.moveTo(cx + p1.x * scale, cy - p1.y * scale);
        ctx.lineTo(cx + p2.x * scale, cy - p2.y * scale);
        ctx.stroke();
      }
      ctx.setLineDash([]);
    }

    // Right panel: orbit-stabilizer breakdown
    const panelX = 420;
    const panelY = 70;

    ctx.fillStyle = '#e2e8f0';
    ctx.font = '13px sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText('Orbit-Stabilizer Theorem:', panelX, panelY);
    ctx.fillStyle = '#f472b6';
    ctx.font = '14px monospace';
    ctx.fillText('|G| = |Orb(x)| \u00B7 |Stab(x)|', panelX, panelY + 24);

    // For each point, show orbit size and stabilizer size
    ctx.fillStyle = '#94a3b8';
    ctx.font = '12px monospace';
    let rowY = panelY + 60;

    target.points.forEach((pt, i) => {
      const orbitSize = target.orbits[0].elements.length;
      const stabSize = target.stabilizerSize[i];
      const color = target.orbits[0].color;

      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.arc(panelX + 8, rowY - 4, 5, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#e2e8f0';
      ctx.textAlign = 'left';
      ctx.fillText(
        `${pt.label}: |Orb| = ${orbitSize}, |Stab| = ${stabSize}`,
        panelX + 20,
        rowY,
      );
      ctx.fillStyle = '#64748b';
      ctx.fillText(
        `  ${orbitSize} \u00B7 ${stabSize} = ${orbitSize * stabSize} = |D₄|`,
        panelX + 20,
        rowY + 16,
      );
      rowY += 40;
    });

    // Burnside's lemma teaser
    const burnsideY = 360;
    ctx.fillStyle = '#334155';
    ctx.fillRect(panelX - 10, burnsideY, 280, 60);
    ctx.strokeStyle = '#475569';
    ctx.lineWidth = 1;
    ctx.strokeRect(panelX - 10, burnsideY, 280, 60);

    ctx.fillStyle = '#fbbf24';
    ctx.font = '11px sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText("Burnside's Lemma:", panelX, burnsideY + 18);
    ctx.fillStyle = '#94a3b8';
    ctx.font = '11px monospace';
    ctx.fillText('# orbits = (1/|G|) \u2211 |Fix(g)|', panelX, burnsideY + 38);

    // Description
    ctx.fillStyle = '#94a3b8';
    ctx.font = '12px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(target.description, W / 2, H - 20);

  }, [animAngle, target]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const dpr = window.devicePixelRatio || 1;
    canvas.width = W * dpr;
    canvas.height = H * dpr;
    const ctx = canvas.getContext('2d');
    if (ctx) ctx.scale(dpr, dpr);
  }, []);

  useEffect(() => {
    const step = () => {
      setAnimAngle((prev) => prev + 0.03);
      animRef.current = requestAnimationFrame(step);
    };
    animRef.current = requestAnimationFrame(step);
    return () => cancelAnimationFrame(animRef.current);
  }, []);

  useEffect(() => {
    draw();
  }, [draw]);

  return (
    <div className="bg-card rounded-lg border border-border overflow-hidden">
      <canvas
        ref={canvasRef}
        style={{ width: W, height: H, maxWidth: '100%' }}
        className="w-full"
      />
      <div className="p-4 border-t border-border bg-muted/50">
        <div className="flex items-center gap-2 flex-wrap">
          {TARGETS.map((t, idx) => (
            <ToggleButton
              pressed={targetIdx === idx}
              onPressedChange={() => setTargetIdx(idx)}
              key={t.name}
            >
              {t.name}
            </ToggleButton>
          ))}
        </div>
        <p className="text-xs text-muted-foreground mt-2">
          The orbit-stabilizer theorem says |G| = |Orbit(x)| * |Stabilizer(x)| for any x.
          Bigger orbits mean smaller stabilizers and vice versa.
        </p>
      </div>
    </div>
  );
}
