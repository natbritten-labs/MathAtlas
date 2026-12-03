'use client';

import React, { useRef, useEffect, useState } from 'react';
import { ActionButton } from '@/components/shared/DemoControls';

const W = 640;
const H = 360;
const LX = 70; // left edge of the flattened base
const RX = 570; // right edge (identified with the left edge)
const SPAN = RX - LX;
const UY = 120; // the u-strand
const VY = 200; // the v-strand
const BY = 300; // the base segment
const BX = 245; // the marked base point x
const TRAVEL_MS = 3200;

type Phase = 'idle' | 'dragging' | 'failed' | 'traveling' | 'arrived';

/** Position in the total space after sweeping base-distance d from (x, u).
 *  The strands are glued with a swap at the edges (a Möbius double cover),
 *  so passing the seam moves you from the u-strand to the v-strand. */
function totalPos(d: number): { x: number; y: number; onTop: boolean } {
  const firstLeg = RX - BX;
  if (d <= firstLeg) return { x: BX + d, y: UY, onTop: true };
  return { x: LX + (d - firstLeg), y: VY, onTop: false };
}

function basePos(d: number): number {
  const x = BX + d;
  return x > RX ? LX + (x - RX) : x;
}

function Chevron({ x, y, color }: { x: number; y: number; color: string }) {
  return <polygon points={`${x - 5},${y - 7} ${x + 6},${y} ${x - 5},${y + 7}`} fill={color} />;
}

/**
 * The HoTT book's Remark 2.7.1, made grabbable. The base circle is drawn flat
 * as a segment with its ends identified; over every base point sits a two-point
 * fiber {u, v}, and the strands glue up with a swap at the seam — the Möbius
 * double cover. Try to connect (x, u) to (x, v): dragging straight down the
 * fiber fails (the fiber is discrete — there is nothing in between), but
 * traveling once around the base arrives at (x, v) along the strands.
 */
export function SigmaGotcha({ className = '' }: { className?: string }) {
  const svgRef = useRef<SVGSVGElement>(null);
  const rafRef = useRef(0);
  const [phase, setPhase] = useState<Phase>('idle');
  const [dragY, setDragY] = useState(UY);
  const [dist, setDist] = useState(0); // base distance traveled from x

  // Automatic trip around the base
  useEffect(() => {
    if (phase !== 'traveling') return;
    const start = performance.now();
    const tick = (now: number) => {
      const t = Math.min((now - start) / TRAVEL_MS, 1);
      const eased = t * t * (3 - 2 * t);
      setDist(eased * SPAN);
      if (t < 1) {
        rafRef.current = requestAnimationFrame(tick);
      } else {
        setPhase('arrived');
      }
    };
    rafRef.current = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafRef.current);
  }, [phase]);

  const svgY = (e: React.PointerEvent): number => {
    const rect = svgRef.current?.getBoundingClientRect();
    if (!rect) return UY;
    return ((e.clientY - rect.top) / rect.height) * H;
  };

  const onHandleDown = (e: React.PointerEvent<SVGCircleElement>) => {
    if (phase === 'traveling') return;
    setDist(0);
    setDragY(UY);
    setPhase('dragging');
    e.currentTarget.setPointerCapture(e.pointerId);
  };
  const onHandleMove = (e: React.PointerEvent<SVGCircleElement>) => {
    if (phase !== 'dragging') return;
    setDragY(Math.max(UY, Math.min(VY, svgY(e))));
  };
  const onHandleUp = () => {
    if (phase !== 'dragging') return;
    setPhase(dragY > UY + 14 ? 'failed' : 'idle');
    setDragY(UY);
  };

  const travel = () => {
    setDragY(UY);
    setDist(0);
    setPhase('traveling');
  };
  const reset = () => {
    cancelAnimationFrame(rafRef.current);
    setDragY(UY);
    setDist(0);
    setPhase('idle');
  };

  const pos = totalPos(dist);
  const bx = basePos(dist);
  const pastSeam = dist > RX - BX;
  const moving = phase === 'traveling' || phase === 'arrived';

  const verdict: Record<Phase, string> = {
    idle: 'Task: connect (x, u) to (x, v) in the total space. Drag the white point straight down, or travel the base.',
    dragging:
      'You are leaving the total space — the gap between the strands is not part of Σ. The fiber is two bare points.',
    failed:
      'No path inside the fiber. {u, v} is discrete: there is nothing between u and v, so no fiberwise path connects them.',
    traveling:
      'Riding the strands. Watch the violet marker on the base: the first coordinate is sweeping a full loop around the circle.',
    arrived:
      'Arrived at (x, v): equal in the total space, unequal in the fiber. A Σ-path is a base path plus a path lying over it — and this one winds the base once, picking up the swap at the seam.',
  };
  const verdictTone =
    phase === 'failed'
      ? 'text-rose-600 dark:text-rose-400'
      : phase === 'arrived'
        ? 'text-emerald-600 dark:text-emerald-400'
        : 'text-muted-foreground';

  return (
    <div className={`space-y-3 ${className}`}>
      <div className="flex flex-wrap gap-2 items-center">
        <ActionButton primary size="default" onClick={travel} disabled={phase === 'traveling'}>
          {phase === 'traveling' ? 'Traveling…' : 'Travel the base'}
        </ActionButton>
        <ActionButton onClick={reset} size="default">
          Reset
        </ActionButton>
        <span className="ml-auto text-xs text-muted-foreground">
          or drag the white point down the fiber
        </span>
      </div>

      <svg
        ref={svgRef}
        viewBox={`0 0 ${W} ${H}`}
        className="w-full max-w-[640px] mx-auto rounded-lg border border-border touch-none select-none"
        role="img"
        aria-label="The Möbius double cover of the circle, drawn flat: two twisted strands over a base segment with identified ends"
      >
        <rect width={W} height={H} fill="#0a0a1a" rx={8} />

        {/* Seam: the identified edges */}
        <line x1={LX} y1={UY - 30} x2={LX} y2={BY + 14} stroke="#2b2b4d" strokeDasharray="4 4" />
        <line x1={RX} y1={UY - 30} x2={RX} y2={BY + 14} stroke="#2b2b4d" strokeDasharray="4 4" />
        <text x={(LX + RX) / 2} y={BY + 36} fill="#8b8bb5" fontSize={12} fontFamily="monospace" textAnchor="middle">
          the dashed edges are glued: the base is a circle
        </text>

        {/* Base segment */}
        <line x1={LX} y1={BY} x2={RX} y2={BY} stroke="#8b5cf6" strokeWidth={2.5} />
        <text x={LX - 12} y={BY + 4} fill="#8b8bb5" fontSize={12} fontFamily="monospace" textAnchor="end">
          base S¹
        </text>

        {/* Base trail while traveling */}
        {moving && (
          <>
            <line
              x1={BX}
              y1={BY}
              x2={Math.min(BX + dist, RX)}
              y2={BY}
              stroke="#c4b5fd"
              strokeWidth={5}
              strokeLinecap="round"
              opacity={0.85}
            />
            {pastSeam && (
              <line
                x1={LX}
                y1={BY}
                x2={LX + (dist - (RX - BX))}
                y2={BY}
                stroke="#c4b5fd"
                strokeWidth={5}
                strokeLinecap="round"
                opacity={0.85}
              />
            )}
            <circle cx={bx} cy={BY} r={6} fill="#c4b5fd" />
          </>
        )}

        {/* The two strands of the total space */}
        <line x1={LX} y1={UY} x2={RX} y2={UY} stroke="#7c3aed" strokeWidth={2.5} />
        <line x1={LX} y1={VY} x2={RX} y2={VY} stroke="#7c3aed" strokeWidth={2.5} />
        <text x={LX - 12} y={UY + 4} fill="#8b8bb5" fontSize={12} fontFamily="monospace" textAnchor="end">
          u
        </text>
        <text x={LX - 12} y={VY + 4} fill="#8b8bb5" fontSize={12} fontFamily="monospace" textAnchor="end">
          v
        </text>

        {/* Gluing markers: matching chevrons swap the strands at the seam */}
        <Chevron x={RX} y={UY} color="#f59e0b" />
        <Chevron x={LX} y={VY} color="#f59e0b" />
        <Chevron x={RX} y={VY} color="#22d3ee" />
        <Chevron x={LX} y={UY} color="#22d3ee" />
        <text x={RX + 14} y={UY + 4} fill="#f59e0b" fontSize={11} fontFamily="monospace">
          ①
        </text>
        <text x={LX - 40} y={VY - 12} fill="#f59e0b" fontSize={11} fontFamily="monospace">
          ①
        </text>
        <text x={RX + 14} y={VY + 4} fill="#22d3ee" fontSize={11} fontFamily="monospace">
          ②
        </text>
        <text x={LX - 40} y={UY - 12} fill="#22d3ee" fontSize={11} fontFamily="monospace">
          ②
        </text>

        {/* Trail of the trip in the total space */}
        {moving && (
          <>
            <line
              x1={BX}
              y1={UY}
              x2={Math.min(BX + dist, RX)}
              y2={UY}
              stroke="#22d3ee"
              strokeWidth={4}
              strokeLinecap="round"
            />
            {pastSeam && (
              <line
                x1={LX}
                y1={VY}
                x2={LX + (dist - (RX - BX))}
                y2={VY}
                stroke="#22d3ee"
                strokeWidth={4}
                strokeLinecap="round"
              />
            )}
          </>
        )}

        {/* The fiber over x: two bare points, nothing in between */}
        <line x1={BX} y1={UY} x2={BX} y2={VY} stroke="#3b3b58" strokeDasharray="2 6" />
        <line x1={BX} y1={VY} x2={BX} y2={BY} stroke="#3b3b58" strokeDasharray="2 6" opacity={0.5} />
        <text x={BX + 10} y={(UY + VY) / 2 + 4} fill="#55557a" fontSize={11} fontFamily="monospace">
          fiber over x = {'{u, v}'} — nothing in between
        </text>

        {/* Base point x */}
        <circle cx={BX} cy={BY} r={5} fill="#a78bfa" />
        <text x={BX} y={BY - 12} fill="#c4b5fd" fontSize={13} fontFamily="monospace" textAnchor="middle">
          x
        </text>

        {/* Target (x, v) */}
        <circle
          cx={BX}
          cy={VY}
          r={7}
          fill={phase === 'arrived' ? '#34d399' : 'none'}
          stroke={phase === 'arrived' ? '#34d399' : '#94a3b8'}
          strokeWidth={2}
        />
        <text x={BX - 12} y={VY + 22} fill="#94a3b8" fontSize={12} fontFamily="monospace" textAnchor="middle">
          (x, v)
        </text>

        {/* Failed fiberwise attempt */}
        {(phase === 'dragging' || phase === 'failed') && (
          <>
            <line
              x1={BX}
              y1={UY}
              x2={BX}
              y2={phase === 'failed' ? VY : dragY}
              stroke="#fb7185"
              strokeWidth={2.5}
              strokeDasharray="5 5"
            />
            {phase === 'failed' && (
              <text x={BX + 14} y={(UY + VY) / 2 - 14} fill="#fb7185" fontSize={12} fontFamily="monospace">
                ✕ no path inside the fiber
              </text>
            )}
          </>
        )}

        {/* Ghost of the start while traveling */}
        {moving && dist > 8 && (
          <circle cx={BX} cy={UY} r={7} fill="none" stroke="#94a3b8" strokeWidth={1.5} strokeDasharray="3 3" />
        )}
        <text x={BX - 12} y={UY - 14} fill="#e5e7eb" fontSize={12} fontFamily="monospace" textAnchor="middle">
          (x, u)
        </text>

        {/* The moving / draggable point, with an enlarged hit target */}
        <circle
          cx={moving ? pos.x : BX}
          cy={moving ? pos.y : phase === 'dragging' ? dragY : UY}
          r={8}
          fill="#ffffff"
          stroke={phase === 'dragging' || phase === 'failed' ? '#fb7185' : '#22d3ee'}
          strokeWidth={2}
        />
        {!moving && (
          <circle
            cx={BX}
            cy={phase === 'dragging' ? dragY : UY}
            r={20}
            fill="transparent"
            className="cursor-grab active:cursor-grabbing"
            onPointerDown={onHandleDown}
            onPointerMove={onHandleMove}
            onPointerUp={onHandleUp}
            onPointerCancel={onHandleUp}
          />
        )}
      </svg>

      <p aria-live="polite" className={`text-sm text-center min-h-[2.5rem] ${verdictTone}`}>
        {verdict[phase]}
      </p>

      <p className="text-xs text-muted-foreground">
        The matching chevrons show the gluing: the right end of the u-strand attaches to the left
        end of the v-strand and vice versa, so the two strands form one connected circle winding
        the base twice. That single twist is all it takes for (x, u) = (x, v) to hold in the total
        space while u = v fails in the fiber.
      </p>
    </div>
  );
}
