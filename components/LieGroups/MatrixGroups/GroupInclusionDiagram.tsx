'use client';

import React, { useRef, useEffect, useState, useCallback } from 'react';
import { ToggleButton } from '@/components/shared/DemoControls';

interface GroupNode {
  id: string;
  label: string;
  x: number;
  y: number;
  info: string;
  color: string;
}

interface Edge {
  from: string;
  to: string;
}

/**
 * Group Inclusion Diagram — Hasse diagram of classical matrix group inclusions.
 * Toggle n=1,2,3 via buttons. Click a node for an info popup.
 * Rose/pink accent, rounded rectangle nodes, directed arrows.
 */
export function GroupInclusionDiagram() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const animRef = useRef<number>(0);
  const [nValue, setNValue] = useState(2);
  const [selectedNode, setSelectedNode] = useState<string | null>(null);
  const [hoverNode, setHoverNode] = useState<string | null>(null);

  const WIDTH = 550;
  const HEIGHT = 380;

  // Build nodes and edges based on n
  const getGraph = useCallback((n: number): { nodes: GroupNode[]; edges: Edge[] } => {
    const nodes: GroupNode[] = [];
    const edges: Edge[] = [];

    // Real side (left column)
    const soLabel = `SO(${n})`;
    const oLabel = `O(${n})`;
    const slLabel = `SL(${n},\u211D)`;
    const glrLabel = `GL(${n},\u211D)`;

    // Complex side (right column)
    const suLabel = `SU(${n})`;
    const uLabel = `U(${n})`;
    const glcLabel = `GL(${n},\u2102)`;

    // Layout positions
    // Level 0 (bottom): SO(n), SU(n)
    // Level 1 (mid-left): O(n), SL(n,R)
    // Level 1 (mid-right): U(n)
    // Level 2 (top): GL(n,R), GL(n,C)

    const colL = 140;   // Real column center
    const colR = 400;   // Complex column center
    const colM = 270;   // Middle

    nodes.push({
      id: 'SO', label: soLabel, x: colL - 50, y: 280,
      info: `Rotations in \u211D\u207F. Compact, connected. dim = ${n * (n - 1) / 2}.`,
      color: '#f43f5e',
    });
    nodes.push({
      id: 'O', label: oLabel, x: colL - 50, y: 170,
      info: `Orthogonal group. ${n > 1 ? '2' : '2'} connected components. dim = ${n * (n - 1) / 2}.`,
      color: '#fb923c',
    });
    nodes.push({
      id: 'SL', label: slLabel, x: colM, y: 280,
      info: `Matrices with det = 1. Connected. dim = ${n * n - 1}.`,
      color: '#4ade80',
    });
    nodes.push({
      id: 'GLR', label: glrLabel, x: colM, y: 80,
      info: `All invertible real ${n}\u00D7${n} matrices. 2 components. dim = ${n * n}.`,
      color: '#60a5fa',
    });
    nodes.push({
      id: 'SU', label: suLabel, x: colR + 30, y: 280,
      info: `Special unitary group. Compact, simply connected (n\u22652). dim = ${n * n - 1}.`,
      color: '#c084fc',
    });
    nodes.push({
      id: 'U', label: uLabel, x: colR + 30, y: 170,
      info: `Unitary group. Compact. dim = ${n * n}.`,
      color: '#e879f9',
    });
    nodes.push({
      id: 'GLC', label: glcLabel, x: colR + 30, y: 80,
      info: `All invertible complex ${n}\u00D7${n} matrices. Connected. dim = ${2 * n * n}.`,
      color: '#38bdf8',
    });

    // Inclusion edges
    // Real chain: SO(n) ⊂ O(n) ⊂ GL(n,R)
    edges.push({ from: 'SO', to: 'O' });
    edges.push({ from: 'O', to: 'GLR' });
    // SO(n) ⊂ SL(n,R) ⊂ GL(n,R)
    edges.push({ from: 'SO', to: 'SL' });
    edges.push({ from: 'SL', to: 'GLR' });
    // Complex chain: SU(n) ⊂ U(n) ⊂ GL(n,C)
    edges.push({ from: 'SU', to: 'U' });
    edges.push({ from: 'U', to: 'GLC' });
    // Cross: GL(n,R) ⊂ GL(n,C), O(n) ⊂ U(n), SO(n) ⊂ SU(n)
    edges.push({ from: 'GLR', to: 'GLC' });
    edges.push({ from: 'O', to: 'U' });
    edges.push({ from: 'SO', to: 'SU' });

    return { nodes, edges };
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let time = 0;
    const { nodes, edges } = getGraph(nValue);

    const nodeMap: Record<string, GroupNode> = {};
    for (const n of nodes) {
      nodeMap[n.id] = n;
    }

    const drawRoundedRect = (x: number, y: number, w: number, h: number, r: number) => {
      ctx.beginPath();
      ctx.moveTo(x + r, y);
      ctx.lineTo(x + w - r, y);
      ctx.quadraticCurveTo(x + w, y, x + w, y + r);
      ctx.lineTo(x + w, y + h - r);
      ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
      ctx.lineTo(x + r, y + h);
      ctx.quadraticCurveTo(x, y + h, x, y + h - r);
      ctx.lineTo(x, y + r);
      ctx.quadraticCurveTo(x, y, x + r, y);
      ctx.closePath();
    };

    const drawArrow = (x1: number, y1: number, x2: number, y2: number, color: string) => {
      const dx = x2 - x1;
      const dy = y2 - y1;
      const len = Math.sqrt(dx * dx + dy * dy);
      if (len < 1) return;
      const ux = dx / len;
      const uy = dy / len;

      // Shorten to account for node boxes
      const boxPad = 22;
      const sx = x1 + ux * boxPad;
      const sy = y1 + uy * boxPad;
      const ex = x2 - ux * boxPad;
      const ey = y2 - uy * boxPad;

      ctx.strokeStyle = color;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(sx, sy);
      ctx.lineTo(ex, ey);
      ctx.stroke();

      // Arrow head
      const headLen = 8;
      const headAngle = Math.PI / 7;
      const angle = Math.atan2(ey - sy, ex - sx);
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.moveTo(ex, ey);
      ctx.lineTo(
        ex - headLen * Math.cos(angle - headAngle),
        ey - headLen * Math.sin(angle - headAngle)
      );
      ctx.lineTo(
        ex - headLen * Math.cos(angle + headAngle),
        ey - headLen * Math.sin(angle + headAngle)
      );
      ctx.closePath();
      ctx.fill();
    };

    const draw = () => {
      time += 0.01;
      ctx.clearRect(0, 0, WIDTH, HEIGHT);

      // Background
      ctx.fillStyle = '#0a0a1a';
      ctx.fillRect(0, 0, WIDTH, HEIGHT);

      // Title
      ctx.fillStyle = 'rgba(244, 63, 94, 0.8)';
      ctx.font = 'bold 13px sans-serif';
      ctx.fillText(`Classical Group Inclusions (n = ${nValue})`, 15, 22);

      // Subtitle
      ctx.fillStyle = 'rgba(255, 255, 255, 0.35)';
      ctx.font = '10px sans-serif';
      ctx.fillText('Arrows denote subgroup inclusion (\u2282)', 15, 38);

      // Column labels
      ctx.fillStyle = 'rgba(255, 255, 255, 0.2)';
      ctx.font = '10px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('Real', 115, 58);
      ctx.fillText('Mixed', 270, 58);
      ctx.fillText('Complex', 430, 58);
      ctx.textAlign = 'left';

      // Draw edges first (behind nodes)
      for (const edge of edges) {
        const fromNode = nodeMap[edge.from];
        const toNode = nodeMap[edge.to];
        if (!fromNode || !toNode) continue;

        const isHighlighted =
          selectedNode === edge.from || selectedNode === edge.to ||
          hoverNode === edge.from || hoverNode === edge.to;

        const edgeColor = isHighlighted
          ? 'rgba(244, 63, 94, 0.5)'
          : 'rgba(255, 255, 255, 0.12)';

        drawArrow(fromNode.x, fromNode.y, toNode.x, toNode.y, edgeColor);

        // Animated particle along the edge (subtle)
        const t = (time * 0.3 + edges.indexOf(edge) * 0.37) % 1;
        const px = fromNode.x + (toNode.x - fromNode.x) * t;
        const py = fromNode.y + (toNode.y - fromNode.y) * t;
        ctx.fillStyle = isHighlighted
          ? `rgba(244, 63, 94, ${0.4 + 0.2 * Math.sin(time * 3)})`
          : 'rgba(255, 255, 255, 0.08)';
        ctx.beginPath();
        ctx.arc(px, py, isHighlighted ? 2.5 : 1.5, 0, 2 * Math.PI);
        ctx.fill();
      }

      // Draw nodes
      for (const node of nodes) {
        const isSelected = selectedNode === node.id;
        const isHovered = hoverNode === node.id;
        const boxW = ctx.measureText(node.label).width + 32;
        const boxH = 28;
        const bx = node.x - boxW / 2;
        const by = node.y - boxH / 2;

        // Glow for selected/hovered
        if (isSelected || isHovered) {
          const grd = ctx.createRadialGradient(node.x, node.y, 0, node.x, node.y, boxW * 0.8);
          grd.addColorStop(0, `${node.color}22`);
          grd.addColorStop(1, `${node.color}00`);
          ctx.fillStyle = grd;
          ctx.beginPath();
          ctx.arc(node.x, node.y, boxW * 0.8, 0, 2 * Math.PI);
          ctx.fill();
        }

        // Node box
        ctx.fillStyle = isSelected
          ? 'rgba(255, 255, 255, 0.1)'
          : isHovered
            ? 'rgba(255, 255, 255, 0.07)'
            : 'rgba(255, 255, 255, 0.03)';
        drawRoundedRect(bx, by, boxW, boxH, 6);
        ctx.fill();

        ctx.strokeStyle = isSelected ? node.color : isHovered ? node.color : 'rgba(255, 255, 255, 0.15)';
        ctx.lineWidth = isSelected ? 2 : 1;
        drawRoundedRect(bx, by, boxW, boxH, 6);
        ctx.stroke();

        // Label
        ctx.fillStyle = isSelected ? '#fff' : node.color;
        ctx.font = isSelected ? 'bold 13px monospace' : '12px monospace';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(node.label, node.x, node.y);
        ctx.textAlign = 'left';
        ctx.textBaseline = 'alphabetic';
      }

      // Info popup for selected node
      if (selectedNode) {
        const node = nodeMap[selectedNode];
        if (node) {
          const popupW = 240;
          const popupH = 60;
          const popupX = Math.min(node.x + 40, WIDTH - popupW - 10);
          const popupY = Math.max(node.y - 50, 50);

          // Popup background
          ctx.fillStyle = 'rgba(20, 20, 40, 0.92)';
          drawRoundedRect(popupX, popupY, popupW, popupH, 8);
          ctx.fill();
          ctx.strokeStyle = `${node.color}88`;
          ctx.lineWidth = 1;
          drawRoundedRect(popupX, popupY, popupW, popupH, 8);
          ctx.stroke();

          // Popup text (wrap)
          ctx.fillStyle = 'rgba(255, 255, 255, 0.8)';
          ctx.font = '11px sans-serif';

          const words = node.info.split(' ');
          let line = '';
          let ly = popupY + 18;
          const maxW = popupW - 20;
          for (const word of words) {
            const test = line + word + ' ';
            if (ctx.measureText(test).width > maxW && line.length > 0) {
              ctx.fillText(line.trim(), popupX + 10, ly);
              ly += 15;
              line = word + ' ';
            } else {
              line = test;
            }
          }
          if (line.trim().length > 0) {
            ctx.fillText(line.trim(), popupX + 10, ly);
          }
        }
      }

      // Animated gentle pulse on the "\u2282" labels along edges
      const subsetAlpha = 0.2 + 0.1 * Math.sin(time * 1.5);
      ctx.fillStyle = `rgba(255, 255, 255, ${subsetAlpha})`;
      ctx.font = '14px serif';
      // Place a few subset symbols along key edges
      for (const edge of edges) {
        const fromNode = nodeMap[edge.from];
        const toNode = nodeMap[edge.to];
        if (!fromNode || !toNode) continue;
        const mx = (fromNode.x + toNode.x) / 2;
        const my = (fromNode.y + toNode.y) / 2;
        ctx.textAlign = 'center';
        ctx.fillText('\u2282', mx + 8, my - 5);
        ctx.textAlign = 'left';
      }

      animRef.current = requestAnimationFrame(draw);
    };

    draw();
    return () => cancelAnimationFrame(animRef.current);
  }, [nValue, selectedNode, hoverNode, getGraph]);

  const handleClick = useCallback((e: React.MouseEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const scaleX = WIDTH / rect.width;
    const scaleY = HEIGHT / rect.height;
    const mx = (e.clientX - rect.left) * scaleX;
    const my = (e.clientY - rect.top) * scaleY;

    const { nodes } = getGraph(nValue);
    for (const node of nodes) {
      if (Math.abs(mx - node.x) < 50 && Math.abs(my - node.y) < 18) {
        setSelectedNode(selectedNode === node.id ? null : node.id);
        return;
      }
    }
    setSelectedNode(null);
  }, [nValue, selectedNode, getGraph]);

  const handleMouseMove = useCallback((e: React.MouseEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const scaleX = WIDTH / rect.width;
    const scaleY = HEIGHT / rect.height;
    const mx = (e.clientX - rect.left) * scaleX;
    const my = (e.clientY - rect.top) * scaleY;

    const { nodes } = getGraph(nValue);
    for (const node of nodes) {
      if (Math.abs(mx - node.x) < 50 && Math.abs(my - node.y) < 18) {
        setHoverNode(node.id);
        return;
      }
    }
    setHoverNode(null);
  }, [nValue, getGraph]);

  return (
    <div className="bg-gray-900 rounded-lg overflow-hidden">
      <canvas
        ref={canvasRef}
        width={WIDTH}
        height={HEIGHT}
        className="w-full cursor-pointer"
        onClick={handleClick}
        onMouseMove={handleMouseMove}
        onMouseLeave={() => setHoverNode(null)}
      />
      <div className="p-3 flex items-center gap-4 text-sm">
        <span className="text-gray-400">Dimension n:</span>
        {[1, 2, 3].map((n) => (
          <ToggleButton
            pressed={nValue === n}
            onPressedChange={() => { setNValue(n); setSelectedNode(null); }}
            size="default"
            key={n}
            className="font-mono"
          >
            n = {n}
          </ToggleButton>
        ))}
        <span className="text-gray-500 ml-auto">Click a node for details</span>
      </div>
    </div>
  );
}
