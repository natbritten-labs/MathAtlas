'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { greenwoodGleasonColouring } from '@/lib/ramsey/constructions';
import {
  blankColouring,
  edgeIndex,
  monochromaticTriangles,
  type Colouring,
} from '@/lib/ramsey/colouring';
import { ActionButton } from '@/components/shared/DemoControls';
import { MathText } from '@/components/shared/MathText';

/**
 * Add a seventeenth vertex and try to get away with it.
 *
 * The sixteen-vertex Greenwood–Gleason colouring is fixed and triangle-free.
 * The new vertex has sixteen edges and you choose all sixteen colours. There is
 * no choice that works: the best attainable is five monochromatic triangles,
 * which the demo will find for you on request. That impossibility is the heart
 * of the upper half of R(3,3,3) = 17 — the full proof also rules out extending
 * the one other triangle-free 3-colouring of K16 (Kalbfleisch–Stanton 1968).
 */

const N = 17;
const COLOURS = [
  { stroke: '#f43f5e', name: 'rose' },
  { stroke: '#38bdf8', name: 'sky' },
  { stroke: '#fbbf24', name: 'amber' },
];

/** The verified optimum: no spoke colouring does better than this. */
const BEST_POSSIBLE = 5;

export function TriangleHunt() {
  const base = useMemo(() => greenwoodGleasonColouring(), []);
  const [spokes, setSpokes] = useState<number[]>(() => new Array(16).fill(0));
  const [hover, setHover] = useState<number | null>(null);
  const [showBase, setShowBase] = useState(true);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  /** The full 17-vertex colouring: the fixed K16 plus the spokes you chose. */
  const colouring = useMemo<Colouring>(() => {
    const full = blankColouring(N);
    for (let a = 0; a < 16; a++) {
      for (let b = a + 1; b < 16; b++) {
        full[edgeIndex(N, a, b)] = base[edgeIndex(16, a, b)];
      }
      full[edgeIndex(N, a, 16)] = spokes[a];
    }
    return full;
  }, [base, spokes]);

  const mono = useMemo(() => monochromaticTriangles(N, colouring), [colouring]);

  const counts = useMemo(() => {
    const out = [0, 0, 0];
    for (const c of spokes) out[c]++;
    return out;
  }, [spokes]);

  /**
   * Search for the spoke colouring with the fewest monochromatic triangles.
   * Branch and bound over 3^16 assignments; vertex 0 is pinned to the first
   * colour because multiplying the field by a generator permutes the three
   * colours cyclically, so nothing is lost.
   */
  const findBest = useCallback(() => {
    const sameColour: number[][][] = [0, 1, 2].map((colour) =>
      Array.from({ length: 16 }, (_, a) =>
        Array.from({ length: 16 }, (_, b) =>
          a !== b && base[edgeIndex(16, a, b)] === colour ? 1 : 0,
        ),
      ),
    );

    let best = Infinity;
    let bestAssignment: number[] = [];
    const assignment = new Array(16).fill(0);
    const classes: number[][] = [[], [], []];

    const search = (vertex: number, count: number) => {
      if (count >= best) return;
      if (vertex === 16) {
        best = count;
        bestAssignment = [...assignment];
        return;
      }
      const limit = vertex === 0 ? 1 : 3;
      for (let colour = 0; colour < limit; colour++) {
        let added = 0;
        for (const other of classes[colour]) added += sameColour[colour][other][vertex];
        assignment[vertex] = colour;
        classes[colour].push(vertex);
        search(vertex + 1, count + added);
        classes[colour].pop();
      }
    };

    search(0, 0);
    setSpokes(bestAssignment);
  }, [base]);

  const positions = useMemo(() => {
    const out = Array.from({ length: 16 }, (_, i) => {
      const angle = (i / 16) * Math.PI * 2 - Math.PI / 2;
      return { x: 0.5 + 0.395 * Math.cos(angle), y: 0.5 + 0.395 * Math.sin(angle) };
    });
    out.push({ x: 0.5, y: 0.5 });
    return out;
  }, []);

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

      // The fixed colouring on the rim, kept quiet.
      if (showBase) {
        for (let a = 0; a < 16; a++) {
          for (let b = a + 1; b < 16; b++) {
            const pa = at(a);
            const pb = at(b);
            ctx.beginPath();
            ctx.moveTo(pa.x, pa.y);
            ctx.lineTo(pb.x, pb.y);
            ctx.strokeStyle = COLOURS[base[edgeIndex(16, a, b)]].stroke;
            ctx.globalAlpha = 0.16;
            ctx.lineWidth = 1;
            ctx.stroke();
          }
        }
        ctx.globalAlpha = 1;
      }

      // Monochromatic triangles, filled underneath everything bright.
      for (const { vertices: [a, b, c], colour } of mono) {
        const pa = at(a);
        const pb = at(b);
        const pc = at(c);
        ctx.beginPath();
        ctx.moveTo(pa.x, pa.y);
        ctx.lineTo(pb.x, pb.y);
        ctx.lineTo(pc.x, pc.y);
        ctx.closePath();
        ctx.fillStyle = COLOURS[colour].stroke;
        ctx.globalAlpha = 0.13;
        ctx.fill();
        ctx.globalAlpha = 1;

        ctx.beginPath();
        ctx.moveTo(pa.x, pa.y);
        ctx.lineTo(pb.x, pb.y);
        ctx.lineTo(pc.x, pc.y);
        ctx.closePath();
        ctx.strokeStyle = COLOURS[colour].stroke;
        ctx.lineWidth = 2.6;
        ctx.stroke();
      }

      // The sixteen spokes you control.
      const centre = at(16);
      for (let a = 0; a < 16; a++) {
        const p = at(a);
        ctx.beginPath();
        ctx.moveTo(centre.x, centre.y);
        ctx.lineTo(p.x, p.y);
        ctx.strokeStyle = COLOURS[spokes[a]].stroke;
        ctx.lineWidth = hover === a ? 4 : 2.2;
        ctx.globalAlpha = hover === null || hover === a ? 1 : 0.7;
        ctx.stroke();
        ctx.globalAlpha = 1;
      }

      for (let i = 0; i < 17; i++) {
        const p = at(i);
        const isNew = i === 16;
        ctx.beginPath();
        ctx.arc(p.x, p.y, isNew ? 11 : hover === i ? 8 : 6.5, 0, Math.PI * 2);
        ctx.fillStyle = isNew ? '#ffffff' : '#e2e8f0';
        ctx.fill();
        ctx.fillStyle = '#12070c';
        ctx.font = isNew ? '700 10px ui-monospace, monospace' : '600 9px ui-monospace, monospace';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(isNew ? '17' : String(i), p.x, p.y);
      }
    };

    draw();
    const observer = new ResizeObserver(draw);
    observer.observe(canvas);
    return () => observer.disconnect();
  }, [base, spokes, mono, hover, positions, showBase]);

  const spokeAt = (clientX: number, clientY: number): number | null => {
    const canvas = canvasRef.current;
    if (!canvas) return null;
    const rect = canvas.getBoundingClientRect();
    const x = clientX - rect.left;
    const y = clientY - rect.top;
    const cx = positions[16].x * rect.width;
    const cy = positions[16].y * rect.height;

    let best: number | null = null;
    let bestDistance = 13;
    for (let a = 0; a < 16; a++) {
      const ax = positions[a].x * rect.width;
      const ay = positions[a].y * rect.height;
      const dx = ax - cx;
      const dy = ay - cy;
      const lengthSquared = dx * dx + dy * dy;
      const t = Math.max(0, Math.min(1, ((x - cx) * dx + (y - cy) * dy) / lengthSquared));
      const distance = Math.hypot(x - (cx + t * dx), y - (cy + t * dy));
      if (distance < bestDistance) {
        bestDistance = distance;
        best = a;
      }
    }
    return best;
  };

  const cycle = (a: number) =>
    setSpokes((prev) => {
      const next = [...prev];
      next[a] = (next[a] + 1) % 3;
      return next;
    });

  const largest = Math.max(...counts);

  return (
    <div className="rounded-xl border border-border overflow-hidden bg-card">
      <canvas
        ref={canvasRef}
        className="w-full block touch-none cursor-pointer"
        style={{ height: 460 }}
        onPointerMove={(e) => setHover(spokeAt(e.clientX, e.clientY))}
        onPointerLeave={() => setHover(null)}
        onPointerDown={(e) => {
          const a = spokeAt(e.clientX, e.clientY);
          if (a !== null) cycle(a);
        }}
      />

      <div className="p-4 border-t border-border space-y-4">
        <div className="flex flex-wrap gap-2">
          <ActionButton onClick={() => setSpokes(new Array(16).fill(0))}>
            Clear
          </ActionButton>
          <ActionButton
            onClick={() =>
              setSpokes(Array.from({ length: 16 }, () => Math.floor(Math.random() * 3)))
            }
          >
            Randomise
          </ActionButton>
          <ActionButton primary onClick={findBest}>
            Find the best possible
          </ActionButton>
          <ActionButton onClick={() => setShowBase((v) => !v)}>
            {showBase ? 'Hide the fixed edges' : 'Show the fixed edges'}
          </ActionButton>
        </div>

        <div className="rounded-lg p-3 bg-primary/10">
          <p className="text-sm font-medium text-module">
            {mono.length} monochromatic{' '}
            {mono.length === 1 ? 'triangle' : 'triangles'}
            {mono.length === BEST_POSSIBLE && ' — the fewest any assignment achieves'}
          </p>
          <p className="text-xs text-muted-foreground mt-1">
            {mono.length > 0 ? (
              <>
                Every triangle listed uses the new vertex, because the sixteen
                fixed edges contain none on their own:{' '}
                <MathText>{mono
                  .slice(0, 3)
                  .map(
                    (t) =>
                      `${t.vertices.map((v) => (v === 16 ? '17' : v)).join('–')} all ${COLOURS[t.colour].name}`,
                  )
                  .join(', ')}</MathText>
                {mono.length > 3 ? ', …' : ''}
              </>
            ) : (
              'Impossible — and if you are reading this, something is wrong.'
            )}
          </p>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          {COLOURS.map((colour, i) => (
            <div key={colour.name}>
              <div
                className="text-lg font-bold font-mono"
                style={{ color: colour.stroke }}
              >
                {counts[i]}
              </div>
              <div className="text-[10px] text-muted-foreground">
                spokes coloured <MathText>{colour.name}</MathText>
              </div>
            </div>
          ))}
          <div>
            <div className="text-lg font-bold font-mono text-foreground">
              {largest} ≥ 6
            </div>
            <div className="text-[10px] text-muted-foreground">
              pigeonhole, unavoidably
            </div>
          </div>
        </div>

        <div className="rounded-lg bg-muted/50 p-3 space-y-1.5">
          <p className="text-xs text-foreground/80">
            Sixteen spokes into three colours means one colour is used at least
            six times — that is the pigeonhole step, and you can watch the
            counter above refuse to go below six. Now look at those six or more
            vertices inside the colour class they share. That class is the
            Clebsch graph, and the largest set of Clebsch vertices with no edge
            between them has exactly five members. Six vertices therefore contain
            an edge of that colour, and that edge closes a triangle with the new
            vertex.
          </p>
          <p className="text-xs text-muted-foreground">
            Click any spoke to cycle it through rose, sky and amber. The search
            button walks all 3¹⁶ assignments with pruning and returns the
            genuine optimum: {BEST_POSSIBLE} triangles, never zero.
          </p>
        </div>
      </div>
    </div>
  );
}
