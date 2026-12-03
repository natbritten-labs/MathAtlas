'use client';

import React, { useState, useRef, useEffect, useCallback } from 'react';
import { Play, Pause, RotateCcw, SkipForward } from 'lucide-react';
import { ActionButton, RangeInput } from '@/components/shared/DemoControls';

interface Domino {
  id: number;
  x: number;
  angle: number; // 0 = standing, 90 = fallen
  isFalling: boolean;
  hasFallen: boolean;
}

const DOMINO_WIDTH = 10;
const DOMINO_HEIGHT = 50;
const DOMINO_SPACING = 30;

export function DominoInductionDemo() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [dominoCount, setDominoCount] = useState(10);
  const [dominoes, setDominoes] = useState<Domino[]>([]);
  const [isAnimating, setIsAnimating] = useState(false);
  const [currentFallingIndex, setCurrentFallingIndex] = useState(-1);
  const [baseKnocked, setBaseKnocked] = useState(false);
  const [animationSpeed, setAnimationSpeed] = useState(300);
  const animationRef = useRef<number | null>(null);
  const lastTimeRef = useRef<number>(0);

  // Initialize dominoes
  const initializeDominoes = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const startX = 60;
    const newDominoes: Domino[] = [];

    for (let i = 0; i < dominoCount; i++) {
      newDominoes.push({
        id: i,
        x: startX + i * DOMINO_SPACING,
        angle: 0,
        isFalling: false,
        hasFallen: false,
      });
    }

    setDominoes(newDominoes);
    setCurrentFallingIndex(-1);
    setBaseKnocked(false);
    setIsAnimating(false);
    if (animationRef.current) {
      cancelAnimationFrame(animationRef.current);
      animationRef.current = null;
    }
  }, [dominoCount]);

  useEffect(() => {
    initializeDominoes();
  }, [initializeDominoes]);

  // Animation loop
  const animate = useCallback(
    (timestamp: number) => {
      if (!lastTimeRef.current) lastTimeRef.current = timestamp;
      const elapsed = timestamp - lastTimeRef.current;

      if (elapsed >= animationSpeed / 90) {
        lastTimeRef.current = timestamp;

        setDominoes((prev) => {
          const newDominoes = [...prev];
          let anyFalling = false;

          for (let i = 0; i < newDominoes.length; i++) {
            const domino = newDominoes[i];

            if (domino.isFalling && !domino.hasFallen) {
              anyFalling = true;
              domino.angle = Math.min(domino.angle + 3, 80);

              if (domino.angle >= 80) {
                domino.hasFallen = true;
                domino.isFalling = false;

                // Trigger next domino
                if (i + 1 < newDominoes.length && !newDominoes[i + 1].isFalling) {
                  newDominoes[i + 1].isFalling = true;
                  setCurrentFallingIndex(i + 1);
                }
              }
            }
          }

          if (!anyFalling && newDominoes.every((d) => d.hasFallen || d.angle === 0)) {
            setIsAnimating(false);
          }

          return newDominoes;
        });
      }

      if (isAnimating) {
        animationRef.current = requestAnimationFrame(animate);
      }
    },
    [isAnimating, animationSpeed]
  );

  useEffect(() => {
    if (isAnimating) {
      lastTimeRef.current = 0;
      animationRef.current = requestAnimationFrame(animate);
    }
    return () => {
      if (animationRef.current) {
        cancelAnimationFrame(animationRef.current);
      }
    };
  }, [isAnimating, animate]);

  // Draw dominoes
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.clearRect(0, 0, canvas.width, canvas.height);

    // Draw floor
    ctx.fillStyle = '#e5e7eb';
    ctx.fillRect(0, 180, canvas.width, 20);

    // Draw labels
    ctx.fillStyle = '#6b7280';
    ctx.font = '12px system-ui';
    ctx.textAlign = 'center';

    // Draw dominoes
    dominoes.forEach((domino, index) => {
      ctx.save();
      ctx.translate(domino.x, 180);
      ctx.rotate((-domino.angle * Math.PI) / 180);

      // Domino body
      const isBase = index === 0;
      const isCurrent = index === currentFallingIndex;

      if (domino.hasFallen) {
        ctx.fillStyle = '#86efac'; // green when fallen
        ctx.strokeStyle = '#22c55e';
      } else if (isCurrent) {
        ctx.fillStyle = '#fca5a5'; // red when falling
        ctx.strokeStyle = '#ef4444';
      } else if (isBase && baseKnocked) {
        ctx.fillStyle = '#93c5fd'; // blue for base
        ctx.strokeStyle = '#3b82f6';
      } else {
        ctx.fillStyle = '#f3f4f6';
        ctx.strokeStyle = '#9ca3af';
      }

      ctx.lineWidth = 2;
      ctx.fillRect(-DOMINO_WIDTH / 2, -DOMINO_HEIGHT, DOMINO_WIDTH, DOMINO_HEIGHT);
      ctx.strokeRect(-DOMINO_WIDTH / 2, -DOMINO_HEIGHT, DOMINO_WIDTH, DOMINO_HEIGHT);

      // Domino number
      ctx.fillStyle = '#374151';
      ctx.font = 'bold 10px system-ui';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(`${index + 1}`, 0, -DOMINO_HEIGHT / 2);

      ctx.restore();

      // Label underneath
      if (index === 0) {
        ctx.fillStyle = '#3b82f6';
        ctx.font = 'bold 11px system-ui';
        ctx.fillText('Base', domino.x, 210);
        ctx.fillText('P(1)', domino.x, 222);
      } else if (index === dominoes.length - 1) {
        ctx.fillStyle = '#6b7280';
        ctx.font = '11px system-ui';
        ctx.fillText(`P(${index + 1})`, domino.x, 210);
      }
    });

    // Draw the "push" indicator if not started
    if (!baseKnocked && dominoes.length > 0) {
      const firstDomino = dominoes[0];
      ctx.fillStyle = '#3b82f6';
      ctx.font = '14px system-ui';
      ctx.textAlign = 'left';

      // Arrow pointing to first domino
      ctx.beginPath();
      ctx.moveTo(firstDomino.x - 35, 130);
      ctx.lineTo(firstDomino.x - 20, 130);
      ctx.lineTo(firstDomino.x - 25, 125);
      ctx.moveTo(firstDomino.x - 20, 130);
      ctx.lineTo(firstDomino.x - 25, 135);
      ctx.strokeStyle = '#3b82f6';
      ctx.lineWidth = 2;
      ctx.stroke();

      ctx.fillText('Push!', firstDomino.x - 55, 115);
    }

    // Draw legend
    ctx.fillStyle = '#374151';
    ctx.font = '12px system-ui';
    ctx.textAlign = 'left';
    ctx.fillText('Each domino knocks over the next...', 10, 20);
  }, [dominoes, currentFallingIndex, baseKnocked]);

  const knockBase = () => {
    if (dominoes.length === 0) return;

    setBaseKnocked(true);
    setIsAnimating(true);
    setCurrentFallingIndex(0);
    setDominoes((prev) => {
      const newDominoes = [...prev];
      newDominoes[0].isFalling = true;
      return newDominoes;
    });
  };

  const skipToEnd = () => {
    setDominoes((prev) =>
      prev.map((d) => ({
        ...d,
        angle: 80,
        isFalling: false,
        hasFallen: true,
      }))
    );
    setIsAnimating(false);
    setBaseKnocked(true);
    setCurrentFallingIndex(dominoes.length - 1);
  };

  const allFallen = dominoes.every((d) => d.hasFallen);

  return (
    <div className="bg-card rounded-xl p-6 shadow-lg border border-border">
      <h3 className="text-xl font-bold text-foreground mb-2">
        The Domino Effect
      </h3>
      <p className="text-muted-foreground mb-4">
        Mathematical induction works like falling dominoes: prove the first case falls (base case),
        then prove each domino knocks over the next (inductive step).
      </p>

      {/* Controls */}
      <div className="flex flex-wrap items-center gap-4 mb-4">
        <div className="flex items-center gap-2">
          <label className="text-sm font-medium text-foreground/80">
            Dominoes:
          </label>
          <RangeInput
            min={5}
            max={15}
            value={dominoCount}
            onChange={(e) => setDominoCount(Number(e.target.value))}
            disabled={isAnimating || baseKnocked}
            className="w-24"
          />
          <span className="text-sm font-mono w-6 text-foreground">
            {dominoCount}
          </span>
        </div>

        <div className="flex items-center gap-2">
          <label className="text-sm font-medium text-foreground/80">
            Speed:
          </label>
          <select
            value={animationSpeed}
            onChange={(e) => setAnimationSpeed(Number(e.target.value))}
            className="text-sm px-2 py-1 rounded border border-border bg-white dark:bg-gray-700 text-foreground"
          >
            <option value={500}>Slow</option>
            <option value={300}>Medium</option>
            <option value={150}>Fast</option>
          </select>
        </div>
      </div>

      {/* Animation controls */}
      <div className="flex gap-2 mb-4">
        {!baseKnocked ? (
          <ActionButton primary tone="rose" size="default" onClick={knockBase} className="gap-2">
            <Play className="w-4 h-4" />
            <span>Knock First Domino</span>
          </ActionButton>
        ) : !allFallen ? (
          <>
            <ActionButton
              primary
              tone="rose"
              size="default"
              onClick={() => setIsAnimating(!isAnimating)}
              className="gap-2"
            >
              {isAnimating ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
              <span>{isAnimating ? 'Pause' : 'Resume'}</span>
            </ActionButton>
            <ActionButton onClick={skipToEnd} size="default" className="gap-2">
              <SkipForward className="w-4 h-4" />
              <span>Skip</span>
            </ActionButton>
          </>
        ) : null}

        <ActionButton onClick={initializeDominoes} size="default" className="gap-2">
          <RotateCcw className="w-4 h-4" />
          <span>Reset</span>
        </ActionButton>
      </div>

      {/* Progress indicator */}
      {baseKnocked && (
        <div className="mb-4 p-3 bg-blue-50 dark:bg-blue-900/30 rounded-lg border border-blue-200 dark:border-blue-800">
          <p className="text-sm text-blue-800 dark:text-blue-200">
            {allFallen ? (
              <span>
                <strong>All {dominoCount} dominoes have fallen!</strong> Since the base case fell and each
                domino knocked over the next, ALL dominoes fall.
              </span>
            ) : (
              <span>
                <strong>Domino {currentFallingIndex + 1}</strong> is falling...
                {currentFallingIndex > 0 && ` (knocked by domino ${currentFallingIndex})`}
              </span>
            )}
          </p>
        </div>
      )}

      {/* Canvas */}
      <div className="bg-muted/50 rounded-lg p-2 border border-border">
        <canvas ref={canvasRef} width={500} height={240} className="w-full" />
      </div>

      {/* Key concept */}
      <div className="mt-4 p-4 bg-rose-50 dark:bg-rose-950 rounded-lg border border-rose-200 dark:border-rose-800">
        <h4 className="font-semibold text-rose-800 dark:text-rose-200 mb-1">
          The Induction Analogy
        </h4>
        <p className="text-sm text-rose-700 dark:text-rose-300">
          <strong>Base case:</strong> The first domino falls (we prove P(1) is true).
          <br />
          <strong>Inductive step:</strong> Each domino knocks over the next (we prove P(k) → P(k+1)).
          <br />
          <strong>Conclusion:</strong> All dominoes fall (P(n) is true for all n ≥ 1).
        </p>
      </div>
    </div>
  );
}
