'use client';

import React, { useState, useRef, useEffect, useCallback } from 'react';
import { RotateCcw, ChevronRight } from 'lucide-react';
import { ActionButton } from '@/components/shared/DemoControls';

interface CellStep {
  label: string;
  description: string;
  type: '0-cell' | '1-cell' | '2-cell';
  boundaryWord?: string;
}

interface SpaceConfig {
  name: string;
  symbol: string;
  steps: CellStep[];
  eulerChar: number;
}

const SPACES: Record<string, SpaceConfig> = {
  sphere: {
    name: 'Sphere S²',
    symbol: 'S²',
    eulerChar: 2,
    steps: [
      { label: 'v', description: 'Place a single 0-cell (vertex)', type: '0-cell' },
      { label: 'e²', description: 'Attach a 2-cell with trivial boundary (wrap around the point)', type: '2-cell', boundaryWord: '•' },
    ],
  },
  torus: {
    name: 'Torus T²',
    symbol: 'T²',
    eulerChar: 0,
    steps: [
      { label: 'v', description: 'Place a single 0-cell (vertex)', type: '0-cell' },
      { label: 'a', description: 'Attach 1-cell "a" (a loop at v)', type: '1-cell' },
      { label: 'b', description: 'Attach 1-cell "b" (another loop at v)', type: '1-cell' },
      { label: 'e²', description: 'Attach 2-cell along boundary word aba⁻¹b⁻¹', type: '2-cell', boundaryWord: 'aba⁻¹b⁻¹' },
    ],
  },
  kleinBottle: {
    name: 'Klein Bottle',
    symbol: 'K',
    eulerChar: 0,
    steps: [
      { label: 'v', description: 'Place a single 0-cell (vertex)', type: '0-cell' },
      { label: 'a', description: 'Attach 1-cell "a" (a loop at v)', type: '1-cell' },
      { label: 'b', description: 'Attach 1-cell "b" (another loop at v)', type: '1-cell' },
      { label: 'e²', description: 'Attach 2-cell along boundary word abab⁻¹', type: '2-cell', boundaryWord: 'abab⁻¹' },
    ],
  },
  rp2: {
    name: 'Real Projective Plane',
    symbol: 'RP²',
    eulerChar: 1,
    steps: [
      { label: 'v', description: 'Place a single 0-cell (vertex)', type: '0-cell' },
      { label: 'a', description: 'Attach 1-cell "a" (a loop at v)', type: '1-cell' },
      { label: 'e²', description: 'Attach 2-cell along boundary word aa', type: '2-cell', boundaryWord: 'aa' },
    ],
  },
  genus2: {
    name: 'Genus-2 Surface',
    symbol: 'Σ₂',
    eulerChar: -2,
    steps: [
      { label: 'v', description: 'Place a single 0-cell (vertex)', type: '0-cell' },
      { label: 'a', description: 'Attach 1-cell "a"', type: '1-cell' },
      { label: 'b', description: 'Attach 1-cell "b"', type: '1-cell' },
      { label: 'c', description: 'Attach 1-cell "c"', type: '1-cell' },
      { label: 'd', description: 'Attach 1-cell "d"', type: '1-cell' },
      { label: 'e²', description: 'Attach 2-cell along aba⁻¹b⁻¹cdc⁻¹d⁻¹', type: '2-cell', boundaryWord: 'aba⁻¹b⁻¹cdc⁻¹d⁻¹' },
    ],
  },
};

const EDGE_COLORS: Record<string, string> = {
  a: '#e11d48',
  b: '#2563eb',
  c: '#16a34a',
  d: '#d97706',
};

/**
 * Demo 2: CW Complex Cell Attachment
 * Step through building surfaces by attaching cells.
 * The 2-cell attachment animates a membrane gluing along the boundary word.
 */
export function CWComplexAttacher() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [spaceKey, setSpaceKey] = useState('torus');
  const [step, setStep] = useState(0);
  const [isAnimating, setIsAnimating] = useState(false);
  const [animProgress, setAnimProgress] = useState(0);
  const animRef = useRef<number>(0);

  const space = SPACES[spaceKey];
  const totalSteps = space.steps.length;

  const nextStep = useCallback(() => {
    if (step >= totalSteps) return;
    const s = space.steps[step];
    if (s.type === '2-cell') {
      // Animate the 2-cell attachment
      setIsAnimating(true);
      setAnimProgress(0);
      const start = performance.now();
      const duration = 2000;
      const animate = (now: number) => {
        const t = Math.min(1, (now - start) / duration);
        setAnimProgress(t);
        if (t < 1) {
          animRef.current = requestAnimationFrame(animate);
        } else {
          setIsAnimating(false);
          setStep((s) => s + 1);
        }
      };
      animRef.current = requestAnimationFrame(animate);
    } else {
      setStep((s) => s + 1);
    }
  }, [step, totalSteps, space.steps]);

  const reset = useCallback(() => {
    cancelAnimationFrame(animRef.current);
    setStep(0);
    setIsAnimating(false);
    setAnimProgress(0);
  }, []);

  const handleSpaceChange = (key: string) => {
    cancelAnimationFrame(animRef.current);
    setSpaceKey(key);
    setStep(0);
    setIsAnimating(false);
    setAnimProgress(0);
  };

  // Draw the CW complex
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const w = canvas.width;
    const h = canvas.height;
    ctx.clearRect(0, 0, w, h);

    const cx = w / 2;
    const cy = h / 2;
    const radius = 100;

    // Count cells by type up to current step
    const completedSteps = space.steps.slice(0, step);

    const loops: string[] = [];
    let has0cell = false;
    let has2cell = false;

    for (const s of completedSteps) {
      if (s.type === '0-cell') has0cell = true;
      if (s.type === '1-cell') loops.push(s.label);
      if (s.type === '2-cell') has2cell = true;
    }

    // Draw polygon representation
    const loopCount = loops.length;

    if (has2cell) {
      // Draw filled polygon (completed surface)
      ctx.beginPath();
      if (loopCount === 0) {
        // Sphere: just a filled circle
        ctx.arc(cx, cy, radius, 0, Math.PI * 2);
      } else {
        // Polygon based on loop count * 2 sides
        const sides = loopCount * 2;
        for (let i = 0; i <= sides; i++) {
          const angle = (i / sides) * Math.PI * 2 - Math.PI / 2;
          const x = cx + radius * Math.cos(angle);
          const y = cy + radius * Math.sin(angle);
          if (i === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.closePath();
      }
      ctx.fillStyle = 'rgba(244, 63, 94, 0.12)';
      ctx.fill();
    }

    // Animating 2-cell
    if (isAnimating && space.steps[step]?.type === '2-cell') {
      ctx.beginPath();
      if (loopCount === 0) {
        ctx.arc(cx, cy, radius, 0, Math.PI * 2);
      } else {
        const sides = loopCount * 2;
        for (let i = 0; i <= sides; i++) {
          const angle = (i / sides) * Math.PI * 2 - Math.PI / 2;
          const x = cx + radius * Math.cos(angle);
          const y = cy + radius * Math.sin(angle);
          if (i === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.closePath();
      }
      // Animate as expanding fill
      ctx.save();
      ctx.clip();
      const grad = ctx.createRadialGradient(cx, cy, 0, cx, cy, radius * animProgress);
      grad.addColorStop(0, 'rgba(244, 63, 94, 0.25)');
      grad.addColorStop(1, 'rgba(244, 63, 94, 0.05)');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, w, h);
      ctx.restore();

      // Glowing border pulse
      ctx.strokeStyle = `rgba(244, 63, 94, ${0.6 * (1 - animProgress * 0.5)})`;
      ctx.lineWidth = 3;
      ctx.stroke();
    }

    // Draw edges (1-cells as sides of polygon)
    if (loopCount > 0) {
      const sides = loopCount * 2;
      for (let i = 0; i < sides; i++) {
        const angle0 = (i / sides) * Math.PI * 2 - Math.PI / 2;
        const angle1 = ((i + 1) / sides) * Math.PI * 2 - Math.PI / 2;
        const x0 = cx + radius * Math.cos(angle0);
        const y0 = cy + radius * Math.sin(angle0);
        const x1 = cx + radius * Math.cos(angle1);
        const y1 = cy + radius * Math.sin(angle1);

        // Determine which loop this edge belongs to
        const loopIdx = Math.floor(i / 2) % loopCount;
        const loopLabel = loops[loopIdx];
        const color = EDGE_COLORS[loopLabel] || '#e11d48';

        ctx.beginPath();
        ctx.moveTo(x0, y0);
        ctx.lineTo(x1, y1);
        ctx.strokeStyle = color;
        ctx.lineWidth = 3;
        ctx.stroke();

        // Arrow at midpoint
        const mx = (x0 + x1) / 2;
        const my = (y0 + y1) / 2;
        const angle = Math.atan2(y1 - y0, x1 - x0);
        ctx.save();
        ctx.translate(mx, my);
        ctx.rotate(angle);
        ctx.beginPath();
        ctx.moveTo(6, 0);
        ctx.lineTo(-3, -4);
        ctx.lineTo(-3, 4);
        ctx.closePath();
        ctx.fillStyle = color;
        ctx.fill();
        ctx.restore();

        // Label
        const lx = mx + 15 * Math.cos(angle + Math.PI / 2);
        const ly = my + 15 * Math.sin(angle + Math.PI / 2);
        ctx.font = 'bold 14px serif';
        ctx.fillStyle = color;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        const isReverse = i % 2 === 1;
        ctx.fillText(loopLabel + (isReverse ? '⁻¹' : ''), lx, ly);
      }
    }

    // Draw 0-cell
    if (has0cell) {
      // Draw vertex at the top
      const vx = loopCount > 0 ? cx + radius * Math.cos(-Math.PI / 2) : cx;
      const vy = loopCount > 0 ? cy + radius * Math.sin(-Math.PI / 2) : cy;
      ctx.beginPath();
      ctx.arc(vx, vy, 8, 0, Math.PI * 2);
      ctx.fillStyle = '#f43f5e';
      ctx.fill();
      ctx.strokeStyle = '#fff';
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.font = 'bold 12px sans-serif';
      ctx.fillStyle = '#f43f5e';
      ctx.textAlign = 'center';
      ctx.fillText('v', vx, vy - 16);
    }
  }, [step, isAnimating, animProgress, space, spaceKey]);

  // Current cell counts
  let cells0 = 0, cells1 = 0, cells2 = 0;
  for (let i = 0; i < step; i++) {
    const s = space.steps[i];
    if (s.type === '0-cell') cells0++;
    if (s.type === '1-cell') cells1++;
    if (s.type === '2-cell') cells2++;
  }

  return (
    <div>
      {/* Controls */}
      <div className="flex flex-wrap items-center gap-2 mb-4">
        <select
          value={spaceKey}
          onChange={(e) => handleSpaceChange(e.target.value)}
          className="px-3 py-1.5 text-xs bg-secondary rounded-lg border-0 font-medium"
        >
          {Object.entries(SPACES).map(([key, val]) => (
            <option key={key} value={key}>{val.name}</option>
          ))}
        </select>
        <ActionButton
          primary
          onClick={nextStep}
          disabled={step >= totalSteps || isAnimating}
          className="gap-1"
        >
          {step >= totalSteps ? 'Complete' : `Attach ${space.steps[step]?.label}`}
          {step < totalSteps && <ChevronRight className="w-3 h-3" />}
        </ActionButton>
        <ActionButton onClick={reset} aria-label="Reset">
          <RotateCcw className="w-4 h-4" />
        </ActionButton>
      </div>

      {/* Canvas */}
      <div className="bg-gradient-to-br from-rose-50 to-pink-50 dark:from-rose-950 dark:to-pink-950 rounded-lg overflow-hidden">
        <canvas
          ref={canvasRef}
          width={500}
          height={380}
          className="w-full"
        />
      </div>

      {/* Step description and stats */}
      <div className="mt-4 flex flex-wrap gap-4">
        <div className="flex-1 min-w-[200px] bg-card rounded-lg p-3 shadow-sm">
          <div className="text-xs text-muted-foreground mb-1">
            Step {Math.min(step + 1, totalSteps)} of {totalSteps}
          </div>
          <div className="text-sm text-foreground">
            {step < totalSteps
              ? space.steps[step].description
              : `${space.symbol} complete!`}
          </div>
          {step < totalSteps && space.steps[step].boundaryWord && (
            <div className="mt-1 font-mono text-xs text-module">
              ∂e² = {space.steps[step].boundaryWord}
            </div>
          )}
        </div>
        <div className="bg-card rounded-lg px-4 py-2 shadow-sm">
          <div className="text-xs text-muted-foreground">Cell count</div>
          <div className="font-mono text-sm text-foreground">
            {cells0} · {cells1} · {cells2}
          </div>
          <div className="text-xs text-gray-400">
            χ = {cells0} − {cells1} + {cells2} ={' '}
            <span className="text-module font-bold">
              {cells0 - cells1 + cells2}
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
