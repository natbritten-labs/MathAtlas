'use client';

import React, { useRef, useState, useEffect, useCallback } from 'react';
import { RotateCcw } from 'lucide-react';
import { ActionButton } from '@/components/shared/DemoControls';

const CANVAS_WIDTH = 700;
const CANVAS_HEIGHT = 400;

interface FriezePattern {
  group: string;
  symmetries: string[];
  drawFn: (ctx: CanvasRenderingContext2D, width: number, centerY: number) => void;
}

function drawFlag(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  size: number,
  color: string,
  flipX = false,
  flipY = false,
  rotate180 = false
) {
  ctx.save();
  ctx.translate(x, y);
  if (rotate180) ctx.rotate(Math.PI);
  if (flipX) ctx.scale(-1, 1);
  if (flipY) ctx.scale(1, -1);

  ctx.beginPath();
  ctx.moveTo(-size * 0.25, size * 0.45);
  ctx.lineTo(-size * 0.25, -size * 0.45);
  ctx.lineTo(size * 0.35, -size * 0.45);
  ctx.lineTo(size * 0.35, -size * 0.15);
  ctx.lineTo(-size * 0.02, -size * 0.15);
  ctx.lineTo(-size * 0.02, size * 0.05);
  ctx.lineTo(size * 0.2, size * 0.05);
  ctx.lineTo(size * 0.2, size * 0.25);
  ctx.lineTo(-size * 0.02, size * 0.25);
  ctx.lineTo(-size * 0.02, size * 0.45);
  ctx.closePath();
  ctx.fillStyle = color;
  ctx.globalAlpha = 0.8;
  ctx.fill();
  ctx.globalAlpha = 1;
  ctx.restore();
}

function drawArrow(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  size: number,
  color: string,
  flipX = false,
  flipY = false,
  rotate180 = false
) {
  ctx.save();
  ctx.translate(x, y);
  if (rotate180) ctx.rotate(Math.PI);
  if (flipX) ctx.scale(-1, 1);
  if (flipY) ctx.scale(1, -1);

  ctx.beginPath();
  ctx.moveTo(-size * 0.3, size * 0.1);
  ctx.lineTo(size * 0.1, size * 0.1);
  ctx.lineTo(size * 0.1, size * 0.3);
  ctx.lineTo(size * 0.4, 0);
  ctx.lineTo(size * 0.1, -size * 0.3);
  ctx.lineTo(size * 0.1, -size * 0.1);
  ctx.lineTo(-size * 0.3, -size * 0.1);
  ctx.closePath();
  ctx.fillStyle = color;
  ctx.globalAlpha = 0.8;
  ctx.fill();
  ctx.globalAlpha = 1;
  ctx.restore();
}

function drawTriangle(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  size: number,
  color: string,
  flipX = false,
  flipY = false,
  rotate180 = false
) {
  ctx.save();
  ctx.translate(x, y);
  if (rotate180) ctx.rotate(Math.PI);
  if (flipX) ctx.scale(-1, 1);
  if (flipY) ctx.scale(1, -1);

  ctx.beginPath();
  ctx.moveTo(-size * 0.3, size * 0.35);
  ctx.lineTo(0, -size * 0.35);
  ctx.lineTo(size * 0.3, size * 0.35);
  ctx.closePath();
  ctx.fillStyle = color;
  ctx.globalAlpha = 0.8;
  ctx.fill();
  ctx.globalAlpha = 1;

  // Add a small notch to make it asymmetric
  ctx.beginPath();
  ctx.arc(size * 0.1, size * 0.05, size * 0.08, 0, Math.PI * 2);
  ctx.fillStyle = '#0a0a1a';
  ctx.fill();
  ctx.restore();
}

const PATTERNS: FriezePattern[] = [
  {
    group: 'p1',
    symmetries: ['Translation'],
    drawFn: (ctx, width, cy) => {
      const spacing = 75;
      const count = Math.floor((width - 140) / spacing);
      for (let i = 0; i < count; i++) {
        drawArrow(ctx, 120 + i * spacing, cy, 28, '#00e5ff');
      }
    },
  },
  {
    group: 'p11m',
    symmetries: ['Translation', 'Horizontal reflection'],
    drawFn: (ctx, width, cy) => {
      const spacing = 75;
      const count = Math.floor((width - 140) / spacing);
      for (let i = 0; i < count; i++) {
        drawArrow(ctx, 120 + i * spacing, cy - 18, 22, '#26c6da');
        drawArrow(ctx, 120 + i * spacing, cy + 18, 22, '#26c6da', false, true);
      }
    },
  },
  {
    group: 'p11g',
    symmetries: ['Translation', 'Glide reflection'],
    drawFn: (ctx, width, cy) => {
      const spacing = 75;
      const count = Math.floor((width - 140) / spacing);
      for (let i = 0; i < count; i++) {
        if (i % 2 === 0) {
          drawFlag(ctx, 120 + i * spacing, cy - 15, 26, '#4dd0e1');
        } else {
          drawFlag(ctx, 120 + i * spacing, cy + 15, 26, '#4dd0e1', false, true);
        }
      }
    },
  },
  {
    group: 'p2',
    symmetries: ['Translation', '180\u00b0 rotation'],
    drawFn: (ctx, width, cy) => {
      const spacing = 75;
      const count = Math.floor((width - 140) / spacing);
      for (let i = 0; i < count; i++) {
        if (i % 2 === 0) {
          drawTriangle(ctx, 120 + i * spacing, cy, 30, '#00bcd4');
        } else {
          drawTriangle(ctx, 120 + i * spacing, cy, 30, '#00bcd4', false, false, true);
        }
      }
    },
  },
  {
    group: 'p2mm',
    symmetries: ['Translation', 'Vertical reflection', 'Horizontal reflection', '180\u00b0 rotation'],
    drawFn: (ctx, width, cy) => {
      const spacing = 80;
      const count = Math.floor((width - 140) / spacing);
      for (let i = 0; i < count; i++) {
        drawFlag(ctx, 120 + i * spacing - 15, cy - 16, 20, '#0097a7');
        drawFlag(ctx, 120 + i * spacing + 15, cy - 16, 20, '#0097a7', true);
        drawFlag(ctx, 120 + i * spacing - 15, cy + 16, 20, '#0097a7', false, true);
        drawFlag(ctx, 120 + i * spacing + 15, cy + 16, 20, '#0097a7', true, true);
      }
    },
  },
  {
    group: 'p2mg',
    symmetries: ['Translation', 'Vertical reflection', 'Glide reflection', '180\u00b0 rotation'],
    drawFn: (ctx, width, cy) => {
      const spacing = 80;
      const count = Math.floor((width - 140) / spacing);
      for (let i = 0; i < count; i++) {
        if (i % 2 === 0) {
          drawArrow(ctx, 120 + i * spacing, cy - 16, 22, '#00acc1');
          drawArrow(ctx, 120 + i * spacing, cy + 16, 22, '#00acc1', true, true);
        } else {
          drawArrow(ctx, 120 + i * spacing, cy + 16, 22, '#00acc1', true);
          drawArrow(ctx, 120 + i * spacing, cy - 16, 22, '#00acc1', false, true);
        }
      }
    },
  },
  {
    group: 'p1m1',
    symmetries: ['Translation', 'Vertical reflection'],
    drawFn: (ctx, width, cy) => {
      const spacing = 80;
      const count = Math.floor((width - 140) / spacing);
      for (let i = 0; i < count; i++) {
        drawTriangle(ctx, 120 + i * spacing - 14, cy, 22, '#80deea');
        drawTriangle(ctx, 120 + i * spacing + 14, cy, 22, '#80deea', true);
      }
    },
  },
];

const GROUP_NAMES = ['p1', 'p11m', 'p11g', 'p2', 'p2mm', 'p2mg', 'p1m1'];

export function FriezeSymmetryDetectorDemo() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [currentPattern, setCurrentPattern] = useState(0);
  const [score, setScore] = useState(0);
  const [attempts, setAttempts] = useState(0);
  const [feedback, setFeedback] = useState<{ correct: boolean; message: string } | null>(null);
  const [answered, setAnswered] = useState(false);
  const [order, setOrder] = useState<number[]>([]);

  // Shuffle pattern order on mount
  useEffect(() => {
    const indices = Array.from({ length: PATTERNS.length }, (_, i) => i);
    for (let i = indices.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [indices[i], indices[j]] = [indices[j], indices[i]];
    }
    setOrder(indices);
  }, []);

  const patternIndex = order.length > 0 ? order[currentPattern % order.length] : currentPattern;
  const pattern = PATTERNS[patternIndex];

  const draw = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas || !pattern) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const dpr = window.devicePixelRatio || 1;
    canvas.width = CANVAS_WIDTH * dpr;
    canvas.height = CANVAS_HEIGHT * dpr;
    canvas.style.width = `${CANVAS_WIDTH}px`;
    canvas.style.height = `${CANVAS_HEIGHT}px`;
    ctx.scale(dpr, dpr);

    // Background
    ctx.fillStyle = '#0a0a1a';
    ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);

    // Title
    ctx.font = 'bold 18px ui-sans-serif, system-ui, sans-serif';
    ctx.fillStyle = '#e0f7fa';
    ctx.textAlign = 'center';
    ctx.fillText('Identify the Frieze Group', CANVAS_WIDTH / 2, 28);

    // Score
    ctx.font = '13px ui-sans-serif, system-ui, sans-serif';
    ctx.fillStyle = 'rgba(255,255,255,0.6)';
    ctx.textAlign = 'right';
    ctx.fillText(`Score: ${score}/${attempts}`, CANVAS_WIDTH - 20, 25);

    // Pattern number
    ctx.font = '12px ui-sans-serif, system-ui, sans-serif';
    ctx.fillStyle = 'rgba(255,255,255,0.4)';
    ctx.textAlign = 'left';
    ctx.fillText(`Pattern ${(currentPattern % PATTERNS.length) + 1} of ${PATTERNS.length}`, 20, 25);

    // Strip area
    const stripY = 55;
    const stripH = 120;
    ctx.fillStyle = 'rgba(255,255,255,0.03)';
    ctx.fillRect(20, stripY, CANVAS_WIDTH - 40, stripH);
    ctx.strokeStyle = 'rgba(0,230,255,0.15)';
    ctx.lineWidth = 1;
    ctx.strokeRect(20, stripY, CANVAS_WIDTH - 40, stripH);

    ctx.font = '11px ui-sans-serif, system-ui, sans-serif';
    ctx.fillStyle = 'rgba(255,255,255,0.3)';
    ctx.textAlign = 'center';
    ctx.fillText('Which frieze group does this pattern belong to?', CANVAS_WIDTH / 2, stripY + stripH + 20);

    // Draw the pattern
    pattern.drawFn(ctx, CANVAS_WIDTH, stripY + stripH / 2);

    // Feedback
    if (feedback) {
      const fbY = 220;
      ctx.fillStyle = feedback.correct ? 'rgba(0,200,100,0.15)' : 'rgba(200,50,50,0.15)';
      ctx.fillRect(40, fbY, CANVAS_WIDTH - 80, 80);
      ctx.strokeStyle = feedback.correct ? 'rgba(0,200,100,0.4)' : 'rgba(200,50,50,0.4)';
      ctx.lineWidth = 1;
      ctx.strokeRect(40, fbY, CANVAS_WIDTH - 80, 80);

      ctx.font = 'bold 15px ui-sans-serif, system-ui, sans-serif';
      ctx.fillStyle = feedback.correct ? '#4ade80' : '#f87171';
      ctx.textAlign = 'center';
      ctx.fillText(feedback.correct ? 'Correct!' : 'Incorrect', CANVAS_WIDTH / 2, fbY + 25);

      ctx.font = '12px ui-sans-serif, system-ui, sans-serif';
      ctx.fillStyle = 'rgba(255,255,255,0.7)';
      const lines = feedback.message.split('\n');
      lines.forEach((line, li) => {
        ctx.fillText(line, CANVAS_WIDTH / 2, fbY + 45 + li * 16);
      });
    }
  }, [pattern, feedback, score, attempts, currentPattern]);

  useEffect(() => {
    draw();
  }, [draw]);

  const handleGuess = useCallback(
    (guess: string) => {
      if (answered || !pattern) return;
      setAnswered(true);
      setAttempts((a) => a + 1);

      const correct = guess === pattern.group;
      if (correct) setScore((s) => s + 1);

      const symmList = pattern.symmetries.join(', ');
      setFeedback({
        correct,
        message: correct
          ? `This is ${pattern.group}. Symmetries: ${symmList}`
          : `This is ${pattern.group}, not ${guess}.\nSymmetries: ${symmList}`,
      });
    },
    [answered, pattern]
  );

  const handleNext = useCallback(() => {
    setCurrentPattern((p) => p + 1);
    setFeedback(null);
    setAnswered(false);
  }, []);

  const handleReset = useCallback(() => {
    setCurrentPattern(0);
    setScore(0);
    setAttempts(0);
    setFeedback(null);
    setAnswered(false);
    const indices = Array.from({ length: PATTERNS.length }, (_, i) => i);
    for (let i = indices.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [indices[i], indices[j]] = [indices[j], indices[i]];
    }
    setOrder(indices);
  }, []);

  return (
    <div className="bg-card rounded-lg border border-border overflow-hidden">
      <canvas
        ref={canvasRef}
        className="w-full cursor-default"
        style={{ maxWidth: CANVAS_WIDTH }}
      />
      <div className="border-t border-border bg-muted/50 px-4 py-3">
        <div className="flex flex-wrap items-center gap-2 mb-2">
          {GROUP_NAMES.map((name) => (
            <button
              key={name}
              onClick={() => handleGuess(name)}
              disabled={answered}
              className={`px-3 py-1.5 text-sm font-mono font-medium rounded-md transition-colors ${
                answered && pattern?.group === name
                  ? 'bg-green-600 text-white'
                  : answered
                    ? 'bg-gray-300 dark:bg-gray-600 text-muted-foreground cursor-not-allowed'
                    : 'bg-cyan-600 hover:bg-primary/90 text-white cursor-pointer'
              }`}
            >
              {name}
            </button>
          ))}
        </div>
        <div className="flex items-center gap-3">
          {answered && (
            <ActionButton primary size="default" onClick={handleNext}>
              Next Pattern
            </ActionButton>
          )}
          <ActionButton onClick={handleReset} size="default" className="gap-1">
            <RotateCcw className="w-3.5 h-3.5" />
            Reset
          </ActionButton>
          <span className="text-xs text-muted-foreground ml-auto">
            Score: {score}/{attempts}
          </span>
        </div>
      </div>
    </div>
  );
}
