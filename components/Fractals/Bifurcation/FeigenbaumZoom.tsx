'use client';

import React, { useMemo, useState } from 'react';
import { DemoControls, DemoFrame, DemoStat, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { ALPHA, DELTA, MAPS_1D, gapRatios, superstable } from '@/lib/fractals/maps1d';
import { CanvasBox, DemoCallout, INK, line, useCanvas } from '../shared/kit';
import { paintDiagram } from './diagram';

const LEVELS = 11;

/** Shrink the view by Feigenbaum's two numbers and the diagram comes back, whichever map it belongs to. */
export function FeigenbaumZoom() {
  const [id, setId] = useState<(typeof MAPS_1D)[number]['id']>('logistic');
  const [level, setLevel] = useState(0);
  const map = MAPS_1D.find((m) => m.id === id)!;
  const facts = useMemo(() => {
    const r = superstable(map, LEVELS);
    const n = r.length - 1;
    return { r, ratios: gapRatios(r), limit: r[n] + (r[n] - r[n - 1]) / (DELTA - 1) };
  }, [map]);
  const { r, ratios, limit } = facts;

  const view = useMemo(() => {
    // The first view reaches from just before the first doubling to as far past the limit.
    const reach = 1.35 * (limit - r[1]) / DELTA ** level;
    const first = { logistic: 0.36, sine: 0.36, quadratic: 1.3 }[map.id];
    // The branch through the turning point lies on alternate sides at each level.
    const tall = (first / ALPHA ** level) * (level % 2 ? -1 : 1) * (map.id === 'quadratic' ? -1 : 1);
    const mid = map.peak + 0.25 * tall;
    return { r0: limit - reach, r1: limit + 0.8 * reach, x0: mid - tall, x1: mid + tall };
  }, [map, r, limit, level]);
  const picture = useMemo(() => paintDiagram(map, view, 640, 400, 500, 1200 + 300 * 2 ** level), [map, view, level]);

  const ref = useCanvas((ctx, w, h) => {
    if (picture) ctx.drawImage(picture, 0, 0, w, h);
    const X = (v: number) => ((v - view.r0) / (view.r1 - view.r0)) * w;
    line(ctx, X(limit), 0, X(limit), h, INK.exact, 1, [4, 4]);
    ctx.font = '11px ui-sans-serif, system-ui, sans-serif';
    ctx.textAlign = 'center';
    r.forEach((v, k) => {
      if (X(v) < 4 || X(v) > X(limit) - 16) return;
      line(ctx, X(v), 0, X(v), h, INK.pointSoft, 1);
      ctx.fillStyle = INK.point;
      ctx.fillText(`${2 ** k}`, X(v), h - 8);
    });
    // The part that the next view enlarges.
    const next = [limit - (limit - view.r0) / DELTA, limit + (view.r1 - limit) / DELTA];
    const middle = map.peak;
    const Y = (v: number) => h - ((v - view.x0) / (view.x1 - view.x0)) * h;
    const tall = -(view.x1 - view.x0) / 2 / ALPHA;
    const ys = [Y(middle + 0.25 * tall - tall), Y(middle + 0.25 * tall + tall)];
    ctx.strokeStyle = INK.other;
    ctx.lineWidth = 1.5;
    ctx.strokeRect(X(next[0]), Math.min(...ys), X(next[1]) - X(next[0]), Math.abs(ys[1] - ys[0]));
  }, [picture, view, limit, r, map]);

  return (
    <DemoFrame>
      <CanvasBox>
        <canvas ref={ref} className="block h-72 w-full sm:h-96" role="img" aria-label={`Bifurcation diagram of the ${map.name.toLowerCase()} near its limit, magnified ${level} times over`} />
      </CanvasBox>
      <DemoControls>
        <OptionGroup aria-label="Map" value={id} onValueChange={setId} options={MAPS_1D.map((m) => ({ value: m.id, label: m.formula }))} />
        <LabeledSlider label="Times magnified" displayValue={level ? `${level}: ×${(DELTA ** level).toPrecision(3)} across, ×${(ALPHA ** level).toPrecision(3)} up` : '0'} value={level} min={0} max={6} onValueChange={setLevel} />
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="text-muted-foreground">
              <tr><th className="py-1 pr-3 font-normal">cycle</th><th className="py-1 pr-3 font-normal">{map.symbol} at its calmest</th><th className="py-1 pr-3 font-normal">gap ÷ next gap</th></tr>
            </thead>
            <tbody className="font-mono">
              {r.slice(0, 8).map((v, k) => (
                <tr key={k} className="border-t border-white/5">
                  <td className="py-1 pr-3 text-amber-300">{2 ** k}</td>
                  <td className="py-1 pr-3">{v.toFixed(8).replace('-', '−')}</td>
                  <td className="py-1 pr-3">{k > 0 && k <= ratios.length ? ratios[k - 1].toFixed(5) : ''}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <DemoStat value={ratios[ratios.length - 1].toFixed(5)} label={`last ratio measured, for ${map.formula}`} tone="amber" />
          <DemoStat value={DELTA.toFixed(5) + '…'} label="Feigenbaum’s δ" />
        </div>
        <DemoCallout>
          {level === 0
            ? 'The sky frame marks what the next step will enlarge, turned upside down. Magnify, and compare the new picture with this one.'
            : `Magnified ${level} ${level === 1 ? 'time' : 'times'}, and the picture has come back almost unchanged. Switch to another formula: the values of ${map.symbol} are different, and the pattern and the ratio are the same.`}
        </DemoCallout>
      </DemoControls>
    </DemoFrame>
  );
}
