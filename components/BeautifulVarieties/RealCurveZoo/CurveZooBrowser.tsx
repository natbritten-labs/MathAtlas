'use client';

import React, { useState, useMemo, useRef, useEffect } from 'react';
import { ZOO, sampleImplicitCurve, type ZooSpecimen } from '@/lib/beautiful-varieties/real-curves';
import { RangeInput } from '@/components/shared/DemoControls';

/** Draw f = 0 on a canvas via marching squares. */
function drawCurve(
  canvas: HTMLCanvasElement,
  f: (x: number, y: number) => number,
  extent: number,
  size: number,
  lineWidth: number,
  resolution: number
): void {
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  ctx.clearRect(0, 0, size, size);
  ctx.fillStyle = '#0a0a1a';
  ctx.fillRect(0, 0, size, size);

  // axes
  ctx.strokeStyle = '#1f2937';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(0, size / 2);
  ctx.lineTo(size, size / 2);
  ctx.moveTo(size / 2, 0);
  ctx.lineTo(size / 2, size);
  ctx.stroke();

  const segments = sampleImplicitCurve(f, -extent, extent, -extent, extent, resolution);
  const px = (x: number) => ((x + extent) / (2 * extent)) * size;
  const py = (y: number) => size - ((y + extent) / (2 * extent)) * size;

  ctx.strokeStyle = '#e879f9';
  ctx.lineWidth = lineWidth;
  ctx.lineCap = 'round';
  ctx.beginPath();
  for (const [a, b] of segments) {
    ctx.moveTo(px(a.x), py(a.y));
    ctx.lineTo(px(b.x), py(b.y));
  }
  ctx.stroke();
}

function Thumbnail({
  specimen,
  active,
  onClick,
}: {
  specimen: ZooSpecimen;
  active: boolean;
  onClick: () => void;
}) {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    if (!ref.current) return;
    drawCurve(
      ref.current,
      specimen.f(specimen.param?.initial ?? 1),
      specimen.extent,
      132,
      1.5,
      120
    );
  }, [specimen]);

  return (
    <button
      onClick={onClick}
      className={`group rounded-lg border p-1.5 transition-all ${
        active
          ? 'border-fuchsia-500 ring-2 ring-fuchsia-500/40'
          : 'border-border hover:border-fuchsia-400'
      }`}
    >
      <canvas ref={ref} width={132} height={132} className="rounded" />
      <div
        className={`text-[11px] mt-1 leading-tight ${
          active
            ? 'text-module font-semibold'
            : 'text-muted-foreground'
        }`}
      >
        {specimen.name}
      </div>
    </button>
  );
}

/**
 * A browser for classical real plane curves — the zoo specimens, each drawn
 * from its implicit equation by marching squares.
 */
export function CurveZooBrowser({ className = '' }: { className?: string }) {
  const [selectedId, setSelectedId] = useState(ZOO[0].id);
  const specimen = useMemo(
    () => ZOO.find((z) => z.id === selectedId) ?? ZOO[0],
    [selectedId]
  );
  const [param, setParam] = useState(specimen.param?.initial ?? 1);
  const mainRef = useRef<HTMLCanvasElement>(null);

  // Reset the parameter when the specimen changes
  useEffect(() => {
    setParam(specimen.param?.initial ?? 1);
  }, [specimen]);

  useEffect(() => {
    if (!mainRef.current) return;
    drawCurve(mainRef.current, specimen.f(param), specimen.extent, 420, 2.4, 300);
  }, [specimen, param]);

  return (
    <div className={`space-y-4 ${className}`}>
      <div className="flex flex-col lg:flex-row gap-5">
        <div className="rounded-lg border border-border bg-gray-950 p-2 mx-auto shrink-0">
          <canvas ref={mainRef} width={420} height={420} className="rounded" />
        </div>

        <div className="flex-1 space-y-3">
          <div className="bg-primary/10 border border-fuchsia-200 dark:border-fuchsia-900 rounded-md p-4">
            <div className="flex flex-wrap items-baseline gap-x-3 mb-1">
              <span className="text-base font-semibold text-module">
                {specimen.name}
              </span>
              <span className="text-xs px-2 py-0.5 rounded-full bg-primary/10 text-module">
                degree {specimen.degree}
              </span>
            </div>
            <div className="font-mono text-xs text-foreground/80 mb-2">
              {specimen.equation}
            </div>
            <p className="text-sm text-foreground/80">{specimen.story}</p>
          </div>

          {specimen.param && (
            <div className="bg-muted/50 rounded-md p-4">
              <label className="block text-sm font-medium text-foreground/80 mb-1">
                {specimen.param.label} = {param.toFixed(2)}
              </label>
              <RangeInput
                min={specimen.param.min}
                max={specimen.param.max}
                step={specimen.param.step}
                value={param}
                onChange={(e) => setParam(Number(e.target.value))}
                className="w-full"
              />
              {specimen.id === 'cassini' && (
                <p className="text-xs text-muted-foreground mt-2">
                  Watch the transition: below b = 1 the curve is two separate ovals, above it a
                  single peanut. At exactly <strong>b = 1</strong> the two ovals touch and you get
                  the lemniscate — one curve, one singular point, the moment of the crossing.
                </p>
              )}
            </div>
          )}
        </div>
      </div>

      <div className="grid grid-cols-3 sm:grid-cols-4 lg:grid-cols-8 gap-2">
        {ZOO.map((z) => (
          <Thumbnail
            key={z.id}
            specimen={z}
            active={z.id === selectedId}
            onClick={() => setSelectedId(z.id)}
          />
        ))}
      </div>

      <p className="text-xs text-muted-foreground">
        Every one of these is the zero set of a polynomial in x and y — no trigonometry, no
        parametrisation, just an equation. The petals, cusps, loops, and ovals are all consequences
        of algebra. Cusps are where the curve is singular, which is why the astroid and deltoid
        need higher degree than their smooth-looking outlines suggest.
      </p>
    </div>
  );
}
