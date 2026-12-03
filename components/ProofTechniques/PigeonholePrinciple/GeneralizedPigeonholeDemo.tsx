'use client';

import React, { useState, useRef, useEffect, useCallback } from 'react';
import { Play, Pause, RotateCcw } from 'lucide-react';
import { ActionButton, RangeInput } from '@/components/shared/DemoControls';

interface Box {
  id: number;
  objects: number[];
}

export function GeneralizedPigeonholeDemo() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [n, setN] = useState(4); // number of boxes
  const [k, setK] = useState(2); // minimum objects in at least one box
  const [boxes, setBoxes] = useState<Box[]>([]);
  const [objectsPlaced, setObjectsPlaced] = useState(0);
  const [isAnimating, setIsAnimating] = useState(false);
  const [animationSpeed, setAnimationSpeed] = useState(500);
  const animationRef = useRef<NodeJS.Timeout | null>(null);

  // Calculate required objects: k*n + 1 guarantees at least one box has k+1 objects
  const requiredObjects = k * n + 1;

  // Initialize boxes
  const initializeBoxes = useCallback(() => {
    setBoxes(Array.from({ length: n }, (_, i) => ({ id: i, objects: [] })));
    setObjectsPlaced(0);
    setIsAnimating(false);
    if (animationRef.current) {
      clearTimeout(animationRef.current);
    }
  }, [n]);

  useEffect(() => {
    initializeBoxes();
  }, [initializeBoxes]);

  // Animation step
  const animationStep = useCallback(() => {
    setObjectsPlaced((prev) => {
      const next = prev + 1;
      if (next > requiredObjects) {
        setIsAnimating(false);
        return prev;
      }

      // Place object in a box (distribute evenly then start filling)
      setBoxes((prevBoxes) => {
        const newBoxes = prevBoxes.map((b) => ({ ...b, objects: [...b.objects] }));
        // Find box with minimum objects
        let minBox = newBoxes[0];
        for (const box of newBoxes) {
          if (box.objects.length < minBox.objects.length) {
            minBox = box;
          }
        }
        minBox.objects.push(next);
        return newBoxes;
      });

      return next;
    });
  }, [requiredObjects]);

  useEffect(() => {
    if (isAnimating && objectsPlaced < requiredObjects) {
      animationRef.current = setTimeout(animationStep, animationSpeed);
    }
    return () => {
      if (animationRef.current) {
        clearTimeout(animationRef.current);
      }
    };
  }, [isAnimating, objectsPlaced, requiredObjects, animationSpeed, animationStep]);

  // Draw visualization
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.clearRect(0, 0, canvas.width, canvas.height);

    const boxWidth = 80;
    const boxHeight = 180;
    const startX = (canvas.width - (n * (boxWidth + 20) - 20)) / 2;
    const startY = 60;

    // Draw boxes
    boxes.forEach((box, i) => {
      const x = startX + i * (boxWidth + 20);
      const hasKPlusOne = box.objects.length > k;

      // Box background
      ctx.fillStyle = hasKPlusOne ? '#fecaca' : '#f3f4f6';
      ctx.strokeStyle = hasKPlusOne ? '#dc2626' : '#9ca3af';
      ctx.lineWidth = hasKPlusOne ? 3 : 2;

      // Draw box
      ctx.fillRect(x, startY, boxWidth, boxHeight);
      ctx.strokeRect(x, startY, boxWidth, boxHeight);

      // Draw objects inside box
      const objectRadius = 12;
      const objectsPerRow = 3;
      box.objects.forEach((obj, j) => {
        const row = Math.floor(j / objectsPerRow);
        const col = j % objectsPerRow;
        const objX = x + 15 + col * 25;
        const objY = startY + boxHeight - 20 - row * 28;

        ctx.beginPath();
        ctx.arc(objX, objY, objectRadius, 0, Math.PI * 2);
        ctx.fillStyle = hasKPlusOne ? '#fca5a5' : '#93c5fd';
        ctx.fill();
        ctx.strokeStyle = hasKPlusOne ? '#dc2626' : '#2563eb';
        ctx.lineWidth = 2;
        ctx.stroke();

        // Object number
        ctx.fillStyle = '#1f2937';
        ctx.font = 'bold 10px system-ui';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(`${obj}`, objX, objY);
      });

      // Box label
      ctx.fillStyle = '#374151';
      ctx.font = '14px system-ui';
      ctx.textAlign = 'center';
      ctx.fillText(`Box ${i + 1}`, x + boxWidth / 2, startY + boxHeight + 20);

      // Count label
      ctx.font = 'bold 12px system-ui';
      ctx.fillStyle = hasKPlusOne ? '#dc2626' : '#059669';
      ctx.fillText(`(${box.objects.length})`, x + boxWidth / 2, startY + boxHeight + 36);
    });

    // Draw formula at top
    ctx.fillStyle = '#6b7280';
    ctx.font = '14px system-ui';
    ctx.textAlign = 'center';
    ctx.fillText(
      `With ${requiredObjects} objects in ${n} boxes, at least one box must have ${k + 1}+ objects`,
      canvas.width / 2,
      30
    );
  }, [boxes, n, k, requiredObjects]);

  const toggleAnimation = () => {
    if (objectsPlaced >= requiredObjects) {
      initializeBoxes();
      setIsAnimating(true);
    } else {
      setIsAnimating(!isAnimating);
    }
  };

  // Find maximum objects in any box
  const maxInAnyBox = Math.max(...boxes.map((b) => b.objects.length), 0);
  const principleTriggered = maxInAnyBox > k;

  return (
    <div className="bg-card rounded-xl p-6 shadow-lg border border-border">
      <h3 className="text-xl font-bold text-foreground mb-2">
        Generalized Pigeonhole Principle
      </h3>
      <p className="text-muted-foreground mb-4">
        If kn+1 objects are placed into n boxes, at least one box contains k+1 or more objects.
      </p>

      {/* Formula display */}
      <div className="mb-4 p-4 bg-muted/50 rounded-lg border border-border">
        <div className="text-center">
          <div className="text-lg font-mono text-foreground mb-2">
            Objects needed = k &times; n + 1 = {k} &times; {n} + 1 = <strong className="text-rose-600 dark:text-rose-400">{requiredObjects}</strong>
          </div>
          <div className="text-sm text-muted-foreground">
            Guarantees at least one box has <strong>{k + 1}+</strong> objects
          </div>
        </div>
      </div>

      {/* Controls */}
      <div className="flex flex-wrap items-center gap-4 mb-4">
        <div className="flex items-center gap-2">
          <label className="text-sm font-medium text-foreground/80">
            n (boxes):
          </label>
          <RangeInput
            min={2}
            max={6}
            value={n}
            onChange={(e) => setN(Number(e.target.value))}
            disabled={isAnimating}
            className="w-20"
          />
          <span className="text-sm font-mono w-4 text-foreground">
            {n}
          </span>
        </div>

        <div className="flex items-center gap-2">
          <label className="text-sm font-medium text-foreground/80">
            k (min per box):
          </label>
          <RangeInput
            min={1}
            max={4}
            value={k}
            onChange={(e) => setK(Number(e.target.value))}
            disabled={isAnimating}
            className="w-20"
          />
          <span className="text-sm font-mono w-4 text-foreground">
            {k}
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
            <option value={800}>Slow</option>
            <option value={500}>Medium</option>
            <option value={250}>Fast</option>
          </select>
        </div>
      </div>

      {/* Animation controls */}
      <div className="flex gap-2 mb-4">
        <ActionButton
          primary
          tone="rose"
          size="default"
          onClick={toggleAnimation}
          className="gap-2"
        >
          {isAnimating ? (
            <>
              <Pause className="w-4 h-4" />
              <span>Pause</span>
            </>
          ) : objectsPlaced >= requiredObjects ? (
            <>
              <RotateCcw className="w-4 h-4" />
              <span>Restart</span>
            </>
          ) : (
            <>
              <Play className="w-4 h-4" />
              <span>{objectsPlaced === 0 ? 'Start' : 'Resume'}</span>
            </>
          )}
        </ActionButton>

        <ActionButton onClick={initializeBoxes} size="default" className="gap-2">
          <RotateCcw className="w-4 h-4" />
          <span>Reset</span>
        </ActionButton>
      </div>

      {/* Progress */}
      <div className="mb-4">
        <div className="flex justify-between text-sm text-muted-foreground mb-1">
          <span>Objects placed: {objectsPlaced} / {requiredObjects}</span>
          <span>Max in any box: {maxInAnyBox}</span>
        </div>
        <div className="w-full h-2 bg-muted rounded-full overflow-hidden">
          <div
            className={`h-full transition-all duration-300 ${
              principleTriggered ? 'bg-red-500' : 'bg-rose-500'
            }`}
            style={{ width: `${(objectsPlaced / requiredObjects) * 100}%` }}
          />
        </div>
      </div>

      {/* Status */}
      {principleTriggered && (
        <div className="mb-4 p-3 bg-red-100 dark:bg-red-900/50 rounded-lg border border-red-200 dark:border-red-800">
          <p className="text-sm text-red-800 dark:text-red-200">
            <strong>Principle Triggered!</strong> At least one box now contains {maxInAnyBox} objects,
            which is more than k = {k}.
          </p>
        </div>
      )}

      {/* Canvas */}
      <div className="bg-muted/50 rounded-lg p-2 border border-border">
        <canvas
          ref={canvasRef}
          width={600}
          height={300}
          className="w-full"
        />
      </div>

      {/* Key concept */}
      <div className="mt-4 p-4 bg-rose-50 dark:bg-rose-950 rounded-lg border border-rose-200 dark:border-rose-800">
        <h4 className="font-semibold text-rose-800 dark:text-rose-200 mb-1">
          Generalized Form
        </h4>
        <p className="text-sm text-rose-700 dark:text-rose-300">
          If kn+1 objects are distributed among n containers, at least one container must hold
          at least k+1 objects. This generalizes the basic principle (where k=1).
        </p>
      </div>
    </div>
  );
}
