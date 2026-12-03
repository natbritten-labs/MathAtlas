'use client';

import React, { useRef, useEffect, useState, useCallback } from 'react';
import { ActionButton, ToggleButton } from '@/components/shared/DemoControls';

type Topology = 'sphere' | 'torus' | 'genus2';

interface TopologyInfo {
  key: Topology;
  label: string;
  genus: number;
  euler: number;
  targetCurvature: string;
  targetR: number;
  geometry: string;
  description: string;
}

const TOPOLOGIES: TopologyInfo[] = [
  {
    key: 'sphere',
    label: 'Sphere (g=0)',
    genus: 0,
    euler: 2,
    targetCurvature: 'Positive (R > 0)',
    targetR: 1.0,
    geometry: 'Round Sphere (S\u00B2)',
    description: 'Ricci flow contracts to a round sphere with constant positive curvature.',
  },
  {
    key: 'torus',
    label: 'Torus (g=1)',
    genus: 1,
    euler: 0,
    targetCurvature: 'Zero (R = 0)',
    targetR: 0.0,
    geometry: 'Flat Torus (T\u00B2)',
    description: 'Ricci flow flattens the torus to zero curvature everywhere.',
  },
  {
    key: 'genus2',
    label: 'Genus 2 (g=2)',
    genus: 2,
    euler: -2,
    targetCurvature: 'Negative (R < 0)',
    targetR: -1.0,
    geometry: 'Hyperbolic Surface',
    description:
      'Ricci flow drives to constant negative curvature \u2014 hyperbolic geometry.',
  },
];

const N_SURFACE = 120;

function createInitialCurvature(topology: Topology): Float64Array {
  const R = new Float64Array(N_SURFACE);
  const info = TOPOLOGIES.find((t) => t.key === topology)!;
  const baseR = info.targetR;

  // Start with a bumpy version centered on the target average
  for (let i = 0; i < N_SURFACE; i++) {
    const theta = (i / N_SURFACE) * 2 * Math.PI;
    R[i] =
      baseR +
      0.8 * Math.sin(3 * theta) +
      0.5 * Math.cos(7 * theta) +
      0.3 * Math.sin(11 * theta + 1);
  }

  return R;
}

function curvatureToColor(
  R: number,
  minVal: number,
  maxVal: number,
  isDark: boolean
): [number, number, number] {
  const range = maxVal - minVal || 1;
  const t = Math.max(0, Math.min(1, (R - minVal) / range));

  // Blue (negative) -> white/gray (zero) -> red/orange (positive)
  if (t < 0.5) {
    const s = t / 0.5;
    if (isDark) {
      return [
        Math.floor(30 + 100 * s),
        Math.floor(60 + 100 * s),
        Math.floor(200 - 50 * s),
      ];
    }
    return [
      Math.floor(40 + 140 * s),
      Math.floor(80 + 130 * s),
      Math.floor(220 - 30 * s),
    ];
  } else {
    const s = (t - 0.5) / 0.5;
    if (isDark) {
      return [
        Math.floor(130 + 110 * s),
        Math.floor(160 - 80 * s),
        Math.floor(150 - 120 * s),
      ];
    }
    return [
      Math.floor(180 + 60 * s),
      Math.floor(210 - 120 * s),
      Math.floor(190 - 150 * s),
    ];
  }
}

export function UniformizationDemo() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const fieldRef = useRef<Float64Array>(createInitialCurvature('sphere'));
  const animRef = useRef<number>(0);
  const playingRef = useRef(false);

  const [topology, setTopology] = useState<Topology>('sphere');
  const [playing, setPlaying] = useState(false);
  const [time, setTime] = useState(0);

  const currentInfo = TOPOLOGIES.find((t) => t.key === topology)!;
  playingRef.current = playing;

  const isDark = useCallback(() => {
    if (typeof window === 'undefined') return false;
    return document.documentElement.classList.contains('dark');
  }, []);

  const stepFlow = useCallback(() => {
    const R = fieldRef.current;
    const targetR = TOPOLOGIES.find((t) => t.key === topology)!.targetR;
    const dt = 0.02;
    const h = 1 / N_SURFACE;
    const next = new Float64Array(N_SURFACE);

    // Normalized Ricci flow drives R -> targetR (the constant curvature for this topology)
    for (let i = 0; i < N_SURFACE; i++) {
      const im = (i - 1 + N_SURFACE) % N_SURFACE;
      const ip = (i + 1) % N_SURFACE;
      const laplacian = (R[im] + R[ip] - 2 * R[i]) / (h * h);
      next[i] = R[i] + dt * (0.00005 * laplacian - 0.6 * (R[i] - targetR));
    }

    fieldRef.current = next;
  }, [topology]);

  const drawSurface = useCallback(
    (
      ctx: CanvasRenderingContext2D,
      cx: number,
      cy: number,
      rx: number,
      ry: number,
      R: Float64Array,
      minVal: number,
      maxVal: number,
      dark: boolean,
      topoKey: Topology
    ) => {
      // Draw a schematic surface colored by curvature
      const n = R.length;

      if (topoKey === 'sphere') {
        // Draw a circle (sphere cross-section)
        for (let i = 0; i < n; i++) {
          const theta1 = (i / n) * 2 * Math.PI;
          const theta2 = ((i + 1) / n) * 2 * Math.PI;
          const [r, g, b] = curvatureToColor(R[i], minVal, maxVal, dark);

          ctx.fillStyle = `rgb(${r},${g},${b})`;
          ctx.beginPath();
          ctx.moveTo(cx, cy);
          ctx.arc(cx, cy, rx, theta1 - Math.PI / 2, theta2 - Math.PI / 2);
          ctx.closePath();
          ctx.fill();
        }

        // Outline
        ctx.strokeStyle = dark ? '#9ca3af' : '#6b7280';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.arc(cx, cy, rx, 0, 2 * Math.PI);
        ctx.stroke();
      } else if (topoKey === 'torus') {
        // Draw a torus shape (outer ring)
        const outerR = rx;
        const tubeR = rx * 0.35;

        for (let i = 0; i < n; i++) {
          const theta1 = (i / n) * 2 * Math.PI;
          const theta2 = ((i + 1) / n) * 2 * Math.PI;
          const [r, g, b] = curvatureToColor(R[i], minVal, maxVal, dark);

          // Outer edge
          const x1o = cx + (outerR + tubeR) * Math.cos(theta1);
          const y1o = cy + (outerR + tubeR) * 0.5 * Math.sin(theta1);
          const x2o = cx + (outerR + tubeR) * Math.cos(theta2);
          const y2o = cy + (outerR + tubeR) * 0.5 * Math.sin(theta2);

          // Inner edge
          const x1i = cx + (outerR - tubeR) * Math.cos(theta1);
          const y1i = cy + (outerR - tubeR) * 0.5 * Math.sin(theta1);
          const x2i = cx + (outerR - tubeR) * Math.cos(theta2);
          const y2i = cy + (outerR - tubeR) * 0.5 * Math.sin(theta2);

          ctx.fillStyle = `rgb(${r},${g},${b})`;
          ctx.beginPath();
          ctx.moveTo(x1o, y1o);
          ctx.lineTo(x2o, y2o);
          ctx.lineTo(x2i, y2i);
          ctx.lineTo(x1i, y1i);
          ctx.closePath();
          ctx.fill();
        }

        // Outlines
        ctx.strokeStyle = dark ? '#9ca3af' : '#6b7280';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.ellipse(cx, cy, outerR + tubeR, (outerR + tubeR) * 0.5, 0, 0, 2 * Math.PI);
        ctx.stroke();
        ctx.beginPath();
        ctx.ellipse(cx, cy, outerR - tubeR, (outerR - tubeR) * 0.5, 0, 0, 2 * Math.PI);
        ctx.stroke();
      } else {
        // Genus 2: figure-eight / two-holed shape
        const segW = rx * 0.55;
        const segH = ry * 0.7;
        const holeR = rx * 0.18;
        const halfN = Math.floor(n / 2);

        // Left lobe
        for (let i = 0; i < halfN; i++) {
          const theta1 = (i / halfN) * 2 * Math.PI;
          const theta2 = ((i + 1) / halfN) * 2 * Math.PI;
          const [r, g, b] = curvatureToColor(R[i], minVal, maxVal, dark);

          ctx.fillStyle = `rgb(${r},${g},${b})`;
          ctx.beginPath();
          ctx.moveTo(cx - segW * 0.5, cy);
          ctx.arc(cx - segW * 0.5, cy, segH, theta1, theta2);
          ctx.closePath();
          ctx.fill();
        }

        // Right lobe
        for (let i = halfN; i < n; i++) {
          const theta1 = ((i - halfN) / (n - halfN)) * 2 * Math.PI;
          const theta2 = ((i - halfN + 1) / (n - halfN)) * 2 * Math.PI;
          const [r, g, b] = curvatureToColor(R[i], minVal, maxVal, dark);

          ctx.fillStyle = `rgb(${r},${g},${b})`;
          ctx.beginPath();
          ctx.moveTo(cx + segW * 0.5, cy);
          ctx.arc(cx + segW * 0.5, cy, segH, theta1, theta2);
          ctx.closePath();
          ctx.fill();
        }

        // Holes
        ctx.fillStyle = dark ? '#1f2937' : '#ffffff';
        ctx.beginPath();
        ctx.arc(cx - segW * 0.5, cy, holeR, 0, 2 * Math.PI);
        ctx.fill();
        ctx.beginPath();
        ctx.arc(cx + segW * 0.5, cy, holeR, 0, 2 * Math.PI);
        ctx.fill();

        // Outlines
        ctx.strokeStyle = dark ? '#9ca3af' : '#6b7280';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.arc(cx - segW * 0.5, cy, segH, 0, 2 * Math.PI);
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(cx + segW * 0.5, cy, segH, 0, 2 * Math.PI);
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(cx - segW * 0.5, cy, holeR, 0, 2 * Math.PI);
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(cx + segW * 0.5, cy, holeR, 0, 2 * Math.PI);
        ctx.stroke();
      }
    },
    []
  );

  const draw = useCallback(
    (ctx: CanvasRenderingContext2D, width: number, height: number) => {
      const dark = isDark();
      const R = fieldRef.current;

      ctx.fillStyle = dark ? '#1f2937' : '#ffffff';
      ctx.fillRect(0, 0, width, height);

      // Find curvature range
      let minVal = Infinity;
      let maxVal = -Infinity;
      for (let i = 0; i < R.length; i++) {
        if (R[i] < minVal) minVal = R[i];
        if (R[i] > maxVal) maxVal = R[i];
      }
      // Ensure symmetric range around target for good coloring
      const info = TOPOLOGIES.find((t) => t.key === topology)!;
      const absMax = Math.max(Math.abs(minVal - info.targetR), Math.abs(maxVal - info.targetR), 0.5);
      minVal = info.targetR - absMax;
      maxVal = info.targetR + absMax;

      // Layout: left = surface, right = curvature distribution
      const surfCx = width * 0.28;
      const surfCy = height * 0.45;
      const surfR = Math.min(width * 0.2, height * 0.32);

      // Draw surface
      drawSurface(ctx, surfCx, surfCy, surfR, surfR * 0.8, R, minVal, maxVal, dark, topology);

      // Title
      ctx.fillStyle = dark ? '#d1d5db' : '#374151';
      ctx.font = 'bold 13px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(info.geometry, surfCx, surfCy + surfR + 25);

      // Curvature distribution plot (right side)
      const plotLeft = width * 0.55;
      const plotRight = width - 20;
      const plotTop = 40;
      const plotBottom = height - 55;
      const plotW = plotRight - plotLeft;
      const plotH = plotBottom - plotTop;

      // Axes
      ctx.strokeStyle = dark ? '#6b7280' : '#9ca3af';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(plotLeft, plotTop);
      ctx.lineTo(plotLeft, plotBottom);
      ctx.lineTo(plotRight, plotBottom);
      ctx.stroke();

      // Labels
      ctx.fillStyle = dark ? '#d1d5db' : '#374151';
      ctx.font = 'bold 12px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('Curvature R(\u03B8)', (plotLeft + plotRight) / 2, 25);

      // Y axis ticks
      ctx.fillStyle = dark ? '#9ca3af' : '#6b7280';
      ctx.font = '10px monospace';
      ctx.textAlign = 'right';
      const valRange = maxVal - minVal;
      for (let i = 0; i <= 4; i++) {
        const v = minVal + (valRange * i) / 4;
        const y = plotBottom - (i / 4) * plotH;
        ctx.fillText(v.toFixed(1), plotLeft - 5, y + 3);
        ctx.strokeStyle = dark ? 'rgba(107,114,128,0.2)' : 'rgba(156,163,175,0.2)';
        ctx.beginPath();
        ctx.moveTo(plotLeft, y);
        ctx.lineTo(plotRight, y);
        ctx.stroke();
      }

      // Target curvature line
      const targetY = plotBottom - ((info.targetR - minVal) / valRange) * plotH;
      ctx.strokeStyle = dark ? '#34d399' : '#059669';
      ctx.lineWidth = 1.5;
      ctx.setLineDash([6, 4]);
      ctx.beginPath();
      ctx.moveTo(plotLeft, targetY);
      ctx.lineTo(plotRight, targetY);
      ctx.stroke();
      ctx.setLineDash([]);

      ctx.fillStyle = dark ? '#34d399' : '#059669';
      ctx.font = '10px sans-serif';
      ctx.textAlign = 'left';
      ctx.fillText(`target R = ${info.targetR.toFixed(1)}`, plotRight - 75, targetY - 6);

      // Curvature profile
      ctx.strokeStyle = dark ? '#fb923c' : '#ea580c';
      ctx.lineWidth = 2;
      ctx.beginPath();
      for (let i = 0; i < N_SURFACE; i++) {
        const x = plotLeft + (i / N_SURFACE) * plotW;
        const y = plotBottom - ((R[i] - minVal) / valRange) * plotH;
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.stroke();

      // Gauss-Bonnet info at bottom
      ctx.fillStyle = dark ? '#d1d5db' : '#374151';
      ctx.font = '12px sans-serif';
      ctx.textAlign = 'center';
      const gbText = `Gauss-Bonnet: \u222BR dA = 8\u03C0(1\u2212${info.genus}) = ${(
        8 *
        Math.PI *
        (1 - info.genus)
      ).toFixed(2)}`;
      ctx.fillText(gbText, width * 0.5, height - 12);

      // Euler characteristic
      ctx.fillStyle = dark ? '#9ca3af' : '#6b7280';
      ctx.font = '11px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(
        `\u03C7 = ${info.euler}   |   genus = ${info.genus}`,
        width * 0.5,
        height - 30
      );
    },
    [isDark, topology, drawSurface]
  );

  const resetTopology = useCallback(
    (t: Topology) => {
      fieldRef.current = createInitialCurvature(t);
      setTime(0);
    },
    []
  );

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const container = canvas.parentElement;
    if (!container) return;

    const resize = () => {
      const w = container.clientWidth;
      const h = Math.min(400, Math.floor(w * 0.55));
      canvas.width = w;
      canvas.height = h;
    };

    resize();
    window.addEventListener('resize', resize);

    const animate = () => {
      animRef.current = requestAnimationFrame(animate);

      if (playingRef.current) {
        for (let s = 0; s < 2; s++) {
          stepFlow();
        }
        setTime((t) => t + 0.04);
      }

      draw(ctx, canvas.width, canvas.height);
    };

    animate();

    return () => {
      cancelAnimationFrame(animRef.current);
      window.removeEventListener('resize', resize);
    };
  }, [draw, stepFlow]);

  useEffect(() => {
    resetTopology(topology);
  }, [topology, resetTopology]);

  return (
    <div className="bg-card rounded-lg border border-border p-4">
      <div className="relative w-full" style={{ minHeight: 220 }}>
        <canvas ref={canvasRef} className="w-full rounded" />
      </div>

      {/* Controls */}
      <div className="mt-4 flex flex-wrap items-center gap-3">
        <ActionButton primary size="default" onClick={() => setPlaying(!playing)}>
          {playing ? 'Pause' : 'Play'}
        </ActionButton>
        <ActionButton
          onClick={() => {
            resetTopology(topology);
            setPlaying(false);
          }}
          size="default"
        >
          Reset
        </ActionButton>
        <span className="text-sm text-muted-foreground font-mono">
          t = {time.toFixed(2)}
        </span>
      </div>

      {/* Topology selector */}
      <div className="mt-3 flex flex-wrap gap-2">
        <span className="text-sm text-muted-foreground self-center">Topology:</span>
        {TOPOLOGIES.map((t) => (
          <ToggleButton
            pressed={t.key === topology}
            onPressedChange={() => {
              setTopology(t.key);
              setPlaying(false);
            }}
            size="default"
            key={t.key}
          >
            {t.label}
          </ToggleButton>
        ))}
      </div>

      {/* Info card */}
      <div className="mt-4 bg-muted/50 rounded-md p-3">
        <div className="grid grid-cols-2 gap-x-4 gap-y-1 text-sm">
          <div className="text-muted-foreground">Target curvature:</div>
          <div className="font-medium text-foreground/80">
            {currentInfo.targetCurvature}
          </div>
          <div className="text-muted-foreground">Canonical geometry:</div>
          <div className="font-medium text-foreground/80">
            {currentInfo.geometry}
          </div>
          <div className="text-muted-foreground">Euler characteristic:</div>
          <div className="font-medium text-foreground/80">
            {'\u03C7'} = {currentInfo.euler}
          </div>
        </div>
        <p className="mt-2 text-sm text-muted-foreground italic">
          {currentInfo.description}
        </p>
      </div>

      {/* Legend */}
      <div className="mt-3 flex flex-wrap items-center gap-4 text-xs text-muted-foreground">
        <div className="flex items-center gap-1">
          <div className="w-3 h-3 rounded" style={{ background: 'rgb(230, 100, 40)' }} />
          <span>Positive R</span>
        </div>
        <div className="flex items-center gap-1">
          <div className="w-3 h-3 rounded" style={{ background: 'rgb(80, 130, 200)' }} />
          <span>Negative R</span>
        </div>
        <div className="flex items-center gap-1">
          <div className="w-5 h-0.5 border-t border-dashed border-emerald-500" />
          <span>Target constant curvature</span>
        </div>
      </div>
    </div>
  );
}
