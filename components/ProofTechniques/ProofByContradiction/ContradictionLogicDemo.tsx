'use client';

import React, { useState, useRef, useEffect, useCallback } from 'react';
import { Play, Pause, RotateCcw, ChevronRight } from 'lucide-react';
import { ActionButton } from '@/components/shared/DemoControls';

interface ProofExample {
  id: string;
  title: string;
  statement: string;
  negation: string;
  steps: string[];
  contradiction: string;
  conclusion: string;
}

const PROOF_EXAMPLES: ProofExample[] = [
  {
    id: 'no-largest-integer',
    title: 'No Largest Integer',
    statement: 'There is no largest integer',
    negation: 'Assume there IS a largest integer N',
    steps: ['Consider N + 1', 'N + 1 is also an integer', 'N + 1 > N'],
    contradiction: 'N is NOT the largest integer!',
    conclusion: 'There is no largest integer',
  },
  {
    id: 'n-squared-even',
    title: 'n² even implies n even',
    statement: 'If n² is even, then n is even',
    negation: 'Assume n² is even but n is odd',
    steps: ['If n is odd, then n = 2k + 1 for some integer k', 'n² = (2k + 1)² = 4k² + 4k + 1', 'n² = 2(2k² + 2k) + 1, which is odd'],
    contradiction: 'n² is both even and odd!',
    conclusion: 'If n² is even, then n must be even',
  },
  {
    id: 'sqrt2-simple',
    title: '√2 is Irrational (simplified)',
    statement: '√2 is irrational',
    negation: 'Assume √2 = a/b in lowest terms',
    steps: ['2 = a²/b², so a² = 2b²', 'a² is even, so a is even (a = 2k)', '4k² = 2b², so b² = 2k²', 'b² is even, so b is even'],
    contradiction: 'Both a and b are even, but a/b was in lowest terms!',
    conclusion: '√2 cannot be written as a fraction',
  },
];

interface FlowNode {
  id: string;
  label: string;
  type: 'statement' | 'assumption' | 'step' | 'contradiction' | 'conclusion';
  x: number;
  y: number;
  width: number;
  active: boolean;
  completed: boolean;
}

export function ContradictionLogicDemo() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [selectedExample, setSelectedExample] = useState<ProofExample>(PROOF_EXAMPLES[0]);
  const [currentStep, setCurrentStep] = useState(0);
  const [isAnimating, setIsAnimating] = useState(false);
  const [animationSpeed, setAnimationSpeed] = useState(1500);
  const animationRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [nodes, setNodes] = useState<FlowNode[]>([]);

  // Build nodes from the example
  const buildNodes = useCallback((example: ProofExample): FlowNode[] => {
    const nodeList: FlowNode[] = [];
    const canvasWidth = 700;
    const nodeHeight = 40;
    const nodeSpacing = 15;
    let yPos = 30;

    // Statement P
    nodeList.push({
      id: 'statement',
      label: `Prove: ${example.statement}`,
      type: 'statement',
      x: canvasWidth / 2,
      y: yPos,
      width: 280,
      active: false,
      completed: false,
    });
    yPos += nodeHeight + nodeSpacing;

    // Assumption ¬P
    nodeList.push({
      id: 'assumption',
      label: example.negation,
      type: 'assumption',
      x: canvasWidth / 2,
      y: yPos,
      width: 320,
      active: false,
      completed: false,
    });
    yPos += nodeHeight + nodeSpacing;

    // Derivation steps
    example.steps.forEach((step, index) => {
      nodeList.push({
        id: `step-${index}`,
        label: step,
        type: 'step',
        x: canvasWidth / 2,
        y: yPos,
        width: 340,
        active: false,
        completed: false,
      });
      yPos += nodeHeight + nodeSpacing;
    });

    // Contradiction
    nodeList.push({
      id: 'contradiction',
      label: example.contradiction,
      type: 'contradiction',
      x: canvasWidth / 2,
      y: yPos,
      width: 360,
      active: false,
      completed: false,
    });
    yPos += nodeHeight + nodeSpacing;

    // Conclusion
    nodeList.push({
      id: 'conclusion',
      label: `∴ ${example.conclusion}`,
      type: 'conclusion',
      x: canvasWidth / 2,
      y: yPos,
      width: 300,
      active: false,
      completed: false,
    });

    return nodeList;
  }, []);

  useEffect(() => {
    setNodes(buildNodes(selectedExample));
    setCurrentStep(0);
    setIsAnimating(false);
    if (animationRef.current) {
      clearTimeout(animationRef.current);
    }
  }, [selectedExample, buildNodes]);

  // Update node states based on current step
  useEffect(() => {
    setNodes((prev) =>
      prev.map((node, index) => ({
        ...node,
        active: index === currentStep,
        completed: index < currentStep,
      }))
    );
  }, [currentStep]);

  // Animation loop
  useEffect(() => {
    if (isAnimating && currentStep < nodes.length) {
      animationRef.current = setTimeout(() => {
        setCurrentStep((prev) => prev + 1);
        if (currentStep >= nodes.length - 1) {
          setIsAnimating(false);
        }
      }, animationSpeed);
    }
    return () => {
      if (animationRef.current) {
        clearTimeout(animationRef.current);
      }
    };
  }, [isAnimating, currentStep, nodes.length, animationSpeed]);

  // Draw the flowchart
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.clearRect(0, 0, canvas.width, canvas.height);

    // Draw connections between nodes
    for (let i = 0; i < nodes.length - 1; i++) {
      const from = nodes[i];
      const to = nodes[i + 1];

      ctx.beginPath();
      ctx.moveTo(from.x, from.y + 20);
      ctx.lineTo(to.x, to.y - 20);

      if (from.completed || from.active) {
        ctx.strokeStyle = '#f43f5e'; // rose-500
        ctx.lineWidth = 2;
      } else {
        ctx.strokeStyle = '#d1d5db';
        ctx.lineWidth = 1;
      }
      ctx.stroke();

      // Arrow head
      if (from.completed || from.active) {
        const angle = Math.atan2(to.y - 20 - (from.y + 20), to.x - from.x);
        ctx.beginPath();
        ctx.moveTo(to.x, to.y - 20);
        ctx.lineTo(to.x - 8 * Math.cos(angle - Math.PI / 6), to.y - 20 - 8 * Math.sin(angle - Math.PI / 6));
        ctx.moveTo(to.x, to.y - 20);
        ctx.lineTo(to.x - 8 * Math.cos(angle + Math.PI / 6), to.y - 20 - 8 * Math.sin(angle + Math.PI / 6));
        ctx.strokeStyle = '#f43f5e';
        ctx.lineWidth = 2;
        ctx.stroke();
      }
    }

    // Draw nodes
    nodes.forEach((node) => {
      const nodeHeight = 40;
      const radius = 8;

      // Determine colors based on state and type
      let bgColor = '#f3f4f6';
      let borderColor = '#9ca3af';
      let textColor = '#374151';

      if (node.type === 'contradiction') {
        if (node.active || node.completed) {
          bgColor = '#fecaca';
          borderColor = '#ef4444';
          textColor = '#b91c1c';
        }
      } else if (node.type === 'conclusion') {
        if (node.active || node.completed) {
          bgColor = '#bbf7d0';
          borderColor = '#22c55e';
          textColor = '#15803d';
        }
      } else if (node.type === 'assumption') {
        if (node.active || node.completed) {
          bgColor = '#fef3c7';
          borderColor = '#f59e0b';
          textColor = '#b45309';
        }
      } else if (node.type === 'statement') {
        if (node.active || node.completed) {
          bgColor = '#dbeafe';
          borderColor = '#3b82f6';
          textColor = '#1d4ed8';
        }
      } else {
        if (node.active) {
          bgColor = '#ffe4e6';
          borderColor = '#f43f5e';
          textColor = '#be123c';
        } else if (node.completed) {
          bgColor = '#fce7f3';
          borderColor = '#ec4899';
          textColor = '#be185d';
        }
      }

      // Draw rounded rectangle
      ctx.beginPath();
      ctx.moveTo(node.x - node.width / 2 + radius, node.y - nodeHeight / 2);
      ctx.lineTo(node.x + node.width / 2 - radius, node.y - nodeHeight / 2);
      ctx.quadraticCurveTo(node.x + node.width / 2, node.y - nodeHeight / 2, node.x + node.width / 2, node.y - nodeHeight / 2 + radius);
      ctx.lineTo(node.x + node.width / 2, node.y + nodeHeight / 2 - radius);
      ctx.quadraticCurveTo(node.x + node.width / 2, node.y + nodeHeight / 2, node.x + node.width / 2 - radius, node.y + nodeHeight / 2);
      ctx.lineTo(node.x - node.width / 2 + radius, node.y + nodeHeight / 2);
      ctx.quadraticCurveTo(node.x - node.width / 2, node.y + nodeHeight / 2, node.x - node.width / 2, node.y + nodeHeight / 2 - radius);
      ctx.lineTo(node.x - node.width / 2, node.y - nodeHeight / 2 + radius);
      ctx.quadraticCurveTo(node.x - node.width / 2, node.y - nodeHeight / 2, node.x - node.width / 2 + radius, node.y - nodeHeight / 2);
      ctx.closePath();

      ctx.fillStyle = bgColor;
      ctx.fill();
      ctx.strokeStyle = borderColor;
      ctx.lineWidth = 2;
      ctx.stroke();

      // Draw text
      ctx.fillStyle = textColor;
      ctx.font = '13px system-ui';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';

      // Truncate text if needed
      let displayText = node.label;
      const maxWidth = node.width - 20;
      while (ctx.measureText(displayText).width > maxWidth && displayText.length > 3) {
        displayText = displayText.slice(0, -4) + '...';
      }
      ctx.fillText(displayText, node.x, node.y);

      // Add type indicator
      if (node.active || node.completed) {
        let indicator = '';
        if (node.type === 'statement') indicator = 'P';
        else if (node.type === 'assumption') indicator = '¬P';
        else if (node.type === 'contradiction') indicator = '⊥';
        else if (node.type === 'conclusion') indicator = '✓';

        if (indicator) {
          ctx.font = 'bold 11px system-ui';
          ctx.fillStyle = borderColor;
          ctx.fillText(indicator, node.x - node.width / 2 + 15, node.y);
        }
      }
    });
  }, [nodes]);

  const handleReset = () => {
    setCurrentStep(0);
    setIsAnimating(false);
    if (animationRef.current) {
      clearTimeout(animationRef.current);
    }
  };

  const handleStep = () => {
    if (currentStep < nodes.length) {
      setCurrentStep((prev) => prev + 1);
    }
  };

  const handlePlayPause = () => {
    if (currentStep >= nodes.length) {
      setCurrentStep(0);
    }
    setIsAnimating(!isAnimating);
  };

  const isComplete = currentStep >= nodes.length;

  return (
    <div className="bg-card rounded-xl p-6 shadow-lg border border-border">
      <h3 className="text-xl font-bold text-foreground mb-2">
        The Logic Flow of Contradiction
      </h3>
      <p className="text-muted-foreground mb-4">
        Watch how proof by contradiction flows: we assume the opposite, derive consequences, and
        reach an impossibility.
      </p>

      {/* Example selector */}
      <div className="flex flex-wrap items-center gap-4 mb-4">
        <div className="flex items-center gap-2">
          <label className="text-sm font-medium text-foreground/80">Example:</label>
          <select
            value={selectedExample.id}
            onChange={(e) => {
              const example = PROOF_EXAMPLES.find((ex) => ex.id === e.target.value);
              if (example) setSelectedExample(example);
            }}
            className="text-sm px-3 py-1.5 rounded border border-border bg-white dark:bg-gray-700 text-foreground"
          >
            {PROOF_EXAMPLES.map((ex) => (
              <option key={ex.id} value={ex.id}>
                {ex.title}
              </option>
            ))}
          </select>
        </div>

        <div className="flex items-center gap-2">
          <label className="text-sm font-medium text-foreground/80">Speed:</label>
          <select
            value={animationSpeed}
            onChange={(e) => setAnimationSpeed(Number(e.target.value))}
            className="text-sm px-2 py-1 rounded border border-border bg-white dark:bg-gray-700 text-foreground"
          >
            <option value={2500}>Slow</option>
            <option value={1500}>Medium</option>
            <option value={800}>Fast</option>
          </select>
        </div>
      </div>

      {/* Controls */}
      <div className="flex gap-2 mb-4">
        <ActionButton
          primary
          tone="rose"
          size="default"
          onClick={handlePlayPause}
          className="gap-2"
        >
          {isAnimating ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
          <span>{isAnimating ? 'Pause' : isComplete ? 'Replay' : 'Auto-Play'}</span>
        </ActionButton>

        <ActionButton
          onClick={handleStep}
          size="default"
          disabled={isComplete || isAnimating}
          className="gap-2"
        >
          <ChevronRight className="w-4 h-4" />
          <span>Step</span>
        </ActionButton>

        <ActionButton onClick={handleReset} size="default" className="gap-2">
          <RotateCcw className="w-4 h-4" />
          <span>Reset</span>
        </ActionButton>
      </div>

      {/* Progress */}
      <div className="mb-4">
        <div className="flex items-center justify-between text-sm text-muted-foreground mb-1">
          <span>Progress</span>
          <span>
            {Math.min(currentStep, nodes.length)} / {nodes.length}
          </span>
        </div>
        <div className="h-2 bg-muted rounded-full overflow-hidden">
          <div
            className="h-full bg-rose-500 transition-all duration-300"
            style={{ width: `${(Math.min(currentStep, nodes.length) / nodes.length) * 100}%` }}
          />
        </div>
      </div>

      {/* Canvas */}
      <div className="bg-muted/50 rounded-lg p-2 border border-border overflow-x-auto">
        <canvas ref={canvasRef} width={700} height={380} className="mx-auto" />
      </div>

      {/* Legend */}
      <div className="mt-4 flex flex-wrap gap-4 text-sm">
        <div className="flex items-center gap-2">
          <div className="w-4 h-4 rounded bg-blue-100 border-2 border-blue-500"></div>
          <span className="text-muted-foreground">Statement P</span>
        </div>
        <div className="flex items-center gap-2">
          <div className="w-4 h-4 rounded bg-yellow-100 border-2 border-yellow-500"></div>
          <span className="text-muted-foreground">Assume &not;P</span>
        </div>
        <div className="flex items-center gap-2">
          <div className="w-4 h-4 rounded bg-pink-100 border-2 border-pink-500"></div>
          <span className="text-muted-foreground">Derivation</span>
        </div>
        <div className="flex items-center gap-2">
          <div className="w-4 h-4 rounded bg-red-100 border-2 border-red-500"></div>
          <span className="text-muted-foreground">Contradiction</span>
        </div>
        <div className="flex items-center gap-2">
          <div className="w-4 h-4 rounded bg-green-100 border-2 border-green-500"></div>
          <span className="text-muted-foreground">Conclusion</span>
        </div>
      </div>

      {/* Insight */}
      {isComplete && (
        <div className="mt-4 p-4 bg-rose-50 dark:bg-rose-950 rounded-lg border border-rose-200 dark:border-rose-800">
          <h4 className="font-semibold text-rose-800 dark:text-rose-200 mb-1">Key Insight</h4>
          <p className="text-sm text-rose-700 dark:text-rose-300">
            The contradiction proves our assumption (&not;P) was false. Since &not;P is false, P must
            be true! This indirect approach often works when direct proof is difficult.
          </p>
        </div>
      )}
    </div>
  );
}
