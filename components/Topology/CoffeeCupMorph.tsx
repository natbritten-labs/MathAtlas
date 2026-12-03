'use client';

import React, { useState, useEffect } from 'react';
import { Play, Pause, RotateCcw } from 'lucide-react';

/**
 * Demo 1: Coffee Cup ↔ Donut Transformation
 * The classic topology demonstration showing homeomorphism
 */
export function CoffeeCupMorph() {
  const [progress, setProgress] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [direction, setDirection] = useState<'forward' | 'reverse'>('forward');

  // Animation loop
  useEffect(() => {
    if (!isPlaying) return;

    const interval = setInterval(() => {
      setProgress((prev) => {
        const newProgress = direction === 'forward' ? prev + 1 : prev - 1;

        // Auto-reverse at endpoints
        if (newProgress >= 100) {
          setDirection('reverse');
          return 100;
        } else if (newProgress <= 0) {
          setDirection('forward');
          return 0;
        }

        return newProgress;
      });
    }, 30); // Update every 30ms for smooth animation

    return () => clearInterval(interval);
  }, [isPlaying, direction]);

  const handlePlayPause = () => {
    setIsPlaying(!isPlaying);
  };

  const handleReset = () => {
    setProgress(0);
    setDirection('forward');
    setIsPlaying(false);
  };

  // Interpolation between coffee cup and donut shapes
  const t = progress / 100; // Normalized 0-1

  return (
    <div>
      {/* Visualization Area */}
      <div className="bg-gradient-to-br from-purple-50 to-pink-50 dark:from-purple-950 dark:to-pink-950 rounded-lg p-8 mb-6 min-h-[300px] flex items-center justify-center">
        <svg
          viewBox="0 0 400 300"
          className="w-full max-w-md h-auto"
          aria-label="Coffee cup morphing into donut animation"
        >
          {/* Coffee Cup (t=0) morphs into Donut (t=1) */}
          <g transform="translate(200, 150)">
            {/* Main body - transitions from cup to torus */}
            {t < 0.5 ? (
              // Coffee cup shape
              <g>
                {/* Cup body */}
                <ellipse
                  cx="0"
                  cy="20"
                  rx={60 + t * 40}
                  ry={80 - t * 40}
                  fill="#8B4513"
                  opacity="0.3"
                />
                <path
                  d={`M ${-60 - t * 20} 0
                      Q ${-60 - t * 20} ${60 - t * 30}, 0 ${80 - t * 40}
                      Q ${60 + t * 20} ${60 - t * 30}, ${60 + t * 20} 0
                      L ${50 + t * 15} -10
                      Q ${50 + t * 15} ${50 - t * 30}, 0 ${70 - t * 40}
                      Q ${-50 - t * 15} ${50 - t * 30}, ${-50 - t * 15} -10 Z`}
                  fill="#D2691E"
                  stroke="#8B4513"
                  strokeWidth="2"
                />

                {/* Handle */}
                <path
                  d={`M ${70 + t * 30} 10
                      Q ${90 + t * 40} 10, ${90 + t * 40} 40
                      Q ${90 + t * 40} 70, ${70 + t * 30} 70
                      L ${70 + t * 30} 60
                      Q ${80 + t * 35} 60, ${80 + t * 35} 40
                      Q ${80 + t * 35} 20, ${70 + t * 30} 20 Z`}
                  fill="none"
                  stroke="#8B4513"
                  strokeWidth="8"
                  opacity={1 - t * 2}
                />
              </g>
            ) : (
              // Donut (torus) shape
              <g>
                {/* Outer circle */}
                <circle
                  cx="0"
                  cy="0"
                  r={90}
                  fill="none"
                  stroke="#8B4513"
                  strokeWidth="40"
                  opacity="0.8"
                />
                {/* Inner hole (lighter) */}
                <circle
                  cx="0"
                  cy="0"
                  r={50}
                  fill="#FFF8DC"
                  opacity="0.6"
                />
                {/* Frosting effect */}
                <circle
                  cx="0"
                  cy="0"
                  r={90}
                  fill="none"
                  stroke="#D2691E"
                  strokeWidth="35"
                  opacity="0.9"
                />
                {/* Sprinkles */}
                {[...Array(12)].map((_, i) => {
                  const angle = (i / 12) * Math.PI * 2;
                  const x = Math.cos(angle) * 90;
                  const y = Math.sin(angle) * 90;
                  return (
                    <line
                      key={i}
                      x1={x - 5}
                      y1={y}
                      x2={x + 5}
                      y2={y}
                      stroke={['#FF1493', '#00CED1', '#FFD700', '#FF69B4'][i % 4]}
                      strokeWidth="3"
                      strokeLinecap="round"
                      transform={`rotate(${i * 30} ${x} ${y})`}
                    />
                  );
                })}
              </g>
            )}
          </g>
        </svg>
      </div>

      {/* Progress Bar */}
      <div className="mb-6">
        <div className="flex items-center justify-between mb-2">
          <span className="text-sm font-medium text-foreground/80">
            Coffee Cup
          </span>
          <span className="text-sm font-medium text-module">
            {progress}%
          </span>
          <span className="text-sm font-medium text-foreground/80">
            Donut
          </span>
        </div>
        <div className="w-full bg-muted rounded-full h-3 overflow-hidden">
          <div
            className="bg-gradient-to-r from-purple-500 to-pink-500 h-full rounded-full transition-all duration-300"
            style={{ width: `${progress}%` }}
          />
        </div>
      </div>

      {/* Controls */}
      <div className="flex items-center justify-center gap-4">
        <button
          onClick={handlePlayPause}
          className="flex items-center gap-2 px-6 py-3 bg-purple-600 hover:bg-primary/90 dark:bg-purple-500 dark:hover:bg-purple-600 text-white font-semibold rounded-lg transition-colors"
          aria-label={isPlaying ? 'Pause animation' : 'Play animation'}
        >
          {isPlaying ? (
            <>
              <Pause className="w-5 h-5" />
              Pause
            </>
          ) : (
            <>
              <Play className="w-5 h-5" />
              Play
            </>
          )}
        </button>

        <button
          onClick={handleReset}
          className="flex items-center gap-2 px-6 py-3 bg-gray-200 hover:bg-gray-300 dark:bg-gray-700 dark:hover:bg-gray-600 text-foreground font-semibold rounded-lg transition-colors"
          aria-label="Reset animation"
        >
          <RotateCcw className="w-5 h-5" />
          Reset
        </button>
      </div>

    </div>
  );
}
