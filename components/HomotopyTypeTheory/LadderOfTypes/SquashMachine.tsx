'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ActionButton, ToggleButton } from '@/components/shared/DemoControls';

const W = 720;
const H = 430;

type Stage = 'raw' | 'pathing' | 'fusing' | 'squashed';
type Codomain = 'bool' | 'prop';

interface Witness {
  id: string;
  label: string;
  raw: { x: number; y: number };
  ghostX: number;
  color: string;
}

const WITNESSES: Witness[] = [
  { id: 'w0', label: 'a₀', raw: { x: 105, y: 120 }, ghostX: 110, color: '#a78bfa' },
  { id: 'w1', label: 'a₁', raw: { x: 205, y: 145 }, ghostX: 190, color: '#67e8f9' },
  { id: 'w2', label: 'a₂', raw: { x: 140, y: 215 }, ghostX: 270, color: '#fbbf24' },
];

const CENTER = { x: 150, y: 165 };
const GHOST_Y = 348;

interface Target {
  id: string;
  label: string;
  x: number;
  y: number;
}

const BOOL_TARGETS: Target[] = [
  { id: 'true', label: 'true', x: 580, y: 118 },
  { id: 'false', label: 'false', x: 580, y: 212 },
];

const PROP_TARGETS: Target[] = [{ id: 'star', label: '∗', x: 580, y: 165 }];

interface DragState {
  id: string;
  x: number;
  y: number;
}

/**
 * The propositional-truncation machine: pull the lever to squash three
 * distinct witnesses of A into one anonymous point of ‖A‖, then try to define
 * a function out of ‖A‖ by routing the hidden witnesses to a codomain. If two
 * witnesses land on different booleans the machine jams — the answer depended
 * on which witness it was, which is exactly what truncation forbids.
 */
export function SquashMachine({ className = '' }: { className?: string }) {
  const svgRef = useRef<SVGSVGElement>(null);
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);
  const [stage, setStage] = useState<Stage>('raw');
  const [codomain, setCodomain] = useState<Codomain>('bool');
  const [assign, setAssign] = useState<Record<string, string>>({});
  const [drag, setDrag] = useState<DragState | null>(null);

  const targets = codomain === 'bool' ? BOOL_TARGETS : PROP_TARGETS;

  useEffect(() => {
    const pending = timers.current;
    return () => pending.forEach(clearTimeout);
  }, []);

  const clearTimers = () => {
    timers.current.forEach(clearTimeout);
    timers.current = [];
  };

  const pullLever = () => {
    if (stage !== 'raw') return;
    clearTimers();
    setStage('pathing');
    timers.current.push(setTimeout(() => setStage('fusing'), 550));
    timers.current.push(setTimeout(() => setStage('squashed'), 1250));
  };

  const reset = () => {
    clearTimers();
    setStage('raw');
    setAssign({});
    setDrag(null);
  };

  const pickCodomain = (c: Codomain) => {
    setCodomain(c);
    setAssign({});
    setDrag(null);
  };

  const toSvg = (e: React.PointerEvent): { x: number; y: number } => {
    const svg = svgRef.current;
    if (!svg) return { x: 0, y: 0 };
    const rect = svg.getBoundingClientRect();
    return {
      x: ((e.clientX - rect.left) * W) / rect.width,
      y: ((e.clientY - rect.top) * H) / rect.height,
    };
  };

  const handleGhostDown = (w: Witness) => (e: React.PointerEvent) => {
    if (stage !== 'squashed') return;
    (e.currentTarget as Element).setPointerCapture(e.pointerId);
    const { x, y } = toSvg(e);
    setDrag({ id: w.id, x, y });
  };

  const handleGhostMove = (e: React.PointerEvent) => {
    if (!drag) return;
    const { x, y } = toSvg(e);
    setDrag((d) => (d ? { ...d, x, y } : d));
  };

  const handleGhostUp = (w: Witness) => () => {
    if (!drag) return;
    const { x, y } = drag;
    setDrag(null);
    let hit: Target | null = null;
    for (const t of targets) {
      if (Math.hypot(x - t.x, y - t.y) < 42) hit = t;
    }
    setAssign((a) => {
      const next = { ...a };
      if (hit) next[w.id] = hit.id;
      else delete next[w.id];
      return next;
    });
  };

  const verdict = useMemo(() => {
    if (stage !== 'squashed') return null;
    const vals = WITNESSES.map((w) => assign[w.id]);
    if (vals.some((v) => !v)) return null;
    if (codomain === 'prop') return { kind: 'ok-prop' as const, pair: null };
    if (new Set(vals).size === 1) return { kind: 'ok-const' as const, pair: null };
    for (let i = 0; i < WITNESSES.length; i++) {
      for (let j = i + 1; j < WITNESSES.length; j++) {
        if (assign[WITNESSES[i].id] !== assign[WITNESSES[j].id]) {
          return { kind: 'jam' as const, pair: [i, j] as [number, number] };
        }
      }
    }
    return null;
  }, [stage, assign, codomain]);

  const jammed = verdict?.kind === 'jam';
  const showPairPaths = stage === 'pathing' || stage === 'fusing';

  const message = (() => {
    if (stage === 'raw' || stage === 'pathing' || stage === 'fusing') {
      return {
        tone: 'info' as const,
        text: 'On the left: a type A with three distinct elements — three genuinely different proofs that A is inhabited. Pull the lever to apply the truncation ‖−‖.',
      };
    }
    if (!verdict) {
      return {
        tone: 'info' as const,
        text: 'Squashed: new paths glued every pair of witnesses together, so ‖A‖ is one anonymous point that only remembers “inhabited.” Now define a function out of ‖A‖ — drag each hidden witness onto a target.',
      };
    }
    if (verdict.kind === 'jam') {
      const [i, j] = verdict.pair!;
      return {
        tone: 'jam' as const,
        text: `Jam. Inside ‖A‖ there is a path ${WITNESSES[i].label} = ${WITNESSES[j].label}, but you sent them to different booleans — the answer depended on which hidden witness it was, and that is exactly what truncation forbids. No such function exists.`,
      };
    }
    if (verdict.kind === 'ok-const') {
      return {
        tone: 'ok' as const,
        text: 'It goes through: every witness lands on the same value, so the answer never depends on which witness is inside the box. Functions that are constant in this sense factor through ‖A‖.',
      };
    }
    return {
      tone: 'ok' as const,
      text: 'It goes through automatically: the codomain is a proposition, so there is only one place for any witness to land — nowhere to disagree. Any f : A → P induces ‖A‖ → P. This is the elimination rule of truncation.',
    };
  })();

  const ghostPos = (w: Witness): { x: number; y: number } => {
    if (drag && drag.id === w.id) return { x: drag.x, y: drag.y };
    return { x: w.ghostX, y: GHOST_Y };
  };

  return (
    <div className={`space-y-3 ${className}`}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-sm text-muted-foreground">Codomain:</span>
          <ToggleButton pressed={codomain === 'bool'} onPressedChange={() => pickCodomain('bool')}>
            Bool — a set, two points
          </ToggleButton>
          <ToggleButton pressed={codomain === 'prop'} onPressedChange={() => pickCodomain('prop')}>
            a proposition — one point
          </ToggleButton>
        </div>
        <ActionButton onClick={reset}>
          Reset
        </ActionButton>
      </div>

      <div className="rounded-lg border border-border bg-gray-950 p-2 overflow-x-auto">
        <svg
          ref={svgRef}
          viewBox={`0 0 ${W} ${H}`}
          width="100%"
          className="min-w-[640px] select-none"
          style={{ touchAction: 'none' }}
        >
          {/* Region A / ‖A‖ */}
          <ellipse
            cx={CENTER.x}
            cy={CENTER.y}
            rx={118}
            ry={106}
            fill="#8b5cf6"
            fillOpacity={0.06}
            stroke="#8b5cf6"
            strokeOpacity={0.4}
            strokeWidth={1.2}
          />
          <text x={CENTER.x} y={44} textAnchor="middle" fontSize={12} fill="#9ca3af">
            {stage === 'squashed' ? 'the truncation ‖A‖' : 'a type A — three different proofs'}
          </text>

          {/* The lever */}
          <g
            transform="translate(360, 56)"
            onClick={pullLever}
            style={{ cursor: stage === 'raw' ? 'pointer' : 'default' }}
          >
            <rect x={-44} y={-52} width={88} height={78} fill="transparent" />
            <line x1={-34} y1={12} x2={34} y2={12} stroke="#374151" strokeWidth={3} strokeLinecap="round" />
            <g
              style={{
                transform: `rotate(${stage === 'raw' ? -38 : 38}deg)`,
                transformOrigin: '0px 12px',
                transition: 'transform 650ms cubic-bezier(0.34, 1.4, 0.64, 1)',
              }}
            >
              <line x1={0} y1={12} x2={0} y2={-34} stroke="#8b5cf6" strokeWidth={5} strokeLinecap="round" />
              <circle cx={0} cy={-34} r={9} fill="#c4b5fd" stroke="#8b5cf6" strokeWidth={1.5} />
            </g>
            <circle cx={0} cy={12} r={5} fill="#6b7280" />
            <text x={0} y={40} textAnchor="middle" fontSize={11} fill="#9ca3af">
              {stage === 'raw' ? 'pull to apply ‖−‖' : '‖−‖ applied'}
            </text>
          </g>

          {/* Arrow ‖A‖ → codomain */}
          <g opacity={stage === 'squashed' ? 1 : 0.25} style={{ transition: 'opacity 400ms' }}>
            <line
              x1={276}
              y1={CENTER.y}
              x2={456}
              y2={CENTER.y}
              stroke={jammed ? '#f87171' : '#6b7280'}
              strokeWidth={1.6}
            />
            <path
              d="M 456 165 l -10 -5 l 0 10 z"
              fill={jammed ? '#f87171' : '#6b7280'}
            />
            <text
              x={366}
              y={CENTER.y - 12}
              textAnchor="middle"
              fontSize={12}
              fill={jammed ? '#f87171' : '#9ca3af'}
              className="font-mono"
            >
              f : ‖A‖ → {codomain === 'bool' ? 'Bool' : 'P'}
            </text>
            {jammed && (
              <text x={366} y={CENTER.y + 26} textAnchor="middle" fontSize={22} fill="#f87171">
                ✕
              </text>
            )}
          </g>

          {/* Codomain */}
          <rect
            x={472}
            y={66}
            width={216}
            height={198}
            rx={12}
            fill="#111827"
            stroke={jammed ? '#f87171' : '#374151'}
            strokeWidth={1.2}
          />
          <text x={580} y={88} textAnchor="middle" fontSize={12} fill="#9ca3af">
            {codomain === 'bool' ? 'Bool — a set' : 'P — a mere proposition'}
          </text>
          {targets.map((t) => (
            <g key={t.id}>
              <circle
                cx={t.x}
                cy={t.y}
                r={22}
                fill="#1f2937"
                stroke={jammed ? '#f87171' : '#8b5cf6'}
                strokeWidth={1.5}
              />
              <text
                x={t.x}
                y={t.y + 4}
                textAnchor="middle"
                fontSize={13}
                fill="#ddd6fe"
                className="font-mono"
                style={{ pointerEvents: 'none' }}
              >
                {t.label}
              </text>
            </g>
          ))}
          {codomain === 'prop' && (
            <text x={580} y={248} textAnchor="middle" fontSize={11} fill="#6b7280">
              only one point — nowhere to disagree
            </text>
          )}

          {/* Paths appearing between pairs as they fuse */}
          {[
            [0, 1],
            [1, 2],
            [0, 2],
          ].map(([i, j]) => (
            <line
              key={`pair-${i}-${j}`}
              x1={WITNESSES[i].raw.x}
              y1={WITNESSES[i].raw.y}
              x2={WITNESSES[j].raw.x}
              y2={WITNESSES[j].raw.y}
              stroke="#c4b5fd"
              strokeWidth={1.6}
              strokeDasharray="5 4"
              opacity={stage === 'pathing' ? 0.9 : 0}
              style={{ transition: 'opacity 500ms' }}
            />
          ))}
          {showPairPaths && (
            <text x={CENTER.x} y={H - 130} textAnchor="middle" fontSize={11} fill="#c4b5fd">
              new paths glue every pair of witnesses…
            </text>
          )}

          {/* The witnesses inside A */}
          {WITNESSES.map((w) => {
            const atCenter = stage === 'fusing' || stage === 'squashed';
            const pos = atCenter ? CENTER : w.raw;
            return (
              <g
                key={w.id}
                style={{
                  transform: `translate(${pos.x}px, ${pos.y}px)`,
                  transition: 'transform 650ms cubic-bezier(0.4, 0, 0.2, 1), opacity 450ms',
                  opacity: stage === 'squashed' ? 0 : 1,
                }}
              >
                <circle r={9} fill={w.color} />
                <text
                  x={0}
                  y={-14}
                  textAnchor="middle"
                  fontSize={12}
                  fill="#e5e7eb"
                  className="font-mono"
                >
                  {w.label}
                </text>
              </g>
            );
          })}

          {/* The blob ‖A‖ */}
          <g
            style={{ opacity: stage === 'squashed' ? 1 : 0, transition: 'opacity 550ms' }}
            pointerEvents="none"
          >
            <circle cx={CENTER.x} cy={CENTER.y} r={40} fill="#8b5cf6" fillOpacity={0.18} />
            <circle cx={CENTER.x} cy={CENTER.y} r={26} fill="#8b5cf6" fillOpacity={0.35} />
            <circle cx={CENTER.x} cy={CENTER.y} r={13} fill="#c4b5fd" />
            <text
              x={CENTER.x}
              y={CENTER.y + 62}
              textAnchor="middle"
              fontSize={13}
              fill="#ddd6fe"
              className="font-mono"
            >
              ‖A‖ — “inhabited”, and nothing more
            </text>
          </g>

          {/* Hidden-witness tray and wires */}
          {stage === 'squashed' && (
            <g>
              <rect
                x={40}
                y={316}
                width={300}
                height={70}
                rx={10}
                fill="#111827"
                stroke="#374151"
                strokeWidth={1}
                strokeDasharray="4 4"
              />
              <text x={52} y={334} fontSize={11} fill="#6b7280">
                the hidden witnesses — drag each onto a target
              </text>

              {/* wires */}
              {WITNESSES.map((w) => {
                const from = { x: w.ghostX, y: GHOST_Y };
                let to: { x: number; y: number } | null = null;
                if (drag && drag.id === w.id) to = { x: drag.x, y: drag.y };
                else if (assign[w.id]) {
                  const t = targets.find((tt) => tt.id === assign[w.id]);
                  if (t) to = { x: t.x, y: t.y };
                }
                if (!to) return null;
                const inConflict =
                  jammed &&
                  verdict!.pair!.some((k) => WITNESSES[k].id === w.id);
                return (
                  <path
                    key={`wire-${w.id}`}
                    d={`M ${from.x} ${from.y} C ${from.x + 60} ${from.y - 40}, ${to.x - 80} ${
                      to.y + 40
                    }, ${to.x} ${to.y}`}
                    fill="none"
                    stroke={inConflict ? '#f87171' : w.color}
                    strokeWidth={inConflict ? 2.5 : 2}
                    opacity={0.85}
                  />
                );
              })}

              {/* conflict path between the two disagreeing witnesses */}
              {jammed && (
                <g>
                  <path
                    d={`M ${WITNESSES[verdict!.pair![0]].ghostX} ${GHOST_Y - 16} Q ${
                      (WITNESSES[verdict!.pair![0]].ghostX +
                        WITNESSES[verdict!.pair![1]].ghostX) /
                      2
                    } ${GHOST_Y - 52} ${WITNESSES[verdict!.pair![1]].ghostX} ${GHOST_Y - 16}`}
                    fill="none"
                    stroke="#f87171"
                    strokeWidth={2}
                    strokeDasharray="6 4"
                  />
                  <text
                    x={
                      (WITNESSES[verdict!.pair![0]].ghostX +
                        WITNESSES[verdict!.pair![1]].ghostX) /
                      2
                    }
                    y={GHOST_Y - 58}
                    textAnchor="middle"
                    fontSize={11}
                    fill="#f87171"
                    className="font-mono"
                  >
                    but {WITNESSES[verdict!.pair![0]].label} = {WITNESSES[verdict!.pair![1]].label} in ‖A‖
                  </text>
                </g>
              )}

              {/* ghosts */}
              {WITNESSES.map((w) => {
                const pos = ghostPos(w);
                const dragging = drag?.id === w.id;
                return (
                  <g
                    key={`ghost-${w.id}`}
                    style={{ cursor: 'grab' }}
                    transform={`translate(${pos.x}, ${pos.y})`}
                    onPointerDown={handleGhostDown(w)}
                    onPointerMove={handleGhostMove}
                    onPointerUp={handleGhostUp(w)}
                  >
                    <circle
                      r={13}
                      fill="#1f2937"
                      stroke={dragging ? '#e5e7eb' : w.color}
                      strokeWidth={1.5}
                      strokeDasharray="3 3"
                    />
                    <text
                      y={4}
                      textAnchor="middle"
                      fontSize={11}
                      fill={w.color}
                      className="font-mono"
                      style={{ pointerEvents: 'none' }}
                    >
                      {w.label}
                    </text>
                  </g>
                );
              })}
            </g>
          )}
        </svg>
      </div>

      <div className="bg-muted/50 rounded-md p-4 min-h-[72px]">
        <p
          className={`text-sm ${
            message.tone === 'jam'
              ? 'text-rose-700 dark:text-rose-300'
              : message.tone === 'ok'
                ? 'text-module'
                : 'text-muted-foreground'
          }`}
        >
          {message.text}
        </p>
      </div>

      <p className="text-xs text-muted-foreground">
        The rule of propositional truncation: you may open the box and use the hidden witness,
        but only if your answer cannot depend on which witness it was. Maps into propositions
        always qualify; maps into Bool qualify only when they are constant.
      </p>
    </div>
  );
}
