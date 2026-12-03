'use client';

import React, { useEffect, useRef, useState } from 'react';
import {
  ActionButton,
  DemoCallout,
  DemoControls,
  DemoFrame,
  DemoNote,
  DemoStat,
  OptionGroup,
  ToggleButton,
} from '@/components/shared/DemoControls';
import {
  SOLIDS,
  mulberry32,
  searchStep,
  shadows,
  startSearch,
  type SearchState,
  type SolidId,
  type Vec2,
} from '@/lib/frontier-geometry/rupert';
import { INK, useCanvas2D } from '../shared/useCanvas2D';
import { MathText } from '@/components/shared/MathText';

/**
 * Rupert's property as a shadow puzzle. The blue polygon is the shadow of the
 * solid in one orientation, the orange one the shadow of a second copy. The
 * solid passes through itself exactly when some pair of orientations puts the
 * orange shadow strictly inside the blue one. The search climbs the Nieuwland
 * number — how much the orange shadow could be enlarged and still fit — and
 * restarts from random orientations whenever it stalls.
 */

const HEIGHT = 380;
const STEPS_PER_FRAME = 6;
const CLIMB_LENGTH = 220;

export function ShadowSearch() {
  const [solidId, setSolidId] = useState<SolidId>('cube');
  const [running, setRunning] = useState(false);
  const [view, setView] = useState<{ state: SearchState; best: number; restarts: number }>(() => {
    const rand = mulberry32(11);
    const state = startSearch(SOLIDS.cube.vertices, rand);
    return { state, best: state.score, restarts: 1 };
  });
  const randRef = useRef(mulberry32(11));
  const climbRef = useRef(0);

  const vertices = SOLIDS[solidId].vertices;

  const restart = (id: SolidId) => {
    randRef.current = mulberry32(11);
    climbRef.current = 0;
    const state = startSearch(SOLIDS[id].vertices, randRef.current);
    setView({ state, best: state.score, restarts: 1 });
  };

  useEffect(() => {
    if (!running) return;
    let frame = 0;
    const tick = () => {
      setView((v) => {
        let { state, best, restarts } = v;
        for (let i = 0; i < STEPS_PER_FRAME; i++) {
          state = searchStep(vertices, state, randRef.current);
          climbRef.current++;
          if (climbRef.current > CLIMB_LENGTH || state.step < 1e-5) {
            best = Math.max(best, state.score);
            state = startSearch(vertices, randRef.current);
            climbRef.current = 0;
            restarts++;
          }
        }
        return { state, best: Math.max(best, state.score), restarts };
      });
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [running, vertices]);

  const { outer, inner, scale } = shadows(vertices, view.state.current);
  const fits = scale > 1 + 1e-9;

  const canvasRef = useCanvas2D(
    (ctx, width, height) => {
      ctx.fillStyle = INK.background;
      ctx.fillRect(0, 0, width, height);
      const s = Math.min(width, height) * 0.4;
      const cx = width / 2;
      const cy = height / 2;
      const path = (poly: Vec2[]) => {
        ctx.beginPath();
        poly.forEach(([x, y], i) => (i === 0 ? ctx.moveTo(cx + x * s, cy - y * s) : ctx.lineTo(cx + x * s, cy - y * s)));
        ctx.closePath();
      };
      path(outer);
      ctx.fillStyle = INK.coolSoft;
      ctx.fill();
      ctx.strokeStyle = INK.cool;
      ctx.lineWidth = 2;
      ctx.stroke();

      path(inner);
      ctx.fillStyle = fits ? 'rgba(52, 211, 153, 0.25)' : 'rgba(251, 146, 60, 0.18)';
      ctx.fill();
      ctx.strokeStyle = fits ? INK.good : INK.accent;
      ctx.lineWidth = 2;
      ctx.stroke();

      // the largest copy of the inner shadow that fits, dashed
      if (Number.isFinite(scale) && scale > 0) {
        path(inner.map(([x, y]) => [x * scale, y * scale]));
        ctx.setLineDash([5, 5]);
        ctx.strokeStyle = INK.text;
        ctx.lineWidth = 1;
        ctx.stroke();
        ctx.setLineDash([]);
      }
      ctx.fillStyle = INK.muted;
      ctx.font = '11px ui-sans-serif, system-ui';
      ctx.fillText('blue: shadow of the solid   orange: shadow of its twin   dashed: largest twin shadow that fits', 12, height - 12);
    },
    [outer, inner, scale, fits]
  );

  return (
    <DemoFrame>
      <canvas ref={canvasRef} className="block w-full" style={{ height: HEIGHT }} aria-label="Two shadows of the same solid, one trying to fit inside the other" />
      <DemoControls>
        <OptionGroup
          aria-label="Solid"
          options={(Object.keys(SOLIDS) as SolidId[]).map((id) => ({ value: id, label: SOLIDS[id].name }))}
          value={solidId}
          onValueChange={(id) => {
            setSolidId(id);
            restart(id);
          }}
        />
        <div className="flex flex-wrap gap-2">
          <ToggleButton pressed={running} onPressedChange={setRunning}>
            {running ? 'Searching…' : 'Search for a passage'}
          </ToggleButton>
          <ActionButton onClick={() => restart(solidId)}>Reset</ActionButton>
        </div>
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={Number.isFinite(scale) ? scale.toFixed(4) : '—'} label="this pair: largest fit" />
          <DemoStat value={view.best.toFixed(4)} label="best found (needs > 1)" />
          <DemoStat value={view.restarts} label="random restarts" />
        </div>
        <DemoCallout>
          <MathText>{view.best > 1 + 1e-6
            ? `Found a passage: the ${SOLIDS[solidId].name.toLowerCase()}'s twin fits with ${((view.best - 1) * 100).toFixed(2)}% to spare, so it can pass through a tunnel bored in the ${SOLIDS[solidId].name.toLowerCase()}.`
            : solidId === 'noperthedron'
              ? 'The search creeps up to 1 — two identical shadows — and never past it. Steininger and Yurkevich proved no orientation pair ever does better.'
              : 'No passage yet. Let the search run.'}</MathText>
        </DemoCallout>
        <DemoNote>
          A random hill climb, restarted every few hundred steps. It finds the cube’s passage near
          Nieuwland’s 3√2/4 ≈ 1.0607 within seconds; the dodecahedron and icosahedron only clear 1 by
          about 1%.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
