'use client';

import React, { useMemo, useState, useEffect, useRef } from 'react';
import {
  greenwoodGleasonColouring,
  cubicCosets,
  gf16Generator,
} from '@/lib/ramsey/constructions';
import {
  edgeIndex,
  monochromaticTriangles,
  largestMonochromaticClique,
} from '@/lib/ramsey/colouring';
import { ActionButton, ToggleButton } from '@/components/shared/DemoControls';
import { MathText } from '@/components/shared/MathText';

/**
 * The Greenwood–Gleason three-colouring of K16.
 *
 * 120 edges split evenly into three classes of 40, none containing a triangle.
 * Each class is the Clebsch graph. This is the witness that R(3,3,3) is at
 * least 17, and since R(3,3,3) equals 17 it is as far as sixteen vertices can
 * possibly be pushed.
 *
 * The colouring is generated from GF(16) when the component mounts, so the
 * structure on screen is the arithmetic, not a stored picture.
 */

const COLOURS = [
  { stroke: '#f43f5e', label: 'red', fill: 'rgba(244,63,94,0.10)' },
  { stroke: '#38bdf8', label: 'blue', fill: 'rgba(56,189,248,0.10)' },
  { stroke: '#fbbf24', label: 'amber', fill: 'rgba(251,191,36,0.10)' },
];

type Layout = 'circle' | 'grid';

export function ClebschPartition() {
  const [visible, setVisible] = useState<[boolean, boolean, boolean]>([true, true, true]);
  const [layout, setLayout] = useState<Layout>('circle');
  const [hoverVertex, setHoverVertex] = useState<number | null>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  const colouring = useMemo(() => greenwoodGleasonColouring(), []);
  const cosets = useMemo(() => cubicCosets(), []);
  const generator = useMemo(() => gf16Generator(), []);

  const stats = useMemo(() => {
    const counts = [0, 0, 0];
    for (const c of colouring) counts[c]++;
    return {
      counts,
      monochromatic: monochromaticTriangles(16, colouring).length,
      largest: [0, 1, 2].map(
        (c) => largestMonochromaticClique(16, colouring, c).length,
      ),
    };
  }, [colouring]);

  const positions = useMemo(() => {
    if (layout === 'circle') {
      return Array.from({ length: 16 }, (_, i) => {
        const angle = (i / 16) * Math.PI * 2 - Math.PI / 2;
        return { x: 0.5 + 0.40 * Math.cos(angle), y: 0.5 + 0.40 * Math.sin(angle) };
      });
    }
    // A 4x4 grid indexed by the two halves of the GF(16) bit pattern, which
    // makes the additive structure visible.
    return Array.from({ length: 16 }, (_, i) => ({
      x: 0.18 + 0.213 * (i & 3),
      y: 0.18 + 0.213 * ((i >> 2) & 3),
    }));
  }, [layout]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const draw = () => {
      const dpr = Math.min(window.devicePixelRatio, 2);
      const width = canvas.clientWidth;
      const height = canvas.clientHeight;
      if (canvas.width !== width * dpr || canvas.height !== height * dpr) {
        canvas.width = width * dpr;
        canvas.height = height * dpr;
      }
      const ctx = canvas.getContext('2d');
      if (!ctx) return;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.fillStyle = '#12070c';
      ctx.fillRect(0, 0, width, height);

      const at = (i: number) => ({
        x: positions[i].x * width,
        y: positions[i].y * height,
      });

      for (let a = 0; a < 16; a++) {
        for (let b = a + 1; b < 16; b++) {
          const colour = colouring[edgeIndex(16, a, b)];
          if (!visible[colour]) continue;
          const touchesHover =
            hoverVertex === null || a === hoverVertex || b === hoverVertex;
          const pa = at(a);
          const pb = at(b);
          ctx.beginPath();
          ctx.moveTo(pa.x, pa.y);
          ctx.lineTo(pb.x, pb.y);
          ctx.strokeStyle = COLOURS[colour].stroke;
          ctx.lineWidth = touchesHover && hoverVertex !== null ? 2.4 : 1.1;
          ctx.globalAlpha = touchesHover ? (hoverVertex !== null ? 1 : 0.62) : 0.08;
          ctx.stroke();
          ctx.globalAlpha = 1;
        }
      }

      for (let i = 0; i < 16; i++) {
        const p = at(i);
        ctx.beginPath();
        ctx.arc(p.x, p.y, i === hoverVertex ? 8 : 6, 0, Math.PI * 2);
        ctx.fillStyle = i === hoverVertex ? '#ffffff' : '#e2e8f0';
        ctx.fill();
        ctx.fillStyle = '#12070c';
        ctx.font = '600 9px ui-monospace, monospace';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(String(i), p.x, p.y);
      }
    };

    draw();
    const observer = new ResizeObserver(draw);
    observer.observe(canvas);
    return () => observer.disconnect();
  }, [colouring, visible, positions, hoverVertex]);

  const vertexAt = (clientX: number, clientY: number): number | null => {
    const canvas = canvasRef.current;
    if (!canvas) return null;
    const rect = canvas.getBoundingClientRect();
    const x = clientX - rect.left;
    const y = clientY - rect.top;
    for (let i = 0; i < 16; i++) {
      const px = positions[i].x * rect.width;
      const py = positions[i].y * rect.height;
      if (Math.hypot(x - px, y - py) < 14) return i;
    }
    return null;
  };

  return (
    <div className="rounded-xl border border-border overflow-hidden bg-card">
      <canvas
        ref={canvasRef}
        className="w-full block touch-none"
        style={{ height: 460 }}
        onPointerMove={(e) => setHoverVertex(vertexAt(e.clientX, e.clientY))}
        onPointerLeave={() => setHoverVertex(null)}
      />

      <div className="p-4 border-t border-border space-y-4">
        <div className="flex flex-wrap gap-2">
          {COLOURS.map((c, i) => (
            <ToggleButton
              pressed={visible[i]}
              onPressedChange={() =>
                setVisible((prev) => {
                  const next = [...prev] as [boolean, boolean, boolean];
                  next[i] = !next[i];
                  return next;
                })}
              key={c.label}
              className="gap-2"
            >
              <span
                className="w-2.5 h-2.5 rounded-full"
                style={{ backgroundColor: c.stroke, opacity: visible[i] ? 1 : 0.25 }}
              />
              {stats.counts[i]} edges
            </ToggleButton>
          ))}
          <ActionButton onClick={() => setLayout((l) => (l === 'circle' ? 'grid' : 'circle'))}>
            {layout === 'circle' ? 'Grid layout' : 'Circle layout'}
          </ActionButton>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <div>
            <div className="text-lg font-bold font-mono text-module">
              {stats.monochromatic}
            </div>
            <div className="text-[10px] text-muted-foreground">
              monochromatic triangles
            </div>
          </div>
          <div>
            <div className="text-lg font-bold font-mono text-foreground">
              {stats.counts.reduce((a, b) => a + b, 0)}
            </div>
            <div className="text-[10px] text-muted-foreground">edges in total</div>
          </div>
          <div>
            <div className="text-lg font-bold font-mono text-foreground">
              <MathText>{stats.largest.join(' / ')}</MathText>
            </div>
            <div className="text-[10px] text-muted-foreground">
              largest clique per colour
            </div>
          </div>
          <div>
            <div className="text-lg font-bold font-mono text-amber-600 dark:text-amber-400">
              17
            </div>
            <div className="text-[10px] text-muted-foreground">R(3,3,3)</div>
          </div>
        </div>

        <div className="rounded-lg bg-muted/50 p-3 space-y-1.5">
          <p className="text-xs text-foreground/80">
            Vertices are the sixteen elements of the field GF(16). The edge
            between <span className="font-mono">x</span> and{' '}
            <span className="font-mono">y</span> takes its colour from which of
            three sets contains <span className="font-mono">x − y</span> — and in
            this field subtracting is the same as adding, so there is no
            direction to worry about.
          </p>
          <p className="text-xs text-muted-foreground font-mono">
            generator {generator} · cosets{' '}
            <MathText>{cosets.map((c) => `{${[...c].sort((a, b) => a - b).join(',')}}`).join(' ')}</MathText>
          </p>
        </div>

        <p className="text-xs text-muted-foreground">
          Hover a vertex to isolate its edges. Turn colours off one at a time:
          each class on its own is 5-regular with 40 edges and no triangle
          anywhere — the Clebsch graph. Three copies of it tile all 120 edges of
          the complete graph, which is why sixteen vertices can be three-coloured
          and seventeen cannot.
        </p>
      </div>
    </div>
  );
}
