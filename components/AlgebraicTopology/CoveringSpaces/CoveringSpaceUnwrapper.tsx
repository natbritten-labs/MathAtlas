'use client';

import React, { useState, useRef, useEffect, useCallback } from 'react';
import { RotateCcw, ChevronDown } from 'lucide-react';
import { ActionButton, RangeInput } from '@/components/shared/DemoControls';

type CoveringType = 'helix' | 'nfold';

interface SpaceOption {
  label: string;
  type: CoveringType;
  n?: number;
  description: string;
}

const SPACE_OPTIONS: SpaceOption[] = [
  { label: 'Universal cover: R → S¹ (helix)', type: 'helix', description: 'The real line wraps helically over the circle' },
  { label: '2-fold cover: S¹ → S¹ (z²)', type: 'nfold', n: 2, description: '2 copies of the circle wrapping around' },
  { label: '3-fold cover: S¹ → S¹ (z³)', type: 'nfold', n: 3, description: '3 copies of the circle wrapping around' },
  { label: '4-fold cover: S¹ → S¹ (z⁴)', type: 'nfold', n: 4, description: '4 copies of the circle wrapping around' },
];

/**
 * Demo: Covering Space Unwrapper
 * Interactive visualization of covering spaces being "unwrapped."
 * Top viewport shows the covering space, bottom shows the base space (circle S¹).
 */
export function CoveringSpaceUnwrapper() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const animRef = useRef<number>(0);
  const [spaceIdx, setSpaceIdx] = useState(0);
  const [peel, setPeel] = useState(0);
  const [deckAnimProgress, setDeckAnimProgress] = useState(0);
  const [isDeckAnimating, setIsDeckAnimating] = useState(false);
  const deckStartRef = useRef<number>(0);
  const deckShiftRef = useRef(0);

  const space = SPACE_OPTIONS[spaceIdx];

  const triggerDeckTransformation = useCallback(() => {
    if (isDeckAnimating) return;
    setIsDeckAnimating(true);
    deckStartRef.current = performance.now();
  }, [isDeckAnimating]);

  const reset = useCallback(() => {
    setPeel(0);
    setDeckAnimProgress(0);
    setIsDeckAnimating(false);
    deckShiftRef.current = 0;
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const W = canvas.width;
    const H = canvas.height;
    const baseY = H * 0.78;
    const coverY = H * 0.35;
    const circleR = 60;
    const baseCx = W / 2;

    const peelFactor = peel / 100;
    const separation = peelFactor * (baseY - coverY);
    const coverBaseY = baseY - separation;

    const draw = () => {
      ctx.clearRect(0, 0, W, H);

      // Background gradient
      const grad = ctx.createLinearGradient(0, 0, 0, H);
      grad.addColorStop(0, 'rgba(255, 241, 242, 0.3)');
      grad.addColorStop(1, 'rgba(252, 231, 243, 0.3)');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, W, H);

      // Labels
      ctx.font = '12px system-ui, sans-serif';
      ctx.fillStyle = '#9f1239';
      ctx.textAlign = 'center';
      ctx.fillText('Covering space', baseCx, Math.max(20, coverBaseY - circleR - (space.type === 'helix' ? 100 : 30)));
      ctx.fillText('Base space S¹', baseCx, baseY + circleR + 25);

      // Projection lines (faint)
      if (peelFactor > 0.1) {
        ctx.save();
        ctx.setLineDash([4, 4]);
        ctx.strokeStyle = 'rgba(244, 63, 94, 0.2)';
        ctx.lineWidth = 1;
        for (let i = 0; i < 8; i++) {
          const angle = (i / 8) * Math.PI * 2;
          const bx = baseCx + circleR * Math.cos(angle);
          const by = baseY + circleR * Math.sin(angle) * 0.3;
          const cy = coverBaseY + circleR * Math.sin(angle) * 0.3;
          ctx.beginPath();
          ctx.moveTo(bx, by);
          ctx.lineTo(bx, cy);
          ctx.stroke();
        }
        ctx.restore();
      }

      // Draw base circle (ellipse for perspective)
      ctx.beginPath();
      ctx.ellipse(baseCx, baseY, circleR, circleR * 0.3, 0, 0, Math.PI * 2);
      ctx.strokeStyle = '#e11d48';
      ctx.lineWidth = 3;
      ctx.stroke();

      // Base point on base circle
      const basePointAngle = 0;
      const bpx = baseCx + circleR * Math.cos(basePointAngle);
      const bpy = baseY + circleR * Math.sin(basePointAngle) * 0.3;
      ctx.beginPath();
      ctx.arc(bpx, bpy, 5, 0, Math.PI * 2);
      ctx.fillStyle = '#9f1239';
      ctx.fill();
      ctx.font = '11px system-ui, sans-serif';
      ctx.fillStyle = '#9f1239';
      ctx.textAlign = 'left';
      ctx.fillText('x₀', bpx + 8, bpy + 4);

      // Draw covering space
      const deckOffset = deckShiftRef.current + deckAnimProgress;

      if (space.type === 'helix') {
        // Universal cover: draw helix spiraling upward
        const helixTurns = 4;
        const helixHeight = 180;
        const helixBaseY = coverBaseY;

        ctx.beginPath();
        let first = true;
        const steps = 200;
        for (let i = 0; i <= steps; i++) {
          const t = i / steps;
          const angle = t * helixTurns * Math.PI * 2 + deckOffset * Math.PI * 2;
          const x = baseCx + circleR * Math.cos(angle);
          const y = helixBaseY - t * helixHeight + circleR * Math.sin(angle) * 0.3;
          if (first) { ctx.moveTo(x, y); first = false; }
          else ctx.lineTo(x, y);
        }
        // Color: rose gradient along helix
        ctx.strokeStyle = '#f43f5e';
        ctx.lineWidth = 2.5;
        ctx.stroke();

        // Draw glow effect
        ctx.save();
        ctx.shadowColor = 'rgba(244, 63, 94, 0.4)';
        ctx.shadowBlur = 8;
        ctx.strokeStyle = 'rgba(244, 63, 94, 0.3)';
        ctx.lineWidth = 4;
        ctx.beginPath();
        first = true;
        for (let i = 0; i <= steps; i++) {
          const t = i / steps;
          const angle = t * helixTurns * Math.PI * 2 + deckOffset * Math.PI * 2;
          const x = baseCx + circleR * Math.cos(angle);
          const y = helixBaseY - t * helixHeight + circleR * Math.sin(angle) * 0.3;
          if (first) { ctx.moveTo(x, y); first = false; }
          else ctx.lineTo(x, y);
        }
        ctx.stroke();
        ctx.restore();

        // Mark fiber points (preimages of base point)
        for (let k = 0; k < helixTurns; k++) {
          const angle = k * Math.PI * 2 + deckOffset * Math.PI * 2;
          const normT = (angle - deckOffset * Math.PI * 2) / (helixTurns * Math.PI * 2);
          if (normT >= 0 && normT <= 1) {
            const fx = baseCx + circleR * Math.cos(angle);
            const fy = helixBaseY - normT * helixHeight + circleR * Math.sin(angle) * 0.3;
            ctx.beginPath();
            ctx.arc(fx, fy, 4, 0, Math.PI * 2);
            ctx.fillStyle = '#881337';
            ctx.fill();
          }
        }
      } else {
        // n-fold cover
        const n = space.n || 2;
        const layerSpacing = 25;

        for (let k = 0; k < n; k++) {
          const angleOffset = (k / n) * Math.PI * 2 + deckOffset * (Math.PI * 2 / n);
          const layerY = coverBaseY - k * layerSpacing;

          // Draw each covering circle
          ctx.beginPath();
          ctx.ellipse(baseCx, layerY, circleR, circleR * 0.3, 0, 0, Math.PI * 2);
          const hue = 340 + k * (30 / n);
          ctx.strokeStyle = `hsl(${hue}, 80%, ${55 + k * 5}%)`;
          ctx.lineWidth = 2.5;
          ctx.stroke();

          // Glow
          ctx.save();
          ctx.shadowColor = `hsla(${hue}, 80%, 55%, 0.3)`;
          ctx.shadowBlur = 6;
          ctx.beginPath();
          ctx.ellipse(baseCx, layerY, circleR, circleR * 0.3, 0, 0, Math.PI * 2);
          ctx.strokeStyle = `hsla(${hue}, 80%, 55%, 0.2)`;
          ctx.lineWidth = 5;
          ctx.stroke();
          ctx.restore();

          // Mark point on this sheet
          const px = baseCx + circleR * Math.cos(angleOffset);
          const py = layerY + circleR * Math.sin(angleOffset) * 0.3;
          ctx.beginPath();
          ctx.arc(px, py, 4, 0, Math.PI * 2);
          ctx.fillStyle = '#881337';
          ctx.fill();

          // Sheet label
          ctx.font = '10px system-ui, sans-serif';
          ctx.fillStyle = '#9f1239';
          ctx.textAlign = 'right';
          ctx.fillText(`sheet ${k + 1}`, baseCx - circleR - 10, layerY + 4);
        }
      }
    };

    draw();

    // Deck transformation animation
    if (isDeckAnimating) {
      const animate = (now: number) => {
        const elapsed = now - deckStartRef.current;
        const duration = 800;
        const t = Math.min(elapsed / duration, 1);
        const eased = t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;

        if (space.type === 'helix') {
          setDeckAnimProgress(eased);
        } else {
          setDeckAnimProgress(eased);
        }

        if (t < 1) {
          animRef.current = requestAnimationFrame(animate);
        } else {
          if (space.type === 'helix') {
            deckShiftRef.current += 1;
          } else {
            deckShiftRef.current += 1;
          }
          setDeckAnimProgress(0);
          setIsDeckAnimating(false);
        }
      };
      animRef.current = requestAnimationFrame(animate);
    }

    return () => {
      if (animRef.current) cancelAnimationFrame(animRef.current);
    };
  }, [peel, spaceIdx, space, deckAnimProgress, isDeckAnimating]);

  return (
    <div className="bg-card rounded-xl shadow-lg border border-rose-100 dark:border-rose-900/30 overflow-hidden">
      {/* Controls */}
      <div className="p-4 border-b border-rose-100 dark:border-rose-800/30">
        <div className="flex flex-wrap items-center gap-4">
          {/* Space selector */}
          <div className="relative">
            <select
              value={spaceIdx}
              onChange={(e) => { setSpaceIdx(Number(e.target.value)); reset(); }}
              className="appearance-none bg-primary/10 text-foreground text-sm rounded-lg pl-3 pr-8 py-2 border border-primary/30 focus:outline-none focus:ring-2 focus:ring-rose-400"
            >
              {SPACE_OPTIONS.map((opt, i) => (
                <option key={i} value={i}>{opt.label}</option>
              ))}
            </select>
            <ChevronDown className="absolute right-2 top-1/2 -translate-y-1/2 w-4 h-4 text-rose-400 pointer-events-none" />
          </div>

          {/* Peel slider */}
          <div className="flex items-center gap-2">
            <label className="text-sm text-muted-foreground">Peel:</label>
            <RangeInput
              min={0}
              max={100}
              value={peel}
              onChange={(e) => setPeel(Number(e.target.value))}
              className="w-32"
            />
            <span className="text-xs text-muted-foreground w-10">{peel}%</span>
          </div>

          {/* Deck transformation */}
          <ActionButton
            primary
            size="default"
            onClick={triggerDeckTransformation}
            disabled={isDeckAnimating}
          >
            Deck transformation
          </ActionButton>

          {/* Reset */}
          <ActionButton onClick={reset} title="Reset">
            <RotateCcw className="w-4 h-4" />
          </ActionButton>
        </div>
        <p className="text-xs text-muted-foreground mt-2">{space.description}</p>
      </div>

      {/* Canvas */}
      <div className="flex justify-center p-4 bg-gradient-to-b from-rose-50/50 to-pink-50/50 dark:from-rose-950/30 dark:to-pink-950/30">
        <canvas
          ref={canvasRef}
          width={500}
          height={400}
          className="rounded-lg"
          style={{ maxWidth: '100%', height: 'auto' }}
        />
      </div>
    </div>
  );
}
