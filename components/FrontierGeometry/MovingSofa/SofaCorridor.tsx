'use client';

import React, { useEffect, useMemo, useState } from 'react';
import {
  DemoControls,
  DemoFrame,
  DemoNote,
  DemoStat,
  LabeledSlider,
  OptionGroup,
  ToggleButton,
} from '@/components/shared/DemoControls';
import {
  HAMMERSLEY_RADIUS,
  carveSofa,
  hammersleyArea,
  hammersleyPath,
  refinePath,
  sofaArea,
} from '@/lib/frontier-geometry/sofa';
import { INK, useCanvas2D } from '../shared/useCanvas2D';
import { drawSofa, renderSofa, type SofaImage } from './sofaImage';
import { drawHallway, motionAt } from './sofaMotion';

/**
 * Hammersley's family of sofas going round the corner. Each is two quarter
 * discs and a block of width 2r with a half-disc of radius r bitten out of
 * it; r = 0 is the plain half-disc of area π/2, and r = 2/π gives Hammersley's
 * 1968 record 2/π + π/2 ≈ 2.2074.
 */

const HEIGHT = 420;

export function SofaCorridor() {
  const [preset, setPreset] = useState<'disc' | 'hammersley' | 'custom'>('hammersley');
  const [radius, setRadius] = useState(HAMMERSLEY_RADIUS);
  const [tau, setTau] = useState(0.2);
  const [playing, setPlaying] = useState(true);
  const [image, setImage] = useState<SofaImage | null>(null);

  const r = preset === 'disc' ? 0 : preset === 'hammersley' ? HAMMERSLEY_RADIUS : radius;
  const path = useMemo(() => hammersleyPath(r, 60), [r]);
  const area = useMemo(() => sofaArea(path, 400), [path]);

  useEffect(() => {
    setImage(renderSofa(carveSofa(refinePath(path, 4), 500), '#fb923c'));
  }, [path]);

  useEffect(() => {
    if (!playing) return;
    let frame = 0;
    let last = 0;
    const tick = (time: number) => {
      const dt = last ? Math.min((time - last) / 1000, 0.05) : 0;
      last = time;
      setTau((t) => (t + dt * 0.33) % 3);
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [playing]);

  const canvasRef = useCanvas2D(
    (ctx, width, height) => {
      ctx.fillStyle = INK.background;
      ctx.fillRect(0, 0, width, height);
      const uMin = -5.2;
      const uMax = 1.5;
      const vMin = -3.6;
      const vMax = 1.5;
      const S = Math.min(width / (uMax - uMin), height / (vMax - vMin));
      const X0 = (width - S * (uMax - uMin)) / 2 - S * uMin;
      const Y0 = (height - S * (vMax - vMin)) / 2 + S * vMax;
      const worldToScreen = new DOMMatrix([S, 0, 0, -S, X0, Y0]);

      drawHallway(ctx, worldToScreen, 8, { fill: 'rgba(148, 163, 184, 0.08)', wall: INK.muted, width: 2 });
      if (image) {
        const sofaToScreen = worldToScreen.multiply(motionAt(path, tau));
        drawSofa(ctx, image, sofaToScreen, 0.92);
      }
      ctx.fillStyle = INK.muted;
      ctx.font = '11px ui-sans-serif, system-ui';
      ctx.fillText('hallway width 1', X0 + S * 1.08, Y0 - S * 0.45);
    },
    [image, path, tau]
  );

  return (
    <DemoFrame>
      <canvas ref={canvasRef} className="block w-full" style={{ height: HEIGHT }} aria-label="A sofa moving around a right-angled corner" />
      <DemoControls>
        <OptionGroup
          aria-label="Sofa"
          options={[
            { value: 'disc', label: 'Half-disc' },
            { value: 'hammersley', label: 'Hammersley (r = 2/π)' },
            { value: 'custom', label: 'Choose r' },
          ]}
          value={preset}
          onValueChange={setPreset}
        />
        {preset === 'custom' && (
          <LabeledSlider
            label="Radius r of the bite"
            value={radius}
            min={0}
            max={1}
            step={0.01}
            onValueChange={setRadius}
            displayValue={radius.toFixed(2)}
          />
        )}
        <LabeledSlider
          label="Progress round the corner"
          value={tau}
          min={0}
          max={3}
          step={0.01}
          onValueChange={(v) => {
            setPlaying(false);
            setTau(v);
          }}
          displayValue={tau < 1 ? 'sliding in' : tau < 2 ? `turning ${(((tau - 1) * 90) | 0)}°` : 'sliding out'}
        />
        <div className="flex flex-wrap items-center gap-2">
          <ToggleButton pressed={playing} onPressedChange={setPlaying}>
            {playing ? 'Pause' : 'Play'}
          </ToggleButton>
        </div>
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={area.toFixed(4)} label="area (measured)" />
          <DemoStat value={hammersleyArea(r).toFixed(4)} label="2r + π/2 − πr²/2" />
          <DemoStat value={r.toFixed(3)} label="bite radius r" />
        </div>
        <DemoNote>
          The bite is what makes room for the inner corner: as the sofa turns, the corner traces
          exactly that half-circle. Wider blocks gain area linearly but lose it quadratically to the
          bite, which is why the best r is 2/π.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
