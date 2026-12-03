'use client';

import React, { useRef, useEffect, useState, useCallback } from 'react';
import { ActionButton, RangeInput } from '@/components/shared/DemoControls';

type ProfileType = 'thin' | 'moderate' | 'asymmetric';

interface ProfileConfig {
  label: string;
  neckWidth: number;
  leftBulge: number;
  rightBulge: number;
  singularityTime: number;
}

const PROFILES: Record<ProfileType, ProfileConfig> = {
  thin: { label: 'Thin Neck (Fast Pinch)', neckWidth: 0.25, leftBulge: 1.0, rightBulge: 1.0, singularityTime: 0.6 },
  moderate: { label: 'Moderate Neck', neckWidth: 0.5, leftBulge: 1.0, rightBulge: 1.0, singularityTime: 1.0 },
  asymmetric: { label: 'Asymmetric Neck', neckWidth: 0.35, leftBulge: 1.2, rightBulge: 0.7, singularityTime: 0.8 },
};

export function NeckpinchDemo() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const plotCanvasRef = useRef<HTMLCanvasElement>(null);
  const animRef = useRef<number>(0);
  const timeRef = useRef(0);
  const [isPlaying, setIsPlaying] = useState(true);
  const [speed, setSpeed] = useState(1);
  const [profile, setProfile] = useState<ProfileType>('moderate');
  const [singularityReached, setSingularityReached] = useState(false);

  const W = 600;
  const H = 400;
  const PW = 600;
  const PH = 150;

  const getProfileRadius = useCallback(
    (x: number, t: number, cfg: ProfileConfig): number => {
      const T = cfg.singularityTime;
      const progress = Math.min(t / T, 1);
      const cx = 0.5;
      const sigma = 0.18;
      const neckGaussian = Math.exp(-((x - cx) * (x - cx)) / (2 * sigma * sigma));
      const baseRadius =
        cfg.neckWidth + (1 - cfg.neckWidth) * (1 - neckGaussian);

      const leftEnv = x < cx ? cfg.leftBulge : 1.0;
      const rightEnv = x >= cx ? cfg.rightBulge : 1.0;
      const envBlend = x < cx ? leftEnv : rightEnv;

      const edgeFade =
        Math.min(x / 0.12, 1) * Math.min((1 - x) / 0.12, 1);

      const neckShrink = 1 - progress * (1 - 0.0);
      const neckDepression = neckGaussian * progress * cfg.neckWidth;

      const r = (baseRadius * envBlend - neckDepression) * edgeFade;
      const neckMin = cfg.neckWidth * (1 - progress);
      const finalR = Math.max(
        r * (1 - neckGaussian * (1 - neckShrink)),
        neckGaussian > 0.5 ? neckMin * (1 - neckGaussian * 0.3) : 0.05
      );

      // Compute the actual neck minimum properly
      const neckR = cfg.neckWidth * (1 - progress);
      if (Math.abs(x - cx) < 0.01) {
        return Math.max(neckR, 0) * edgeFade;
      }

      return Math.max(finalR, 0.01) * edgeFade;
    },
    []
  );

  const getCurvature = useCallback(
    (x: number, t: number, cfg: ProfileConfig): number => {
      const dx = 0.005;
      const r = getProfileRadius(x, t, cfg);
      const rp = getProfileRadius(x + dx, t, cfg);
      const rm = getProfileRadius(x - dx, t, cfg);
      const rPrime = (rp - rm) / (2 * dx);
      const rDoublePrime = (rp - 2 * r + rm) / (dx * dx);
      if (r < 0.001) return 100;
      const kappa = Math.abs(-rDoublePrime / (1 + rPrime * rPrime)) + 1 / r;
      return kappa;
    },
    [getProfileRadius]
  );

  const draw = useCallback(() => {
    const canvas = canvasRef.current;
    const plotCanvas = plotCanvasRef.current;
    if (!canvas || !plotCanvas) return;
    const ctx = canvas.getContext('2d');
    const pctx = plotCanvas.getContext('2d');
    if (!ctx || !pctx) return;

    const cfg = PROFILES[profile];
    const t = timeRef.current;
    const T = cfg.singularityTime;
    const progress = Math.min(t / T, 1);

    // --- Main canvas: profile curve ---
    ctx.clearRect(0, 0, W, H);
    ctx.fillStyle = '#0a0a1a';
    ctx.fillRect(0, 0, W, H);

    const marginX = 40;
    const marginY = 50;
    const plotW = W - 2 * marginX;
    const plotH = H - 2 * marginY;
    const centerY = marginY + plotH / 2;

    // Draw axis
    ctx.strokeStyle = '#334155';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(marginX, centerY);
    ctx.lineTo(marginX + plotW, centerY);
    ctx.stroke();

    // Draw the surface profile (top and bottom curves)
    const numPoints = 200;
    const radii: number[] = [];
    const curvatures: number[] = [];

    for (let i = 0; i <= numPoints; i++) {
      const x = i / numPoints;
      const r = getProfileRadius(x, t, cfg);
      radii.push(r);
      curvatures.push(getCurvature(x, t, cfg));
    }

    const maxR = 1.4;
    const scale = plotH / (2 * maxR);

    // Find max curvature for coloring
    const maxK = Math.max(...curvatures.filter((k) => isFinite(k) && k < 200));

    // Draw filled surface with curvature coloring
    for (let i = 0; i < numPoints; i++) {
      const x1 = marginX + (i / numPoints) * plotW;
      const x2 = marginX + ((i + 1) / numPoints) * plotW;
      const r1 = radii[i] * scale;
      const r2 = radii[i + 1] * scale;
      const k = curvatures[i];
      const kNorm = Math.min(k / Math.max(maxK, 1), 1);

      // Color from blue (low curvature) to orange to red (high curvature)
      const red = Math.floor(50 + 205 * kNorm);
      const green = Math.floor(80 * (1 - kNorm * kNorm));
      const blue = Math.floor(180 * (1 - kNorm));

      ctx.fillStyle = `rgb(${red}, ${green}, ${blue})`;
      ctx.beginPath();
      ctx.moveTo(x1, centerY - r1);
      ctx.lineTo(x2, centerY - r2);
      ctx.lineTo(x2, centerY + r2);
      ctx.lineTo(x1, centerY + r1);
      ctx.closePath();
      ctx.fill();
    }

    // Draw top and bottom profile outlines
    ctx.strokeStyle = '#f97316';
    ctx.lineWidth = 2;
    ctx.beginPath();
    for (let i = 0; i <= numPoints; i++) {
      const x = marginX + (i / numPoints) * plotW;
      const r = radii[i] * scale;
      if (i === 0) ctx.moveTo(x, centerY - r);
      else ctx.lineTo(x, centerY - r);
    }
    ctx.stroke();

    ctx.beginPath();
    for (let i = 0; i <= numPoints; i++) {
      const x = marginX + (i / numPoints) * plotW;
      const r = radii[i] * scale;
      if (i === 0) ctx.moveTo(x, centerY + r);
      else ctx.lineTo(x, centerY + r);
    }
    ctx.stroke();

    // Find neck minimum
    let minR = Infinity;
    let minIdx = 0;
    for (let i = 0; i <= numPoints; i++) {
      if (radii[i] < minR) {
        minR = radii[i];
        minIdx = i;
      }
    }

    // Draw neck indicator
    const neckX = marginX + (minIdx / numPoints) * plotW;
    const neckR = minR * scale;
    ctx.strokeStyle = '#fbbf24';
    ctx.lineWidth = 1;
    ctx.setLineDash([4, 4]);
    ctx.beginPath();
    ctx.moveTo(neckX, centerY - neckR - 10);
    ctx.lineTo(neckX, centerY + neckR + 10);
    ctx.stroke();
    ctx.setLineDash([]);

    // Max curvature display
    const displayK = progress >= 1 ? Infinity : maxK;
    ctx.fillStyle = '#f97316';
    ctx.font = 'bold 14px monospace';
    ctx.textAlign = 'left';
    ctx.fillText(
      `max K = ${progress >= 1 ? '\u221E' : displayK.toFixed(1)}`,
      marginX + 10,
      marginY - 10
    );

    ctx.fillStyle = '#9ca3af';
    ctx.font = '12px monospace';
    ctx.fillText(
      `t = ${t.toFixed(3)} / T = ${T.toFixed(3)}`,
      marginX + 10,
      marginY + 10
    );

    ctx.fillText(
      `neck radius = ${minR.toFixed(4)}`,
      marginX + 10,
      marginY + 28
    );

    // Singularity label
    if (progress >= 1) {
      ctx.fillStyle = '#ef4444';
      ctx.font = 'bold 20px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('Singularity!', W / 2, centerY - plotH / 2 + 30);
      ctx.font = '13px sans-serif';
      ctx.fillStyle = '#fbbf24';
      ctx.fillText('Curvature \u2192 \u221E at the neck', W / 2, centerY - plotH / 2 + 52);
    }

    // Title
    ctx.fillStyle = '#d1d5db';
    ctx.font = '11px sans-serif';
    ctx.textAlign = 'right';
    ctx.fillText('Profile r(x, t) of surface of revolution', W - marginX, marginY - 10);

    // --- Plot canvas: curvature vs time ---
    pctx.clearRect(0, 0, PW, PH);
    pctx.fillStyle = '#0a0a1a';
    pctx.fillRect(0, 0, PW, PH);

    const pm = 40;
    const pw = PW - 2 * pm;
    const ph = PH - 2 * pm + 10;

    // Axes
    pctx.strokeStyle = '#334155';
    pctx.lineWidth = 1;
    pctx.beginPath();
    pctx.moveTo(pm, pm - 10);
    pctx.lineTo(pm, pm + ph);
    pctx.lineTo(pm + pw, pm + ph);
    pctx.stroke();

    pctx.fillStyle = '#6b7280';
    pctx.font = '10px monospace';
    pctx.textAlign = 'center';
    pctx.fillText('time t', pm + pw / 2, PH - 5);
    pctx.textAlign = 'right';
    pctx.fillText('max K', pm - 5, pm);

    // Draw 1/(T-t) reference curve
    const kDisplayMax = 50;
    const numPlotPts = 300;
    pctx.strokeStyle = '#4b5563';
    pctx.lineWidth = 1;
    pctx.setLineDash([3, 3]);
    pctx.beginPath();
    let started = false;
    for (let i = 0; i < numPlotPts; i++) {
      const ti = (i / numPlotPts) * T * 0.98;
      const k1oT = 1 / (T - ti);
      const px = pm + (ti / T) * pw;
      const py = pm + ph - (Math.min(k1oT, kDisplayMax) / kDisplayMax) * ph;
      if (!started) {
        pctx.moveTo(px, py);
        started = true;
      } else {
        pctx.lineTo(px, py);
      }
    }
    pctx.stroke();
    pctx.setLineDash([]);

    // Draw actual curvature history
    pctx.strokeStyle = '#f97316';
    pctx.lineWidth = 2;
    pctx.beginPath();
    const historySteps = 200;
    for (let i = 0; i <= historySteps; i++) {
      const ti = (i / historySteps) * t;
      let kMax = 0;
      for (let j = 0; j <= 50; j++) {
        const x = j / 50;
        const k = getCurvature(x, ti, cfg);
        if (isFinite(k) && k < 200) kMax = Math.max(kMax, k);
      }
      const px = pm + (ti / T) * pw;
      const py = pm + ph - (Math.min(kMax, kDisplayMax) / kDisplayMax) * ph;
      if (i === 0) pctx.moveTo(px, py);
      else pctx.lineTo(px, py);
    }
    pctx.stroke();

    // Legend
    pctx.fillStyle = '#f97316';
    pctx.font = '10px sans-serif';
    pctx.textAlign = 'left';
    pctx.fillText('max curvature', pm + pw - 100, pm);
    pctx.fillStyle = '#4b5563';
    pctx.fillText('1/(T - t) ref', pm + pw - 100, pm + 14);

    // T marker
    pctx.strokeStyle = '#ef4444';
    pctx.lineWidth = 1;
    pctx.setLineDash([4, 4]);
    pctx.beginPath();
    pctx.moveTo(pm + pw, pm - 10);
    pctx.lineTo(pm + pw, pm + ph);
    pctx.stroke();
    pctx.setLineDash([]);
    pctx.fillStyle = '#ef4444';
    pctx.font = '10px monospace';
    pctx.textAlign = 'center';
    pctx.fillText('T', pm + pw, pm + ph + 14);
  }, [profile, getProfileRadius, getCurvature, W, H, PW, PH]);

  useEffect(() => {
    timeRef.current = 0;
    setSingularityReached(false);
  }, [profile]);

  useEffect(() => {
    const cfg = PROFILES[profile];

    const animate = () => {
      if (isPlaying && !singularityReached) {
        timeRef.current += 0.002 * speed;
        if (timeRef.current >= cfg.singularityTime) {
          timeRef.current = cfg.singularityTime;
          setSingularityReached(true);
        }
      }
      draw();
      animRef.current = requestAnimationFrame(animate);
    };

    animRef.current = requestAnimationFrame(animate);
    return () => cancelAnimationFrame(animRef.current);
  }, [isPlaying, speed, profile, singularityReached, draw]);

  const handleReset = () => {
    timeRef.current = 0;
    setSingularityReached(false);
    setIsPlaying(true);
  };

  return (
    <div className="bg-card rounded-lg border border-border p-4">
      <div className="flex flex-wrap gap-3 mb-4 items-center">
        <ActionButton onClick={() => setIsPlaying(!isPlaying)} size="default">
          {isPlaying ? 'Pause' : 'Play'}
        </ActionButton>
        <ActionButton onClick={handleReset} size="default">
          Reset
        </ActionButton>
        <label className="flex items-center gap-2 text-sm text-muted-foreground">
          Speed:
          <RangeInput
            min={0.25}
            max={3}
            step={0.25}
            value={speed}
            onChange={(e) => setSpeed(parseFloat(e.target.value))}
            className="w-20"
          />
          <span className="w-10 text-right">{speed}x</span>
        </label>
        <select
          value={profile}
          onChange={(e) => setProfile(e.target.value as ProfileType)}
          className="px-2 py-1.5 text-sm rounded-md bg-secondary text-foreground/80 border border-border"
        >
          {Object.entries(PROFILES).map(([key, cfg]) => (
            <option key={key} value={key}>
              {cfg.label}
            </option>
          ))}
        </select>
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

      <p className="text-xs text-center text-muted-foreground mt-2 mb-3">
        Curvature vs. Time (Type I blowup rate 1/(T - t) shown as reference)
      </p>

      <div className="flex justify-center">
        <canvas
          ref={plotCanvasRef}
          width={PW}
          height={PH}
          className="rounded-md w-full"
          style={{ maxWidth: PW, imageRendering: 'auto' }}
        />
      </div>
    </div>
  );
}
