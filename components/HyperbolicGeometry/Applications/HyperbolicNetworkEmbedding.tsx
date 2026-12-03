'use client';

import React, { useRef, useEffect, useState, useCallback } from 'react';
import {
  drawDiskBoundary,
  diskToCanvas,
} from '@/lib/hyperbolic-geometry/visualization';
import { poincareDiskGeodesic, samplePoincareDiskGeodesic } from '@/lib/hyperbolic-geometry/geodesics';
import type { PoincareDiskPoint } from '@/lib/hyperbolic-geometry/types';

const PANEL_WIDTH = 350;
const PANEL_HEIGHT = 450;
const H_CX = PANEL_WIDTH / 2;
const H_CY = PANEL_HEIGHT / 2;
const DISK_RADIUS = 160;

const TREE_DEPTH = 4;

interface TreeNode {
  id: number;
  depth: number;
  children: TreeNode[];
}

/** Build a binary tree of given depth. */
function buildBinaryTree(depth: number, id = { current: 0 }): TreeNode {
  const node: TreeNode = { id: id.current++, depth: 0, children: [] };

  function addChildren(parent: TreeNode, d: number) {
    if (d >= depth) return;
    for (let i = 0; i < 2; i++) {
      const child: TreeNode = { id: id.current++, depth: d + 1, children: [] };
      parent.children.push(child);
      addChildren(child, d + 1);
    }
  }
  addChildren(node, 0);
  return node;
}

interface NodePos {
  id: number;
  depth: number;
  hPos: PoincareDiskPoint;  // Poincare disk position
  ePos: { x: number; y: number }; // Euclidean position
  parentId: number | null;
}

/**
 * Layout the binary tree in both hyperbolic and Euclidean coordinates.
 */
function layoutTree(root: TreeNode): NodePos[] {
  const positions: NodePos[] = [];
  let leafCounter = 0;
  const totalLeaves = Math.pow(2, TREE_DEPTH);

  function visit(
    node: TreeNode,
    parentId: number | null,
    angleStart: number,
    angleEnd: number
  ) {
    const angleMid = (angleStart + angleEnd) / 2;

    // Hyperbolic: place using radial layout with exponential approach to boundary
    const hRadius = node.depth === 0 ? 0 : Math.tanh(node.depth * 0.45);
    const hPos: PoincareDiskPoint = {
      x: hRadius * Math.cos(angleMid),
      y: hRadius * Math.sin(angleMid),
    };

    // Euclidean: standard tree layout
    // y is depth-based, x is distributed evenly
    let eX: number;
    if (node.children.length === 0) {
      eX = (leafCounter / (totalLeaves - 1)) * (PANEL_WIDTH - 40) + 20;
      leafCounter++;
    } else {
      eX = 0; // Will be computed as average of children
    }
    const eY = 30 + (node.depth / TREE_DEPTH) * (PANEL_HEIGHT - 60);

    positions.push({
      id: node.id,
      depth: node.depth,
      hPos,
      ePos: { x: eX, y: eY },
      parentId,
    });

    // Recurse into children, splitting the angle range
    const childCount = node.children.length;
    if (childCount > 0) {
      const angleStep = (angleEnd - angleStart) / childCount;
      node.children.forEach((child, i) => {
        visit(child, node.id, angleStart + i * angleStep, angleStart + (i + 1) * angleStep);
      });

      // Fix Euclidean x-position as average of children
      const nodeEntry = positions.find((p) => p.id === node.id);
      if (nodeEntry) {
        const childPositions = positions.filter((p) => p.parentId === node.id);
        if (childPositions.length > 0) {
          nodeEntry.ePos.x =
            childPositions.reduce((s, c) => s + c.ePos.x, 0) /
            childPositions.length;
        }
      }
    }
  }

  visit(root, null, 0, 2 * Math.PI);
  return positions;
}

// Depth colors
const NODE_COLORS = ['#818cf8', '#a78bfa', '#c084fc', '#f472b6', '#fb923c'];

export function HyperbolicNetworkEmbedding() {
  const hCanvasRef = useRef<HTMLCanvasElement>(null);
  const eCanvasRef = useRef<HTMLCanvasElement>(null);
  const [isDark, setIsDark] = useState(false);

  useEffect(() => {
    const mql = window.matchMedia('(prefers-color-scheme: dark)');
    setIsDark(mql.matches || document.documentElement.classList.contains('dark'));
    const handler = () => {
      setIsDark(mql.matches || document.documentElement.classList.contains('dark'));
    };
    mql.addEventListener('change', handler);
    const observer = new MutationObserver(() => {
      setIsDark(document.documentElement.classList.contains('dark'));
    });
    observer.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ['class'],
    });
    return () => {
      mql.removeEventListener('change', handler);
      observer.disconnect();
    };
  }, []);

  const draw = useCallback(() => {
    const tree = buildBinaryTree(TREE_DEPTH);
    const nodes = layoutTree(tree);
    const nodeMap = new Map(nodes.map((n) => [n.id, n]));

    // ====== Hyperbolic panel ======
    const hCanvas = hCanvasRef.current;
    if (hCanvas) {
      const ctx = hCanvas.getContext('2d');
      if (ctx) {
        ctx.fillStyle = isDark ? '#111827' : '#fafafa';
        ctx.fillRect(0, 0, PANEL_WIDTH, PANEL_HEIGHT);

        ctx.save();
        ctx.beginPath();
        ctx.arc(H_CX, H_CY, DISK_RADIUS, 0, 2 * Math.PI);
        ctx.fillStyle = isDark ? '#1e1b4b' : '#eef2ff';
        ctx.fill();
        ctx.restore();

        // Clip to disk
        ctx.save();
        ctx.beginPath();
        ctx.arc(H_CX, H_CY, DISK_RADIUS, 0, 2 * Math.PI);
        ctx.clip();

        // Draw edges as geodesic arcs
        nodes.forEach((node) => {
          if (node.parentId === null) return;
          const parent = nodeMap.get(node.parentId);
          if (!parent) return;

          const geo = poincareDiskGeodesic(parent.hPos, node.hPos);
          const points = samplePoincareDiskGeodesic(geo, 20);

          ctx.beginPath();
          points.forEach((pt, i) => {
            const cp = diskToCanvas(pt, H_CX, H_CY, DISK_RADIUS);
            if (i === 0) ctx.moveTo(cp.x, cp.y);
            else ctx.lineTo(cp.x, cp.y);
          });
          ctx.strokeStyle = isDark ? 'rgba(99,102,241,0.4)' : 'rgba(99,102,241,0.35)';
          ctx.lineWidth = 1.5;
          ctx.stroke();
        });

        // Draw nodes
        nodes.forEach((node) => {
          const cp = diskToCanvas(node.hPos, H_CX, H_CY, DISK_RADIUS);
          const color = NODE_COLORS[Math.min(node.depth, NODE_COLORS.length - 1)];
          const radius = Math.max(2, 5 - node.depth * 0.6);

          ctx.beginPath();
          ctx.arc(cp.x, cp.y, radius, 0, 2 * Math.PI);
          ctx.fillStyle = color;
          ctx.fill();
        });

        ctx.restore();
        drawDiskBoundary(ctx, H_CX, H_CY, DISK_RADIUS, isDark ? '#6366f1' : '#4f46e5');

        // Label
        ctx.fillStyle = isDark ? '#d1d5db' : '#374151';
        ctx.font = '12px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('Hyperbolic embedding (Poincare disk)', PANEL_WIDTH / 2, PANEL_HEIGHT - 8);
      }
    }

    // ====== Euclidean panel ======
    const eCanvas = eCanvasRef.current;
    if (eCanvas) {
      const ctx = eCanvas.getContext('2d');
      if (ctx) {
        ctx.fillStyle = isDark ? '#111827' : '#fafafa';
        ctx.fillRect(0, 0, PANEL_WIDTH, PANEL_HEIGHT);

        // Draw edges
        nodes.forEach((node) => {
          if (node.parentId === null) return;
          const parent = nodeMap.get(node.parentId);
          if (!parent) return;

          ctx.beginPath();
          ctx.moveTo(parent.ePos.x, parent.ePos.y);
          ctx.lineTo(node.ePos.x, node.ePos.y);
          ctx.strokeStyle = isDark ? 'rgba(99,102,241,0.4)' : 'rgba(99,102,241,0.35)';
          ctx.lineWidth = 1;
          ctx.stroke();
        });

        // Draw nodes
        nodes.forEach((node) => {
          const color = NODE_COLORS[Math.min(node.depth, NODE_COLORS.length - 1)];
          const radius = Math.max(1.5, 4 - node.depth * 0.5);

          ctx.beginPath();
          ctx.arc(node.ePos.x, node.ePos.y, radius, 0, 2 * Math.PI);
          ctx.fillStyle = color;
          ctx.fill();
        });

        // Label
        ctx.fillStyle = isDark ? '#d1d5db' : '#374151';
        ctx.font = '12px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('Euclidean layout (crowded leaves)', PANEL_WIDTH / 2, PANEL_HEIGHT - 8);
      }
    }
  }, [isDark]);

  useEffect(() => {
    draw();
  }, [draw]);

  return (
    <div className="w-full space-y-4">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="relative overflow-hidden rounded-lg border border-border">
          <canvas
            ref={hCanvasRef}
            width={PANEL_WIDTH}
            height={PANEL_HEIGHT}
            className="w-full"
            style={{ imageRendering: 'auto' }}
          />
        </div>
        <div className="relative overflow-hidden rounded-lg border border-border">
          <canvas
            ref={eCanvasRef}
            width={PANEL_WIDTH}
            height={PANEL_HEIGHT}
            className="w-full"
            style={{ imageRendering: 'auto' }}
          />
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-4">
        {NODE_COLORS.slice(0, TREE_DEPTH + 1).map((color, i) => (
          <span
            key={i}
            className="flex items-center gap-1.5 text-xs text-muted-foreground"
          >
            <span
              className="inline-block w-2.5 h-2.5 rounded-full"
              style={{ backgroundColor: color }}
            />
            Depth {i}
          </span>
        ))}
      </div>
    </div>
  );
}
