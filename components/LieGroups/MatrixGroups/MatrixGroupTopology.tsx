'use client';

import React, { useRef, useEffect, useState } from 'react';

interface GroupInfo {
  name: string;
  symbol: string;
  connectedComponents: number;
  compact: boolean;
  fundamentalGroup: string;
  dimension: number;
  description: string;
}

const GROUPS: Record<string, GroupInfo> = {
  'SO(2)': {
    name: 'SO(2)',
    symbol: 'SO(2)',
    connectedComponents: 1,
    compact: true,
    fundamentalGroup: 'Z',
    dimension: 1,
    description: 'Special orthogonal group in 2D — rotations of the plane. Topologically a circle S\u00B9.',
  },
  'SO(3)': {
    name: 'SO(3)',
    symbol: 'SO(3)',
    connectedComponents: 1,
    compact: true,
    fundamentalGroup: 'Z/2Z',
    dimension: 3,
    description: 'Rotations of 3-space. Topologically RP\u00B3 (real projective 3-space). Double covered by SU(2).',
  },
  'SU(2)': {
    name: 'SU(2)',
    symbol: 'SU(2)',
    connectedComponents: 1,
    compact: true,
    fundamentalGroup: '{e}',
    dimension: 3,
    description: 'Special unitary group — unit quaternions. Topologically the 3-sphere S\u00B3. Simply connected.',
  },
  'O(2)': {
    name: 'O(2)',
    symbol: 'O(2)',
    connectedComponents: 2,
    compact: true,
    fundamentalGroup: 'Z',
    dimension: 1,
    description: 'Orthogonal group in 2D — rotations and reflections. Two connected components (det = \u00B11).',
  },
  'GL(2,R)': {
    name: 'GL(2,R)',
    symbol: 'GL(2,\u211D)',
    connectedComponents: 2,
    compact: false,
    fundamentalGroup: 'Z',
    dimension: 4,
    description: 'General linear group — all invertible 2\u00D72 real matrices. Two components (det > 0 and det < 0).',
  },
  'SL(2,R)': {
    name: 'SL(2,R)',
    symbol: 'SL(2,\u211D)',
    connectedComponents: 1,
    compact: false,
    fundamentalGroup: 'Z',
    dimension: 3,
    description: 'Special linear group — 2\u00D72 real matrices with det = 1. Diffeomorphic to S\u00B9 \u00D7 \u211D\u00B2.',
  },
};

const GROUP_KEYS = Object.keys(GROUPS);

/**
 * Matrix Group Topology — select a classical group and see its topological
 * properties alongside an animated geometric representation.
 */
export function MatrixGroupTopology() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const animRef = useRef<number>(0);
  const [selected, setSelected] = useState('SO(2)');

  const WIDTH = 550;
  const HEIGHT = 400;

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let time = 0;
    const group = GROUPS[selected];

    const draw = () => {
      time += 0.012;
      ctx.clearRect(0, 0, WIDTH, HEIGHT);

      // Background
      ctx.fillStyle = '#0a0a1a';
      ctx.fillRect(0, 0, WIDTH, HEIGHT);

      // === Left panel: topology info ===
      const infoX = 20;
      let infoY = 30;

      ctx.fillStyle = '#f43f5e';
      ctx.font = 'bold 20px monospace';
      ctx.fillText(group.symbol, infoX, infoY);
      infoY += 30;

      ctx.fillStyle = 'rgba(255, 255, 255, 0.7)';
      ctx.font = '12px sans-serif';

      const props = [
        { label: 'Dimension', value: group.dimension.toString() },
        { label: 'Compact', value: group.compact ? 'Yes' : 'No' },
        { label: 'Connected components', value: group.connectedComponents.toString() },
        { label: 'Fundamental group', value: '\u03C0\u2081 = ' + group.fundamentalGroup },
      ];

      for (const prop of props) {
        ctx.fillStyle = 'rgba(255, 255, 255, 0.45)';
        ctx.font = '11px sans-serif';
        ctx.fillText(prop.label, infoX, infoY);

        ctx.fillStyle = '#fff';
        ctx.font = '13px monospace';
        ctx.fillText(prop.value, infoX + 150, infoY);
        infoY += 24;
      }

      // Description text (wrap manually)
      infoY += 12;
      ctx.fillStyle = 'rgba(255, 255, 255, 0.5)';
      ctx.font = '11px sans-serif';
      const words = group.description.split(' ');
      let line = '';
      const maxLineW = 210;
      for (const word of words) {
        const test = line + word + ' ';
        if (ctx.measureText(test).width > maxLineW && line.length > 0) {
          ctx.fillText(line.trim(), infoX, infoY);
          infoY += 16;
          line = word + ' ';
        } else {
          line = test;
        }
      }
      if (line.trim().length > 0) {
        ctx.fillText(line.trim(), infoX, infoY);
      }

      // === Right panel: animated representation ===
      const vizCX = 400;
      const vizCY = 200;
      const vizR = 100;

      switch (selected) {
        case 'SO(2)': {
          // Rotating point on a circle
          ctx.strokeStyle = 'rgba(244, 63, 94, 0.3)';
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.arc(vizCX, vizCY, vizR, 0, 2 * Math.PI);
          ctx.stroke();

          // Rotating point
          const angle = time * 1.2;
          const px = vizCX + vizR * Math.cos(angle);
          const py = vizCY - vizR * Math.sin(angle);

          // Trail
          for (let i = 0; i < 20; i++) {
            const ta = angle - i * 0.15;
            const tx = vizCX + vizR * Math.cos(ta);
            const ty = vizCY - vizR * Math.sin(ta);
            const alpha = (1 - i / 20) * 0.3;
            ctx.fillStyle = `rgba(244, 63, 94, ${alpha})`;
            ctx.beginPath();
            ctx.arc(tx, ty, 3 - i * 0.1, 0, 2 * Math.PI);
            ctx.fill();
          }

          // Main point with glow
          const grd = ctx.createRadialGradient(px, py, 0, px, py, 15);
          grd.addColorStop(0, 'rgba(244, 63, 94, 0.6)');
          grd.addColorStop(1, 'rgba(244, 63, 94, 0)');
          ctx.fillStyle = grd;
          ctx.beginPath();
          ctx.arc(px, py, 15, 0, 2 * Math.PI);
          ctx.fill();

          ctx.fillStyle = '#f43f5e';
          ctx.beginPath();
          ctx.arc(px, py, 5, 0, 2 * Math.PI);
          ctx.fill();

          // Label
          ctx.fillStyle = 'rgba(255, 255, 255, 0.4)';
          ctx.font = '10px sans-serif';
          ctx.textAlign = 'center';
          ctx.fillText('S\u00B9 \u2245 SO(2)', vizCX, vizCY + vizR + 25);
          ctx.textAlign = 'left';
          break;
        }

        case 'SO(3)': {
          // Ball with identified antipodal boundary
          // Draw the ball
          for (let layer = 20; layer >= 0; layer--) {
            const r = (layer / 20) * vizR;
            const norm = layer / 20;
            const alpha = 0.03 + norm * 0.02;
            ctx.fillStyle = `rgba(244, 63, 94, ${alpha})`;
            ctx.beginPath();
            ctx.arc(vizCX, vizCY, r, 0, 2 * Math.PI);
            ctx.fill();
          }

          // Boundary with antipodal shimmer
          ctx.strokeStyle = 'rgba(244, 63, 94, 0.4)';
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.arc(vizCX, vizCY, vizR, 0, 2 * Math.PI);
          ctx.stroke();

          for (let i = 0; i < 6; i++) {
            const a = (i / 6) * Math.PI + time * 0.5;
            const sx = vizCX + vizR * Math.cos(a);
            const sy = vizCY + vizR * Math.sin(a);
            const ax = vizCX - vizR * Math.cos(a);
            const ay = vizCY - vizR * Math.sin(a);

            // Shimmer dots
            const shimmer = 0.4 + 0.3 * Math.sin(time * 2 + i);
            ctx.fillStyle = `rgba(244, 63, 94, ${shimmer})`;
            ctx.beginPath();
            ctx.arc(sx, sy, 4, 0, 2 * Math.PI);
            ctx.fill();
            ctx.beginPath();
            ctx.arc(ax, ay, 4, 0, 2 * Math.PI);
            ctx.fill();

            // Connecting dashed line
            ctx.strokeStyle = `rgba(244, 63, 94, ${shimmer * 0.3})`;
            ctx.setLineDash([3, 6]);
            ctx.beginPath();
            ctx.moveTo(sx, sy);
            ctx.lineTo(ax, ay);
            ctx.stroke();
            ctx.setLineDash([]);
          }

          // Identity at center
          ctx.fillStyle = '#fff';
          ctx.beginPath();
          ctx.arc(vizCX, vizCY, 3, 0, 2 * Math.PI);
          ctx.fill();

          ctx.fillStyle = 'rgba(255, 255, 255, 0.4)';
          ctx.font = '10px sans-serif';
          ctx.textAlign = 'center';
          ctx.fillText('RP\u00B3 (ball, antipodal ~ identified)', vizCX, vizCY + vizR + 25);
          ctx.textAlign = 'left';
          break;
        }

        case 'SU(2)': {
          // 3-sphere representation - circle with equatorial great circle
          ctx.strokeStyle = 'rgba(192, 132, 252, 0.3)';
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.arc(vizCX, vizCY, vizR, 0, 2 * Math.PI);
          ctx.stroke();

          // Equatorial ellipse rotates
          ctx.strokeStyle = 'rgba(192, 132, 252, 0.5)';
          ctx.lineWidth = 1.5;
          ctx.beginPath();
          ctx.ellipse(vizCX, vizCY, vizR, vizR * 0.35, time * 0.4, 0, 2 * Math.PI);
          ctx.stroke();

          // Another great circle perpendicular
          ctx.strokeStyle = 'rgba(192, 132, 252, 0.3)';
          ctx.beginPath();
          ctx.ellipse(vizCX, vizCY, vizR * 0.35, vizR, time * 0.4, 0, 2 * Math.PI);
          ctx.stroke();

          // Moving point on the sphere
          const angle = time * 0.8;
          const px = vizCX + vizR * Math.cos(angle);
          const py = vizCY - vizR * 0.35 * Math.sin(angle);

          const grd = ctx.createRadialGradient(px, py, 0, px, py, 12);
          grd.addColorStop(0, 'rgba(192, 132, 252, 0.6)');
          grd.addColorStop(1, 'rgba(192, 132, 252, 0)');
          ctx.fillStyle = grd;
          ctx.beginPath();
          ctx.arc(px, py, 12, 0, 2 * Math.PI);
          ctx.fill();

          ctx.fillStyle = '#c084fc';
          ctx.beginPath();
          ctx.arc(px, py, 4, 0, 2 * Math.PI);
          ctx.fill();

          // Gentle volume glow
          for (let layer = 15; layer >= 0; layer--) {
            const r = (layer / 15) * vizR;
            ctx.fillStyle = `rgba(192, 132, 252, ${0.01})`;
            ctx.beginPath();
            ctx.arc(vizCX, vizCY, r, 0, 2 * Math.PI);
            ctx.fill();
          }

          ctx.fillStyle = 'rgba(255, 255, 255, 0.4)';
          ctx.font = '10px sans-serif';
          ctx.textAlign = 'center';
          ctx.fillText('S\u00B3 (simply connected)', vizCX, vizCY + vizR + 25);
          ctx.textAlign = 'left';
          break;
        }

        case 'O(2)': {
          // Two circles representing two components (det=+1, det=-1)
          const sep = 15;

          // Component 1: det=+1 (rotations) - top circle
          ctx.strokeStyle = 'rgba(96, 165, 250, 0.5)';
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.arc(vizCX, vizCY - sep, vizR * 0.7, 0, 2 * Math.PI);
          ctx.stroke();

          const a1 = time * 1.2;
          ctx.fillStyle = '#60a5fa';
          ctx.beginPath();
          ctx.arc(
            vizCX + vizR * 0.7 * Math.cos(a1),
            vizCY - sep - vizR * 0.7 * Math.sin(a1),
            4, 0, 2 * Math.PI
          );
          ctx.fill();

          ctx.fillStyle = 'rgba(96, 165, 250, 0.5)';
          ctx.font = '10px monospace';
          ctx.textAlign = 'center';
          ctx.fillText('det = +1', vizCX, vizCY - sep - vizR * 0.7 - 10);

          // Component 2: det=-1 (reflections) - bottom circle
          ctx.strokeStyle = 'rgba(245, 158, 11, 0.5)';
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.arc(vizCX, vizCY + sep, vizR * 0.7, 0, 2 * Math.PI);
          ctx.stroke();

          const a2 = -time * 1.2;
          ctx.fillStyle = '#f59e0b';
          ctx.beginPath();
          ctx.arc(
            vizCX + vizR * 0.7 * Math.cos(a2),
            vizCY + sep - vizR * 0.7 * Math.sin(a2),
            4, 0, 2 * Math.PI
          );
          ctx.fill();

          ctx.fillStyle = 'rgba(245, 158, 11, 0.5)';
          ctx.font = '10px monospace';
          ctx.fillText('det = \u22121', vizCX, vizCY + sep + vizR * 0.7 + 18);
          ctx.textAlign = 'left';
          break;
        }

        case 'GL(2,R)': {
          // Two blobs for the two connected components
          // det > 0 component
          ctx.fillStyle = 'rgba(96, 165, 250, 0.08)';
          ctx.beginPath();
          ctx.ellipse(vizCX - 15, vizCY, vizR * 0.75, vizR * 0.9, 0, 0, 2 * Math.PI);
          ctx.fill();
          ctx.strokeStyle = 'rgba(96, 165, 250, 0.3)';
          ctx.lineWidth = 1.5;
          ctx.stroke();

          // det < 0 component
          ctx.fillStyle = 'rgba(245, 158, 11, 0.06)';
          ctx.beginPath();
          ctx.ellipse(vizCX + 15, vizCY, vizR * 0.75, vizR * 0.9, 0, 0, 2 * Math.PI);
          ctx.fill();
          ctx.strokeStyle = 'rgba(245, 158, 11, 0.3)';
          ctx.lineWidth = 1.5;
          ctx.stroke();

          // Animated particles in each component
          for (let i = 0; i < 8; i++) {
            const t = time * 0.5 + (i / 8) * 2 * Math.PI;
            const wobbleX = Math.cos(t) * vizR * 0.4 + Math.sin(t * 1.7) * 15;
            const wobbleY = Math.sin(t) * vizR * 0.5 + Math.cos(t * 1.3) * 10;

            // Positive component particle
            ctx.fillStyle = `rgba(96, 165, 250, ${0.3 + 0.2 * Math.sin(t)})`;
            ctx.beginPath();
            ctx.arc(vizCX - 15 + wobbleX, vizCY + wobbleY, 3, 0, 2 * Math.PI);
            ctx.fill();

            // Negative component particle
            ctx.fillStyle = `rgba(245, 158, 11, ${0.3 + 0.2 * Math.cos(t)})`;
            ctx.beginPath();
            ctx.arc(vizCX + 15 - wobbleX, vizCY - wobbleY, 3, 0, 2 * Math.PI);
            ctx.fill();
          }

          // Gap line (det=0 boundary)
          ctx.strokeStyle = 'rgba(255, 255, 255, 0.15)';
          ctx.setLineDash([4, 4]);
          ctx.beginPath();
          ctx.moveTo(vizCX, vizCY - vizR);
          ctx.lineTo(vizCX, vizCY + vizR);
          ctx.stroke();
          ctx.setLineDash([]);

          ctx.fillStyle = 'rgba(96, 165, 250, 0.5)';
          ctx.font = '10px monospace';
          ctx.textAlign = 'center';
          ctx.fillText('det > 0', vizCX - 45, vizCY + vizR + 18);
          ctx.fillStyle = 'rgba(245, 158, 11, 0.5)';
          ctx.fillText('det < 0', vizCX + 45, vizCY + vizR + 18);
          ctx.fillStyle = 'rgba(255, 255, 255, 0.3)';
          ctx.font = '10px sans-serif';
          ctx.fillText('non-compact, open in M\u2082(\u211D)', vizCX, vizCY + vizR + 35);
          ctx.textAlign = 'left';
          break;
        }

        case 'SL(2,R)': {
          // S1 x R^2 visualization: a circle with extending fibers
          ctx.strokeStyle = 'rgba(74, 222, 128, 0.4)';
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.arc(vizCX, vizCY, vizR * 0.5, 0, 2 * Math.PI);
          ctx.stroke();

          // Draw "fibers" extending from the circle (R^2 directions)
          for (let i = 0; i < 16; i++) {
            const a = (i / 16) * 2 * Math.PI + time * 0.3;
            const bx = vizCX + vizR * 0.5 * Math.cos(a);
            const by = vizCY + vizR * 0.5 * Math.sin(a);

            // Fiber extends outward
            const fiberLen = vizR * 0.45 * (0.7 + 0.3 * Math.sin(time + i));
            const ex = bx + fiberLen * Math.cos(a);
            const ey = by + fiberLen * Math.sin(a);

            ctx.strokeStyle = `rgba(74, 222, 128, ${0.1 + 0.05 * Math.sin(time + i)})`;
            ctx.lineWidth = 1;
            ctx.beginPath();
            ctx.moveTo(bx, by);
            ctx.lineTo(ex, ey);
            ctx.stroke();
          }

          // Moving point on the circle
          const angle = time * 0.8;
          const px = vizCX + vizR * 0.5 * Math.cos(angle);
          const py = vizCY + vizR * 0.5 * Math.sin(angle);

          const grd = ctx.createRadialGradient(px, py, 0, px, py, 10);
          grd.addColorStop(0, 'rgba(74, 222, 128, 0.6)');
          grd.addColorStop(1, 'rgba(74, 222, 128, 0)');
          ctx.fillStyle = grd;
          ctx.beginPath();
          ctx.arc(px, py, 10, 0, 2 * Math.PI);
          ctx.fill();

          ctx.fillStyle = '#4ade80';
          ctx.beginPath();
          ctx.arc(px, py, 4, 0, 2 * Math.PI);
          ctx.fill();

          ctx.fillStyle = 'rgba(255, 255, 255, 0.4)';
          ctx.font = '10px sans-serif';
          ctx.textAlign = 'center';
          ctx.fillText('S\u00B9 \u00D7 \u211D\u00B2 (non-compact)', vizCX, vizCY + vizR + 25);
          ctx.textAlign = 'left';
          break;
        }
      }

      animRef.current = requestAnimationFrame(draw);
    };

    draw();
    return () => cancelAnimationFrame(animRef.current);
  }, [selected]);

  return (
    <div className="bg-gray-900 rounded-lg overflow-hidden">
      <canvas ref={canvasRef} width={WIDTH} height={HEIGHT} className="w-full" />
      <div className="p-3 flex items-center gap-4 text-sm">
        <label className="text-gray-300 flex items-center gap-2">
          Group:
          <select
            value={selected}
            onChange={(e) => setSelected(e.target.value)}
            className="bg-gray-800 text-gray-200 border border-gray-700 rounded px-2 py-1 text-sm"
          >
            {GROUP_KEYS.map((key) => (
              <option key={key} value={key}>
                {GROUPS[key].symbol}
              </option>
            ))}
          </select>
        </label>
        <span className="text-gray-500">Select a group to explore its topology</span>
      </div>
    </div>
  );
}
