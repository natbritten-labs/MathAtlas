'use client';

import React, { useState, useRef, useEffect, useMemo, useCallback } from 'react';
import { AlertTriangle, Circle, TrendingUp, Waves } from 'lucide-react';
import {
  DiscontinuousFunctionDef,
  DISCONTINUOUS_FUNCTIONS,
  sampleFunction,
  clearCanvas,
  getColorScheme,
  PlotBounds,
} from '@/lib/real-analysis';
import { ToggleButton } from '@/components/shared/DemoControls';
import { fillMathText } from '@/lib/math-text';
import { MathText } from '@/components/shared/MathText';

const discontinuityInfo = {
  removable: {
    icon: Circle,
    label: 'Removable',
    description: 'The limit exists but f(a) is undefined or ≠ limit. Can be "fixed" by redefining f(a).',
    color: 'text-yellow-600 dark:text-yellow-400',
    bgColor: 'bg-yellow-50 dark:bg-yellow-950',
    borderColor: 'border-yellow-200 dark:border-yellow-800',
  },
  jump: {
    icon: AlertTriangle,
    label: 'Jump',
    description: 'Left and right limits both exist but are different. Cannot be removed.',
    color: 'text-orange-600 dark:text-orange-400',
    bgColor: 'bg-orange-50 dark:bg-orange-950',
    borderColor: 'border-orange-200 dark:border-orange-800',
  },
  infinite: {
    icon: TrendingUp,
    label: 'Infinite',
    description: 'The function approaches ±∞ near the discontinuity (vertical asymptote).',
    color: 'text-red-600 dark:text-red-400',
    bgColor: 'bg-red-50 dark:bg-red-950',
    borderColor: 'border-red-200 dark:border-red-800',
  },
  essential: {
    icon: Waves,
    label: 'Essential',
    description: 'The function oscillates wildly with no limit (neither finite nor infinite).',
    color: 'text-purple-600 dark:text-purple-400',
    bgColor: 'bg-purple-50 dark:bg-purple-950',
    borderColor: 'border-purple-200 dark:border-purple-800',
  },
};

/**
 * Gallery of discontinuity types with visualizations
 */
export function DiscontinuityGallery() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [selectedFunction, setSelectedFunction] = useState<DiscontinuousFunctionDef>(
    DISCONTINUOUS_FUNCTIONS[0]
  );
  const [showLimitLines, setShowLimitLines] = useState(true);
  const [isDarkMode, setIsDarkMode] = useState(false);

  // Detect dark mode
  useEffect(() => {
    const checkDarkMode = () => {
      setIsDarkMode(document.documentElement.classList.contains('dark'));
    };
    checkDarkMode();

    const observer = new MutationObserver(checkDarkMode);
    observer.observe(document.documentElement, { attributes: true, attributeFilter: ['class'] });

    return () => observer.disconnect();
  }, []);

  const discPoint = selectedFunction.discontinuityPoint;

  // Sample the function (split at discontinuity for cleaner rendering)
  const { leftPoints, rightPoints } = useMemo(() => {
    const left = sampleFunction(selectedFunction.fn, discPoint - 3, discPoint - 0.01, 150);
    const right = sampleFunction(selectedFunction.fn, discPoint + 0.01, discPoint + 3, 150);
    return { leftPoints: left, rightPoints: right };
  }, [selectedFunction, discPoint]);

  // Calculate bounds
  const getBounds = useCallback((): PlotBounds => {
    const allY = [...leftPoints, ...rightPoints]
      .map((p) => p.y)
      .filter((y) => isFinite(y) && Math.abs(y) < 20);

    const minY = allY.length > 0 ? Math.min(...allY) : -5;
    const maxY = allY.length > 0 ? Math.max(...allY) : 5;
    const padding = (maxY - minY) * 0.2 || 1;

    return {
      xMin: discPoint - 3,
      xMax: discPoint + 3,
      yMin: Math.max(minY - padding, -10),
      yMax: Math.min(maxY + padding, 10),
    };
  }, [leftPoints, rightPoints, discPoint]);

  // Coordinate transform
  const valueToPixel = useCallback(
    (x: number, y: number, bounds: PlotBounds, width: number, height: number) => {
      const pad = { left: 50, right: 20, top: 20, bottom: 40 };
      const plotWidth = width - pad.left - pad.right;
      const plotHeight = height - pad.top - pad.bottom;

      const px = pad.left + ((x - bounds.xMin) / (bounds.xMax - bounds.xMin)) * plotWidth;
      const py = pad.top + ((bounds.yMax - y) / (bounds.yMax - bounds.yMin)) * plotHeight;

      return { px, py };
    },
    []
  );

  // Canvas rendering
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const colors = getColorScheme(isDarkMode);
    const bounds = getBounds();
    const { width, height } = canvas;
    const pad = { left: 50, right: 20, top: 20, bottom: 40 };

    // Clear
    clearCanvas(ctx, { width, height }, colors.background);

    // Grid
    ctx.strokeStyle = colors.gridLines;
    ctx.lineWidth = 1;
    for (let x = Math.ceil(bounds.xMin); x <= bounds.xMax; x++) {
      const { px } = valueToPixel(x, 0, bounds, width, height);
      ctx.beginPath();
      ctx.moveTo(px, pad.top);
      ctx.lineTo(px, height - pad.bottom);
      ctx.stroke();
    }
    for (let y = Math.ceil(bounds.yMin); y <= bounds.yMax; y++) {
      const { py } = valueToPixel(0, y, bounds, width, height);
      if (py > pad.top && py < height - pad.bottom) {
        ctx.beginPath();
        ctx.moveTo(pad.left, py);
        ctx.lineTo(width - pad.right, py);
        ctx.stroke();
      }
    }

    // Axes
    ctx.strokeStyle = colors.axis;
    ctx.lineWidth = 2;
    const { py: xAxisY } = valueToPixel(0, 0, bounds, width, height);
    const clampedXAxisY = Math.max(pad.top, Math.min(height - pad.bottom, xAxisY));
    ctx.beginPath();
    ctx.moveTo(pad.left, clampedXAxisY);
    ctx.lineTo(width - pad.right, clampedXAxisY);
    ctx.stroke();

    const { px: yAxisX } = valueToPixel(0, 0, bounds, width, height);
    const clampedYAxisX = Math.max(pad.left, Math.min(width - pad.right, yAxisX));
    ctx.beginPath();
    ctx.moveTo(clampedYAxisX, pad.top);
    ctx.lineTo(clampedYAxisX, height - pad.bottom);
    ctx.stroke();

    // Draw discontinuity marker (vertical dashed line)
    const { px: discX } = valueToPixel(discPoint, 0, bounds, width, height);
    ctx.strokeStyle = colors.nMarker;
    ctx.lineWidth = 2;
    ctx.setLineDash([8, 4]);
    ctx.beginPath();
    ctx.moveTo(discX, pad.top);
    ctx.lineTo(discX, height - pad.bottom);
    ctx.stroke();
    ctx.setLineDash([]);

    // Draw limit lines if enabled
    if (showLimitLines) {
      ctx.lineWidth = 1;
      ctx.setLineDash([5, 5]);

      if (selectedFunction.leftLimit != null && isFinite(selectedFunction.leftLimit)) {
        const { py: leftY } = valueToPixel(0, selectedFunction.leftLimit, bounds, width, height);
        if (leftY > pad.top && leftY < height - pad.bottom) {
          ctx.strokeStyle = colors.outsideEpsilon;
          ctx.beginPath();
          ctx.moveTo(pad.left, leftY);
          ctx.lineTo(discX, leftY);
          ctx.stroke();
        }
      }

      if (selectedFunction.rightLimit != null && isFinite(selectedFunction.rightLimit)) {
        const { py: rightY } = valueToPixel(0, selectedFunction.rightLimit, bounds, width, height);
        if (rightY > pad.top && rightY < height - pad.bottom) {
          ctx.strokeStyle = colors.withinEpsilon;
          ctx.beginPath();
          ctx.moveTo(discX, rightY);
          ctx.lineTo(width - pad.right, rightY);
          ctx.stroke();
        }
      }

      ctx.setLineDash([]);
    }

    // Draw function (left side)
    ctx.strokeStyle = colors.primary;
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    let started = false;
    for (const pt of leftPoints) {
      const { px, py } = valueToPixel(pt.x, pt.y, bounds, width, height);
      if (py > pad.top && py < height - pad.bottom && px > pad.left) {
        if (!started) {
          ctx.moveTo(px, py);
          started = true;
        } else {
          ctx.lineTo(px, py);
        }
      }
    }
    ctx.stroke();

    // Draw function (right side)
    ctx.beginPath();
    started = false;
    for (const pt of rightPoints) {
      const { px, py } = valueToPixel(pt.x, pt.y, bounds, width, height);
      if (py > pad.top && py < height - pad.bottom && px < width - pad.right) {
        if (!started) {
          ctx.moveTo(px, py);
          started = true;
        } else {
          ctx.lineTo(px, py);
        }
      }
    }
    ctx.stroke();

    // Draw open circle at discontinuity (if removable or undefined)
    if (selectedFunction.valueAtPoint == null || selectedFunction.discontinuityType === 'removable') {
      // Draw limit point as open circle
      if (selectedFunction.leftLimit != null && isFinite(selectedFunction.leftLimit)) {
        const { px, py } = valueToPixel(discPoint, selectedFunction.leftLimit, bounds, width, height);
        if (py > pad.top && py < height - pad.bottom) {
          ctx.beginPath();
          ctx.arc(px, py, 6, 0, 2 * Math.PI);
          ctx.strokeStyle = colors.primary;
          ctx.lineWidth = 2;
          ctx.stroke();
          ctx.fillStyle = colors.background;
          ctx.fill();
        }
      }
    }

    // Draw filled circle if f(a) is defined
    if (selectedFunction.valueAtPoint != null && isFinite(selectedFunction.valueAtPoint)) {
      const { px, py } = valueToPixel(discPoint, selectedFunction.valueAtPoint, bounds, width, height);
      if (py > pad.top && py < height - pad.bottom) {
        ctx.beginPath();
        ctx.arc(px, py, 6, 0, 2 * Math.PI);
        ctx.fillStyle = colors.primary;
        ctx.fill();
      }
    }

    // Labels
    ctx.fillStyle = colors.nMarker;
    ctx.font = 'bold 12px sans-serif';
    ctx.textAlign = 'center';
    fillMathText(ctx, `x = ${discPoint}`, discX, height - pad.bottom + 15);

    ctx.fillStyle = colors.text;
    ctx.textAlign = 'left';
    fillMathText(ctx, selectedFunction.name, pad.left + 10, pad.top + 20);
  }, [selectedFunction, showLimitLines, leftPoints, rightPoints, isDarkMode, getBounds, valueToPixel, discPoint]);

  const typeInfo = discontinuityInfo[selectedFunction.discontinuityType];
  const TypeIcon = typeInfo.icon;

  return (
    <div className="space-y-6">
      {/* Canvas */}
      <div className="bg-card rounded-lg p-4 border border-border">
        <canvas
          ref={canvasRef}
          width={600}
          height={400}
          className="w-full max-w-full border border-border rounded"
        />
      </div>

      {/* Controls */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Function selector */}
        <div>
          <label className="block text-sm font-medium text-foreground/80 mb-2">
            Select Discontinuous Function:
          </label>
          <div className="grid grid-cols-2 gap-2">
            {DISCONTINUOUS_FUNCTIONS.map((fn) => (
              <ToggleButton
                pressed={selectedFunction.id === fn.id}
                onPressedChange={() => setSelectedFunction(fn)}
                tone="cyan"
                size="default"
                key={fn.id}
                className="text-left"
              >
                <span className="font-mono text-xs"><MathText>{fn.name}</MathText></span>
                <span className={`text-xs ml-1 ${discontinuityInfo[fn.discontinuityType].color}`}>
                  (<MathText>{fn.discontinuityType}</MathText>)
                </span>
              </ToggleButton>
            ))}
          </div>
        </div>

        {/* Options */}
        <div className="space-y-4">
          <label className="flex items-center gap-2 cursor-pointer">
            <input
              type="checkbox"
              checked={showLimitLines}
              onChange={(e) => setShowLimitLines(e.target.checked)}
              className="rounded text-cyan-500 focus:ring-cyan-500"
            />
            <span className="text-sm text-foreground/80">
              Show limit lines (left/right limits)
            </span>
          </label>

          {/* Limits info */}
          <div className="text-sm text-muted-foreground bg-muted/50 rounded p-3">
            <p><strong>At x = {discPoint}:</strong></p>
            <p>Left limit: {selectedFunction.leftLimit !== null ? selectedFunction.leftLimit : 'DNE'}</p>
            <p>Right limit: {selectedFunction.rightLimit !== null ? selectedFunction.rightLimit : 'DNE'}</p>
            <p>f({discPoint}): {selectedFunction.valueAtPoint !== null ? selectedFunction.valueAtPoint : 'undefined'}</p>
          </div>
        </div>
      </div>

      {/* Discontinuity type card */}
      <div className={`rounded-lg p-4 border ${typeInfo.bgColor} ${typeInfo.borderColor}`}>
        <div className="flex items-start gap-3">
          <TypeIcon className={`w-6 h-6 mt-0.5 ${typeInfo.color}`} />
          <div>
            <h4 className={`font-semibold ${typeInfo.color}`}><MathText>{typeInfo.label}</MathText> Discontinuity</h4>
            <p className="text-sm text-foreground/80 mt-1">
              <MathText>{typeInfo.description}</MathText>
            </p>
            <p className="text-sm text-muted-foreground mt-2">
              <strong>This function:</strong> {selectedFunction.description}
            </p>
          </div>
        </div>
      </div>

      {/* Educational note */}
      <div className="bg-muted/50 rounded-lg p-4 border border-border">
        <h4 className="font-semibold text-foreground mb-2">
          Types of Discontinuities
        </h4>
        <ul className="text-sm text-foreground/80 space-y-1 list-disc list-inside">
          <li><strong>Removable:</strong> A &quot;hole&quot; that can be filled by redefining f(a)</li>
          <li><strong>Jump:</strong> Function &quot;jumps&quot; between two different values</li>
          <li><strong>Infinite:</strong> Function blows up to ±∞ (vertical asymptote)</li>
          <li><strong>Essential:</strong> Wild behavior (oscillation) with no limit</li>
        </ul>
      </div>
    </div>
  );
}
