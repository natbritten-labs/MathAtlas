'use client';

import React, { useRef, useEffect, useState, useCallback } from 'react';
import { ActionButton, RangeInput, ToggleButton } from '@/components/shared/DemoControls';

type SolutionType = 'shrinking-sphere' | 'angenent-oval' | 'ancient-pancake';

interface SolutionConfig {
  label: string;
  description: string;
}

const SOLUTIONS: Record<SolutionType, SolutionConfig> = {
  'shrinking-sphere': {
    label: 'Shrinking Sphere',
    description: 'r(t) = \u221A(2(T-t)) \u2014 perfectly round, self-similar collapse',
  },
  'angenent-oval': {
    label: 'Angenent Oval',
    description:
      'A non-round ancient solution: elongated oval that becomes rounder near extinction',
  },
  'ancient-pancake': {
    label: 'Ancient Pancake (Paper Clip)',
    description:
      'Starts extremely elongated, gradually becomes round near extinction time T',
  },
};

export function AncientSolutionsDemo() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const animRef = useRef<number>(0);
  const [solution, setSolution] = useState<SolutionType>('shrinking-sphere');
  const [timeParam, setTimeParam] = useState(0.3); // 0 = far past, 1 = extinction
  const [isPlaying, setIsPlaying] = useState(true);
  const [direction, setDirection] = useState<'forward' | 'backward'>('forward');
  const timeParamRef = useRef(0.3);

  const W = 600;
  const H = 400;

  const getProfile = useCallback(
    (
      theta: number,
      tNorm: number,
      type: SolutionType
    ): { x: number; y: number; curvature: number } => {
      // tNorm: 0 = far past (large), 1 = extinction (point)
      const scale = Math.max(0.01, 1 - tNorm);

      switch (type) {
        case 'shrinking-sphere': {
          const r = scale * 120;
          return {
            x: r * Math.cos(theta),
            y: r * Math.sin(theta),
            curvature: r > 0.1 ? 1 / r : 100,
          };
        }
        case 'angenent-oval': {
          // Angenent oval: non-round, more elongated at early times
          const elongation = 1 + 1.8 * (1 - tNorm);
          const a = scale * 120 * elongation;
          const b = scale * 120 / Math.sqrt(elongation);
          const x = a * Math.cos(theta);
          const y = b * Math.sin(theta);
          // Approximate curvature of ellipse
          const cos2 = Math.cos(theta) * Math.cos(theta);
          const sin2 = Math.sin(theta) * Math.sin(theta);
          const denom = Math.pow(a * a * sin2 + b * b * cos2, 1.5);
          const kappa = denom > 0.001 ? (a * b) / denom : 100;
          return { x, y, curvature: kappa };
        }
        case 'ancient-pancake': {
          // Very elongated at early times, becomes round near extinction
          const aspect = 1 + 6 * Math.pow(1 - tNorm, 2);
          const a = scale * 120 * Math.pow(aspect, 0.5);
          const b = scale * 120 / Math.pow(aspect, 0.5);
          // Rounded rectangle / stadium shape at extreme elongation
          const rounding = Math.min(1, tNorm * 3);
          const ellipseX = a * Math.cos(theta);
          const ellipseY = b * Math.sin(theta);

          // Superellipse for paper-clip shape: |x/a|^n + |y/b|^n = 1
          const n = 2 + 3 * (1 - rounding);
          const absC = Math.abs(Math.cos(theta));
          const absS = Math.abs(Math.sin(theta));
          const rSuper =
            Math.pow(
              Math.pow(absC / a, n) + Math.pow(absS / b, n),
              -1 / n
            ) || 0;
          const superX = rSuper * Math.cos(theta);
          const superY = rSuper * Math.sin(theta);

          const blend = rounding;
          const x = ellipseX * blend + superX * (1 - blend);
          const y = ellipseY * blend + superY * (1 - blend);

          const cos2 = Math.cos(theta) * Math.cos(theta);
          const sin2 = Math.sin(theta) * Math.sin(theta);
          const denom = Math.pow(a * a * sin2 + b * b * cos2, 1.5);
          const kappa = denom > 0.001 ? (a * b) / denom : 100;

          return { x, y, curvature: kappa };
        }
      }
    },
    []
  );

  const draw = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const tNorm = timeParamRef.current;

    ctx.clearRect(0, 0, W, H);
    ctx.fillStyle = '#0a0a1a';
    ctx.fillRect(0, 0, W, H);

    const cx = W / 2;
    const cy = H / 2;

    // Draw coordinate axes
    ctx.strokeStyle = '#1e293b';
    ctx.lineWidth = 0.5;
    ctx.beginPath();
    ctx.moveTo(cx, 30);
    ctx.lineTo(cx, H - 30);
    ctx.moveTo(30, cy);
    ctx.lineTo(W - 30, cy);
    ctx.stroke();

    // Ghost profiles at different times
    const ghostTimes = [0.05, 0.2, 0.4, 0.6, 0.8, 0.95];
    for (const gt of ghostTimes) {
      if (Math.abs(gt - tNorm) < 0.05) continue;
      ctx.strokeStyle = `rgba(249, 115, 22, ${0.08 + 0.05 * (1 - Math.abs(gt - tNorm))})`;
      ctx.lineWidth = 1;
      ctx.beginPath();
      const numPts = 120;
      for (let i = 0; i <= numPts; i++) {
        const theta = (i / numPts) * 2 * Math.PI;
        const p = getProfile(theta, gt, solution);
        const sx = cx + p.x;
        const sy = cy - p.y;
        if (i === 0) ctx.moveTo(sx, sy);
        else ctx.lineTo(sx, sy);
      }
      ctx.closePath();
      ctx.stroke();
    }

    // Main profile
    const numPts = 200;
    const points: { x: number; y: number; curvature: number }[] = [];
    let maxK = 0;

    for (let i = 0; i <= numPts; i++) {
      const theta = (i / numPts) * 2 * Math.PI;
      const p = getProfile(theta, tNorm, solution);
      points.push(p);
      if (isFinite(p.curvature) && p.curvature < 200) {
        maxK = Math.max(maxK, p.curvature);
      }
    }

    // Draw filled shape with curvature coloring
    for (let i = 0; i < numPts; i++) {
      const p1 = points[i];
      const p2 = points[i + 1];
      const kNorm = Math.min((p1.curvature / Math.max(maxK, 0.01)) * 0.8, 1);

      const red = Math.floor(40 + 215 * kNorm);
      const green = Math.floor(60 * (1 - kNorm));
      const blue = Math.floor(150 * (1 - kNorm));

      ctx.fillStyle = `rgba(${red}, ${green}, ${blue}, 0.4)`;
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.lineTo(cx + p1.x, cy - p1.y);
      ctx.lineTo(cx + p2.x, cy - p2.y);
      ctx.closePath();
      ctx.fill();
    }

    // Draw outline with curvature coloring
    for (let i = 0; i < numPts; i++) {
      const p1 = points[i];
      const p2 = points[i + 1];
      const kNorm = Math.min((p1.curvature / Math.max(maxK, 0.01)) * 0.8, 1);

      const red = Math.floor(100 + 155 * kNorm);
      const green = Math.floor(120 * (1 - kNorm * 0.5));
      const blue = Math.floor(200 * (1 - kNorm));

      ctx.strokeStyle = `rgb(${red}, ${green}, ${blue})`;
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(cx + p1.x, cy - p1.y);
      ctx.lineTo(cx + p2.x, cy - p2.y);
      ctx.stroke();
    }

    // Info text
    ctx.fillStyle = '#f97316';
    ctx.font = 'bold 14px sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText(SOLUTIONS[solution].label, 15, 25);

    ctx.fillStyle = '#9ca3af';
    ctx.font = '11px sans-serif';
    ctx.fillText(SOLUTIONS[solution].description, 15, 42);

    // Time display
    const displayT = tNorm < 0.01 ? '-\u221E' : tNorm > 0.99 ? 'T' : `${(tNorm * 2 - 1).toFixed(2)}`;
    ctx.fillStyle = '#d1d5db';
    ctx.font = '12px monospace';
    ctx.textAlign = 'right';
    ctx.fillText(`t = ${displayT}`, W - 15, 25);
    ctx.fillText(
      `max \u03BA = ${maxK < 100 ? maxK.toFixed(2) : '\u221E'}`,
      W - 15,
      42
    );

    // Scale indicator
    const scale = Math.max(0.01, 1 - tNorm);
    ctx.fillStyle = '#6b7280';
    ctx.font = '10px monospace';
    ctx.fillText(`scale = ${(scale * 100).toFixed(0)}%`, W - 15, 58);

    // Direction label
    ctx.fillStyle = '#4b5563';
    ctx.font = '10px sans-serif';
    ctx.textAlign = 'center';
    if (tNorm < 0.05) {
      ctx.fillText('t \u2192 -\u221E : solution exists for all past time', W / 2, H - 10);
    } else if (tNorm > 0.95) {
      ctx.fillText('t \u2192 T : extinction (shrinks to a point)', W / 2, H - 10);
    } else {
      ctx.fillText(
        'Ancient solutions are the "building blocks" for all singularities',
        W / 2,
        H - 10
      );
    }

    // Self-similarity note for sphere
    if (solution === 'shrinking-sphere' && tNorm > 0.3 && tNorm < 0.7) {
      ctx.fillStyle = '#fbbf24';
      ctx.font = '11px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(
        'Self-similar: rescaling at any time gives the same round shape',
        W / 2,
        H - 30
      );
    }
  }, [solution, getProfile, W, H]);

  useEffect(() => {
    const animate = () => {
      if (isPlaying) {
        const dt = direction === 'forward' ? 0.002 : -0.002;
        timeParamRef.current += dt;

        if (timeParamRef.current >= 0.98) {
          timeParamRef.current = 0.98;
          setDirection('backward');
        } else if (timeParamRef.current <= 0.02) {
          timeParamRef.current = 0.02;
          setDirection('forward');
        }

        setTimeParam(timeParamRef.current);
      }

      draw();
      animRef.current = requestAnimationFrame(animate);
    };

    animRef.current = requestAnimationFrame(animate);
    return () => cancelAnimationFrame(animRef.current);
  }, [isPlaying, direction, draw]);

  const handleTimeChange = (val: number) => {
    timeParamRef.current = val;
    setTimeParam(val);
  };

  return (
    <div className="bg-card rounded-lg border border-border p-4">
      <div className="flex flex-wrap gap-3 mb-4 items-center">
        <ActionButton onClick={() => setIsPlaying(!isPlaying)} size="default">
          {isPlaying ? 'Pause' : 'Play'}
        </ActionButton>
        <div className="flex gap-1">
          {(Object.keys(SOLUTIONS) as SolutionType[]).map((key) => (
            <ToggleButton
              pressed={solution === key}
              onPressedChange={() => {
                setSolution(key);
                timeParamRef.current = 0.3;
                setTimeParam(0.3);
                setDirection('forward');
              }}
              size="default"
              key={key}
            >
              {SOLUTIONS[key].label}
            </ToggleButton>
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

      <div className="mt-3 flex items-center gap-3">
        <span className="text-xs text-muted-foreground whitespace-nowrap">
          t = -&infin;
        </span>
        <RangeInput
          min={0.02}
          max={0.98}
          step={0.01}
          value={timeParam}
          onChange={(e) => handleTimeChange(parseFloat(e.target.value))}
          className="flex-1"
        />
        <span className="text-xs text-muted-foreground whitespace-nowrap">
          t = T
        </span>
      </div>

      <p className="text-xs text-center text-muted-foreground mt-2">
        Drag the slider to move through time. Ghost outlines show the profile at other times.
        Brighter regions have higher curvature.
      </p>
    </div>
  );
}
