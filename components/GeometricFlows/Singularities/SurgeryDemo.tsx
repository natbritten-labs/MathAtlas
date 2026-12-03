'use client';

import React, { useRef, useEffect, useState, useCallback } from 'react';
import { ActionButton } from '@/components/shared/DemoControls';

type SurgeryStage =
  | 'flowing'
  | 'neck-detected'
  | 'cutting'
  | 'capping'
  | 'resuming';

const STAGE_LABELS: Record<SurgeryStage, string> = {
  flowing: 'Step 1: Flow develops a thin neck...',
  'neck-detected': 'Step 2: Identify the neck region (highlighted)',
  cutting: 'Step 3: Cut the neck into two pieces',
  capping: 'Step 4: Cap each end with a smooth hemisphere',
  resuming: 'Step 5: Resume flow on each piece independently',
};

const STAGE_DESCRIPTIONS: Record<SurgeryStage, string> = {
  flowing:
    'Under Ricci flow, the dumbbell-shaped surface develops a neckpinch. The thin middle region shrinks.',
  'neck-detected':
    'When the neck radius drops below a threshold \u03B4, we detect the nearly-cylindrical region S\u00B2 \u00D7 I.',
  cutting:
    'We cut the manifold at the center of the thin neck, separating it into two pieces.',
  capping:
    'Each cut end is capped with a smooth hemisphere (standard cap). The geometry is carefully chosen to match the existing curvature.',
  resuming:
    'The two pieces are now independent closed manifolds. Each continues to evolve under Ricci flow, eventually shrinking to round points.',
};

export function SurgeryDemo() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const animRef = useRef<number>(0);
  const timeRef = useRef(0);
  const [stage, setStage] = useState<SurgeryStage>('flowing');
  const [stageProgress, setStageProgress] = useState(0);

  const W = 600;
  const H = 400;

  const draw = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;


    ctx.clearRect(0, 0, W, H);
    ctx.fillStyle = '#0a0a1a';
    ctx.fillRect(0, 0, W, H);

    const centerY = H / 2;
    const marginX = 30;
    const plotW = W - 2 * marginX;
    const maxR = 80;

    const numPts = 300;

    const getRadius = (
      x: number,
      flowT: number,
      separation: number,
      capAmount: number,
      shrinkAmount: number
    ): { r: number; isLeft: boolean; isNeck: boolean } => {
      const cx = 0.5;
      const sigma = 0.15;
      const neckGaussian = Math.exp(
        -((x - cx) * (x - cx)) / (2 * sigma * sigma)
      );
      const edgeFade =
        Math.min(x / 0.1, 1) * Math.min((1 - x) / 0.1, 1);

      const baseNeckWidth = 0.6 - 0.45 * flowT;
      const baseR =
        (baseNeckWidth + (1 - baseNeckWidth) * (1 - neckGaussian)) * edgeFade;

      const isLeft = x < cx;
      const isNeck = neckGaussian > 0.3;

      if (separation > 0) {
        const gap = separation * 0.08;
        if (Math.abs(x - cx) < gap) {
          return { r: 0, isLeft, isNeck };
        }

        let modX = x;
        if (x < cx) modX = x + gap * 0.5;
        else modX = x - gap * 0.5;

        const capRadius = capAmount * baseNeckWidth * 1.2;
        let r = baseR;

        if (isLeft && modX > cx - gap - 0.08 && modX < cx - gap) {
          const capT = 1 - (cx - gap - modX) / 0.08;
          const capShape = Math.sqrt(1 - capT * capT);
          r = Math.max(r, capRadius * capShape);
        }
        if (!isLeft && modX < cx + gap + 0.08 && modX > cx + gap) {
          const capT = 1 - (modX - cx - gap) / 0.08;
          const capShape = Math.sqrt(1 - capT * capT);
          r = Math.max(r, capRadius * capShape);
        }

        // Shrink each piece toward round during resume
        if (shrinkAmount > 0) {
          const shrinkFactor = 1 - shrinkAmount * 0.3;
          r *= shrinkFactor;
          // Make more round
          if (isLeft) {
            const leftCenter = cx / 2 - gap * 0.25;
            const dist = Math.abs(modX - leftCenter);
            const roundR = Math.sqrt(
              Math.max(0, 0.25 * 0.25 - dist * dist)
            );
            r = r * (1 - shrinkAmount * 0.5) + roundR * maxR * 0.6 * shrinkAmount * 0.5;
          } else {
            const rightCenter = (1 + cx) / 2 + gap * 0.25;
            const dist = Math.abs(modX - rightCenter);
            const roundR = Math.sqrt(
              Math.max(0, 0.25 * 0.25 - dist * dist)
            );
            r = r * (1 - shrinkAmount * 0.5) + roundR * maxR * 0.6 * shrinkAmount * 0.5;
          }
        }

        return { r: Math.max(r, 0), isLeft, isNeck };
      }

      return { r: Math.max(baseR, 0), isLeft, isNeck };
    };

    // Compute stage parameters
    let flowT = 0;
    let separation = 0;
    let capAmount = 0;
    let shrinkAmount = 0;
    let highlightNeck = false;

    switch (stage) {
      case 'flowing':
        flowT = Math.min(stageProgress, 1);
        break;
      case 'neck-detected':
        flowT = 1;
        highlightNeck = true;
        break;
      case 'cutting':
        flowT = 1;
        separation = Math.min(stageProgress * 2, 1);
        break;
      case 'capping':
        flowT = 1;
        separation = 1;
        capAmount = Math.min(stageProgress * 2, 1);
        break;
      case 'resuming':
        flowT = 1;
        separation = 1;
        capAmount = 1;
        shrinkAmount = Math.min(stageProgress, 1);
        break;
    }

    // Draw surface
    for (let i = 0; i < numPts - 1; i++) {
      const x1 = i / numPts;
      const x2 = (i + 1) / numPts;
      const p1 = getRadius(x1, flowT, separation, capAmount, shrinkAmount);
      const p2 = getRadius(x2, flowT, separation, capAmount, shrinkAmount);

      if (p1.r <= 0 && p2.r <= 0) continue;

      const sx1 = marginX + x1 * plotW;
      const sx2 = marginX + x2 * plotW;
      const r1 = p1.r * maxR;
      const r2 = p2.r * maxR;

      // Determine color
      let fillColor: string;
      if (highlightNeck && p1.isNeck) {
        fillColor = '#fbbf24'; // yellow highlight for neck
      } else if (separation > 0 && p1.isLeft) {
        fillColor = '#3b82f6'; // blue for left piece
      } else if (separation > 0 && !p1.isLeft) {
        fillColor = '#10b981'; // green for right piece
      } else {
        // Gradient based on curvature (thinner = more orange)
        const kNorm = Math.max(0, 1 - p1.r);
        const red = Math.floor(50 + 200 * kNorm);
        const green = Math.floor(80 + 50 * (1 - kNorm));
        const blue = Math.floor(160 * (1 - kNorm));
        fillColor = `rgb(${red}, ${green}, ${blue})`;
      }

      ctx.fillStyle = fillColor;
      ctx.beginPath();
      ctx.moveTo(sx1, centerY - r1);
      ctx.lineTo(sx2, centerY - r2);
      ctx.lineTo(sx2, centerY + r2);
      ctx.lineTo(sx1, centerY + r1);
      ctx.closePath();
      ctx.fill();
    }

    // Draw outline
    ctx.strokeStyle =
      stage === 'resuming' ? '#6b7280' : '#f97316';
    ctx.lineWidth = 2;

    for (const sign of [-1, 1]) {
      ctx.beginPath();
      let started = false;
      for (let i = 0; i <= numPts; i++) {
        const x = i / numPts;
        const p = getRadius(x, flowT, separation, capAmount, shrinkAmount);
        const sx = marginX + x * plotW;
        const sy = centerY + sign * p.r * maxR;

        if (p.r <= 0) {
          if (started) {
            ctx.stroke();
            ctx.beginPath();
            started = false;
          }
          continue;
        }

        if (!started) {
          ctx.moveTo(sx, sy);
          started = true;
        } else {
          ctx.lineTo(sx, sy);
        }
      }
      if (started) ctx.stroke();
    }

    // Cut line animation
    if (stage === 'cutting' && separation < 0.5) {
      const cutX = marginX + 0.5 * plotW;
      ctx.strokeStyle = '#ef4444';
      ctx.lineWidth = 3;
      ctx.setLineDash([6, 4]);
      ctx.beginPath();
      ctx.moveTo(cutX, centerY - maxR - 20);
      ctx.lineTo(cutX, centerY + maxR + 20);
      ctx.stroke();
      ctx.setLineDash([]);

      // Scissors icon
      ctx.fillStyle = '#ef4444';
      ctx.font = '18px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('\u2702', cutX, centerY - maxR - 25);
    }

    // Stage label
    ctx.fillStyle = '#f97316';
    ctx.font = 'bold 14px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(STAGE_LABELS[stage], W / 2, 28);

    ctx.fillStyle = '#9ca3af';
    ctx.font = '12px sans-serif';
    ctx.fillText(STAGE_DESCRIPTIONS[stage], W / 2, H - 15);

    // Before/After labels during resuming
    if (stage === 'resuming') {
      ctx.fillStyle = '#3b82f6';
      ctx.font = 'bold 12px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('Piece 1', marginX + plotW * 0.22, 50);

      ctx.fillStyle = '#10b981';
      ctx.fillText('Piece 2', marginX + plotW * 0.78, 50);

      ctx.fillStyle = '#fbbf24';
      ctx.font = '11px sans-serif';
      ctx.fillText(
        'Each piece evolves independently \u2192 shrinks to round point',
        W / 2,
        H - 35
      );
    }
  }, [stage, stageProgress, W, H]);

  useEffect(() => {
    let localTime = 0;
    const animate = () => {
      if (stage === 'flowing') {
        localTime += 0.004;
        if (localTime >= 1) {
          localTime = 1;
          setStageProgress(1);
          setStage('neck-detected');
          localTime = 0;
        } else {
          setStageProgress(localTime);
        }
      } else if (stage === 'resuming') {
        localTime += 0.003;
        setStageProgress(Math.min(localTime, 1));
      }

      timeRef.current = localTime;
      draw();
      animRef.current = requestAnimationFrame(animate);
    };

    animRef.current = requestAnimationFrame(animate);
    return () => cancelAnimationFrame(animRef.current);
  }, [stage, draw]);

  const handleNextStep = () => {
    setStageProgress(0);
    switch (stage) {
      case 'neck-detected':
        setStage('cutting');
        break;
      case 'cutting':
        setStage('capping');
        break;
      case 'capping':
        setStage('resuming');
        break;
    }
  };

  const handleReset = () => {
    timeRef.current = 0;
    setStageProgress(0);
    setStage('flowing');
  };

  const canAdvance =
    stage === 'neck-detected' ||
    stage === 'cutting' ||
    stage === 'capping';

  return (
    <div className="bg-card rounded-lg border border-border p-4">
      <div className="flex flex-wrap gap-3 mb-4 items-center">
        {canAdvance && (
          <ActionButton primary size="default" onClick={handleNextStep}>
            Next Step &rarr;
          </ActionButton>
        )}
        <ActionButton onClick={handleReset} size="default">
          Reset
        </ActionButton>
        <div className="flex gap-1 ml-auto">
          {(
            ['flowing', 'neck-detected', 'cutting', 'capping', 'resuming'] as SurgeryStage[]
          ).map((s, i) => (
            <div
              key={s}
              className={`w-2 h-2 rounded-full ${
                stage === s
                  ? 'bg-orange-500'
                  : (
                      ['flowing', 'neck-detected', 'cutting', 'capping', 'resuming'] as SurgeryStage[]
                    ).indexOf(stage) > i
                    ? 'bg-orange-300'
                    : 'bg-gray-300 dark:bg-gray-600'
              }`}
            />
          ))}
        </div>
      </div>

      <div className="flex justify-center">
        <canvas
          ref={canvasRef}
          width={W}
          height={H}
          className="rounded-md w-full"
          style={{ maxWidth: W, imageRendering: 'auto' }}
        />
      </div>

      <p className="text-xs text-center text-muted-foreground mt-3">
        This is the key idea behind Perelman&apos;s proof: Ricci flow with surgery decomposes
        3-manifolds into geometric pieces.
      </p>
    </div>
  );
}
