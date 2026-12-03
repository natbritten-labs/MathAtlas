'use client';

import React, { useRef, useEffect, useState, useCallback } from 'react';
import { RangeInput } from '@/components/shared/DemoControls';

interface GroupElement {
  label: string;
  type: 'rotation' | 'reflection';
  index: number;
}

/**
 * Dihedral Group D_n Visualization
 * Shows a regular n-gon with all symmetry elements and an animated Cayley table.
 */
export function DihedralGroupDemo() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [n, setN] = useState(4);
  const [activeElement, setActiveElement] = useState<GroupElement | null>(null);
  const [animProgress, setAnimProgress] = useState(1);
  const animFrameRef = useRef<number>(0);
  const animStartRef = useRef<number>(0);

  const WIDTH = 700;
  const HEIGHT = 400;

  // Generate group elements for D_n
  const getElements = useCallback((): GroupElement[] => {
    const elems: GroupElement[] = [];
    for (let i = 0; i < n; i++) {
      elems.push({
        label: i === 0 ? 'e' : i === 1 ? 'r' : `r${'\u00B2\u00B3\u2074\u2075\u2076\u2077'[i - 2] || '^' + i}`,
        type: 'rotation',
        index: i,
      });
    }
    for (let i = 0; i < n; i++) {
      const prefix = i === 0 ? 's' : i === 1 ? 'sr' : `sr${'\u00B2\u00B3\u2074\u2075\u2076\u2077'[i - 2] || '^' + i}`;
      elems.push({
        label: prefix,
        type: 'reflection',
        index: i,
      });
    }
    return elems;
  }, [n]);

  // Multiply two group elements: returns index in the group (0..2n-1)
  const multiply = useCallback((a: number, b: number): number => {
    // Elements 0..n-1 are rotations r^i, elements n..2n-1 are sr^i
    const isRefA = a >= n;
    const isRefB = b >= n;
    const rotA = a % n;
    const rotB = b % n;

    if (!isRefA && !isRefB) {
      // r^a * r^b = r^(a+b)
      return (rotA + rotB) % n;
    } else if (!isRefA && isRefB) {
      // r^a * sr^b = sr^(b-a mod n)
      return n + ((rotB - rotA + n) % n);
    } else if (isRefA && !isRefB) {
      // sr^a * r^b = sr^(a+b)
      return n + ((rotA + rotB) % n);
    } else {
      // sr^a * sr^b = s r^a s r^b = r^(-a) r^b = r^(b-a mod n)
      return ((rotB - rotA + n) % n);
    }
  }, [n]);

  // Get a color for a group element index
  const getElementColor = useCallback((idx: number): string => {
    const hue = (idx / (2 * n)) * 360;
    return `hsl(${hue}, 70%, 55%)`;
  }, [n]);

  const draw = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const dpr = window.devicePixelRatio || 1;
    ctx.save();
    ctx.scale(dpr, dpr);

    ctx.fillStyle = '#0a0a1a';
    ctx.fillRect(0, 0, WIDTH, HEIGHT);

    // --- Left side: n-gon with symmetry elements ---
    const polygonCx = 170;
    const polygonCy = HEIGHT / 2;
    const polyRadius = 110;

    // Compute vertices of n-gon
    const vertices: { x: number; y: number }[] = [];
    for (let i = 0; i < n; i++) {
      const angle = (-Math.PI / 2) + (2 * Math.PI * i) / n;
      vertices.push({
        x: polygonCx + polyRadius * Math.cos(angle),
        y: polygonCy + polyRadius * Math.sin(angle),
      });
    }

    // Compute current transform for animation
    let transformAngle = 0;
    let reflectAxis: number | null = null;
    if (activeElement && animProgress < 1) {
      if (activeElement.type === 'rotation') {
        transformAngle = (2 * Math.PI * activeElement.index) / n * animProgress;
      } else {
        reflectAxis = (-Math.PI / 2) + (Math.PI * activeElement.index) / n;
      }
    }

    // Draw mirror lines (faint)
    ctx.strokeStyle = 'rgba(0, 229, 255, 0.15)';
    ctx.lineWidth = 1;
    ctx.setLineDash([4, 4]);
    for (let i = 0; i < n; i++) {
      const angle = (-Math.PI / 2) + (Math.PI * i) / n;
      ctx.beginPath();
      ctx.moveTo(polygonCx + (polyRadius + 20) * Math.cos(angle), polygonCy + (polyRadius + 20) * Math.sin(angle));
      ctx.lineTo(polygonCx - (polyRadius + 20) * Math.cos(angle), polygonCy - (polyRadius + 20) * Math.sin(angle));
      ctx.stroke();
    }
    ctx.setLineDash([]);

    // Highlight active mirror line
    if (activeElement && activeElement.type === 'reflection') {
      const angle = (-Math.PI / 2) + (Math.PI * activeElement.index) / n;
      ctx.strokeStyle = 'rgba(0, 229, 255, 0.7)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(polygonCx + (polyRadius + 25) * Math.cos(angle), polygonCy + (polyRadius + 25) * Math.sin(angle));
      ctx.lineTo(polygonCx - (polyRadius + 25) * Math.cos(angle), polygonCy - (polyRadius + 25) * Math.sin(angle));
      ctx.stroke();
    }

    // Apply transform and draw polygon
    ctx.save();
    ctx.translate(polygonCx, polygonCy);
    if (transformAngle !== 0) {
      ctx.rotate(transformAngle);
    }
    if (reflectAxis !== null) {
      // Animate reflection: interpolate between identity and reflection
      const t = animProgress;
      ctx.rotate(reflectAxis);
      ctx.transform(1, 0, 0, 1 - 2 * t, 0, 0);
      ctx.rotate(-reflectAxis);
    }
    ctx.translate(-polygonCx, -polygonCy);

    // Draw polygon fill
    ctx.fillStyle = 'rgba(0, 229, 255, 0.08)';
    ctx.beginPath();
    for (let i = 0; i < n; i++) {
      if (i === 0) ctx.moveTo(vertices[i].x, vertices[i].y);
      else ctx.lineTo(vertices[i].x, vertices[i].y);
    }
    ctx.closePath();
    ctx.fill();

    // Draw polygon edges
    ctx.strokeStyle = 'rgba(0, 229, 255, 0.7)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    for (let i = 0; i < n; i++) {
      if (i === 0) ctx.moveTo(vertices[i].x, vertices[i].y);
      else ctx.lineTo(vertices[i].x, vertices[i].y);
    }
    ctx.closePath();
    ctx.stroke();

    // Draw vertices with labels
    for (let i = 0; i < n; i++) {
      const v = vertices[i];
      ctx.fillStyle = i === 0 ? '#ff6b6b' : '#00e5ff';
      ctx.beginPath();
      ctx.arc(v.x, v.y, 6, 0, Math.PI * 2);
      ctx.fill();

      const labelAngle = (-Math.PI / 2) + (2 * Math.PI * i) / n;
      const lx = polygonCx + (polyRadius + 18) * Math.cos(labelAngle);
      const ly = polygonCy + (polyRadius + 18) * Math.sin(labelAngle);
      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 13px system-ui';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(`${i + 1}`, lx, ly);
    }

    ctx.restore();

    // --- Right side: Cayley table ---
    const tableLeft = 360;
    const tableTop = 30;
    const elements = getElements();
    const cellSize = Math.min(20, (WIDTH - tableLeft - 20) / (2 * n + 1), (HEIGHT - tableTop - 20) / (2 * n + 1));

    // Title
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 13px system-ui';
    ctx.textAlign = 'left';
    ctx.fillText(`Cayley Table for D${n}`, tableLeft, tableTop - 10);

    // Header row
    ctx.font = `${Math.min(10, cellSize * 0.55)}px system-ui`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    for (let j = 0; j < 2 * n; j++) {
      const x = tableLeft + (j + 1) * cellSize + cellSize / 2;
      const y = tableTop + cellSize / 2;
      ctx.fillStyle = 'rgba(255,255,255,0.6)';
      ctx.fillText(elements[j].label, x, y);
    }

    // Header column
    for (let i = 0; i < 2 * n; i++) {
      const x = tableLeft + cellSize / 2;
      const y = tableTop + (i + 1) * cellSize + cellSize / 2;
      ctx.fillStyle = 'rgba(255,255,255,0.6)';
      ctx.fillText(elements[i].label, x, y);
    }

    // Table cells
    for (let i = 0; i < 2 * n; i++) {
      for (let j = 0; j < 2 * n; j++) {
        const result = multiply(i, j);
        const x = tableLeft + (j + 1) * cellSize;
        const y = tableTop + (i + 1) * cellSize;

        ctx.fillStyle = getElementColor(result);
        ctx.globalAlpha = 0.75;
        ctx.fillRect(x, y, cellSize - 1, cellSize - 1);
        ctx.globalAlpha = 1.0;

        if (cellSize >= 16) {
          ctx.fillStyle = '#ffffff';
          ctx.font = `${Math.min(9, cellSize * 0.45)}px system-ui`;
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText(elements[result].label, x + cellSize / 2, y + cellSize / 2);
        }
      }
    }

    // Legend
    ctx.fillStyle = 'rgba(255,255,255,0.5)';
    ctx.font = '11px system-ui';
    ctx.textAlign = 'left';
    const legendY = tableTop + (2 * n + 1) * cellSize + 15;
    if (legendY < HEIGHT - 30) {
      ctx.fillText(`|D${n}| = ${2 * n} elements: ${n} rotations + ${n} reflections`, tableLeft, legendY);
    }

    // Active element label
    if (activeElement) {
      ctx.fillStyle = '#00e5ff';
      ctx.font = 'bold 14px system-ui';
      ctx.textAlign = 'center';
      ctx.fillText(
        `Applying: ${activeElement.label} (${activeElement.type})`,
        polygonCx,
        HEIGHT - 20
      );
    }

    ctx.restore();
  }, [n, activeElement, animProgress, getElements, multiply, getElementColor]);

  // DPR scaling
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const dpr = window.devicePixelRatio || 1;
    canvas.width = WIDTH * dpr;
    canvas.height = HEIGHT * dpr;
    canvas.style.width = `${WIDTH}px`;
    canvas.style.height = `${HEIGHT}px`;
  }, []);

  useEffect(() => {
    draw();
  }, [draw]);

  const applyElement = useCallback((elem: GroupElement) => {
    setActiveElement(elem);
    setAnimProgress(0);
    animStartRef.current = performance.now();

    const animate = (time: number) => {
      const elapsed = time - animStartRef.current;
      const duration = 600;
      const progress = Math.min(elapsed / duration, 1);
      // Ease out
      const eased = 1 - Math.pow(1 - progress, 3);
      setAnimProgress(eased);

      if (progress < 1) {
        animFrameRef.current = requestAnimationFrame(animate);
      }
    };
    animFrameRef.current = requestAnimationFrame(animate);
  }, []);

  useEffect(() => {
    return () => cancelAnimationFrame(animFrameRef.current);
  }, []);

  const elements = getElements();
  const rotations = elements.filter(e => e.type === 'rotation');
  const reflections = elements.filter(e => e.type === 'reflection');

  return (
    <div className="bg-card rounded-lg border border-border">
      <div className="p-4">
        <h3 className="text-lg font-bold text-foreground mb-1">
          Dihedral Group D<sub>{n}</sub>
        </h3>
        <p className="text-sm text-muted-foreground mb-4">
          The symmetry group of a regular {n}-gon has {2 * n} elements: {n} rotations and {n} reflections.
        </p>
        <div className="flex justify-center">
          <canvas
            ref={canvasRef}
            className="rounded-lg border border-gray-700"
            style={{ width: WIDTH, height: HEIGHT, maxWidth: '100%' }}
          />
        </div>
      </div>

      <div className="border-t border-border bg-muted/50 p-4 rounded-b-lg">
        <div className="flex flex-wrap items-center gap-4 mb-3">
          <div className="flex items-center gap-2">
            <label className="text-sm font-medium text-foreground/80">
              n:
            </label>
            <RangeInput
              min={3}
              max={8}
              value={n}
              onChange={(e) => {
                setN(Number(e.target.value));
                setActiveElement(null);
                setAnimProgress(1);
              }}
              className="w-28"
            />
            <span className="text-sm font-mono text-muted-foreground w-4 text-center">
              {n}
            </span>
          </div>
        </div>

        <div className="mb-2">
          <span className="text-xs font-medium text-muted-foreground uppercase tracking-wide">
            Rotations:
          </span>
          <div className="flex flex-wrap gap-1 mt-1">
            {rotations.map((elem) => (
              <button
                key={elem.label}
                onClick={() => applyElement(elem)}
                className={`px-2 py-1 text-xs font-mono rounded transition-colors ${
                  activeElement?.label === elem.label
                    ? 'bg-primary text-primary-foreground'
                    : 'bg-muted text-foreground/80 hover:bg-cyan-100 dark:hover:bg-cyan-900'
                }`}
              >
                {elem.label}
              </button>
            ))}
          </div>
        </div>

        <div>
          <span className="text-xs font-medium text-muted-foreground uppercase tracking-wide">
            Reflections:
          </span>
          <div className="flex flex-wrap gap-1 mt-1">
            {reflections.map((elem) => (
              <button
                key={elem.label}
                onClick={() => applyElement(elem)}
                className={`px-2 py-1 text-xs font-mono rounded transition-colors ${
                  activeElement?.label === elem.label
                    ? 'bg-primary text-primary-foreground'
                    : 'bg-muted text-foreground/80 hover:bg-cyan-100 dark:hover:bg-cyan-900'
                }`}
              >
                {elem.label}
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
