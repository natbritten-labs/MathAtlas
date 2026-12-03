'use client';

import React, { useEffect, useMemo, useState } from 'react';
import {
  DemoControls,
  DemoFrame,
  DemoNote,
  LabeledSlider,
  ToggleButton,
} from '@/components/shared/DemoControls';
import { HAMMERSLEY_RADIUS, carveSofa, hammersleyPath, refinePath } from '@/lib/frontier-geometry/sofa';
import { INK, useCanvas2D } from '../shared/useCanvas2D';
import { drawSofa, renderSofa, type SofaImage } from './sofaImage';
import { cornerAt, drawHallway, hallwayToSofa } from './sofaMotion';

/**
 * The same motion seen from the sofa. Now the sofa sits still and the hallway
 * turns around it; whatever the hallway ever leaves out is shaved off. The
 * sofa is the intersection of every hallway position — so choosing a sofa is
 * the same as choosing the path of the inner corner.
 */

const HEIGHT = 400;
const GHOSTS = 10;

export function CarvedByHallways() {
  const [t, setT] = useState(0.5);
  const [radius, setRadius] = useState(HAMMERSLEY_RADIUS);
  const [ghosts, setGhosts] = useState(true);
  const [image, setImage] = useState<SofaImage | null>(null);

  const path = useMemo(() => hammersleyPath(radius, 60), [radius]);

  useEffect(() => {
    setImage(renderSofa(carveSofa(refinePath(path, 4), 500), '#fb923c'));
  }, [path]);

  const canvasRef = useCanvas2D(
    (ctx, width, height) => {
      ctx.fillStyle = INK.background;
      ctx.fillRect(0, 0, width, height);
      const xMin = -2.6;
      const xMax = 2.6;
      const yMin = -1.1;
      const yMax = 1.9;
      const S = Math.min(width / (xMax - xMin), height / (yMax - yMin));
      const X0 = (width - S * (xMax - xMin)) / 2 - S * xMin;
      const Y0 = (height - S * (yMax - yMin)) / 2 + S * yMax;
      const sofaToScreen = new DOMMatrix([S, 0, 0, -S, X0, Y0]);

      if (ghosts) {
        for (let i = 0; i <= GHOSTS; i++) {
          const a = (i / GHOSTS) * (Math.PI / 2);
          drawHallway(ctx, sofaToScreen.multiply(hallwayToSofa(path, a)), 6, {
            wall: 'rgba(56, 189, 248, 0.16)',
            width: 1,
          });
        }
      }
      if (image) drawSofa(ctx, image, sofaToScreen, 0.9);

      drawHallway(ctx, sofaToScreen.multiply(hallwayToSofa(path, t)), 6, {
        fill: 'rgba(56, 189, 248, 0.10)',
        wall: INK.cool,
        width: 2,
      });

      // the inner corner's track
      ctx.strokeStyle = INK.text;
      ctx.setLineDash([3, 4]);
      ctx.lineWidth = 1;
      ctx.beginPath();
      path.forEach((p, i) => {
        const q = sofaToScreen.transformPoint(new DOMPoint(p.x, p.y));
        if (i) ctx.lineTo(q.x, q.y);
        else ctx.moveTo(q.x, q.y);
      });
      ctx.stroke();
      ctx.setLineDash([]);
      const c = cornerAt(path, t);
      const q = sofaToScreen.transformPoint(new DOMPoint(c.x, c.y));
      ctx.fillStyle = INK.cool;
      ctx.beginPath();
      ctx.arc(q.x, q.y, 4.5, 0, 2 * Math.PI);
      ctx.fill();
      ctx.fillStyle = INK.muted;
      ctx.font = '11px ui-sans-serif, system-ui';
      ctx.fillText('inner corner', q.x + 8, q.y + 14);
    },
    [image, path, t, ghosts]
  );

  return (
    <DemoFrame>
      <canvas ref={canvasRef} className="block w-full" style={{ height: HEIGHT }} aria-label="Hallway positions carving out a sofa, seen from the sofa" />
      <DemoControls>
        <LabeledSlider
          label="Hallway angle t"
          value={t}
          min={0}
          max={Math.PI / 2}
          step={0.005}
          onValueChange={setT}
          displayValue={`${((t * 180) / Math.PI).toFixed(0)}°`}
        />
        <LabeledSlider
          label="Radius of the corner's track"
          value={radius}
          min={0}
          max={1}
          step={0.01}
          onValueChange={setRadius}
          displayValue={radius.toFixed(2)}
        />
        <ToggleButton pressed={ghosts} onPressedChange={setGhosts}>
          Show earlier and later hallways
        </ToggleButton>
        <DemoNote>
          Hammersley’s corner runs along a half-circle, and by Thales’ theorem its two inner walls
          then always pass through the ends of the diameter. That is why the bite is a half-disc.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
