'use client';

import React, { useEffect, useRef, useState } from 'react';
import {
  ActionButton,
  DemoControls,
  DemoFrame,
  DemoNote,
  DemoStat,
  ToggleButton,
} from '@/components/shared/DemoControls';
import {
  GERVER_AREA,
  HAMMERSLEY_AREA,
  HAMMERSLEY_RADIUS,
  KALLUS_ROMIK_BOUND,
  carveSofa,
  hammersleyPath,
  improvePath,
  refinePath,
  sofaArea,
  type SofaPath,
} from '@/lib/frontier-geometry/sofa';
import { mulberry32 } from '@/lib/frontier-geometry/rupert';
import { INK, useCanvas2D } from '../shared/useCanvas2D';
import { drawSofa, renderSofa, type SofaImage } from './sofaImage';
import { fillMathText } from '@/lib/math-text';

/**
 * Improve on Hammersley by hand — or rather, by hill climbing. The search
 * nudges the inner corner's track with smooth random bumps and keeps any nudge
 * that lets a bigger sofa through. It climbs most of the way from Hammersley's
 * 2.2074 toward Gerver's 2.2195, and never past it: Baek's 2024 theorem says it
 * cannot.
 */

const HEIGHT = 360;
const SAMPLES = 45;
const ROWS = 260;
const STEPS_PER_FRAME = 6;
const SCHEDULE = 6000;
const CHART_MIN = 2.2;
const CHART_MAX = 2.225;

interface SearchView {
  path: SofaPath;
  area: number;
  iterations: number;
  accepted: number;
  history: number[];
}

function initial(): SearchView {
  const path = hammersleyPath(HAMMERSLEY_RADIUS, SAMPLES);
  const area = sofaArea(path, ROWS);
  return { path, area, iterations: 0, accepted: 0, history: [area] };
}

export function SofaSearch() {
  const [running, setRunning] = useState(false);
  const [view, setView] = useState<SearchView>(initial);
  const [image, setImage] = useState<SofaImage | null>(null);
  const [baseImage, setBaseImage] = useState<SofaImage | null>(null);
  const randRef = useRef(mulberry32(2));
  const lastDrawn = useRef(-1);

  useEffect(() => {
    const base = renderSofa(carveSofa(refinePath(hammersleyPath(HAMMERSLEY_RADIUS, SAMPLES), 4), 400), '#38bdf8');
    setBaseImage(base);
  }, []);

  useEffect(() => {
    if (lastDrawn.current >= 0 && view.accepted === lastDrawn.current) return;
    lastDrawn.current = view.accepted;
    setImage(renderSofa(carveSofa(refinePath(view.path, 4), 400), '#fb923c'));
  }, [view.accepted, view.path]);

  useEffect(() => {
    if (!running) return;
    let frame = 0;
    const tick = () => {
      setView((v) => {
        let { path, area, iterations, accepted } = v;
        for (let i = 0; i < STEPS_PER_FRAME; i++) {
          const scale = 0.03 * Math.max(0.05, 1 - iterations / SCHEDULE);
          const step = improvePath(path, area, randRef.current, scale, ROWS);
          path = step.path;
          area = step.area;
          iterations++;
          if (step.accepted) accepted++;
        }
        const history = iterations % 30 < STEPS_PER_FRAME ? [...v.history, area] : v.history;
        return { path, area, iterations, accepted, history };
      });
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [running]);

  const canvasRef = useCanvas2D(
    (ctx, width, height) => {
      ctx.fillStyle = INK.background;
      ctx.fillRect(0, 0, width, height);
      const split = width > 640 ? width * 0.55 : width;
      const sofaHeight = width > 640 ? height : height * 0.55;

      // the sofa, with Hammersley's outline underneath
      const S = Math.min(split / 5, sofaHeight / 2.2);
      const sofaToScreen = new DOMMatrix([S, 0, 0, -S, split / 2, sofaHeight / 2 + S * 0.55]);
      if (baseImage) drawSofa(ctx, baseImage, sofaToScreen, 0.45);
      if (image) drawSofa(ctx, image, sofaToScreen, 0.85);
      ctx.fillStyle = INK.muted;
      ctx.font = '11px ui-sans-serif, system-ui';
      ctx.fillText('orange: current sofa   blue: Hammersley', 12, sofaHeight - 12);

      // the area chart
      const left = width > 640 ? split + 40 : 46;
      const top = width > 640 ? 24 : sofaHeight + 12;
      const right = width - 16;
      const bottom = height - 28;
      const Y = (a: number) => bottom - ((a - CHART_MIN) / (CHART_MAX - CHART_MIN)) * (bottom - top);
      ctx.strokeStyle = INK.grid;
      ctx.strokeRect(left, top, right - left, bottom - top);
      const ref = (a: number, label: string, colour: string) => {
        ctx.strokeStyle = colour;
        ctx.setLineDash([4, 4]);
        ctx.beginPath();
        ctx.moveTo(left, Y(a));
        ctx.lineTo(right, Y(a));
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.fillStyle = colour;
        ctx.textAlign = 'right';
        fillMathText(ctx, label, right - 4, Y(a) - 4);
        ctx.textAlign = 'left';
      };
      ref(GERVER_AREA, `Gerver ${GERVER_AREA.toFixed(4)} (optimal)`, INK.good);
      ref(HAMMERSLEY_AREA, `Hammersley ${HAMMERSLEY_AREA.toFixed(4)}`, INK.cool);
      ctx.fillStyle = INK.muted;
      fillMathText(ctx, `Kallus–Romik bound ${KALLUS_ROMIK_BOUND} is far above`, left + 4, top + 14);

      const h = view.history;
      if (h.length > 1) {
        ctx.strokeStyle = INK.accent;
        ctx.lineWidth = 2;
        ctx.beginPath();
        h.forEach((a, i) => {
          const x = left + (i / Math.max(h.length - 1, 1)) * (right - left);
          if (i) ctx.lineTo(x, Y(a));
          else ctx.moveTo(x, Y(a));
        });
        ctx.stroke();
        ctx.lineWidth = 1;
      }
      ctx.fillStyle = INK.muted;
      ctx.fillText('area as the search runs →', left + 4, bottom + 18);
    },
    [image, baseImage, view.history]
  );

  const closed = ((view.area - HAMMERSLEY_AREA) / (GERVER_AREA - HAMMERSLEY_AREA)) * 100;

  return (
    <DemoFrame>
      <canvas ref={canvasRef} className="block w-full" style={{ height: HEIGHT }} aria-label="A sofa being improved by a search, with its area over time" />
      <DemoControls>
        <div className="flex flex-wrap gap-2">
          <ToggleButton pressed={running} onPressedChange={setRunning}>
            {running ? 'Searching…' : 'Search for a bigger sofa'}
          </ToggleButton>
          <ActionButton
            onClick={() => {
              setRunning(false);
              randRef.current = mulberry32(2);
              lastDrawn.current = -1;
              setView(initial());
            }}
          >
            Back to Hammersley
          </ActionButton>
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={view.area.toFixed(4)} label="area of the current sofa" />
          <DemoStat value={`${Math.max(0, closed).toFixed(0)}%`} label="of the gap to Gerver closed" />
          <DemoStat value={view.iterations.toLocaleString()} label="nudges tried" />
          <DemoStat value={view.accepted} label="nudges kept" />
        </div>
        <DemoNote>
          Areas are measured by slicing the sofa into thin strips and checking the hallway at {SAMPLES * 2}{' '}
          angles, with a correction for the slivers between them; they are good to about three
          decimal places. Gerver’s sofa is bounded by eighteen curve pieces, and a blind search will
          not reproduce all of them.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
