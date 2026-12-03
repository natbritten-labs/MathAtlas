'use client';

import React, { useRef, useEffect, useState, useCallback } from 'react';
import { Play, Pause, RotateCcw } from 'lucide-react';
import { ActionButton, RangeInput } from '@/components/shared/DemoControls';

interface GraphPreset {
  label: string;
  nodes: { x: number; y: number }[];
  edges: [number, number][];
}

function makeGraph(type: string): GraphPreset {
  const n = 6;
  const cx = 350;
  const cy = 190;
  const r = 130;

  const circleNodes = () =>
    Array.from({ length: n }, (_, i) => ({
      x: cx + r * Math.cos(-Math.PI / 2 + (2 * Math.PI * i) / n),
      y: cy + r * Math.sin(-Math.PI / 2 + (2 * Math.PI * i) / n),
    }));

  if (type === 'cycle') {
    const nodes = circleNodes();
    const edges: [number, number][] = [];
    for (let i = 0; i < n; i++) edges.push([i, (i + 1) % n]);
    return { label: 'Cycle (6 nodes)', nodes, edges };
  }
  if (type === 'complete') {
    const nodes = circleNodes();
    const edges: [number, number][] = [];
    for (let i = 0; i < n; i++)
      for (let j = i + 1; j < n; j++) edges.push([i, j]);
    return { label: 'Complete (6 nodes)', nodes, edges };
  }
  if (type === 'star') {
    const nodes = [
      { x: cx, y: cy },
      ...Array.from({ length: n - 1 }, (_, i) => ({
        x: cx + r * Math.cos(-Math.PI / 2 + (2 * Math.PI * i) / (n - 1)),
        y: cy + r * Math.sin(-Math.PI / 2 + (2 * Math.PI * i) / (n - 1)),
      })),
    ];
    const edges: [number, number][] = [];
    for (let i = 1; i < n; i++) edges.push([0, i]);
    return { label: 'Star (6 nodes)', nodes, edges };
  }
  // path
  const spacing = (r * 2) / (n - 1);
  const nodes = Array.from({ length: n }, (_, i) => ({
    x: cx - r + i * spacing,
    y: cy,
  }));
  const edges: [number, number][] = [];
  for (let i = 0; i < n - 1; i++) edges.push([i, i + 1]);
  return { label: 'Path (6 nodes)', nodes, edges };
}

function getNeighbors(node: number, edges: [number, number][]): number[] {
  const neighbors: number[] = [];
  for (const [a, b] of edges) {
    if (a === node) neighbors.push(b);
    else if (b === node) neighbors.push(a);
  }
  return neighbors;
}

function getDegrees(n: number, edges: [number, number][]): number[] {
  const deg = new Array(n).fill(0);
  for (const [a, b] of edges) {
    deg[a]++;
    deg[b]++;
  }
  return deg;
}

export function RandomWalkGraphDemo() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const animRef = useRef<number>(0);

  const [graphType, setGraphType] = useState('cycle');
  const [running, setRunning] = useState(false);
  const [speed, setSpeed] = useState(3);
  const [resetKey, setResetKey] = useState(0);

  const W = 700;
  const H = 500;

  const graph = makeGraph(graphType);
  const n = graph.nodes.length;

  const stateRef = useRef({
    currentNode: 0,
    visitCounts: new Array(n).fill(0) as number[],
    edgeCounts: new Map<string, number>(),
    running: false,
    step: 0,
  });

  // Reset state
  useEffect(() => {
    const counts = new Array(n).fill(0);
    counts[0] = 1;
    stateRef.current = {
      currentNode: 0,
      visitCounts: counts,
      edgeCounts: new Map(),
      running: false,
      step: 0,
    };
    setRunning(false);
  }, [graphType, resetKey, n]);

  const doStep = useCallback(() => {
    const s = stateRef.current;
    const neighbors = getNeighbors(s.currentNode, graph.edges);
    if (neighbors.length === 0) return;
    const next = neighbors[Math.floor(Math.random() * neighbors.length)];

    // Track edge traversal
    const edgeKey = [Math.min(s.currentNode, next), Math.max(s.currentNode, next)].join('-');
    s.edgeCounts.set(edgeKey, (s.edgeCounts.get(edgeKey) || 0) + 1);

    s.currentNode = next;
    s.visitCounts[next]++;
    s.step++;
  }, [graph.edges]);

  const draw = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.clearRect(0, 0, W, H);
    ctx.fillStyle = '#0a0a1a';
    ctx.fillRect(0, 0, W, H);

    const s = stateRef.current;
    const maxVisit = Math.max(...s.visitCounts, 1);
    const degrees = getDegrees(n, graph.edges);
    const totalDegree = degrees.reduce((a, b) => a + b, 0) || 1;
    const maxEdgeCount = Math.max(...Array.from(s.edgeCounts.values()), 1);

    // Title
    ctx.fillStyle = '#e2e8f0';
    ctx.font = '13px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(`Random Walk on Graph: ${graph.label}`, W / 2, 18);

    ctx.fillStyle = '#94a3b8';
    ctx.font = '11px monospace';
    ctx.textAlign = 'right';
    ctx.fillText(`Steps: ${s.step}`, W - 20, 18);

    // Draw edges with thickness proportional to traversal count
    for (const [a, b] of graph.edges) {
      const edgeKey = [Math.min(a, b), Math.max(a, b)].join('-');
      const count = s.edgeCounts.get(edgeKey) || 0;
      const thickness = 1 + (count / maxEdgeCount) * 6;
      const alpha = 0.2 + (count / maxEdgeCount) * 0.6;

      ctx.strokeStyle = `rgba(251, 191, 36, ${alpha})`;
      ctx.lineWidth = thickness;
      ctx.beginPath();
      ctx.moveTo(graph.nodes[a].x, graph.nodes[a].y);
      ctx.lineTo(graph.nodes[b].x, graph.nodes[b].y);
      ctx.stroke();
    }

    // Draw nodes colored by visit count (cold blue -> hot amber)
    const nodeR = 24;
    for (let i = 0; i < n; i++) {
      const p = graph.nodes[i];
      const heat = s.visitCounts[i] / maxVisit;
      const isCurrent = i === s.currentNode;

      // Interpolate color: cold blue (#3b82f6) -> hot amber (#fbbf24)
      const r = Math.floor(59 + heat * (251 - 59));
      const g = Math.floor(130 + heat * (191 - 130));
      const b_c = Math.floor(246 + heat * (36 - 246));

      ctx.beginPath();
      ctx.arc(p.x, p.y, nodeR, 0, Math.PI * 2);
      ctx.fillStyle = `rgb(${r}, ${g}, ${b_c})`;
      if (isCurrent) {
        ctx.shadowColor = '#fbbf24';
        ctx.shadowBlur = 20;
      }
      ctx.fill();
      ctx.shadowBlur = 0;

      ctx.strokeStyle = isCurrent ? '#fff' : '#475569';
      ctx.lineWidth = isCurrent ? 3 : 1.5;
      ctx.stroke();

      // Node label
      ctx.fillStyle = heat > 0.5 ? '#000' : '#fff';
      ctx.font = 'bold 12px sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(String(i), p.x, p.y);

      // Visit count below node
      ctx.fillStyle = '#94a3b8';
      ctx.font = '9px monospace';
      ctx.textBaseline = 'alphabetic';
      ctx.fillText(String(s.visitCounts[i]), p.x, p.y + nodeR + 14);
    }

    ctx.textBaseline = 'alphabetic';

    // Visit count histogram
    const histTop = 350;
    const histBottom = H - 25;
    const histLeft = 40;
    const histMid = W / 2 - 20;
    const histH = histBottom - histTop;
    const histW = histMid - histLeft;

    ctx.fillStyle = '#0d0d22';
    ctx.fillRect(histLeft - 5, histTop - 5, histW + 10, histH + 15);

    ctx.fillStyle = '#64748b';
    ctx.font = '10px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('Visit Count (empirical)', (histLeft + histMid) / 2, histTop - 10);

    const totalVisits = s.visitCounts.reduce((a, b) => a + b, 0) || 1;
    const barW = (histW - (n - 1) * 4) / n;
    for (let i = 0; i < n; i++) {
      const frac = s.visitCounts[i] / totalVisits;
      const barH = frac * histH * 0.85;
      const x = histLeft + i * (barW + 4);
      const y = histBottom - barH;

      // Heat color for bar
      const heat = s.visitCounts[i] / maxVisit;
      const r = Math.floor(59 + heat * (251 - 59));
      const g = Math.floor(130 + heat * (191 - 130));
      const b_c = Math.floor(246 + heat * (36 - 246));
      ctx.fillStyle = `rgb(${r}, ${g}, ${b_c})`;
      ctx.fillRect(x, y, barW, barH);

      ctx.fillStyle = '#94a3b8';
      ctx.font = '9px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(String(i), x + barW / 2, histBottom + 12);

      ctx.fillStyle = '#e2e8f0';
      ctx.font = '9px monospace';
      ctx.fillText((frac * 100).toFixed(1) + '%', x + barW / 2, y - 4);
    }

    // Theoretical stationary distribution (proportional to degree)
    const theoLeft = W / 2 + 20;
    const theoRight = W - 40;
    const theoW = theoRight - theoLeft;

    ctx.fillStyle = '#0d0d22';
    ctx.fillRect(theoLeft - 5, histTop - 5, theoW + 10, histH + 15);

    ctx.fillStyle = '#64748b';
    ctx.font = '10px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('Stationary (degree / 2|E|)', (theoLeft + theoRight) / 2, histTop - 10);

    const theoBarW = (theoW - (n - 1) * 4) / n;
    for (let i = 0; i < n; i++) {
      const theoPi = degrees[i] / totalDegree;
      const barH = theoPi * histH * 0.85;
      const x = theoLeft + i * (theoBarW + 4);
      const y = histBottom - barH;

      ctx.fillStyle = '#d97706';
      ctx.strokeStyle = '#fbbf24';
      ctx.lineWidth = 1;
      ctx.setLineDash([4, 3]);
      ctx.strokeRect(x, y, theoBarW, barH);
      ctx.setLineDash([]);
      ctx.globalAlpha = 0.4;
      ctx.fillRect(x, y, theoBarW, barH);
      ctx.globalAlpha = 1;

      ctx.fillStyle = '#94a3b8';
      ctx.font = '9px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(String(i), x + theoBarW / 2, histBottom + 12);

      ctx.fillStyle = '#fbbf24';
      ctx.font = '9px monospace';
      ctx.fillText((theoPi * 100).toFixed(1) + '%', x + theoBarW / 2, y - 4);
    }

    // Degree info
    ctx.fillStyle = '#64748b';
    ctx.font = '9px monospace';
    ctx.textAlign = 'left';
    ctx.fillText(
      'deg: [' + degrees.join(', ') + ']',
      theoLeft,
      histTop - 22
    );
  }, [graph, n, W, H]);

  // Animation loop
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const dpr = window.devicePixelRatio || 1;
    canvas.width = W * dpr;
    canvas.height = H * dpr;
    const ctx = canvas.getContext('2d');
    if (ctx) ctx.scale(dpr, dpr);

    let frameCount = 0;
    const loop = () => {
      frameCount++;
      const interval = Math.max(1, 12 - speed * 2);
      if (stateRef.current.running && frameCount % interval === 0) {
        doStep();
      }
      draw();
      animRef.current = requestAnimationFrame(loop);
    };
    animRef.current = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(animRef.current);
  }, [draw, doStep, speed, resetKey, graphType]);

  useEffect(() => {
    stateRef.current.running = running;
  }, [running]);

  const handleStep = () => {
    doStep();
    draw();
  };

  const handleReset = () => {
    setRunning(false);
    setResetKey((k) => k + 1);
  };

  return (
    <div className="bg-card rounded-lg border border-border overflow-hidden">
      <canvas
        ref={canvasRef}
        style={{ width: W, height: H, maxWidth: '100%' }}
        className="w-full"
      />
      <div className="p-4 border-t border-border bg-muted/50 space-y-3">
        <div className="flex items-center gap-4 flex-wrap">
          <div className="flex-1 min-w-[200px]">
            <label className="block text-sm font-medium text-foreground/80 mb-1">
              Graph Type
            </label>
            <select
              value={graphType}
              onChange={(e) => setGraphType(e.target.value)}
              className="w-full px-3 py-2 rounded-lg border border-border bg-card text-foreground text-sm"
            >
              <option value="cycle">Cycle</option>
              <option value="complete">Complete</option>
              <option value="star">Star</option>
              <option value="path">Path</option>
            </select>
          </div>
          <label className="flex flex-col gap-1 text-sm text-foreground/80">
            <span>Speed: {speed}</span>
            <RangeInput
              min={1}
              max={5}
              step={1}
              value={speed}
              onChange={(e) => setSpeed(Number(e.target.value))}
              className="w-28"
            />
          </label>
        </div>
        <div className="flex items-center gap-3">
          <ActionButton primary size="default" onClick={handleStep}>
            Step
          </ActionButton>
          <ActionButton
            primary
            size="default"
            onClick={() => setRunning(!running)}
            className="gap-1.5"
          >
            {running ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
            {running ? 'Pause' : 'Run'}
          </ActionButton>
          <ActionButton onClick={handleReset} size="default" className="gap-1.5">
            <RotateCcw className="w-3.5 h-3.5" />
            Reset
          </ActionButton>
        </div>
        <p className="text-xs text-muted-foreground">
          At each step the particle uniformly chooses a neighbor. Node color indicates visit
          frequency (blue = cold, amber = hot). Edge thickness reflects traversal count. The
          stationary distribution is proportional to each node&apos;s degree.
        </p>
      </div>
    </div>
  );
}
