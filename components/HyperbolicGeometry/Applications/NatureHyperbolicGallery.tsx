'use client';

import React, { useRef, useEffect, useState, useCallback } from 'react';

const VIZ_WIDTH = 200;
const VIZ_HEIGHT = 120;

interface NatureExample {
  title: string;
  description: string;
  ruffleAmplitude: number;
  ruffleFrequency: number;
  baseColor: string;
  accentColor: string;
}

const EXAMPLES: NatureExample[] = [
  {
    title: 'Coral Reefs',
    description:
      'Reef-building corals maximize surface area for nutrient absorption by growing in hyperbolic forms. The ruffled, folded shapes of brain coral and lettuce coral are physical realizations of negative Gaussian curvature.',
    ruffleAmplitude: 18,
    ruffleFrequency: 8,
    baseColor: '#818cf8',
    accentColor: '#4f46e5',
  },
  {
    title: 'Lettuce & Kale Leaves',
    description:
      'The curly edges of lettuce, kale, and other leafy greens arise because the leaf margin grows faster than the interior. This differential growth rate forces the edge into a hyperbolic surface, creating the characteristic ruffled shape.',
    ruffleAmplitude: 14,
    ruffleFrequency: 12,
    baseColor: '#34d399',
    accentColor: '#059669',
  },
  {
    title: 'Sea Slugs (Nudibranchs)',
    description:
      'Many nudibranch species sport elaborate, ruffled cerata and mantles that follow hyperbolic geometry. These structures increase surface area for gas exchange while creating stunning visual displays for camouflage and warning.',
    ruffleAmplitude: 20,
    ruffleFrequency: 6,
    baseColor: '#f472b6',
    accentColor: '#db2777',
  },
];

function RuffledEdgeViz({
  example,
  isDark,
}: {
  example: NatureExample;
  isDark: boolean;
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  const draw = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.fillStyle = isDark ? '#1f2937' : '#f9fafb';
    ctx.fillRect(0, 0, VIZ_WIDTH, VIZ_HEIGHT);

    const centerY = VIZ_HEIGHT / 2;
    const margin = 10;

    // Draw the ruffled edge: y = A(x) * sin(k * x) where A increases toward edges
    const steps = 200;
    for (let pass = 0; pass < 3; pass++) {
      const yOffset = (pass - 1) * 20;
      const amplitudeScale = 0.5 + pass * 0.25;

      ctx.beginPath();
      for (let i = 0; i <= steps; i++) {
        const t = i / steps;
        const x = margin + t * (VIZ_WIDTH - 2 * margin);

        // Amplitude increases toward the edges (mimicking negative curvature)
        const edgeFactor = 4 * t * (1 - t); // 0 at edges, 1 at center
        const amplitudeGrowth = 1 + (1 - edgeFactor) * 2;
        const amplitude =
          example.ruffleAmplitude * amplitudeScale * amplitudeGrowth * 0.4;

        const freq = example.ruffleFrequency + pass * 2;
        const y =
          centerY + yOffset + amplitude * Math.sin(freq * t * Math.PI * 2);

        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }

      ctx.strokeStyle =
        pass === 1 ? example.accentColor : example.baseColor;
      ctx.lineWidth = pass === 1 ? 2.5 : 1.5;
      ctx.globalAlpha = pass === 1 ? 1 : 0.5;
      ctx.stroke();
      ctx.globalAlpha = 1;
    }

    // Label
    ctx.fillStyle = isDark ? '#6b7280' : '#9ca3af';
    ctx.font = '9px sans-serif';
    ctx.textAlign = 'right';
    ctx.fillText('ruffled edge simulation', VIZ_WIDTH - 5, VIZ_HEIGHT - 5);
  }, [example, isDark]);

  useEffect(() => {
    draw();
  }, [draw]);

  return (
    <canvas
      ref={canvasRef}
      width={VIZ_WIDTH}
      height={VIZ_HEIGHT}
      className="w-full rounded"
      style={{ imageRendering: 'auto' }}
    />
  );
}

export function NatureHyperbolicGallery() {
  const [isDark, setIsDark] = useState(false);

  useEffect(() => {
    const mql = window.matchMedia('(prefers-color-scheme: dark)');
    setIsDark(mql.matches || document.documentElement.classList.contains('dark'));
    const handler = () => {
      setIsDark(mql.matches || document.documentElement.classList.contains('dark'));
    };
    mql.addEventListener('change', handler);
    const observer = new MutationObserver(() => {
      setIsDark(document.documentElement.classList.contains('dark'));
    });
    observer.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ['class'],
    });
    return () => {
      mql.removeEventListener('change', handler);
      observer.disconnect();
    };
  }, []);

  return (
    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
      {EXAMPLES.map((example) => (
        <div
          key={example.title}
          className="rounded-lg border border-border overflow-hidden bg-card"
        >
          <div className="p-0">
            <RuffledEdgeViz example={example} isDark={isDark} />
          </div>
          <div className="p-4 space-y-2">
            <h3
              className="text-sm font-semibold"
              style={{ color: example.accentColor }}
            >
              {example.title}
            </h3>
            <p className="text-xs text-foreground/80 leading-relaxed">
              {example.description}
            </p>
          </div>
        </div>
      ))}
    </div>
  );
}
