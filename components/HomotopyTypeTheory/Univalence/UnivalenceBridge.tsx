'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
import { ActionButton, ToggleButton } from '@/components/shared/DemoControls';

const W = 640;
const H = 440;

const A_GLYPHS = ['1', '2', '3'];
const B_GLYPHS = ['x', 'y', 'z'];
const C_GLYPHS = ['★', '▲', '●'];

/** Preset equivalence f : B → C */
const F_PRESET = [2, 0, 1];

const AX = 120;
const BX = 320;
const CX = 520;
const NODE_Y = 62;
const STRIP_H = 108;

const A_COLOR = '#f472b6';
const B_COLOR = '#38bdf8';
const C_COLOR = '#fbbf24';

/** Faint background "types" scattered in the universe strip */
const UNIVERSE_DOTS: Array<[number, number]> = [
  [36, 28], [74, 82], [178, 20], [226, 88], [268, 34], [388, 24],
  [416, 90], [460, 40], [572, 26], [604, 78], [50, 58], [598, 52],
];

function elemY(i: number): number {
  return 218 + i * 66;
}

interface Pt {
  x: number;
  y: number;
}

interface Seg {
  p0: Pt;
  cp: Pt;
  p1: Pt;
  glyph: string;
  color: string;
}

function qbez(p0: Pt, cp: Pt, p1: Pt, t: number): Pt {
  const u = 1 - t;
  return {
    x: u * u * p0.x + 2 * u * t * cp.x + t * t * p1.x,
    y: u * u * p0.y + 2 * u * t * cp.y + t * t * p1.y,
  };
}

function uaSeg(x1: number, x2: number): { p0: Pt; cp: Pt; p1: Pt } {
  const dir = x2 > x1 ? 1 : -1;
  return {
    p0: { x: x1 + dir * 30, y: NODE_Y },
    cp: { x: (x1 + x2) / 2, y: 18 },
    p1: { x: x2 - dir * 30, y: NODE_Y },
  };
}

interface AnimState {
  segs: Seg[];
  seg: number;
  t: number;
  target: { panel: 'A' | 'B' | 'C'; idx: number };
  caption: string;
}

interface ResultState {
  panel: 'A' | 'B' | 'C';
  idx: number;
  caption: string;
}

/**
 * Wire up a bijection between two small types, press "ua", and a path appears
 * between the corresponding points of the universe. Elements can then be
 * transported along the path — landing on their wired partner — and adding a
 * second bridge shows path concatenation as composition of equivalences.
 */
export function UnivalenceBridge({ className = '' }: { className?: string }) {
  /** wires[a] = b, the wired partner in B of the a-th element of A */
  const [wires, setWires] = useState<Array<number | null>>([null, null, null]);
  const [pendingA, setPendingA] = useState<number | null>(null);
  const [uaDrawn, setUaDrawn] = useState(false);
  const [secondBridge, setSecondBridge] = useState(false);
  const [anim, setAnim] = useState<AnimState | null>(null);
  const [result, setResult] = useState<ResultState | null>(null);
  const rafRef = useRef<number | null>(null);
  const lastTimeRef = useRef<number | null>(null);

  const complete = wires.every((w) => w !== null);

  // Animation loop
  useEffect(() => {
    if (!anim) return;
    const tick = (now: number) => {
      const last = lastTimeRef.current ?? now;
      lastTimeRef.current = now;
      const dt = Math.min(now - last, 50) / 1100;
      setAnim((prev) => {
        if (!prev) return prev;
        let { seg, t } = prev;
        t += dt;
        if (t >= 1) {
          seg += 1;
          t = 0;
          if (seg >= prev.segs.length) {
            setResult({ panel: prev.target.panel, idx: prev.target.idx, caption: prev.caption });
            return null;
          }
        }
        return { ...prev, seg, t };
      });
      rafRef.current = requestAnimationFrame(tick);
    };
    rafRef.current = requestAnimationFrame(tick);
    return () => {
      if (rafRef.current !== null) cancelAnimationFrame(rafRef.current);
      lastTimeRef.current = null;
    };
  }, [anim !== null]); // eslint-disable-line react-hooks/exhaustive-deps

  const resetAll = useCallback(() => {
    setWires([null, null, null]);
    setPendingA(null);
    setUaDrawn(false);
    setAnim(null);
    setResult(null);
  }, []);

  const wirePreset = () => {
    setWires([1, 2, 0]);
    setPendingA(null);
    setResult(null);
  };

  const startTransport = (from: 'A' | 'B' | 'C', idx: number) => {
    if (!uaDrawn || anim) return;
    const e = wires as number[];
    const ab = uaSeg(AX, BX);
    const ba = uaSeg(BX, AX);
    const bc = uaSeg(BX, CX);
    const cb = uaSeg(CX, BX);

    if (from === 'A') {
      const b = e[idx];
      if (!secondBridge) {
        setAnim({
          segs: [{ ...ab, glyph: A_GLYPHS[idx], color: A_COLOR }],
          seg: 0,
          t: 0,
          target: { panel: 'B', idx: b },
          caption: `Transport along ua(e) applies e: ${A_GLYPHS[idx]} lands on ${B_GLYPHS[b]}, its wired partner.`,
        });
      } else {
        const c = F_PRESET[b];
        setAnim({
          segs: [
            { ...ab, glyph: A_GLYPHS[idx], color: A_COLOR },
            { ...bc, glyph: B_GLYPHS[b], color: B_COLOR },
          ],
          seg: 0,
          t: 0,
          target: { panel: 'C', idx: c },
          caption: `Along ua(e) · ua(f): first e sends ${A_GLYPHS[idx]} to ${B_GLYPHS[b]}, then f sends ${B_GLYPHS[b]} to ${C_GLYPHS[c]}. One trip along the concatenated path = one application of f ∘ e.`,
        });
      }
    } else if (from === 'B') {
      const a = e.indexOf(idx);
      setAnim({
        segs: [{ ...ba, glyph: B_GLYPHS[idx], color: B_COLOR }],
        seg: 0,
        t: 0,
        target: { panel: 'A', idx: a },
        caption: `Transport along the reversed path ua(e)⁻¹ = ua(e⁻¹) applies the inverse: ${B_GLYPHS[idx]} comes back to ${A_GLYPHS[a]}.`,
      });
    } else {
      const b = F_PRESET.indexOf(idx);
      const a = e.indexOf(b);
      setAnim({
        segs: [
          { ...cb, glyph: C_GLYPHS[idx], color: C_COLOR },
          { ...ba, glyph: B_GLYPHS[b], color: B_COLOR },
        ],
        seg: 0,
        t: 0,
        target: { panel: 'A', idx: a },
        caption: `Backwards along the whole bridge: f⁻¹ sends ${C_GLYPHS[idx]} to ${B_GLYPHS[b]}, then e⁻¹ sends ${B_GLYPHS[b]} to ${A_GLYPHS[a]}. Reversing the path inverts the equivalence.`,
      });
    }
  };

  const clickA = (i: number) => {
    if (uaDrawn) {
      startTransport('A', i);
      return;
    }
    setPendingA((p) => (p === i ? null : i));
  };

  const clickB = (i: number) => {
    if (pendingA !== null) {
      setWires((prev) => {
        const next = [...prev];
        const other = next.indexOf(i);
        if (other !== -1) next[other] = null;
        next[pendingA] = i;
        return next;
      });
      setPendingA(null);
      setResult(null);
      return;
    }
    if (uaDrawn) startTransport('B', i);
  };

  const tokenPos = anim ? qbez(anim.segs[anim.seg].p0, anim.segs[anim.seg].cp, anim.segs[anim.seg].p1, anim.t) : null;

  const panelData: Array<{
    id: 'A' | 'B' | 'C';
    cx: number;
    glyphs: string[];
    color: string;
    label: string;
    show: boolean;
  }> = [
    { id: 'A', cx: AX, glyphs: A_GLYPHS, color: A_COLOR, label: 'A (numbers)', show: true },
    { id: 'B', cx: BX, glyphs: B_GLYPHS, color: B_COLOR, label: 'B (letters)', show: true },
    { id: 'C', cx: CX, glyphs: C_GLYPHS, color: C_COLOR, label: 'C (shapes)', show: secondBridge },
  ];

  const uaAB = uaSeg(AX, BX);
  const uaBC = uaSeg(BX, CX);

  return (
    <div className={`space-y-4 ${className}`}>
      {/* Controls */}
      <div className="flex flex-wrap gap-2 items-center">
        <ActionButton onClick={wirePreset} disabled={uaDrawn}>
          Wire it for me
        </ActionButton>
        <ToggleButton
          pressed={complete && !uaDrawn}
          onPressedChange={() => {
            if (complete && !uaDrawn) {
              setUaDrawn(true);
              setPendingA(null);
            }
          }}
          disabled={!complete || uaDrawn}
          className="font-bold"
        >
          ua — turn the wiring into a path
        </ToggleButton>
        <label className="flex items-center gap-2 text-xs text-foreground/80">
          <input
            type="checkbox"
            checked={secondBridge}
            onChange={(ev) => {
              setSecondBridge(ev.target.checked);
              setResult(null);
              setAnim(null);
            }}
            className="rounded border-gray-300 text-violet-600 focus:ring-violet-500"
          />
          Add a second bridge f : B &#8771; C
        </label>
        <ActionButton onClick={resetAll} className="ml-auto">
          Reset
        </ActionButton>
      </div>

      {/* Diagram */}
      <div className="rounded-lg border border-border bg-gray-950 p-2 mx-auto w-full max-w-[656px]">
        <svg viewBox={`0 0 ${W} ${H}`} className="w-full h-auto touch-none select-none">
          {/* ---------- Universe strip ---------- */}
          <rect x={8} y={8} width={W - 16} height={STRIP_H} rx={10} fill="#120f2d" stroke="#312e81" strokeWidth={1} />
          <text x={20} y={26} fontSize={11} fill="#6d28d9" fontStyle="italic">
            the universe U — a space whose points are types
          </text>
          {UNIVERSE_DOTS.map(([x, y], i) => (
            <circle key={i} cx={x} cy={y + 8} r={2} fill="#4c1d95" opacity={0.7} />
          ))}

          {/* ua paths */}
          {uaDrawn && (
            <g>
              <path
                d={`M ${uaAB.p0.x} ${uaAB.p0.y} Q ${uaAB.cp.x} ${uaAB.cp.y} ${uaAB.p1.x} ${uaAB.p1.y}`}
                fill="none"
                stroke="#a78bfa"
                strokeWidth={2.5}
                strokeLinecap="round"
              />
              <text x={(AX + BX) / 2} y={34} textAnchor="middle" fontSize={11} fill="#c4b5fd" className="font-mono">
                ua(e)
              </text>
            </g>
          )}
          {uaDrawn && secondBridge && (
            <g>
              <path
                d={`M ${uaBC.p0.x} ${uaBC.p0.y} Q ${uaBC.cp.x} ${uaBC.cp.y} ${uaBC.p1.x} ${uaBC.p1.y}`}
                fill="none"
                stroke="#fbbf24"
                strokeWidth={2.5}
                strokeLinecap="round"
                opacity={0.85}
              />
              <text x={(BX + CX) / 2} y={34} textAnchor="middle" fontSize={11} fill="#fcd34d" className="font-mono">
                ua(f)
              </text>
            </g>
          )}

          {/* Type nodes (mini-thumbnails) */}
          {panelData
            .filter((p) => p.show)
            .map((p) => (
              <g key={`node-${p.id}`}>
                <rect
                  x={p.cx - 30}
                  y={NODE_Y - 18}
                  width={60}
                  height={36}
                  rx={8}
                  fill="#1e1b4b"
                  stroke={p.color}
                  strokeWidth={1.5}
                />
                {p.glyphs.map((_, i) => (
                  <circle key={i} cx={p.cx - 14 + i * 14} cy={NODE_Y + 2} r={4} fill={p.color} opacity={0.85} />
                ))}
                <text x={p.cx} y={NODE_Y - 6} textAnchor="middle" fontSize={10} fill={p.color} fontStyle="italic">
                  {p.id}
                </text>
                {/* dotted line down to its panel */}
                <line
                  x1={p.cx}
                  y1={NODE_Y + 18}
                  x2={p.cx}
                  y2={158}
                  stroke="#312e81"
                  strokeWidth={1}
                  strokeDasharray="2 4"
                />
              </g>
            ))}

          {/* Transported token */}
          {anim && tokenPos && (
            <g>
              <circle cx={tokenPos.x} cy={tokenPos.y} r={12} fill="#0f0a1e" stroke={anim.segs[anim.seg].color} strokeWidth={2} />
              <text x={tokenPos.x} y={tokenPos.y + 5} textAnchor="middle" fontSize={12} fill="#f5f3ff">
                {anim.segs[anim.seg].glyph}
              </text>
            </g>
          )}

          {/* ---------- Panels ---------- */}
          {panelData
            .filter((p) => p.show)
            .map((p) => (
              <g key={`panel-${p.id}`}>
                <rect
                  x={p.cx - 72}
                  y={168}
                  width={144}
                  height={H - 184}
                  rx={12}
                  fill="#17142f"
                  stroke="#312e81"
                  strokeWidth={1}
                />
                <text x={p.cx} y={192} textAnchor="middle" fontSize={11} fill={p.color}>
                  {p.label}
                </text>
              </g>
            ))}

          {/* Wires A→B */}
          {wires.map((b, a) =>
            b === null ? null : (
              <path
                key={`wire-${a}`}
                d={`M ${AX + 16} ${elemY(a)} C ${AX + 90} ${elemY(a)} ${BX - 90} ${elemY(b)} ${BX - 16} ${elemY(b)}`}
                fill="none"
                stroke="#a78bfa"
                strokeWidth={2}
                opacity={0.85}
              />
            )
          )}
          {/* Preset wires B→C */}
          {secondBridge &&
            F_PRESET.map((c, b) => (
              <path
                key={`fwire-${b}`}
                d={`M ${BX + 16} ${elemY(b)} C ${BX + 90} ${elemY(b)} ${CX - 90} ${elemY(c)} ${CX - 16} ${elemY(c)}`}
                fill="none"
                stroke="#fbbf24"
                strokeWidth={2}
                opacity={0.6}
              />
            ))}

          {/* Elements */}
          {panelData
            .filter((p) => p.show)
            .map((p) =>
              p.glyphs.map((g, i) => {
                const y = elemY(i);
                const isPending = p.id === 'A' && pendingA === i;
                const isLanded = result !== null && result.panel === p.id && result.idx === i;
                const clickable =
                  (p.id === 'A' && (!uaDrawn || !anim)) ||
                  (p.id === 'B' && (pendingA !== null || (uaDrawn && !anim))) ||
                  (p.id === 'C' && uaDrawn && !anim);
                return (
                  <g
                    key={`${p.id}-${i}`}
                    onClick={() => {
                      if (p.id === 'A') clickA(i);
                      else if (p.id === 'B') clickB(i);
                      else startTransport('C', i);
                    }}
                    style={{ cursor: clickable ? 'pointer' : 'default' }}
                  >
                    {(isPending || isLanded) && (
                      <circle cx={p.cx} cy={y} r={22} fill={p.color} opacity={0.25}>
                        <animate attributeName="r" values="19;24;19" dur="1.4s" repeatCount="indefinite" />
                      </circle>
                    )}
                    <circle
                      cx={p.cx}
                      cy={y}
                      r={16}
                      fill="#0f0a1e"
                      stroke={p.color}
                      strokeWidth={isPending || isLanded ? 3 : 1.5}
                    />
                    <text x={p.cx} y={y + 5} textAnchor="middle" fontSize={14} fill="#f5f3ff">
                      {g}
                    </text>
                  </g>
                );
              })
            )}
        </svg>
      </div>

      {/* Status / captions */}
      <div className="bg-muted/50 rounded-md p-4 min-h-[64px]">
        {result ? (
          <p className="text-xs text-foreground/80">{result.caption}</p>
        ) : anim ? (
          <p className="text-xs text-module">Transporting&hellip;</p>
        ) : !complete ? (
          <p className="text-xs text-muted-foreground">
            <strong>Step 1 — wire an equivalence e : A &#8771; B.</strong> Click a number, then the
            letter it should pair with, until all three are wired. Any bijection will do.
          </p>
        ) : !uaDrawn ? (
          <p className="text-xs text-muted-foreground">
            <strong>Step 2 — press ua.</strong> The wiring is a full equivalence. Univalence turns
            it into a genuine path A = B in the universe strip above.
          </p>
        ) : (
          <p className="text-xs text-muted-foreground">
            <strong>Step 3 — transport.</strong> Click any element and watch it ride the path.
            Forward applies e{secondBridge ? ', then f' : ''}; starting from the far end runs the
            path in reverse and applies the inverse.
          </p>
        )}
      </div>

      {uaDrawn && secondBridge && (
        <div className="bg-primary/10 border border-violet-200 dark:border-violet-900 rounded-md p-4">
          <div className="text-sm font-semibold text-module mb-1 font-mono">
            ua(e) &#183; ua(f) = ua(f &#8728; e)
          </div>
          <p className="text-xs text-foreground/80">
            Concatenating the two paths in the universe is the same path as the one univalence
            assigns to the composite equivalence. Path algebra and equivalence algebra are the same
            algebra: identity maps to reflexivity, composition to concatenation, inverse to
            reversal.
          </p>
        </div>
      )}
    </div>
  );
}
