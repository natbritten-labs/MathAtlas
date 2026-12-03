'use client';

import React, { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import { ActionButton } from '@/components/shared/DemoControls';
import {
  CONFIGURATIONS,
  countDirectExtensions,
  extendRingColoring,
} from '@/lib/four-color-theorem/reducible-configs';

const COLORS = ['#ef4444', '#3b82f6', '#22c55e', '#eab308'];
const COLOR_NAMES = ['Red', 'Blue', 'Green', 'Yellow'];
const UNCOLORED = '#94a3b8';

export function ReducibleConfigExplorer() {
  const [configIndex, setConfigIndex] = useState(0);
  const [animStep, setAnimStep] = useState(-1);
  const [isPlaying, setIsPlaying] = useState(false);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const config = CONFIGURATIONS[configIndex];
  // The extension is searched for, not scripted, so it always respects the edges.
  const innerColorSteps = useMemo(() => extendRingColoring(config) ?? [], [config]);
  const directExtensions = useMemo(() => countDirectExtensions(config), [config]);
  const totalSteps = innerColorSteps.length;

  const stopAnimation = useCallback(() => {
    setIsPlaying(false);
    if (timerRef.current) {
      clearTimeout(timerRef.current);
      timerRef.current = null;
    }
  }, []);

  const playAnimation = useCallback(() => {
    setAnimStep(-1);
    setIsPlaying(true);
  }, []);

  useEffect(() => {
    if (!isPlaying) return;

    timerRef.current = setTimeout(() => {
      setAnimStep((prev) => {
        const next = prev + 1;
        if (next >= totalSteps) {
          setIsPlaying(false);
          return prev;
        }
        return next;
      });
    }, 1200);

    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, [isPlaying, animStep, totalSteps]);

  const handlePrev = () => {
    stopAnimation();
    setAnimStep(-1);
    setConfigIndex((prev) => (prev - 1 + CONFIGURATIONS.length) % CONFIGURATIONS.length);
  };

  const handleNext = () => {
    stopAnimation();
    setAnimStep(-1);
    setConfigIndex((prev) => (prev + 1) % CONFIGURATIONS.length);
  };

  const getVertexColor = (vertexIdx: number): string => {
    const vertex = config.vertices[vertexIdx];

    if (vertex.isRing) {
      const ringIdx = config.vertices
        .slice(0, vertexIdx + 1)
        .filter((v) => v.isRing).length - 1;
      return COLORS[config.ringColors[ringIdx]];
    }

    if (animStep < 0) return UNCOLORED;

    for (let s = animStep; s >= 0; s--) {
      if (innerColorSteps[s]?.vertexIndex === vertexIdx) {
        return COLORS[innerColorSteps[s].color];
      }
    }

    return UNCOLORED;
  };

  const getVertexColorName = (vertexIdx: number): string | null => {
    const vertex = config.vertices[vertexIdx];

    if (vertex.isRing) {
      const ringIdx = config.vertices
        .slice(0, vertexIdx + 1)
        .filter((v) => v.isRing).length - 1;
      return COLOR_NAMES[config.ringColors[ringIdx]];
    }

    if (animStep < 0) return null;

    for (let s = animStep; s >= 0; s--) {
      if (innerColorSteps[s]?.vertexIndex === vertexIdx) {
        return COLOR_NAMES[innerColorSteps[s].color];
      }
    }

    return null;
  };

  return (
    <div className="bg-card rounded-xl shadow-md p-6">
      {/* Navigation */}
      <div className="flex items-center justify-between mb-4">
        <ActionButton onClick={handlePrev} size="default">
          Previous
        </ActionButton>
        <span className="text-sm font-medium text-muted-foreground">
          Configuration {configIndex + 1} of {CONFIGURATIONS.length}
        </span>
        <ActionButton onClick={handleNext} size="default">
          Next
        </ActionButton>
      </div>

      {/* Config name and description */}
      <h3 className="text-lg font-semibold text-foreground mb-2">
        {config.name}
      </h3>
      <p className="text-sm text-foreground/80 mb-2">
        {config.description}
      </p>
      <p className="text-sm text-muted-foreground mb-4">
        Counting colorings that differ only by renaming colors once, this ring has{' '}
        {directExtensions.total} possible colorings. {directExtensions.extend} extend directly;
        the other {directExtensions.total - directExtensions.extend} need Kempe chain swaps first.
      </p>

      {/* Animation controls */}
      <div className="flex items-center gap-3 mb-4">
        <ActionButton primary size="default" onClick={isPlaying ? stopAnimation : playAnimation}>
          {isPlaying ? 'Stop' : 'Play Animation'}
        </ActionButton>
        <ActionButton
          onClick={() => {
            stopAnimation();
            setAnimStep(-1);
          }}
          size="default"
        >
          Reset
        </ActionButton>
        <span className="text-sm text-muted-foreground">
          {animStep < 0
            ? 'Ring vertices pre-colored. Press play to color inner vertices.'
            : animStep < totalSteps - 1
              ? `Step ${animStep + 1} of ${totalSteps}: coloring inner vertex...`
              : 'Complete -- all inner vertices colored successfully.'}
        </span>
      </div>

      {/* SVG Graph */}
      <div className="w-full overflow-hidden rounded-lg border border-border">
        <svg viewBox="0 0 500 370" className="w-full h-auto bg-card">
          {/* Edges */}
          {config.edges.map((edge, idx) => (
            <line
              key={`edge-${idx}`}
              x1={config.vertices[edge.from].x}
              y1={config.vertices[edge.from].y}
              x2={config.vertices[edge.to].x}
              y2={config.vertices[edge.to].y}
              stroke="#6b7280"
              strokeWidth={1.5}
              className="dark:stroke-gray-500"
            />
          ))}

          {/* Vertices */}
          {config.vertices.map((vertex, idx) => {
            const fillColor = getVertexColor(idx);
            const colorName = getVertexColorName(idx);
            const isAnimating =
              !vertex.isRing &&
              animStep >= 0 &&
              innerColorSteps[animStep]?.vertexIndex === idx;

            return (
              <g key={`vertex-${idx}`}>
                {/* Pulse effect for currently animating vertex */}
                {isAnimating && (
                  <circle
                    cx={vertex.x}
                    cy={vertex.y}
                    r={24}
                    fill="none"
                    stroke={fillColor}
                    strokeWidth={2}
                    opacity={0.5}
                  >
                    <animate
                      attributeName="r"
                      values="20;30;20"
                      dur="1.5s"
                      repeatCount="indefinite"
                    />
                    <animate
                      attributeName="opacity"
                      values="0.6;0;0.6"
                      dur="1.5s"
                      repeatCount="indefinite"
                    />
                  </circle>
                )}
                <circle
                  cx={vertex.x}
                  cy={vertex.y}
                  r={vertex.isRing ? 18 : 20}
                  fill={fillColor}
                  stroke={vertex.isRing ? '#374151' : '#1e3a5f'}
                  strokeWidth={vertex.isRing ? 2 : 2.5}
                  className="transition-all duration-500"
                />
                <text
                  x={vertex.x}
                  y={vertex.y}
                  textAnchor="middle"
                  dominantBaseline="central"
                  className="text-xs font-bold pointer-events-none select-none"
                  fill="white"
                >
                  {vertex.label}
                </text>
                {/* Color label below vertex */}
                {colorName && (
                  <text
                    x={vertex.x}
                    y={vertex.y + (vertex.isRing ? 30 : 33)}
                    textAnchor="middle"
                    className="text-[10px] pointer-events-none select-none"
                    fill="#6b7280"
                  >
                    {colorName}
                  </text>
                )}
              </g>
            );
          })}

          {/* Legend */}
          <g transform="translate(10, 340)">
            <circle cx={10} cy={0} r={6} fill={UNCOLORED} stroke="#374151" strokeWidth={1} />
            <text x={22} y={4} className="text-[10px]" fill="#6b7280">
              = Ring (pre-colored)
            </text>
            <circle cx={130} cy={0} r={7} fill={UNCOLORED} stroke="#1e3a5f" strokeWidth={1.5} />
            <text x={143} y={4} className="text-[10px]" fill="#6b7280">
              = Inner (to be colored)
            </text>
          </g>
        </svg>
      </div>

      <p className="mt-3 text-xs text-muted-foreground">
        Ring vertices start pre-colored. Click &quot;Play Animation&quot; to watch the inner
        vertices get colored one by one, extending the ring coloring inward. Use Previous/Next
        to browse different reducible configurations.
      </p>
    </div>
  );
}
