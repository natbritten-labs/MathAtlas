'use client';

import React, { useState, useMemo } from 'react';
import { log10ThetaShape, log10ExponentialLowerBound } from '@/lib/ramsey/growth';
import { RangeInput, ToggleButton } from '@/components/shared/DemoControls';
import { MathText } from '@/components/shared/MathText';

/**
 * The mechanism behind the 2026 lower bound, in schematic form.
 *
 * Classical constructions blow a colouring up by replacing each vertex with a
 * copy of itself and spending a fresh palette on the edges between blocks.
 * That doubles the palette every time it squares the size, which is exactly an
 * exponential answer.
 *
 * The 2026 construction is recursive in the same spirit but far more frugal
 * with colour: it reuses a palette across many blocks at once, guided by a
 * combinatorial design, so the size grows much faster than the palette does.
 * Being stingy with colours is the whole game, and it is what turns c^k into
 * k^Theta(k).
 *
 * WHAT THIS IS NOT: the real construction involves saturated matrices and a
 * careful separation argument that this animation does not attempt. What is
 * faithful here is the shape — blocks nesting, and a palette that grows more
 * slowly than the structure it colours.
 */

type Mode = 'classical' | 'frugal';

interface Stage {
  stage: number;
  vertices: number;
  colours: number;
}

function buildStages(mode: Mode, steps: number): Stage[] {
  const stages: Stage[] = [{ stage: 0, vertices: 5, colours: 2 }];
  for (let i = 1; i <= steps; i++) {
    const previous = stages[i - 1];
    if (mode === 'classical') {
      // Square the size, double the palette.
      stages.push({
        stage: i,
        vertices: previous.vertices * previous.vertices,
        colours: previous.colours * 2,
      });
    } else {
      // Square the size, but spend only a few extra colours, because one
      // palette is reused across many blocks at once.
      stages.push({
        stage: i,
        vertices: previous.vertices * previous.vertices,
        colours: previous.colours + i + 1,
      });
    }
  }
  return stages;
}

export function PaletteConstruction() {
  const [mode, setMode] = useState<Mode>('frugal');
  const [depth, setDepth] = useState(2);

  const stages = useMemo(() => buildStages(mode, 4), [mode]);
  const current = stages[depth];

  // Nested block diagram: depth levels of subdivision.
  const renderBlocks = (level: number, x: number, y: number, size: number): React.ReactElement[] => {
    if (level === 0) {
      return [
        <rect
          key={`${x}-${y}-${size}`}
          x={x}
          y={y}
          width={size}
          height={size}
          rx={size * 0.18}
          className="fill-rose-500/70"
        />,
      ];
    }
    const out: React.ReactElement[] = [];
    const cell = size / 2.4;
    const gap = (size - cell * 2) / 3;
    for (let i = 0; i < 2; i++) {
      for (let j = 0; j < 2; j++) {
        out.push(
          ...renderBlocks(
            level - 1,
            x + gap + i * (cell + gap),
            y + gap + j * (cell + gap),
            cell,
          ),
        );
      }
    }
    out.push(
      <rect
        key={`frame-${x}-${y}-${size}`}
        x={x}
        y={y}
        width={size}
        height={size}
        rx={size * 0.08}
        fill="none"
        stroke={level === depth ? '#fbbf24' : '#64748b'}
        strokeWidth={level === depth ? 1.6 : 0.7}
        opacity={level === depth ? 0.95 : 0.45}
      />,
    );
    return out;
  };

  const log10Size = Math.log10(current.vertices);
  const shapeAtK = (k: number) =>
    mode === 'frugal' ? log10ThetaShape(k) : log10ExponentialLowerBound(k, 5 ** 0.5);

  return (
    <div className="rounded-xl border border-border bg-card overflow-hidden">
      <div className="grid md:grid-cols-2">
        <div className="p-4 bg-[#12070c]">
          <svg viewBox="0 0 200 200" className="w-full" style={{ maxHeight: 300 }}>
            {renderBlocks(Math.min(depth, 3), 6, 6, 188)}
          </svg>
        </div>

        <div className="p-4 space-y-3">
          <div className="flex flex-wrap gap-2">
            <ToggleButton
              pressed={mode === 'classical'}
              onPressedChange={() => setMode('classical')}
            >
              Classical blow-up
            </ToggleButton>
            <ToggleButton pressed={mode === 'frugal'} onPressedChange={() => setMode('frugal')}>
              Frugal with colour
            </ToggleButton>
          </div>

          <div className="flex items-center gap-3">
            <label className="text-xs text-muted-foreground shrink-0">Rounds</label>
            <RangeInput
              min={0}
              max={4}
              step={1}
              value={depth}
              onChange={(e) => setDepth(parseInt(e.target.value, 10))}
              className="flex-1"
            />
            <span className="text-xs font-mono text-muted-foreground w-6 text-right">
              {depth}
            </span>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <div className="text-lg font-bold font-mono text-module">
                <MathText>{log10Size < 6
                  ? current.vertices.toLocaleString()
                  : `10^${log10Size.toFixed(1)}`}</MathText>
              </div>
              <div className="text-[10px] text-muted-foreground">vertices</div>
            </div>
            <div>
              <div className="text-lg font-bold font-mono text-amber-600 dark:text-amber-400">
                {current.colours}
              </div>
              <div className="text-[10px] text-muted-foreground">colours spent</div>
            </div>
          </div>

          <div className="rounded-lg bg-muted/50 p-3">
            <p className="text-xs text-foreground/80">
              {mode === 'classical' ? (
                <>
                  Every round squares the number of vertices and{' '}
                  <strong>doubles</strong> the palette. Size and palette grow at
                  the same rate, so the vertex count is only exponential in the
                  number of colours — which is precisely where the lower bound
                  sat for decades.
                </>
              ) : (
                <>
                  Every round squares the number of vertices but spends only a{' '}
                  <strong>few extra colours</strong>, because one palette serves
                  many blocks at once. The structure outruns the palette, and
                  the vertex count becomes superexponential in the colours used.
                </>
              )}
            </p>
          </div>

          <div className="text-xs text-muted-foreground">
            <span className="font-mono">
              at k = 1000: 10^<MathText>{shapeAtK(1000).toFixed(0)}</MathText>
            </span>{' '}
            vertices under this growth shape
          </div>
        </div>
      </div>

      <div className="p-4 border-t border-border">
        <p className="text-xs text-muted-foreground">
          A schematic, not the proof. The published construction assembles its
          colourings from combinatorial designs and needs a careful argument
          that no triangle survives the assembly — none of which is animated
          here. What this does show honestly is the idea the proof turns on:
          growth beats the palette only if you are miserly with colour, and being
          miserly is what takes the answer from c<sup>k</sup> up to k<sup>Θ(k)</sup>.
        </p>
      </div>
    </div>
  );
}
