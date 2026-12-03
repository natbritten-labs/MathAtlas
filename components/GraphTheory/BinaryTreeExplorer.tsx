'use client';

import React, { useState, useRef, useEffect, useCallback } from 'react';
import { RotateCcw, Plus, Trash2 } from 'lucide-react';
import { ActionButton } from '@/components/shared/DemoControls';

interface BinaryNode {
  id: string;
  value: number;
  left: string | null;
  right: string | null;
}

/**
 * Demo 4: Binary Tree Explorer
 * Build and analyze binary trees
 */
export function BinaryTreeExplorer() {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  const [nodes, setNodes] = useState<BinaryNode[]>([
    { id: 'root', value: 50, left: 'l1', right: 'r1' },
    { id: 'l1', value: 30, left: 'l2', right: 'l3' },
    { id: 'r1', value: 70, left: 'r2', right: null },
    { id: 'l2', value: 20, left: null, right: null },
    { id: 'l3', value: 40, left: null, right: null },
    { id: 'r2', value: 60, left: null, right: null },
  ]);

  const [selectedNode, setSelectedNode] = useState<string | null>(null);
  const [nextValue, setNextValue] = useState(80);

  const canvasWidth = 400;
  const canvasHeight = 280;
  const nodeRadius = 20;

  // Calculate node positions based on tree structure
  const calculatePositions = useCallback((): Map<string, { x: number; y: number }> => {
    const positions = new Map<string, { x: number; y: number }>();

    const calculateSubtree = (
      nodeId: string | null,
      depth: number,
      minX: number,
      maxX: number
    ) => {
      if (!nodeId) return;

      const node = nodes.find((n) => n.id === nodeId);
      if (!node) return;

      const x = (minX + maxX) / 2;
      const y = 40 + depth * 60;
      positions.set(nodeId, { x, y });

      const midX = (minX + maxX) / 2;
      calculateSubtree(node.left, depth + 1, minX, midX);
      calculateSubtree(node.right, depth + 1, midX, maxX);
    };

    calculateSubtree('root', 0, 20, canvasWidth - 20);
    return positions;
  }, [nodes]);

  // Get tree height
  const getHeight = useCallback((): number => {
    const getNodeHeight = (nodeId: string | null): number => {
      if (!nodeId) return -1;
      const node = nodes.find((n) => n.id === nodeId);
      if (!node) return -1;
      return 1 + Math.max(getNodeHeight(node.left), getNodeHeight(node.right));
    };
    return getNodeHeight('root');
  }, [nodes]);

  // Count leaves
  const countLeaves = useCallback((): number => {
    return nodes.filter((n) => n.left === null && n.right === null).length;
  }, [nodes]);

  // Check if full binary tree (every node has 0 or 2 children)
  const isFullBinaryTree = useCallback((): boolean => {
    return nodes.every(
      (n) => (n.left === null && n.right === null) || (n.left !== null && n.right !== null)
    );
  }, [nodes]);

  // Add child to selected node
  const addChild = (side: 'left' | 'right') => {
    if (!selectedNode) return;

    const parent = nodes.find((n) => n.id === selectedNode);
    if (!parent) return;

    if (side === 'left' && parent.left !== null) return;
    if (side === 'right' && parent.right !== null) return;

    const newId = `node_${Date.now()}`;
    const newNode: BinaryNode = {
      id: newId,
      value: nextValue,
      left: null,
      right: null,
    };

    setNodes([
      ...nodes.map((n) =>
        n.id === selectedNode ? { ...n, [side]: newId } : n
      ),
      newNode,
    ]);
    setNextValue(nextValue + 10);
  };

  // Remove selected node and its subtree
  const removeNode = () => {
    if (!selectedNode || selectedNode === 'root') return;

    // Find all nodes in subtree
    const toRemove = new Set<string>();
    const collectSubtree = (nodeId: string | null) => {
      if (!nodeId) return;
      toRemove.add(nodeId);
      const node = nodes.find((n) => n.id === nodeId);
      if (node) {
        collectSubtree(node.left);
        collectSubtree(node.right);
      }
    };
    collectSubtree(selectedNode);

    // Remove from parent
    const newNodes = nodes
      .filter((n) => !toRemove.has(n.id))
      .map((n) => ({
        ...n,
        left: n.left && toRemove.has(n.left) ? null : n.left,
        right: n.right && toRemove.has(n.right) ? null : n.right,
      }));

    setNodes(newNodes);
    setSelectedNode(null);
  };

  // Reset
  const handleReset = () => {
    setNodes([
      { id: 'root', value: 50, left: 'l1', right: 'r1' },
      { id: 'l1', value: 30, left: 'l2', right: 'l3' },
      { id: 'r1', value: 70, left: 'r2', right: null },
      { id: 'l2', value: 20, left: null, right: null },
      { id: 'l3', value: 40, left: null, right: null },
      { id: 'r2', value: 60, left: null, right: null },
    ]);
    setSelectedNode(null);
    setNextValue(80);
  };

  // Find node at position
  const findNodeAt = useCallback(
    (x: number, y: number, positions: Map<string, { x: number; y: number }>): string | null => {
      for (const [id, pos] of positions) {
        const dx = pos.x - x;
        const dy = pos.y - y;
        if (Math.sqrt(dx * dx + dy * dy) <= nodeRadius) {
          return id;
        }
      }
      return null;
    },
    []
  );

  // Draw tree
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.clearRect(0, 0, canvasWidth, canvasHeight);

    const positions = calculatePositions();

    // Draw edges
    nodes.forEach((node) => {
      const nodePos = positions.get(node.id);
      if (!nodePos) return;

      [node.left, node.right].forEach((childId) => {
        if (!childId) return;
        const childPos = positions.get(childId);
        if (!childPos) return;

        ctx.beginPath();
        ctx.moveTo(nodePos.x, nodePos.y);
        ctx.lineTo(childPos.x, childPos.y);
        ctx.strokeStyle = '#0D9488';
        ctx.lineWidth = 3;
        ctx.stroke();
      });
    });

    // Draw nodes
    nodes.forEach((node) => {
      const pos = positions.get(node.id);
      if (!pos) return;

      const isSelected = node.id === selectedNode;
      const isLeaf = node.left === null && node.right === null;

      ctx.beginPath();
      ctx.arc(pos.x, pos.y, nodeRadius, 0, Math.PI * 2);

      if (isSelected) {
        ctx.fillStyle = '#06B6D4';
      } else if (isLeaf) {
        ctx.fillStyle = '#10B981';
      } else {
        ctx.fillStyle = '#14B8A6';
      }
      ctx.fill();

      ctx.strokeStyle = isSelected ? '#0891B2' : '#0D9488';
      ctx.lineWidth = 3;
      ctx.stroke();

      // Value
      ctx.fillStyle = '#FFFFFF';
      ctx.font = 'bold 12px system-ui';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(String(node.value), pos.x, pos.y);
    });

    // Draw L/R labels for selected node children slots
    if (selectedNode) {
      const selectedNodeData = nodes.find((n) => n.id === selectedNode);
      const pos = positions.get(selectedNode);
      if (selectedNodeData && pos) {
        ctx.font = '10px system-ui';
        ctx.fillStyle = '#94A3B8';

        if (selectedNodeData.left === null) {
          ctx.fillText('L?', pos.x - 30, pos.y + 40);
        }
        if (selectedNodeData.right === null) {
          ctx.fillText('R?', pos.x + 30, pos.y + 40);
        }
      }
    }
  }, [nodes, selectedNode, calculatePositions]);

  // Handle canvas click
  const handleCanvasClick = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const rect = canvas.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;

    const positions = calculatePositions();
    const clickedNode = findNodeAt(x, y, positions);

    setSelectedNode(clickedNode);
  };

  const height = getHeight();
  const leaves = countLeaves();
  const isFull = isFullBinaryTree();
  const selectedNodeData = nodes.find((n) => n.id === selectedNode);

  return (
    <div>
      <div className="grid md:grid-cols-2 gap-6 mb-6">
        {/* Canvas */}
        <div>
          <div className="bg-gradient-to-br from-teal-50 to-cyan-50 dark:from-teal-950 dark:to-cyan-950 rounded-lg p-3 border-2 border-primary/30">
            <canvas
              ref={canvasRef}
              width={canvasWidth}
              height={canvasHeight}
              onClick={handleCanvasClick}
              className="cursor-pointer bg-card rounded w-full"
              aria-label="Binary tree explorer"
            />
          </div>
          <p className="text-xs text-center text-muted-foreground mt-2">
            Click a node to select it
          </p>
        </div>

        {/* Info Panel */}
        <div className="space-y-4">
          {/* Properties */}
          <div className="grid grid-cols-2 gap-3">
            <div className="p-3 bg-primary/10 rounded-lg text-center">
              <div className="text-2xl font-bold text-module">{nodes.length}</div>
              <div className="text-xs text-module">Nodes</div>
            </div>
            <div className="p-3 bg-cyan-50 dark:bg-cyan-900/30 rounded-lg text-center">
              <div className="text-2xl font-bold text-cyan-600 dark:text-cyan-400">{height}</div>
              <div className="text-xs text-cyan-700 dark:text-cyan-300">Height</div>
            </div>
            <div className="p-3 bg-emerald-50 dark:bg-emerald-900/30 rounded-lg text-center">
              <div className="text-2xl font-bold text-emerald-600 dark:text-emerald-400">{leaves}</div>
              <div className="text-xs text-emerald-700 dark:text-emerald-300">Leaves</div>
            </div>
            <div className={`p-3 rounded-lg text-center ${isFull ? 'bg-green-50 dark:bg-green-900/30' : 'bg-gray-50 dark:bg-gray-700'}`}>
              <div className={`text-lg font-bold ${isFull ? 'text-green-600 dark:text-green-400' : 'text-muted-foreground'}`}>
                {isFull ? 'Yes' : 'No'}
              </div>
              <div className="text-xs text-muted-foreground">Full Binary?</div>
            </div>
          </div>

          {/* Selected Node Actions */}
          {selectedNode && selectedNodeData && (
            <div className="p-4 bg-cyan-50 dark:bg-cyan-900/30 rounded-lg border border-cyan-200 dark:border-cyan-800">
              <h4 className="font-semibold text-cyan-900 dark:text-cyan-200 mb-3">
                Selected: {selectedNodeData.value}
              </h4>
              <div className="flex flex-wrap gap-2">
                {selectedNodeData.left === null && (
                  <ActionButton
                    primary
                    tone="cyan"
                    size="default"
                    onClick={() => addChild('left')}
                    className="gap-1"
                  >
                    <Plus className="w-4 h-4" />
                    Add Left
                  </ActionButton>
                )}
                {selectedNodeData.right === null && (
                  <ActionButton
                    primary
                    tone="cyan"
                    size="default"
                    onClick={() => addChild('right')}
                    className="gap-1"
                  >
                    <Plus className="w-4 h-4" />
                    Add Right
                  </ActionButton>
                )}
                {selectedNode !== 'root' && (
                  <ActionButton
                    primary
                    tone="rose"
                    size="default"
                    onClick={removeNode}
                    className="gap-1"
                  >
                    <Trash2 className="w-4 h-4" />
                    Remove
                  </ActionButton>
                )}
              </div>
            </div>
          )}

          {!selectedNode && (
            <div className="p-4 bg-gray-50 dark:bg-gray-700 rounded-lg text-center text-muted-foreground">
              Click a node to select it and modify the tree
            </div>
          )}
        </div>
      </div>

      {/* Reset */}
      <div className="flex justify-center mb-6">
        <button
          onClick={handleReset}
          className="flex items-center gap-2 px-6 py-3 bg-teal-600 hover:bg-primary/90 dark:bg-teal-500 dark:hover:bg-teal-600 text-white font-semibold rounded-lg transition-colors"
        >
          <RotateCcw className="w-5 h-5" />
          Reset Tree
        </button>
      </div>

    </div>
  );
}
