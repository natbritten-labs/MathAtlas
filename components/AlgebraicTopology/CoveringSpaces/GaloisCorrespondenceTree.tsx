'use client';

import React, { useState, useRef, useEffect, useCallback } from 'react';

interface SubgroupNode {
  id: string;
  label: string;
  description: string;
  n: number; // 0 = trivial {0}, Infinity = whole group Z, else nZ
  x: number;
  y: number;
  coverLabel: string;
  degree: string;
}

const NODES: SubgroupNode[] = [
  { id: 'trivial', label: '{0}', description: 'Trivial subgroup', n: 0, x: 250, y: 50, coverLabel: 'Universal cover \u211D', degree: '\u221E' },
  { id: '4z', label: '4\u2124', description: 'Multiples of 4', n: 4, x: 130, y: 140, coverLabel: '4-fold cover', degree: '4' },
  { id: '3z', label: '3\u2124', description: 'Multiples of 3', n: 3, x: 250, y: 140, coverLabel: '3-fold cover', degree: '3' },
  { id: '2z', label: '2\u2124', description: 'Multiples of 2', n: 2, x: 370, y: 140, coverLabel: '2-fold cover', degree: '2' },
  { id: 'z', label: '\u2124', description: 'Whole group', n: Infinity, x: 250, y: 250, coverLabel: 'Trivial cover S\u00B9', degree: '1' },
];

// Edges in the lattice (from subgroup to supergroup = from top to bottom)
const EDGES: [string, string][] = [
  ['trivial', '4z'],
  ['trivial', '3z'],
  ['trivial', '2z'],
  ['4z', '2z'],
  ['4z', 'z'],
  ['3z', 'z'],
  ['2z', 'z'],
];

/**
 * Demo: Galois Correspondence Tree
 * Interactive lattice diagram showing the correspondence between
 * subgroups of pi_1(S^1) = Z and covering spaces of S^1.
 */
export function GaloisCorrespondenceTree() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const coverCanvasRef = useRef<HTMLCanvasElement>(null);
  const [selectedId, setSelectedId] = useState<string>('trivial');
  const [hoverNode, setHoverNode] = useState<string | null>(null);
  const prevSelectedRef = useRef('trivial');

  const selectedNode = NODES.find((n) => n.id === selectedId)!;

  // Draw lattice
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const W = canvas.width;
    const H = canvas.height;

    ctx.clearRect(0, 0, W, H);

    // Background
    const grad = ctx.createLinearGradient(0, 0, 0, H);
    grad.addColorStop(0, 'rgba(255, 241, 242, 0.2)');
    grad.addColorStop(1, 'rgba(252, 231, 243, 0.2)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, W, H);

    // Draw edges
    for (const [fromId, toId] of EDGES) {
      const from = NODES.find((n) => n.id === fromId)!;
      const to = NODES.find((n) => n.id === toId)!;

      const isHighlighted =
        (fromId === selectedId || toId === selectedId) ||
        (fromId === hoverNode || toId === hoverNode);

      ctx.beginPath();
      ctx.moveTo(from.x, from.y);
      ctx.lineTo(to.x, to.y);
      ctx.strokeStyle = isHighlighted
        ? 'rgba(244, 63, 94, 0.6)'
        : 'rgba(244, 63, 94, 0.15)';
      ctx.lineWidth = isHighlighted ? 2 : 1;
      ctx.stroke();
    }

    // Draw nodes
    for (const node of NODES) {
      const isSelected = node.id === selectedId;
      const isHovered = node.id === hoverNode;

      // Glow for selected
      if (isSelected) {
        ctx.save();
        ctx.shadowColor = 'rgba(244, 63, 94, 0.5)';
        ctx.shadowBlur = 15;
        ctx.beginPath();
        ctx.arc(node.x, node.y, 24, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(244, 63, 94, 0.1)';
        ctx.fill();
        ctx.restore();
      }

      // Node circle
      ctx.beginPath();
      ctx.arc(node.x, node.y, 22, 0, Math.PI * 2);
      ctx.fillStyle = isSelected
        ? '#f43f5e'
        : isHovered
        ? '#fb7185'
        : '#fecdd3';
      ctx.fill();
      ctx.strokeStyle = isSelected ? '#be123c' : '#fda4af';
      ctx.lineWidth = 2;
      ctx.stroke();

      // Label
      ctx.font = 'bold 14px system-ui, sans-serif';
      ctx.fillStyle = isSelected ? '#fff' : '#881337';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(node.label, node.x, node.y);
    }

    // Annotations
    ctx.font = '11px system-ui, sans-serif';
    ctx.fillStyle = '#9f1239';
    ctx.textAlign = 'center';
    ctx.fillText('Subgroups of \u03C0\u2081(S\u00B9) = \u2124', W / 2, H - 10);
    ctx.fillText('bigger subgroup', W / 2, H - 30);

    // Arrows indicating direction
    ctx.font = '10px system-ui, sans-serif';
    ctx.fillStyle = 'rgba(159, 18, 57, 0.4)';
    ctx.textAlign = 'left';
    ctx.fillText('\u2191 smaller subgroup', 15, 50);
    ctx.fillText('\u2193 bigger subgroup', 15, H - 45);
  }, [selectedId, hoverNode]);

  // Draw covering space visualization
  useEffect(() => {
    const canvas = coverCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const W = canvas.width;
    const H = canvas.height;
    const cx = W / 2;
    const cy = H / 2;
    const r = 50;

    ctx.clearRect(0, 0, W, H);

    // Background
    const grad = ctx.createLinearGradient(0, 0, 0, H);
    grad.addColorStop(0, 'rgba(255, 241, 242, 0.15)');
    grad.addColorStop(1, 'rgba(252, 231, 243, 0.15)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, W, H);

    const node = selectedNode;

    // Title
    ctx.font = 'bold 13px system-ui, sans-serif';
    ctx.fillStyle = '#9f1239';
    ctx.textAlign = 'center';
    ctx.fillText(node.coverLabel, cx, 25);

    ctx.font = '11px system-ui, sans-serif';
    ctx.fillStyle = '#881337';
    ctx.fillText(`Degree: ${node.degree}`, cx, 45);
    ctx.fillText(`Subgroup: ${node.label} \u2264 \u2124`, cx, 62);

    if (node.n === Infinity) {
      // Trivial cover: just the base circle
      ctx.beginPath();
      ctx.ellipse(cx, cy + 20, r, r * 0.35, 0, 0, Math.PI * 2);
      ctx.strokeStyle = '#e11d48';
      ctx.lineWidth = 3;
      ctx.stroke();

      ctx.font = '12px system-ui, sans-serif';
      ctx.fillStyle = '#9f1239';
      ctx.textAlign = 'center';
      ctx.fillText('S\u00B9 (identity cover)', cx, cy + 75);
    } else if (node.n === 0) {
      // Universal cover: helix
      const helixTurns = 5;
      const helixH = 140;
      const helixTop = cy - 50;

      ctx.beginPath();
      const steps = 200;
      for (let i = 0; i <= steps; i++) {
        const t = i / steps;
        const angle = t * helixTurns * Math.PI * 2;
        const x = cx + r * Math.cos(angle);
        const y = helixTop + t * helixH + r * Math.sin(angle) * 0.3;
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }

      ctx.save();
      ctx.shadowColor = 'rgba(244, 63, 94, 0.4)';
      ctx.shadowBlur = 8;
      ctx.strokeStyle = '#f43f5e';
      ctx.lineWidth = 2.5;
      ctx.stroke();
      ctx.restore();

      // Arrows indicating infinite extent
      ctx.font = '14px system-ui, sans-serif';
      ctx.fillStyle = 'rgba(244, 63, 94, 0.4)';
      ctx.textAlign = 'center';
      ctx.fillText('\u22EE', cx, helixTop - 10);
      ctx.fillText('\u22EE', cx, helixTop + helixH + 20);

      ctx.font = '11px system-ui, sans-serif';
      ctx.fillStyle = '#9f1239';
      ctx.fillText('\u211D (infinite helix)', cx, H - 15);
    } else {
      // n-fold cover: n circles stacked
      const n = node.n;
      const spacing = Math.min(30, 100 / n);
      const startY = cy - ((n - 1) * spacing) / 2 + 10;

      for (let k = 0; k < n; k++) {
        const layerY = startY + k * spacing;
        const hue = 340 + k * (30 / n);

        // Glow
        ctx.save();
        ctx.shadowColor = `hsla(${hue}, 80%, 55%, 0.3)`;
        ctx.shadowBlur = 6;
        ctx.beginPath();
        ctx.ellipse(cx, layerY, r, r * 0.3, 0, 0, Math.PI * 2);
        ctx.strokeStyle = `hsl(${hue}, 80%, 55%)`;
        ctx.lineWidth = 2.5;
        ctx.stroke();
        ctx.restore();

        // Sheet label
        ctx.font = '10px system-ui, sans-serif';
        ctx.fillStyle = `hsl(${hue}, 60%, 40%)`;
        ctx.textAlign = 'right';
        ctx.fillText(`sheet ${k + 1}`, cx - r - 8, layerY + 4);
      }

      ctx.font = '11px system-ui, sans-serif';
      ctx.fillStyle = '#9f1239';
      ctx.textAlign = 'center';
      ctx.fillText(`${n} sheets, each mapping ${n}:1 to S\u00B9`, cx, H - 15);
    }

    // Relationship note
    ctx.font = '10px system-ui, sans-serif';
    ctx.fillStyle = 'rgba(136, 19, 55, 0.5)';
    ctx.textAlign = 'center';
    ctx.fillText('Bigger subgroup \u2194 smaller cover', cx, H - 2);
  }, [selectedNode]);

  const handleCanvasClick = useCallback((e: React.MouseEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const scaleX = canvas.width / rect.width;
    const scaleY = canvas.height / rect.height;
    const mx = (e.clientX - rect.left) * scaleX;
    const my = (e.clientY - rect.top) * scaleY;

    for (const node of NODES) {
      const dx = mx - node.x;
      const dy = my - node.y;
      if (dx * dx + dy * dy < 28 * 28) {
        prevSelectedRef.current = selectedId;
        setSelectedId(node.id);
        return;
      }
    }
  }, [selectedId]);

  const handleCanvasMove = useCallback((e: React.MouseEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const scaleX = canvas.width / rect.width;
    const scaleY = canvas.height / rect.height;
    const mx = (e.clientX - rect.left) * scaleX;
    const my = (e.clientY - rect.top) * scaleY;

    let found: string | null = null;
    for (const node of NODES) {
      const dx = mx - node.x;
      const dy = my - node.y;
      if (dx * dx + dy * dy < 28 * 28) {
        found = node.id;
        break;
      }
    }
    setHoverNode(found);
  }, []);

  return (
    <div className="bg-card rounded-xl shadow-lg border border-rose-100 dark:border-rose-900/30 overflow-hidden">
      {/* Header */}
      <div className="p-4 border-b border-rose-100 dark:border-rose-800/30">
        <h3 className="text-sm font-medium text-foreground/80">
          Galois Correspondence for S&sup1;: subgroups of &pi;₁(S&sup1;) = ℤ &harr; covering spaces
        </h3>
        <p className="text-xs text-muted-foreground mt-1">
          Click a node to see the corresponding covering space. Larger subgroups correspond to smaller (more folded) covers.
        </p>
      </div>

      {/* Dual panel */}
      <div className="flex flex-col md:flex-row">
        {/* Lattice diagram */}
        <div className="flex-1 flex justify-center p-4 bg-gradient-to-b from-rose-50/30 to-pink-50/30 dark:from-rose-950/20 dark:to-pink-950/20 border-b md:border-b-0 md:border-r border-rose-100 dark:border-rose-800/30">
          <canvas
            ref={canvasRef}
            width={500}
            height={300}
            onClick={handleCanvasClick}
            onMouseMove={handleCanvasMove}
            onMouseLeave={() => setHoverNode(null)}
            className="rounded-lg cursor-pointer"
            style={{ maxWidth: '100%', height: 'auto' }}
          />
        </div>

        {/* Covering space visualization */}
        <div className="flex-1 flex justify-center p-4 bg-gradient-to-b from-pink-50/30 to-rose-50/30 dark:from-pink-950/20 dark:to-rose-950/20">
          <canvas
            ref={coverCanvasRef}
            width={300}
            height={300}
            className="rounded-lg"
            style={{ maxWidth: '100%', height: 'auto' }}
          />
        </div>
      </div>

      {/* Info panel */}
      <div className="p-4 border-t border-rose-100 dark:border-rose-800/30 bg-rose-50/50 dark:bg-rose-950/20">
        <div className="flex flex-wrap gap-4 text-sm">
          <div>
            <span className="text-muted-foreground">Selected subgroup: </span>
            <span className="font-medium text-foreground">{selectedNode.label} &le; ℤ</span>
          </div>
          <div>
            <span className="text-muted-foreground">Covering space: </span>
            <span className="font-medium text-foreground">{selectedNode.coverLabel}</span>
          </div>
          <div>
            <span className="text-muted-foreground">Degree (index): </span>
            <span className="font-medium text-foreground">[ℤ : {selectedNode.label}] = {selectedNode.degree}</span>
          </div>
        </div>
      </div>
    </div>
  );
}
