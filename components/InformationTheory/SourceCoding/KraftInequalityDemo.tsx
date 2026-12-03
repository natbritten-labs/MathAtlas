'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { kraftSum } from '@/lib/information-theory/huffman';
import { ActionButton, ToggleButton } from '@/components/shared/DemoControls';

const CANVAS_W = 720;
const CANVAS_H = 380;
const PAD_X = 20;
const PAD_T = 28;
const PAD_B = 28;

const MAX_DEPTH_OPTIONS = [3, 4, 5];

interface TreeLayoutNode {
  /** Bitstring path from the root: '' for root, '0' or '1' for children, etc. */
  path: string;
  depth: number;
  x: number;
  y: number;
}

/** Build the layout for a complete binary tree of depth d. Each node is
 * positioned by its path: x = horizontal slot, y = depth row. */
function buildTreeLayout(maxDepth: number): TreeLayoutNode[] {
  const out: TreeLayoutNode[] = [];
  const usableW = CANVAS_W - 2 * PAD_X;
  const usableH = CANVAS_H - PAD_T - PAD_B;
  const levelGap = usableH / Math.max(1, maxDepth);
  for (let d = 0; d <= maxDepth; d++) {
    const count = Math.pow(2, d);
    const slotGap = usableW / count;
    for (let i = 0; i < count; i++) {
      const path = d === 0 ? '' : i.toString(2).padStart(d, '0');
      out.push({
        path,
        depth: d,
        x: PAD_X + slotGap * (i + 0.5),
        y: PAD_T + d * levelGap,
      });
    }
  }
  return out;
}

/** Is `descendant` a strict descendant of `ancestor`? Both are bitstring paths. */
function isDescendant(ancestor: string, descendant: string): boolean {
  return descendant.length > ancestor.length && descendant.startsWith(ancestor);
}

/** Is path `a` a prefix of path `b` (or equal)? */
function isPrefix(a: string, b: string): boolean {
  return b.startsWith(a);
}

export function KraftInequalityDemo({ className = '' }: { className?: string }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [maxDepth, setMaxDepth] = useState<number>(4);
  const [claimed, setClaimed] = useState<Set<string>>(new Set());
  const [hover, setHover] = useState<string | null>(null);

  const layoutNodes = useMemo(() => buildTreeLayout(maxDepth), [maxDepth]);
  const nodeMap = useMemo(() => {
    const m = new Map<string, TreeLayoutNode>();
    for (const n of layoutNodes) m.set(n.path, n);
    return m;
  }, [layoutNodes]);

  // Reset claim set when depth changes (some claims may exceed new depth)
  useEffect(() => {
    setClaimed((prev) => {
      const next = new Set<string>();
      for (const p of prev) if (p.length <= maxDepth) next.add(p);
      return next;
    });
  }, [maxDepth]);

  const claimedArr = useMemo(() => Array.from(claimed), [claimed]);
  const lengths = claimedArr.map((p) => p.length);
  const sum = kraftSum(lengths);

  // A node is "blocked" if it shares a prefix with any claimed codeword (either
  // it IS a claim, lies on the path to one, or is a descendant of one). These
  // are the nodes that can no longer be claimed without breaking the prefix
  // property.
  const blocked = useMemo(() => {
    const b = new Set<string>();
    for (const c of claimed) {
      // The codeword itself
      b.add(c);
      // All ancestors (would create non-prefix overlap)
      for (let i = 0; i < c.length; i++) b.add(c.substring(0, i));
      // All strict descendants (claiming them would also break prefix)
      for (const node of layoutNodes) {
        if (isDescendant(c, node.path)) b.add(node.path);
      }
    }
    return b;
  }, [claimed, layoutNodes]);

  const draw = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.fillStyle = '#0a0a1a';
    ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);

    // Edges: from each node to its two children
    ctx.lineWidth = 1.2;
    for (const node of layoutNodes) {
      if (node.depth >= maxDepth) continue;
      const left = nodeMap.get(node.path + '0');
      const right = nodeMap.get(node.path + '1');
      for (const child of [left, right].filter(Boolean) as TreeLayoutNode[]) {
        const onClaimedPath = claimedArr.some((c) => isPrefix(child.path, c) || child.path === c);
        ctx.strokeStyle = onClaimedPath ? 'rgba(251,146,60,0.7)' : 'rgba(148,163,184,0.3)';
        ctx.beginPath();
        ctx.moveTo(node.x, node.y);
        ctx.lineTo(child.x, child.y);
        ctx.stroke();
        // Bit label on the edge midpoint (only for shallow trees, else clutter)
        if (maxDepth <= 4) {
          ctx.fillStyle = onClaimedPath ? '#fb923c' : '#475569';
          ctx.font = '10px ui-monospace, monospace';
          const mx = (node.x + child.x) / 2;
          const my = (node.y + child.y) / 2;
          const bit = child.path[child.path.length - 1];
          ctx.fillText(bit, mx + 3, my - 2);
        }
      }
    }

    // Nodes: circle + label
    for (const node of layoutNodes) {
      const isClaimed = claimed.has(node.path);
      const isBlocked = blocked.has(node.path) && !isClaimed;
      const isHover = hover === node.path;
      const isRoot = node.depth === 0;

      let r = 9;
      let fill = '#1f2937';
      let stroke = 'rgba(148,163,184,0.6)';
      if (isClaimed) {
        fill = '#fb923c';
        stroke = '#fdba74';
        r = 11;
      } else if (isBlocked) {
        fill = '#374151';
        stroke = 'rgba(120,120,130,0.6)';
      }
      if (isHover && !isBlocked) {
        stroke = '#fbbf24';
      }
      if (isRoot) {
        fill = '#0a0a1a';
        stroke = 'rgba(148,163,184,0.6)';
      }

      ctx.fillStyle = fill;
      ctx.strokeStyle = stroke;
      ctx.lineWidth = isClaimed || isHover ? 2.2 : 1.4;
      ctx.beginPath();
      ctx.arc(node.x, node.y, r, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Label: bitstring path (omit on root)
      if (!isRoot) {
        ctx.fillStyle = isClaimed ? '#0a0a1a' : '#94a3b8';
        ctx.font = `${isClaimed ? 'bold ' : ''}10px ui-monospace, monospace`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(node.path, node.x, node.y);
        ctx.textAlign = 'left';
        ctx.textBaseline = 'alphabetic';
      } else {
        ctx.fillStyle = '#64748b';
        ctx.font = '10px ui-monospace, monospace';
        ctx.fillText('root', node.x - 12, node.y - 14);
      }
    }
  }, [layoutNodes, nodeMap, claimed, blocked, hover, maxDepth, claimedArr]);

  useEffect(() => {
    draw();
  }, [draw]);

  const onPointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const node = nodeAtEvent(e);
    setHover(node?.path ?? null);
  };

  const onPointerLeave = () => setHover(null);

  const onPointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const node = nodeAtEvent(e);
    if (!node) return;
    if (node.depth === 0) return; // root cannot be a codeword
    if (claimed.has(node.path)) {
      setClaimed((prev) => {
        const next = new Set(prev);
        next.delete(node.path);
        return next;
      });
      return;
    }
    if (blocked.has(node.path)) return;
    setClaimed((prev) => new Set(prev).add(node.path));
  };

  function nodeAtEvent(e: React.PointerEvent<HTMLCanvasElement>): TreeLayoutNode | null {
    const canvas = canvasRef.current;
    if (!canvas) return null;
    const rect = canvas.getBoundingClientRect();
    const sx = ((e.clientX - rect.left) / rect.width) * CANVAS_W;
    const sy = ((e.clientY - rect.top) / rect.height) * CANVAS_H;
    let best: TreeLayoutNode | null = null;
    let bestD = 18 * 18; // 18px hit radius
    for (const n of layoutNodes) {
      const dx = n.x - sx;
      const dy = n.y - sy;
      const d2 = dx * dx + dy * dy;
      if (d2 < bestD) {
        bestD = d2;
        best = n;
      }
    }
    return best;
  }

  // Handy presets to anchor intuition
  const claimPreset = (codes: string[]) => {
    setClaimed(new Set(codes.filter((c) => c.length <= maxDepth)));
  };

  const presets = [
    { label: 'Equal length', codes: ['00', '01', '10', '11'] },
    { label: 'Huffman 1, 2, 3, 3', codes: ['0', '10', '110', '111'] },
    { label: 'Lopsided 1, 2, 3, 4', codes: ['0', '10', '110', '1110'] },
    { label: 'Single bit (Σ = 0.5)', codes: ['0'] },
    { label: 'Clear', codes: [] },
  ];

  // Status colour for the Kraft bar
  const sumPercent = Math.min(1, sum);
  let barColor = 'bg-orange-500';
  let statusLabel = 'Valid prefix code';
  if (sum > 1.0001) {
    barColor = 'bg-red-500';
    statusLabel = 'Σ > 1: not a valid prefix code';
  } else if (Math.abs(sum - 1) < 1e-6) {
    barColor = 'bg-amber-400';
    statusLabel = 'Σ = 1: complete (full) tree';
  }

  return (
    <div className={`bg-gray-900 rounded-xl p-4 border border-gray-800 ${className}`}>
      <div className="flex flex-wrap gap-2 mb-3 items-center">
        <span className="text-xs text-gray-400 mr-2">presets:</span>
        {presets.map((p) => (
          <ActionButton onClick={() => claimPreset(p.codes)} key={p.label}>
            {p.label}
          </ActionButton>
        ))}
        <label className="ml-auto flex items-center gap-2 text-xs text-gray-300">
          <span className="font-mono">depth</span>
          <div className="flex gap-1 bg-gray-800 rounded-md p-1">
            {MAX_DEPTH_OPTIONS.map((d) => (
              <ToggleButton
                pressed={maxDepth === d}
                onPressedChange={() => setMaxDepth(d)}
                tone="orange"
                key={d}
              >
                {d}
              </ToggleButton>
            ))}
          </div>
        </label>
      </div>

      <canvas
        ref={canvasRef}
        width={CANVAS_W}
        height={CANVAS_H}
        className="w-full rounded-md cursor-pointer touch-none select-none"
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerLeave={onPointerLeave}
      />

      {/* Kraft sum bar */}
      <div className="mt-3">
        <div className="flex items-baseline justify-between mb-1">
          <span className="text-xs text-gray-400 uppercase">Σ 2<sup>−ℓᵢ</sup></span>
          <span className="font-mono text-orange-300 text-sm">{sum.toFixed(4)}</span>
        </div>
        <div className="h-3 w-full bg-gray-800 rounded-md overflow-hidden border border-gray-700">
          <div
            className={`h-full transition-all ${barColor}`}
            style={{ width: `${sumPercent * 100}%` }}
          />
        </div>
        <div className="text-[11px] text-gray-500 mt-1">{statusLabel}</div>
      </div>

      <div className="mt-4 grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs">
        <div className="bg-gray-800 rounded-md px-3 py-2">
          <div className="text-gray-400 text-[10px] uppercase">Codewords</div>
          <div className="font-mono text-orange-300 text-base">{claimed.size}</div>
        </div>
        <div className="bg-gray-800 rounded-md px-3 py-2">
          <div className="text-gray-400 text-[10px] uppercase">Lengths</div>
          <div className="font-mono text-gray-300 text-base">
            {lengths.length === 0 ? '–' : lengths.sort((a, b) => a - b).join(', ')}
          </div>
        </div>
        <div className="bg-gray-800 rounded-md px-3 py-2">
          <div className="text-gray-400 text-[10px] uppercase">Budget used</div>
          <div className="font-mono text-gray-300 text-base">{(sumPercent * 100).toFixed(1)}%</div>
        </div>
        <div className="bg-gray-800 rounded-md px-3 py-2">
          <div className="text-gray-400 text-[10px] uppercase">Slots blocked</div>
          <div className="font-mono text-gray-300 text-base">
            {Array.from(blocked).filter((p) => p.length > 0).length}
          </div>
        </div>
      </div>

      <div className="mt-4 bg-gray-800 rounded-md p-3">
        <div className="text-[10px] uppercase text-gray-400 mb-2">Claimed codewords</div>
        <div className="font-mono text-xs text-orange-200 break-all">
          {claimed.size === 0 ? <span className="text-gray-500">none — click any node to claim</span> : claimedArr.sort().join('  ')}
        </div>
      </div>

      <p className="mt-3 text-xs text-gray-500 leading-relaxed">
        Click any node to claim it as a codeword. The Kraft inequality says
        Σ 2<sup>−ℓᵢ</sup> ≤ 1 for any prefix code — every length-ℓ codeword consumes
        2<sup>−ℓ</sup> of the unit budget. A claim grays out its ancestors and descendants
        (they would no longer give a prefix-free code). Equality Σ = 1 happens
        exactly when the tree is full — no wasted budget. Try the Huffman 1, 2, 3, 3
        preset: ½ + ¼ + ⅛ + ⅛ = 1, the canonical full tree.
      </p>
    </div>
  );
}
