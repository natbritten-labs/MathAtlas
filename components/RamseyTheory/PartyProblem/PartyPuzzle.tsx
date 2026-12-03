'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  blankColouring,
  edgeEndpoints,
  edgeCount,
  monochromaticTriangles,
  pentagonColouring,
  type Colouring,
} from '@/lib/ramsey/colouring';
import { ActionButton, ToggleButton } from '@/components/shared/DemoControls';
import { MathText } from '@/components/shared/MathText';

/**
 * Two-colour the edges yourself and try to avoid a monochromatic triangle.
 *
 * On five vertices it can be done — twelve of the 1024 colourings work. On six
 * it cannot, and the demo refuses to let you believe otherwise: every time a
 * monochromatic triangle appears it is drawn, named and counted. The
 * impossibility is not asserted, it is experienced.
 */

const COLOURS = [
  { name: 'friends', stroke: '#f43f5e', glow: 'rgba(244,63,94,0.55)' },
  { name: 'strangers', stroke: '#38bdf8', glow: 'rgba(56,189,248,0.55)' },
];

interface Props {
  /** Number of people at the party. */
  vertices?: number;
}

export function PartyPuzzle({ vertices = 6 }: Props) {
  const [n, setN] = useState(vertices);
  const [colouring, setColouring] = useState<Colouring>(() => blankColouring(vertices));
  const [attempts, setAttempts] = useState(0);
  const [bestSoFar, setBestSoFar] = useState<number | null>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [hovered, setHovered] = useState<number | null>(null);

  const mono = useMemo(() => monochromaticTriangles(n, colouring), [n, colouring]);

  useEffect(() => {
    setBestSoFar((prev) => (prev === null ? mono.length : Math.min(prev, mono.length)));
  }, [mono.length]);

  const reset = (nextN: number) => {
    setN(nextN);
    setColouring(blankColouring(nextN));
    setAttempts(0);
    setBestSoFar(null);
  };

  // Vertex positions on a circle.
  const positions = useMemo(() => {
    return Array.from({ length: n }, (_, i) => {
      const angle = (i / n) * Math.PI * 2 - Math.PI / 2;
      return { x: Math.cos(angle), y: Math.sin(angle) };
    });
  }, [n]);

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
      ctx.clearRect(0, 0, width, height);
      ctx.fillStyle = '#12070c';
      ctx.fillRect(0, 0, width, height);

      const radius = Math.min(width, height) * 0.36;
      const cx = width / 2;
      const cy = height / 2;
      const at = (i: number) => ({
        x: cx + positions[i].x * radius,
        y: cy + positions[i].y * radius,
      });

      // Fill monochromatic triangles first, so edges draw on top.
      for (const { vertices: [a, b, c], colour } of mono) {
        const pa = at(a);
        const pb = at(b);
        const pc = at(c);
        ctx.beginPath();
        ctx.moveTo(pa.x, pa.y);
        ctx.lineTo(pb.x, pb.y);
        ctx.lineTo(pc.x, pc.y);
        ctx.closePath();
        ctx.fillStyle = COLOURS[colour].glow.replace('0.55', '0.18');
        ctx.fill();
      }

      // Edges.
      for (let e = 0; e < edgeCount(n); e++) {
        const [a, b] = edgeEndpoints(n, e);
        const pa = at(a);
        const pb = at(b);
        const colour = COLOURS[colouring[e]];
        const isHovered = hovered === e;
        const inMono = mono.some(
          (t) =>
            t.vertices.includes(a) &&
            t.vertices.includes(b) &&
            t.colour === colouring[e],
        );

        ctx.beginPath();
        ctx.moveTo(pa.x, pa.y);
        ctx.lineTo(pb.x, pb.y);
        ctx.strokeStyle = colour.stroke;
        ctx.lineWidth = inMono ? 4 : isHovered ? 3.5 : 2;
        ctx.globalAlpha = inMono ? 1 : isHovered ? 0.95 : 0.62;
        ctx.stroke();
        ctx.globalAlpha = 1;
      }

      // Vertices.
      for (let i = 0; i < n; i++) {
        const p = at(i);
        ctx.beginPath();
        ctx.arc(p.x, p.y, 9, 0, Math.PI * 2);
        ctx.fillStyle = '#f8fafc';
        ctx.fill();
        ctx.fillStyle = '#12070c';
        ctx.font = '600 11px ui-sans-serif, system-ui';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(String(i + 1), p.x, p.y);
      }
    };

    draw();
    const observer = new ResizeObserver(draw);
    observer.observe(canvas);
    return () => observer.disconnect();
  }, [n, colouring, mono, hovered, positions]);

  // Which edge is under the pointer?
  const edgeAt = (clientX: number, clientY: number): number | null => {
    const canvas = canvasRef.current;
    if (!canvas) return null;
    const rect = canvas.getBoundingClientRect();
    const x = clientX - rect.left;
    const y = clientY - rect.top;
    const radius = Math.min(rect.width, rect.height) * 0.36;
    const cx = rect.width / 2;
    const cy = rect.height / 2;

    let best: number | null = null;
    let bestDistance = 14;
    for (let e = 0; e < edgeCount(n); e++) {
      const [a, b] = edgeEndpoints(n, e);
      const ax = cx + positions[a].x * radius;
      const ay = cy + positions[a].y * radius;
      const bx = cx + positions[b].x * radius;
      const by = cy + positions[b].y * radius;
      // Distance from the point to the segment.
      const dx = bx - ax;
      const dy = by - ay;
      const lengthSquared = dx * dx + dy * dy;
      const t = Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / lengthSquared));
      const distance = Math.hypot(x - (ax + t * dx), y - (ay + t * dy));
      if (distance < bestDistance) {
        bestDistance = distance;
        best = e;
      }
    }
    return best;
  };

  const flip = (e: number) => {
    setColouring((prev) => {
      const next = new Uint8Array(prev);
      next[e] = next[e] === 0 ? 1 : 0;
      return next;
    });
    setAttempts((a) => a + 1);
  };

  const randomise = () => {
    setColouring(() => {
      const next = blankColouring(n);
      for (let e = 0; e < next.length; e++) next[e] = Math.random() < 0.5 ? 0 : 1;
      return next;
    });
    setAttempts((a) => a + 1);
  };

  const solved = mono.length === 0;

  return (
    <div className="rounded-xl border border-border overflow-hidden bg-card">
      <canvas
        ref={canvasRef}
        className="w-full block touch-none cursor-pointer"
        style={{ height: 420 }}
        onPointerMove={(e) => setHovered(edgeAt(e.clientX, e.clientY))}
        onPointerLeave={() => setHovered(null)}
        onPointerDown={(e) => {
          const edge = edgeAt(e.clientX, e.clientY);
          if (edge !== null) flip(edge);
        }}
      />

      <div className="p-4 border-t border-border space-y-4">
        <div className="flex flex-wrap gap-2">
          {[5, 6].map((count) => (
            <ToggleButton pressed={n === count} onPressedChange={() => reset(count)} key={count}>
              {count} people
            </ToggleButton>
          ))}
          <ActionButton onClick={randomise}>
            Randomise
          </ActionButton>
          <ActionButton
            onClick={() => {
              if (n === 5) {
                setColouring(pentagonColouring());
                setAttempts((a) => a + 1);
              }
            }}
            disabled={n !== 5}
          >
            Show a solution
          </ActionButton>
          <ActionButton onClick={() => reset(n)}>
            Clear
          </ActionButton>
        </div>

        {/* Verdict */}
        <div
          className={`rounded-lg p-3 ${
            solved
              ? 'bg-emerald-50 dark:bg-emerald-900/25'
              : 'bg-primary/10'
          }`}
        >
          <p
            className={`text-sm font-medium ${
              solved
                ? 'text-emerald-700 dark:text-emerald-300'
                : 'text-module'
            }`}
          >
            <MathText>{solved
              ? n === 5
                ? 'No monochromatic triangle. On five people it can be done — one of only twelve ways.'
                : 'No monochromatic triangle.'
              : `${mono.length} monochromatic ${mono.length === 1 ? 'triangle' : 'triangles'}: ` +
                mono
                  .slice(0, 4)
                  .map(
                    (t) =>
                      `${t.vertices.map((v) => v + 1).join('–')} all ${COLOURS[t.colour].name}`,
                  )
                  .join(', ') +
                (mono.length > 4 ? ', …' : '')}</MathText>
          </p>
          {n === 6 && !solved && (
            <p className="text-xs text-muted-foreground mt-1">
              There is no arrangement that works. Every one of the 32,768
              colourings of six vertices contains one.
            </p>
          )}
        </div>

        <div className="grid grid-cols-3 gap-3">
          <div>
            <div className="text-lg font-bold font-mono text-module">
              {attempts}
            </div>
            <div className="text-[10px] text-muted-foreground">changes made</div>
          </div>
          <div>
            <div className="text-lg font-bold font-mono text-module">
              {bestSoFar ?? '—'}
            </div>
            <div className="text-[10px] text-muted-foreground">
              fewest triangles reached
            </div>
          </div>
          <div>
            <div className="text-lg font-bold font-mono text-muted-foreground">
              {2 ** edgeCount(n)}
            </div>
            <div className="text-[10px] text-muted-foreground">
              possible colourings
            </div>
          </div>
        </div>

        <p className="text-xs text-muted-foreground">
          Click any edge to flip it between{' '}
          <span className="text-rose-500 font-medium">friends</span> and{' '}
          <span className="text-sky-400 font-medium">strangers</span>. The goal
          is to leave no triangle in a single colour. Five people allow it; six
          never do, and the second number below tells you how close you got.
        </p>
      </div>
    </div>
  );
}
