'use client';

import React, { useMemo, useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { Key, Legend } from '@/components/Mechanics/Rotation/shared';
import { LITTLEWOOD_PAIRS, orbitPoints, splitById } from '@/lib/diophantine/littlewood';
import { INK, disc, drawCurve, label, makePlot, useCanvas } from '../shared/canvas';

/**
 * The orbit (qα, qβ) on the torus, centred on the integer point. Littlewood’s product is small when
 * the point lands in the cross-shaped region ‖x‖·‖y‖ < c/q around the axes. The rose curve is the
 * edge of that region for the largest q shown (the narrowest); teal points are the q with
 * q‖qα‖‖qβ‖ < c, so those from small q can lie outside it.
 */

const Q_MAX = 20_000;

export function TorusOrbit() {
  const [pairId, setPairId] = useState(LITTLEWOOD_PAIRS[0].id);
  const [logQ, setLogQ] = useState(3);
  const [logC, setLogC] = useState(-1);
  const pair = LITTLEWOOD_PAIRS.find((p) => p.id === pairId) ?? LITTLEWOOD_PAIRS[0];
  const all = useMemo(() => orbitPoints(splitById(pair.a), splitById(pair.b), Q_MAX), [pair]);
  const Q = Math.round(10 ** logQ);
  const c = 10 ** logC;

  const hits = useMemo(() => {
    const out: { q: number; x: number; y: number; v: number }[] = [];
    for (let i = 0; i < Q; i++) {
      const [fx, fy] = all[i];
      const x = fx > 0.5 ? fx - 1 : fx;
      const y = fy > 0.5 ? fy - 1 : fy;
      const v = (i + 1) * Math.abs(x) * Math.abs(y);
      if (v < c) out.push({ q: i + 1, x, y, v });
    }
    return out;
  }, [all, Q, c]);

  const ref = useCanvas(
    (ctx, width, height) => {
      const side = Math.min(width, height);
      const ox = (width - side) / 2;
      const plot = makePlot(side, side, [-0.5, 0.5], [-0.5, 0.5], { left: 8, right: 8, top: 8, bottom: 8 });
      ctx.save();
      ctx.translate(ox, 0);
      ctx.strokeStyle = INK.axis;
      ctx.strokeRect(plot.left, plot.top, plot.width, plot.height);
      ctx.strokeStyle = INK.grid;
      ctx.beginPath();
      ctx.moveTo(plot.x(0), plot.top);
      ctx.lineTo(plot.x(0), plot.top + plot.height);
      ctx.moveTo(plot.left, plot.y(0));
      ctx.lineTo(plot.left + plot.width, plot.y(0));
      ctx.stroke();
      const r = Q > 3000 ? 0.8 : Q > 300 ? 1.2 : 2;
      for (let i = 0; i < Q; i++) {
        const [fx, fy] = all[i];
        const x = fx > 0.5 ? fx - 1 : fx;
        const y = fy > 0.5 ? fy - 1 : fy;
        disc(ctx, plot.x(x), plot.y(y), r, INK.muted);
      }
      // the region |x|·|y| < c/Q, one branch per quadrant
      const k = c / Q;
      for (const [sx, sy] of [
        [1, 1],
        [1, -1],
        [-1, 1],
        [-1, -1],
      ]) {
        const pts: [number, number][] = [];
        for (let t = 0; t <= 200; t++) {
          const x = Math.max(k / 0.5, 1e-9) * Math.pow(0.5 / Math.max(k / 0.5, 1e-9), t / 200);
          const y = k / x;
          if (y <= 0.5) pts.push([sx * x, sy * y]);
        }
        drawCurve(ctx, plot, pts, INK.bound, 1.5);
      }
      for (const h of hits) disc(ctx, plot.x(h.x), plot.y(h.y), 3, INK.convergent);
      label(ctx, 'centre: qα and qβ both whole', plot.left + 6, plot.top + plot.height - 10, INK.dim);
      ctx.restore();
    },
    [all, Q, c, hits]
  );

  return (
    <DemoFrame>
      <div className="grid gap-4 p-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,240px)]">
        <canvas ref={ref} className="h-[320px] w-full rounded" role="img" aria-label="The orbit of q alpha and q beta on the torus" />
        <div className="grid grid-cols-2 content-start gap-3">
          <DemoStat value={Q.toLocaleString('en-US')} label="points shown, q = 1 … Q" />
          <DemoStat value={hits.length} label={`q with q‖qα‖‖qβ‖ < ${c.toPrecision(2)}`} tone="teal" />
          <DemoStat value={hits.length ? hits[hits.length - 1].q.toLocaleString('en-US') : '—'} label="the largest such q" />
        </div>
      </div>
      <DemoControls>
        <OptionGroup aria-label="pair" value={pairId} onValueChange={setPairId} options={LITTLEWOOD_PAIRS.map((p) => ({ value: p.id, label: p.label }))} />
        <LabeledSlider label="Q (log scale)" min={1} max={Math.log10(Q_MAX)} step={0.01} value={logQ} displayValue={Q.toLocaleString('en-US')} onValueChange={setLogQ} />
        <LabeledSlider label="c (log scale)" min={-3} max={0} step={0.01} value={logC} displayValue={c.toPrecision(2)} onValueChange={setLogC} tone="rose" />
        <Legend>
          <Key colour={INK.muted}>(qα, qβ) mod 1</Key>
          <Key colour={INK.convergent}>q‖qα‖‖qβ‖ &lt; c</Key>
          <Key colour={INK.bound}>edge of ‖x‖·‖y‖ = c/Q, the narrowest cross</Key>
        </Legend>
        <DemoCallout tone={hits.length ? 'teal' : undefined}>
          {hits.length
            ? `${hits.length} of the first ${Q.toLocaleString('en-US')} points land inside their own cross for c = ${c.toPrecision(2)}: point q counts when ‖x‖·‖y‖ < c/q. The rose curves show the narrowest of these crosses, for q = ${Q.toLocaleString('en-US')}, so teal points from smaller q can sit outside them. The cross thins as q grows, but the orbit fills the torus evenly and keeps finding it. Littlewood’s conjecture says that for every c, however small, this count grows without end.`
            : `No point among the first ${Q.toLocaleString('en-US')} lands in the cross for c = ${c.toPrecision(2)}. Raise Q: for these pairs the computer always finds one eventually, though no one can prove it must for every pair.`}
        </DemoCallout>
        <DemoNote>
          The square is the torus: its edges wrap around, and the centre is where qα and qβ are both whole numbers. Being close to either axis makes one of
          ‖qα‖, ‖qβ‖ small, and the product only needs one of them to be small enough.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
