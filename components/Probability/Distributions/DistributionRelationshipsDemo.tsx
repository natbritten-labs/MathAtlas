'use client';

import React, { useRef, useEffect, useState, useCallback } from 'react';

interface RelationshipNode {
  name: string;
  x: number;
  y: number;
  color: string;
  pdf: (x: number) => number;
  xRange: [number, number];
}

interface RelationshipEdge {
  from: number;
  to: number;
  label: string;
}

const NODES: RelationshipNode[] = [
  {
    name: 'Bernoulli',
    x: 100, y: 80,
    color: '#f59e0b',
    pdf: (x) => (x >= 0 && x < 0.5 ? 0.4 : x >= 0.5 && x <= 1 ? 0.6 : 0),
    xRange: [-0.2, 1.2],
  },
  {
    name: 'Binomial',
    x: 280, y: 80,
    color: '#22d3ee',
    pdf: (x) => {
      const n = 10, p = 0.5;
      const k = Math.round(x);
      if (k < 0 || k > n) return 0;
      let coeff = 1;
      for (let i = 0; i < k; i++) coeff *= (n - i) / (i + 1);
      return coeff * Math.pow(p, k) * Math.pow(1 - p, n - k);
    },
    xRange: [-1, 11],
  },
  {
    name: 'Normal',
    x: 460, y: 80,
    color: '#a78bfa',
    pdf: (x) => (1 / Math.sqrt(2 * Math.PI)) * Math.exp(-0.5 * x * x),
    xRange: [-4, 4],
  },
  {
    name: 'Poisson',
    x: 280, y: 220,
    color: '#34d399',
    pdf: (x) => {
      const lambda = 5;
      const k = Math.round(x);
      if (k < 0) return 0;
      let logP = -lambda + k * Math.log(lambda);
      for (let i = 2; i <= k; i++) logP -= Math.log(i);
      return Math.exp(logP);
    },
    xRange: [-1, 15],
  },
  {
    name: 'Exponential',
    x: 100, y: 220,
    color: '#fb923c',
    pdf: (x) => (x < 0 ? 0 : Math.exp(-x)),
    xRange: [-0.5, 6],
  },
  {
    name: 'Chi-Squared',
    x: 460, y: 220,
    color: '#f472b6',
    pdf: (x) => {
      if (x <= 0) return 0;
      const k = 3;
      // log Gamma(k/2) = log Gamma(3/2) = log(sqrt(pi)/2)
      return Math.exp((k / 2 - 1) * Math.log(x) - x / 2 - (k / 2) * Math.log(2) - Math.log(Math.sqrt(Math.PI) / 2));
    },
    xRange: [-0.5, 12],
  },
  {
    name: 'Gamma',
    x: 280, y: 360,
    color: '#fbbf24',
    pdf: (x) => {
      if (x <= 0) return 0;
      return Math.exp(Math.log(x) - x - 0); // Gamma(2,1)
    },
    xRange: [-0.5, 10],
  },
];

const EDGES: RelationshipEdge[] = [
  { from: 0, to: 1, label: 'sum of n' },
  { from: 1, to: 2, label: 'n\u2192\u221E (CLT)' },
  { from: 1, to: 3, label: 'n\u2192\u221E, p\u21920' },
  { from: 4, to: 6, label: 'sum of k' },
  { from: 2, to: 5, label: 'sum of X\u00B2' },
  { from: 4, to: 3, label: 'count events' },
];

export function DistributionRelationshipsDemo() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [hoveredNode, setHoveredNode] = useState<number | null>(null);
  const [selectedNode, setSelectedNode] = useState<number | null>(null);

  const W = 700;
  const H = 440;
  const nodeRadius = 40;

  const drawMiniPDF = useCallback((ctx: CanvasRenderingContext2D, node: RelationshipNode, cx: number, cy: number, w: number, h: number) => {
    const [xMin, xMax] = node.xRange;
    const pts: { px: number; py: number }[] = [];
    let maxY = 0.01;
    for (let i = 0; i <= 60; i++) {
      const x = xMin + (i / 60) * (xMax - xMin);
      const y = node.pdf(x);
      if (isFinite(y) && y >= 0) maxY = Math.max(maxY, y);
    }
    for (let i = 0; i <= 60; i++) {
      const x = xMin + (i / 60) * (xMax - xMin);
      const y = node.pdf(x);
      const px = cx - w / 2 + (i / 60) * w;
      const py = cy + h / 2 - ((isFinite(y) && y >= 0 ? y : 0) / (maxY * 1.1)) * h;
      pts.push({ px, py });
    }
    ctx.beginPath();
    ctx.moveTo(cx - w / 2, cy + h / 2);
    for (const pt of pts) ctx.lineTo(pt.px, pt.py);
    ctx.lineTo(cx + w / 2, cy + h / 2);
    ctx.closePath();
    ctx.fillStyle = node.color + '30';
    ctx.fill();
    ctx.strokeStyle = node.color;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    let started = false;
    for (const pt of pts) {
      if (!started) { ctx.moveTo(pt.px, pt.py); started = true; }
      else ctx.lineTo(pt.px, pt.py);
    }
    ctx.stroke();
  }, []);

  const draw = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.clearRect(0, 0, W, H);
    ctx.fillStyle = '#0a0a1a';
    ctx.fillRect(0, 0, W, H);

    // Draw edges
    for (const edge of EDGES) {
      const from = NODES[edge.from];
      const to = NODES[edge.to];
      const highlighted = hoveredNode === edge.from || hoveredNode === edge.to ||
                          selectedNode === edge.from || selectedNode === edge.to;

      ctx.strokeStyle = highlighted ? '#f59e0b' : '#334155';
      ctx.lineWidth = highlighted ? 2 : 1;
      ctx.beginPath();
      ctx.moveTo(from.x + 120, from.y);
      ctx.lineTo(to.x + 120, to.y);
      ctx.stroke();

      // Arrow
      const dx = to.x - from.x;
      const dy = to.y - from.y;
      const len = Math.sqrt(dx * dx + dy * dy);
      const nx = dx / len;
      const ny = dy / len;
      const endX = to.x + 120 - nx * (nodeRadius + 5);
      const endY = to.y - ny * (nodeRadius + 5);
      ctx.fillStyle = highlighted ? '#f59e0b' : '#475569';
      ctx.beginPath();
      ctx.moveTo(endX, endY);
      ctx.lineTo(endX - nx * 8 - ny * 4, endY - ny * 8 + nx * 4);
      ctx.lineTo(endX - nx * 8 + ny * 4, endY - ny * 8 - nx * 4);
      ctx.closePath();
      ctx.fill();

      // Label
      const midX = (from.x + to.x) / 2 + 120;
      const midY = (from.y + to.y) / 2;
      ctx.fillStyle = highlighted ? '#fbbf24' : '#6b7280';
      ctx.font = '10px sans-serif';
      ctx.textAlign = 'center';
      const offsetX = ny * 12;
      const offsetY = -nx * 12;
      ctx.fillText(edge.label, midX + offsetX, midY + offsetY);
    }

    // Draw nodes
    NODES.forEach((node, i) => {
      const cx = node.x + 120;
      const cy = node.y;
      const isActive = hoveredNode === i || selectedNode === i;

      // Node circle
      ctx.beginPath();
      ctx.arc(cx, cy, nodeRadius, 0, Math.PI * 2);
      ctx.fillStyle = isActive ? node.color + '30' : '#111827';
      ctx.fill();
      ctx.strokeStyle = isActive ? node.color : '#374151';
      ctx.lineWidth = isActive ? 2.5 : 1.5;
      ctx.stroke();

      // Mini PDF inside
      drawMiniPDF(ctx, node, cx, cy, nodeRadius * 1.4, nodeRadius * 1);

      // Label
      ctx.fillStyle = isActive ? node.color : '#e2e8f0';
      ctx.font = `${isActive ? 'bold ' : ''}11px sans-serif`;
      ctx.textAlign = 'center';
      ctx.fillText(node.name, cx, cy + nodeRadius + 14);
    });

    // Title
    ctx.fillStyle = '#e2e8f0';
    ctx.font = '13px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('Distribution Relationships', W / 2, H - 10);
  }, [hoveredNode, selectedNode, drawMiniPDF]);

  useEffect(() => { draw(); }, [draw]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const dpr = window.devicePixelRatio || 1;
    canvas.width = W * dpr;
    canvas.height = H * dpr;
    const ctx = canvas.getContext('2d');
    if (ctx) ctx.scale(dpr, dpr);
    draw();
  }, [draw]);

  const handleMouseMove = useCallback((e: React.MouseEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const scaleX = W / rect.width;
    const scaleY = H / rect.height;
    const mx = (e.clientX - rect.left) * scaleX;
    const my = (e.clientY - rect.top) * scaleY;

    let found: number | null = null;
    NODES.forEach((node, i) => {
      const dx = mx - (node.x + 120);
      const dy = my - node.y;
      if (dx * dx + dy * dy < nodeRadius * nodeRadius) found = i;
    });
    setHoveredNode(found);
  }, []);

  const handleClick = useCallback((e: React.MouseEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const scaleX = W / rect.width;
    const scaleY = H / rect.height;
    const mx = (e.clientX - rect.left) * scaleX;
    const my = (e.clientY - rect.top) * scaleY;

    let found: number | null = null;
    NODES.forEach((node, i) => {
      const dx = mx - (node.x + 120);
      const dy = my - node.y;
      if (dx * dx + dy * dy < nodeRadius * nodeRadius) found = i;
    });
    setSelectedNode(found === selectedNode ? null : found);
  }, [selectedNode]);

  return (
    <div className="bg-card rounded-lg border border-border overflow-hidden">
      <canvas
        ref={canvasRef}
        style={{ width: W, height: H, maxWidth: '100%' }}
        className="w-full cursor-pointer"
        onMouseMove={handleMouseMove}
        onMouseLeave={() => setHoveredNode(null)}
        onClick={handleClick}
      />
      <div className="p-4 border-t border-border bg-muted/50">
        <p className="text-xs text-muted-foreground">
          Hover over distributions to highlight their connections. Each node shows a mini PDF.
          Arrows indicate how one distribution arises from or converges to another.
        </p>
      </div>
    </div>
  );
}
