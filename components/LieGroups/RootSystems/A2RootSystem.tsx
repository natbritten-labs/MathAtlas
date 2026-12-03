'use client';

import React, { useRef, useEffect, useState, useCallback } from 'react';
import { ActionButton } from '@/components/shared/DemoControls';

/**
 * A2 Root System. Six roots of A2 displayed as a hexagonal star.
 * Positive roots glow rose, negative roots glow blue. Click a root to apply its
 * Weyl reflection: a mirror-sweep animation shows the reflection hyperplane,
 * then all roots animate reflecting across it.
 */
export function A2RootSystem() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const animRef = useRef<number>(0);

  // The six roots of A2: alpha1, alpha2, alpha1+alpha2, and their negatives
  // Using standard 2D embedding
  const baseRoots = [
    { angle: 0, label: 'α₁', simple: true },
    { angle: Math.PI / 3, label: 'α₁+α₂', simple: false },
    { angle: (2 * Math.PI) / 3, label: 'α₂', simple: true },
    { angle: Math.PI, label: '-α₁', simple: false },
    { angle: (4 * Math.PI) / 3, label: '-(α₁+α₂)', simple: false },
    { angle: (5 * Math.PI) / 3, label: '-α₂', simple: false },
  ];

  const [roots, setRoots] = useState(baseRoots);
  const [reflectionAnim, setReflectionAnim] = useState<{
    hyperplaneAngle: number;
    progress: number;
    active: boolean;
    oldRoots: typeof baseRoots;
    newRoots: typeof baseRoots;
  } | null>(null);
  const [hoveredRoot, setHoveredRoot] = useState<number | null>(null);

  const WIDTH = 600;
  const HEIGHT = 450;
  const CX = WIDTH / 2;
  const CY = HEIGHT / 2 + 10;
  const ROOT_LEN = 130;

  const normalizeAngle = (a: number) => {
    let r = a % (2 * Math.PI);
    if (r < 0) r += 2 * Math.PI;
    return r;
  };

  const reflectAngle = (rootAngle: number, hyperplaneAngle: number) => {
    const diff = rootAngle - hyperplaneAngle;
    return normalizeAngle(hyperplaneAngle - diff);
  };

  const handleClick = useCallback(
    (e: React.MouseEvent<HTMLCanvasElement>) => {
      if (reflectionAnim?.active) return;

      const canvas = canvasRef.current;
      if (!canvas) return;
      const rect = canvas.getBoundingClientRect();
      const scaleX = WIDTH / rect.width;
      const scaleY = HEIGHT / rect.height;
      const mx = (e.clientX - rect.left) * scaleX;
      const my = (e.clientY - rect.top) * scaleY;

      // Check which root was clicked
      for (let i = 0; i < roots.length; i++) {
        const tipX = CX + ROOT_LEN * Math.cos(roots[i].angle);
        const tipY = CY - ROOT_LEN * Math.sin(roots[i].angle);
        const dist = Math.hypot(mx - tipX, my - tipY);
        if (dist < 18) {
          // Weyl reflection: hyperplane perpendicular to this root
          const hyperplaneAngle = roots[i].angle + Math.PI / 2;
          const oldRoots = roots.map((r) => ({ ...r }));
          const newRoots = roots.map((r) => ({
            ...r,
            angle: reflectAngle(r.angle, hyperplaneAngle),
          }));

          // Reassign labels based on nearest standard positions
          const standardAngles = [0, Math.PI / 3, (2 * Math.PI) / 3, Math.PI, (4 * Math.PI) / 3, (5 * Math.PI) / 3];
          const standardLabels = ['α₁', 'α₁+α₂', 'α₂', '-α₁', '-(α₁+α₂)', '-α₂'];
          const standardSimple = [true, false, true, false, false, false];

          for (const nr of newRoots) {
            let bestDist = Infinity;
            let bestIdx = 0;
            for (let s = 0; s < standardAngles.length; s++) {
              const d = Math.abs(normalizeAngle(nr.angle) - standardAngles[s]);
              const dWrap = Math.min(d, 2 * Math.PI - d);
              if (dWrap < bestDist) {
                bestDist = dWrap;
                bestIdx = s;
              }
            }
            nr.label = standardLabels[bestIdx];
            nr.simple = standardSimple[bestIdx];
          }

          setReflectionAnim({
            hyperplaneAngle,
            progress: 0,
            active: true,
            oldRoots,
            newRoots,
          });
          return;
        }
      }
    },
    [roots, reflectionAnim]
  );

  const handleMouseMove = useCallback(
    (e: React.MouseEvent<HTMLCanvasElement>) => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      const rect = canvas.getBoundingClientRect();
      const scaleX = WIDTH / rect.width;
      const scaleY = HEIGHT / rect.height;
      const mx = (e.clientX - rect.left) * scaleX;
      const my = (e.clientY - rect.top) * scaleY;

      let found: number | null = null;
      for (let i = 0; i < roots.length; i++) {
        const tipX = CX + ROOT_LEN * Math.cos(roots[i].angle);
        const tipY = CY - ROOT_LEN * Math.sin(roots[i].angle);
        if (Math.hypot(mx - tipX, my - tipY) < 18) {
          found = i;
          break;
        }
      }
      setHoveredRoot(found);
    },
    [roots]
  );

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const draw = () => {

      // Update reflection animation
      if (reflectionAnim?.active) {
        const newProgress = reflectionAnim.progress + 0.025;
        if (newProgress >= 1) {
          setRoots(reflectionAnim.newRoots);
          setReflectionAnim(null);
        } else {
          setReflectionAnim({ ...reflectionAnim, progress: newProgress });
        }
      }

      ctx.clearRect(0, 0, WIDTH, HEIGHT);
      ctx.fillStyle = '#0a0a1a';
      ctx.fillRect(0, 0, WIDTH, HEIGHT);

      // Title
      ctx.fillStyle = 'rgba(244, 63, 94, 0.9)';
      ctx.font = 'bold 15px sans-serif';
      ctx.fillText('A₂ Root System', 16, 28);
      ctx.fillStyle = 'rgba(255, 255, 255, 0.5)';
      ctx.font = '12px sans-serif';
      ctx.fillText('Click a root to apply its Weyl reflection', 16, 48);

      // Draw faint grid lines through origin
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.05)';
      ctx.lineWidth = 1;
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI;
        ctx.beginPath();
        ctx.moveTo(CX + 200 * Math.cos(a), CY - 200 * Math.sin(a));
        ctx.lineTo(CX - 200 * Math.cos(a), CY + 200 * Math.sin(a));
        ctx.stroke();
      }

      // Origin
      ctx.fillStyle = 'rgba(255, 255, 255, 0.3)';
      ctx.beginPath();
      ctx.arc(CX, CY, 3, 0, 2 * Math.PI);
      ctx.fill();

      // Determine current display roots
      let displayRoots = roots;
      if (reflectionAnim?.active) {
        displayRoots = reflectionAnim.oldRoots.map((old, i) => {
          const target = reflectionAnim.newRoots[i];
          const t = reflectionAnim.progress;
          const ease = t * t * (3 - 2 * t); // smoothstep
          // Interpolate angle (shortest path)
          let diff = target.angle - old.angle;
          if (diff > Math.PI) diff -= 2 * Math.PI;
          if (diff < -Math.PI) diff += 2 * Math.PI;
          return { ...old, angle: old.angle + diff * ease };
        });
      }

      // Draw reflection hyperplane during animation
      if (reflectionAnim?.active) {
        const hAngle = reflectionAnim.hyperplaneAngle;
        const alpha = Math.sin(reflectionAnim.progress * Math.PI) * 0.6;
        ctx.strokeStyle = `rgba(255, 255, 100, ${alpha})`;
        ctx.lineWidth = 2;
        ctx.setLineDash([8, 4]);
        ctx.beginPath();
        ctx.moveTo(CX + 200 * Math.cos(hAngle), CY - 200 * Math.sin(hAngle));
        ctx.lineTo(CX - 200 * Math.cos(hAngle), CY + 200 * Math.sin(hAngle));
        ctx.stroke();
        ctx.setLineDash([]);

        // Label
        ctx.fillStyle = `rgba(255, 255, 100, ${alpha})`;
        ctx.font = '11px monospace';
        ctx.fillText('reflection hyperplane', CX + 160 * Math.cos(hAngle) - 60, CY - 160 * Math.sin(hAngle));
      }

      // Draw each root
      for (let i = 0; i < displayRoots.length; i++) {
        const root = displayRoots[i];
        const angle = root.angle;
        const tipX = CX + ROOT_LEN * Math.cos(angle);
        const tipY = CY - ROOT_LEN * Math.sin(angle);

        // Determine if positive (angle in [0, pi)) or negative
        const normA = normalizeAngle(angle);
        const isPositive = normA < Math.PI - 0.01 || normA < 0.01;
        const color = isPositive ? '#f43f5e' : '#60a5fa';
        const glowColor = isPositive ? 'rgba(244, 63, 94,' : 'rgba(96, 165, 250,';

        const isHovered = hoveredRoot === i && !reflectionAnim?.active;
        const isSimple = root.simple;

        // Glow
        const glowRadius = isHovered ? 25 : isSimple ? 18 : 14;
        const glowAlpha = isHovered ? 0.5 : isSimple ? 0.35 : 0.2;
        const grd = ctx.createRadialGradient(tipX, tipY, 0, tipX, tipY, glowRadius);
        grd.addColorStop(0, `${glowColor}${glowAlpha})`);
        grd.addColorStop(1, `${glowColor}0)`);
        ctx.fillStyle = grd;
        ctx.beginPath();
        ctx.arc(tipX, tipY, glowRadius, 0, 2 * Math.PI);
        ctx.fill();

        // Root vector line
        ctx.strokeStyle = color;
        ctx.lineWidth = isSimple ? 2.5 : 1.8;
        ctx.beginPath();
        ctx.moveTo(CX, CY);
        ctx.lineTo(tipX, tipY);
        ctx.stroke();

        // Arrowhead
        const arrowSize = 10;
        const a1 = angle + Math.PI + 0.3;
        const a2 = angle + Math.PI - 0.3;
        ctx.fillStyle = color;
        ctx.beginPath();
        ctx.moveTo(tipX, tipY);
        ctx.lineTo(tipX + arrowSize * Math.cos(a1), tipY - arrowSize * Math.sin(a1));
        ctx.lineTo(tipX + arrowSize * Math.cos(a2), tipY - arrowSize * Math.sin(a2));
        ctx.closePath();
        ctx.fill();

        // Tip dot
        ctx.fillStyle = color;
        ctx.beginPath();
        ctx.arc(tipX, tipY, isHovered ? 7 : 5, 0, 2 * Math.PI);
        ctx.fill();

        // Simple root highlight ring
        if (isSimple) {
          ctx.strokeStyle = `${glowColor}0.5)`;
          ctx.lineWidth = 1.5;
          ctx.beginPath();
          ctx.arc(tipX, tipY, 12, 0, 2 * Math.PI);
          ctx.stroke();
        }

        // Label
        const labelDist = ROOT_LEN + 22;
        const lx = CX + labelDist * Math.cos(angle);
        const ly = CY - labelDist * Math.sin(angle);
        ctx.fillStyle = isSimple ? '#fff' : 'rgba(255,255,255,0.65)';
        ctx.font = isSimple ? 'bold 12px monospace' : '11px monospace';
        ctx.textAlign = 'center';
        ctx.fillText(root.label, lx, ly + 4);
        ctx.textAlign = 'left';
      }

      // Legend
      ctx.fillStyle = '#f43f5e';
      ctx.beginPath();
      ctx.arc(20, HEIGHT - 55, 5, 0, 2 * Math.PI);
      ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.6)';
      ctx.font = '11px sans-serif';
      ctx.fillText('Positive roots', 32, HEIGHT - 51);

      ctx.fillStyle = '#60a5fa';
      ctx.beginPath();
      ctx.arc(20, HEIGHT - 35, 5, 0, 2 * Math.PI);
      ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.6)';
      ctx.fillText('Negative roots', 32, HEIGHT - 31);

      ctx.strokeStyle = 'rgba(255,255,255,0.4)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(20, HEIGHT - 15, 5, 0, 2 * Math.PI);
      ctx.stroke();
      ctx.fillStyle = 'rgba(255,255,255,0.6)';
      ctx.fillText('Simple roots (ringed)', 32, HEIGHT - 11);

      animRef.current = requestAnimationFrame(draw);
    };

    draw();
    return () => cancelAnimationFrame(animRef.current);
  }, [roots, reflectionAnim, hoveredRoot]);

  return (
    <div className="bg-gray-900 rounded-lg overflow-hidden">
      <canvas
        ref={canvasRef}
        width={WIDTH}
        height={HEIGHT}
        className="w-full cursor-pointer"
        onClick={handleClick}
        onMouseMove={handleMouseMove}
      />
      <div className="p-3 flex items-center gap-4 text-sm">
        <ActionButton
          onClick={() => {
            setRoots(baseRoots);
            setReflectionAnim(null);
          }}
        >
          Reset
        </ActionButton>
        <span className="text-gray-500 text-xs">
          Click any root arrow tip to apply its Weyl reflection
        </span>
      </div>
    </div>
  );
}
