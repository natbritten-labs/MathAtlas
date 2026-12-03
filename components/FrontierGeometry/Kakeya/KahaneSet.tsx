'use client';

import React, { useMemo, useState } from 'react';
import {
  DemoControls,
  DemoFrame,
  DemoNote,
  DemoStat,
  LabeledSlider,
} from '@/components/shared/DemoControls';
import { kahaneArea, kahaneQuads, kahaneWitness } from '@/lib/frontier-geometry/kakeya';
import { INK, useCanvas2D } from '../shared/useCanvas2D';

/**
 * Kahane's Besicovitch set. Take the middle-half Cantor set C on the bottom
 * edge and a half-size copy on the top edge, and join every point below to
 * every point above. At each stage the set keeps a full-height segment in
 * every direction of the fan — drag the direction and the segment is always
 * there — yet its area keeps falling, and in the limit it is zero.
 */

const HEIGHT = 400;
const MAX_STAGE = 7;
const areaCache = new Map<number, number>();

function areaOf(k: number): number {
  if (!areaCache.has(k)) areaCache.set(k, kahaneArea(k, 256));
  return areaCache.get(k)!;
}

export function KahaneSet() {
  const [stage, setStage] = useState(3);
  const [offset, setOffset] = useState(-0.3);

  const quads = useMemo(() => kahaneQuads(stage), [stage]);
  const areas = useMemo(() => {
    const out: number[] = [];
    for (let k = 0; k <= stage; k++) out.push(areaOf(k));
    return out;
  }, [stage]);
  const witness = useMemo(() => kahaneWitness(offset), [offset]);

  const canvasRef = useCanvas2D(
    (ctx, width, height) => {
      ctx.fillStyle = INK.background;
      ctx.fillRect(0, 0, width, height);
      const chartWidth = Math.min(220, width * 0.3);
      const plotWidth = width - chartWidth - 30;
      const S = Math.min(plotWidth / 1.25, height - 70);
      const ox = 20 + (plotWidth - S * 1.1) / 2 + S * 0.05;
      const oy = height - 30;
      const X = (x: number) => ox + x * S;
      const Y = (y: number) => oy - y * S;

      ctx.fillStyle = INK.accent;
      ctx.globalAlpha = stage >= 6 ? 0.9 : 0.75;
      ctx.beginPath();
      for (const q of quads) {
        ctx.moveTo(X(q.bottom[0]), Y(0));
        ctx.lineTo(X(q.bottom[1]), Y(0));
        ctx.lineTo(X(q.top[1]), Y(1));
        ctx.lineTo(X(q.top[0]), Y(1));
        ctx.closePath();
      }
      ctx.fill();
      ctx.globalAlpha = 1;

      // the segment in the chosen direction
      ctx.strokeStyle = INK.cool;
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(X(witness.x), Y(0));
      ctx.lineTo(X(witness.y / 2), Y(1));
      ctx.stroke();
      for (const [x, y] of [
        [witness.x, 0],
        [witness.y / 2, 1],
      ] as const) {
        ctx.fillStyle = INK.cool;
        ctx.beginPath();
        ctx.arc(X(x), Y(y), 4, 0, 2 * Math.PI);
        ctx.fill();
      }

      // area per stage
      const left = width - chartWidth;
      const top = 30;
      const bottom = height - 40;
      const barW = (chartWidth - 20) / (MAX_STAGE + 1);
      ctx.fillStyle = INK.muted;
      ctx.font = '11px ui-sans-serif, system-ui';
      ctx.fillText('area at each stage', left, top - 10);
      areas.forEach((a, k) => {
        const h = (a / 0.75) * (bottom - top);
        ctx.fillStyle = k === stage ? INK.accent : INK.accentSoft;
        ctx.fillRect(left + k * barW, bottom - h, barW - 3, h);
        ctx.fillStyle = INK.muted;
        ctx.fillText(String(k), left + k * barW + barW / 2 - 3, bottom + 14);
      });
    },
    [quads, witness, areas, stage]
  );

  return (
    <DemoFrame>
      <canvas ref={canvasRef} className="block w-full" style={{ height: HEIGHT }} aria-label="Stages of Kahane's Besicovitch set with a highlighted segment" />
      <DemoControls>
        <div className="grid gap-4 sm:grid-cols-2">
          <LabeledSlider label="Stage" value={stage} min={0} max={MAX_STAGE} onValueChange={setStage} displayValue={`${stage} (${4 ** stage} pieces)`} />
          <LabeledSlider
            label="Direction (run per unit rise)"
            value={offset}
            min={-1}
            max={0.5}
            step={0.001}
            onValueChange={setOffset}
            displayValue={offset.toFixed(3)}
          />
        </div>
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={areas[stage].toFixed(4)} label="area at this stage" />
          <DemoStat value={`${((1 - areas[stage] / 0.75) * 100).toFixed(0)}%`} label="lost since stage 0" />
          <DemoStat value="0" label="area in the limit" />
        </div>
        <DemoNote>
          The blue segment joins a Cantor point below to a Cantor point above, so it survives every
          stage. The pieces multiply by four each time while the area only creeps down, yet in the
          limit it is zero. The fan spans about 72°, so three copies turned by 60° cover every
          direction.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
