'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  averageCodeLength,
  buildHuffman,
  type HuffmanNode,
  leaves,
  readCodes,
  treeDepth,
} from '@/lib/information-theory/huffman';
import { entropy, normalize } from '@/lib/information-theory/entropy';
import { ActionButton, RangeInput, ToggleButton } from '@/components/shared/DemoControls';

const CANVAS_W = 720;
const CANVAS_H = 420;
const PAD = 24;

interface Preset {
  key: string;
  label: string;
  symbols: string[];
  weights: number[];
}

const PRESETS: Preset[] = [
  {
    key: 'english-top5',
    label: 'English top 5',
    symbols: ['E', 'T', 'A', 'O', 'I'],
    weights: [12.7, 9.1, 8.2, 7.5, 7.0],
  },
  {
    key: 'morse-like',
    label: 'Morse-like',
    symbols: ['E', 'T', 'A', 'I', 'N', 'O'],
    weights: [40, 25, 12, 9, 8, 6],
  },
  {
    key: 'uniform',
    label: 'Uniform 6',
    symbols: ['A', 'B', 'C', 'D', 'E', 'F'],
    weights: [1, 1, 1, 1, 1, 1],
  },
  {
    key: 'skewed',
    label: 'Highly skewed',
    symbols: ['A', 'B', 'C', 'D', 'E'],
    weights: [60, 20, 10, 6, 4],
  },
  {
    key: 'powers-of-two',
    label: 'Powers of 1/2',
    symbols: ['A', 'B', 'C', 'D', 'E'],
    weights: [16, 8, 4, 2, 2],
  },
];

interface PositionedNode extends HuffmanNode {
  x: number;
  y: number;
  depth: number;
  pathFromRoot: string;
}

/** Recursively layout the tree: leaves at the bottom, equally spaced; internal
 * nodes centered above their children. */
function layout(
  root: HuffmanNode | null,
  width: number,
  height: number,
  padX: number,
  padY: number
): PositionedNode[] {
  if (!root) return [];
  const ls = leaves(root);
  const depth = treeDepth(root);
  const leafSpan = Math.max(1, ls.length);
  const leafGap = (width - 2 * padX) / leafSpan;
  const levelGap = depth > 1 ? (height - 2 * padY) / (depth - 1) : 0;

  const positions = new Map<number, PositionedNode>();
  ls.forEach((leaf, i) => {
    positions.set(leaf.id, {
      ...leaf,
      x: padX + leafGap * (i + 0.5),
      y: padY + (depth - 1) * levelGap,
      depth: depth - 1,
      pathFromRoot: '',
    });
  });

  function place(node: HuffmanNode, d: number, path: string): PositionedNode {
    const cached = positions.get(node.id);
    if (cached && cached.depth === d) {
      cached.pathFromRoot = path;
      return cached;
    }
    if (node.symbol !== undefined) {
      const existing = positions.get(node.id)!;
      existing.depth = d;
      existing.y = padY + d * levelGap;
      existing.pathFromRoot = path;
      return existing;
    }
    const left = node.left ? place(node.left, d + 1, path + '0') : null;
    const right = node.right ? place(node.right, d + 1, path + '1') : null;
    const xs = [left?.x, right?.x].filter((v) => v !== undefined) as number[];
    const x = xs.length > 0 ? (Math.min(...xs) + Math.max(...xs)) / 2 : padX;
    const placed: PositionedNode = {
      ...node,
      x,
      y: padY + d * levelGap,
      depth: d,
      pathFromRoot: path,
    };
    positions.set(node.id, placed);
    return placed;
  }
  place(root, 0, '');
  return Array.from(positions.values());
}

function drawEdges(
  ctx: CanvasRenderingContext2D,
  nodes: PositionedNode[],
  highlightStep: number,
  steps: { left: HuffmanNode; right: HuffmanNode; merged: HuffmanNode }[]
) {
  const map = new Map(nodes.map((n) => [n.id, n]));
  ctx.lineWidth = 1.5;
  for (const n of nodes) {
    if (n.symbol !== undefined) continue;
    const childIds = [n.left?.id, n.right?.id].filter((id): id is number => id !== undefined);
    childIds.forEach((cid, i) => {
      const child = map.get(cid);
      if (!child) return;
      // Highlight last-merged edge
      const lastMerge = highlightStep >= 0 && highlightStep < steps.length ? steps[highlightStep] : null;
      const isHighlighted =
        lastMerge && lastMerge.merged.id === n.id && (cid === lastMerge.left.id || cid === lastMerge.right.id);
      ctx.strokeStyle = isHighlighted ? 'rgba(251,146,60,0.95)' : 'rgba(148,163,184,0.45)';
      ctx.lineWidth = isHighlighted ? 2.5 : 1.5;
      ctx.beginPath();
      ctx.moveTo(n.x, n.y);
      ctx.lineTo(child.x, child.y);
      ctx.stroke();
      // Bit label on edge midpoint
      const mx = (n.x + child.x) / 2;
      const my = (n.y + child.y) / 2;
      ctx.fillStyle = isHighlighted ? '#fb923c' : '#64748b';
      ctx.font = '11px ui-monospace, monospace';
      ctx.fillText(i === 0 ? '0' : '1', mx + 4, my - 2);
    });
  }
}

function drawNodes(
  ctx: CanvasRenderingContext2D,
  nodes: PositionedNode[],
  highlightStep: number,
  steps: { left: HuffmanNode; right: HuffmanNode; merged: HuffmanNode }[]
) {
  const lastMerge = highlightStep >= 0 && highlightStep < steps.length ? steps[highlightStep] : null;
  for (const n of nodes) {
    const isLeaf = n.symbol !== undefined;
    const isMergedThisStep = lastMerge && n.id === lastMerge.merged.id;
    const isInputThisStep =
      lastMerge && (n.id === lastMerge.left.id || n.id === lastMerge.right.id);
    const r = isLeaf ? 16 : 12;
    let fill = isLeaf ? '#1f2937' : '#0a0a1a';
    let stroke = isLeaf ? 'rgba(251,146,60,0.7)' : 'rgba(148,163,184,0.6)';
    if (isMergedThisStep) {
      fill = '#7c2d12';
      stroke = '#fb923c';
    } else if (isInputThisStep) {
      stroke = '#fbbf24';
    }
    ctx.fillStyle = fill;
    ctx.strokeStyle = stroke;
    ctx.lineWidth = isMergedThisStep || isInputThisStep ? 2.5 : 1.5;
    ctx.beginPath();
    ctx.arc(n.x, n.y, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    // Label
    ctx.fillStyle = isLeaf ? '#fb923c' : '#cbd5e1';
    ctx.font = isLeaf ? 'bold 12px ui-monospace, monospace' : '10px ui-monospace, monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(isLeaf ? n.symbol! : n.prob.toFixed(2), n.x, n.y);
    ctx.textAlign = 'left';
    ctx.textBaseline = 'alphabetic';
    if (isLeaf) {
      ctx.fillStyle = '#94a3b8';
      ctx.font = '10px ui-monospace, monospace';
      ctx.textAlign = 'center';
      ctx.fillText(n.prob.toFixed(3), n.x, n.y + 30);
      ctx.textAlign = 'left';
    }
  }
}

export function HuffmanTreeBuilder({ className = '' }: { className?: string }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [presetKey, setPresetKey] = useState<string>('english-top5');
  const [symbols, setSymbols] = useState<string[]>(PRESETS[0].symbols);
  const [weights, setWeights] = useState<number[]>(PRESETS[0].weights);
  const [stepIndex, setStepIndex] = useState<number>(-1);
  const [autoplay, setAutoplay] = useState<boolean>(false);

  // Derived: probability distribution and Huffman build
  const probs = useMemo(() => normalize(weights), [weights]);
  const symbolProbs = useMemo(
    () => symbols.map((s, i) => ({ symbol: s, prob: probs[i] })),
    [symbols, probs]
  );
  const huffman = useMemo(() => buildHuffman(symbolProbs), [symbolProbs]);
  const totalSteps = huffman.steps.length;
  const H = useMemo(() => entropy(probs, 'bits'), [probs]);

  // Reset stepping when the inputs change
  useEffect(() => {
    setStepIndex(-1);
    setAutoplay(false);
  }, [symbols, weights]);

  // Autoplay timer
  useEffect(() => {
    if (!autoplay) return;
    const id = setInterval(() => {
      setStepIndex((i) => {
        if (i >= totalSteps - 1) {
          setAutoplay(false);
          return totalSteps - 1;
        }
        return i + 1;
      });
    }, 800);
    return () => clearInterval(id);
  }, [autoplay, totalSteps]);

  // Build the partial tree for the current step. We rebuild incrementally:
  // start with leaves only, then apply step 0..stepIndex of merges.
  const partialNodes = useMemo<PositionedNode[]>(() => {
    if (huffman.root === null) return [];
    if (stepIndex === totalSteps - 1 || stepIndex < 0) {
      // -1 means "show full tree" so the user sees what's coming; final step also full
      return layout(huffman.root, CANVAS_W, CANVAS_H, PAD, PAD + 16);
    }
    // Reconstruct: start with leaf forest, apply merges 0..stepIndex
    const forest = new Map<number, HuffmanNode>();
    symbolProbs.forEach((sp, i) => {
      const leaf = symbolProbs.length > 0 && huffman.root ? findLeaf(huffman.root, sp.symbol) : null;
      if (leaf) forest.set(leaf.id, leaf);
      else
        forest.set(-i - 1, {
          id: -i - 1,
          symbol: sp.symbol,
          prob: sp.prob,
        });
    });
    for (let i = 0; i <= stepIndex; i++) {
      const step = huffman.steps[i];
      forest.delete(step.left.id);
      forest.delete(step.right.id);
      forest.set(step.merged.id, step.merged);
    }
    // Layout each forest tree side-by-side
    const trees = Array.from(forest.values()).sort((a, b) => a.prob - b.prob);
    const totalLeaves = trees.reduce((s, t) => s + leaves(t).length, 0);
    const allNodes: PositionedNode[] = [];
    let xOffset = PAD;
    const usableW = CANVAS_W - 2 * PAD;
    for (const t of trees) {
      const leafCount = leaves(t).length;
      const w = (leafCount / Math.max(1, totalLeaves)) * usableW;
      const sub = layout(t, w + 2 * PAD, CANVAS_H, PAD, PAD + 16);
      for (const n of sub) allNodes.push({ ...n, x: n.x - PAD + xOffset });
      xOffset += w;
    }
    return allNodes;
  }, [huffman, stepIndex, totalSteps, symbolProbs]);

  // Codes are only meaningful after the build is complete
  const codes = useMemo(() => {
    if (stepIndex < totalSteps - 1) return {} as Record<string, string>;
    return readCodes(huffman.root);
  }, [stepIndex, totalSteps, huffman.root]);

  const L = useMemo(() => averageCodeLength(huffman.codes, symbolProbs), [huffman.codes, symbolProbs]);

  const draw = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.fillStyle = '#0a0a1a';
    ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);
    drawEdges(ctx, partialNodes, stepIndex, huffman.steps);
    drawNodes(ctx, partialNodes, stepIndex, huffman.steps);

    // Header overlay
    ctx.fillStyle = 'rgba(0,0,0,0.55)';
    ctx.fillRect(8, 8, 220, 20);
    ctx.fillStyle = '#fb923c';
    ctx.font = '12px ui-monospace, monospace';
    const stepLabel =
      stepIndex < 0 ? 'Initial leaves' : stepIndex >= totalSteps - 1 ? 'Final tree' : `Step ${stepIndex + 1} / ${totalSteps}`;
    ctx.fillText(stepLabel, 16, 22);
  }, [partialNodes, stepIndex, totalSteps, huffman.steps]);

  useEffect(() => {
    draw();
  }, [draw]);

  const applyPreset = (key: string) => {
    const p = PRESETS.find((p) => p.key === key);
    if (!p) return;
    setSymbols(p.symbols);
    setWeights(p.weights);
    setPresetKey(key);
  };

  const updateWeight = (i: number, v: number) => {
    setWeights((prev) => {
      const next = prev.slice();
      next[i] = Math.max(0.01, v);
      return next;
    });
    setPresetKey('custom');
  };

  return (
    <div className={`bg-gray-900 rounded-xl p-4 border border-gray-800 ${className}`}>
      <div className="flex flex-wrap gap-2 mb-3 items-center">
        <span className="text-xs text-gray-400 mr-2">presets:</span>
        {PRESETS.map((p) => (
          <ToggleButton
            pressed={presetKey === p.key}
            onPressedChange={() => applyPreset(p.key)}
            tone="orange"
            key={p.key}
          >
            {p.label}
          </ToggleButton>
        ))}
      </div>

      <canvas
        ref={canvasRef}
        width={CANVAS_W}
        height={CANVAS_H}
        className="w-full rounded-md select-none"
      />

      <div className="mt-3 flex flex-wrap items-center gap-2">
        <ActionButton
          onClick={() => {
            setStepIndex(-1);
            setAutoplay(false);
          }}
        >
          Reset
        </ActionButton>
        <ActionButton
          onClick={() => setStepIndex((i) => Math.max(-1, i - 1))}
          disabled={stepIndex <= -1}
        >
          Prev
        </ActionButton>
        <ActionButton
          primary
          tone="orange"
          onClick={() => setStepIndex((i) => Math.min(totalSteps - 1, i + 1))}
          disabled={stepIndex >= totalSteps - 1}
        >
          Next merge
        </ActionButton>
        <ToggleButton
          pressed={autoplay}
          onPressedChange={() => setAutoplay((a) => !a)}
          tone="orange"
        >
          {autoplay ? 'Pause' : 'Autoplay'}
        </ToggleButton>
        <span className="text-xs text-gray-500 ml-auto">
          merges so far: {Math.max(0, stepIndex + 1)} / {totalSteps}
        </span>
      </div>

      {/* Per-symbol weight sliders */}
      <div className="mt-4 grid grid-cols-2 sm:grid-cols-3 gap-2">
        {symbols.map((sym, i) => (
          <label key={i} className="flex items-center gap-2 text-xs text-gray-300 bg-gray-800 rounded-md px-2 py-1.5">
            <span className="font-mono text-orange-300 w-5 text-center">{sym}</span>
            <RangeInput
              min={0.01}
              max={100}
              step={0.5}
              value={weights[i]}
              onChange={(e) => updateWeight(i, parseFloat(e.target.value))}
              className="flex-1"
            />
            <span className="font-mono w-10 text-right text-gray-400">{probs[i].toFixed(3)}</span>
          </label>
        ))}
      </div>

      {/* Code table */}
      <div className="mt-4 bg-gray-800 rounded-md p-3">
        <div className="text-[10px] uppercase text-gray-400 mb-2">Resulting Huffman code</div>
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-x-4 gap-y-1 font-mono text-xs">
          {symbols.map((sym, i) => (
            <div key={i} className="flex justify-between">
              <span className="text-orange-300">{sym}</span>
              <span className="text-gray-200">
                {Object.keys(codes).length > 0 ? codes[sym] : '...'}
                <span className="text-gray-500 ml-2">({codes[sym]?.length ?? '-'} bits)</span>
              </span>
            </div>
          ))}
        </div>
      </div>

      <div className="mt-4 grid grid-cols-3 gap-2 text-xs">
        <div className="bg-gray-800 rounded-md px-3 py-2">
          <div className="text-gray-400 text-[10px] uppercase">H(X)</div>
          <div className="font-mono text-amber-300 text-base">{H.toFixed(3)} bits</div>
        </div>
        <div className="bg-gray-800 rounded-md px-3 py-2">
          <div className="text-gray-400 text-[10px] uppercase">L (Huffman avg)</div>
          <div className="font-mono text-orange-300 text-base">{L.toFixed(3)} bits</div>
        </div>
        <div className="bg-gray-800 rounded-md px-3 py-2">
          <div className="text-gray-400 text-[10px] uppercase">L − H</div>
          <div className="font-mono text-gray-300 text-base">{(L - H).toFixed(3)} bits</div>
        </div>
      </div>

      <p className="mt-3 text-xs text-gray-500 leading-relaxed">
        Step through the algorithm: at each merge, the two lowest-probability nodes
        in the forest are combined under a new internal parent. Read codewords by
        walking the final tree top-down (left = 0, right = 1). Shannon&apos;s
        source-coding theorem guarantees L ≥ H(X); Huffman comes within one bit.
      </p>
    </div>
  );
}

function findLeaf(root: HuffmanNode, symbol: string): HuffmanNode | null {
  if (root.symbol === symbol) return root;
  if (root.left) {
    const v = findLeaf(root.left, symbol);
    if (v) return v;
  }
  if (root.right) {
    const v = findLeaf(root.right, symbol);
    if (v) return v;
  }
  return null;
}
