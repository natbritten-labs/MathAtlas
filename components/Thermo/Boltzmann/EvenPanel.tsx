'use client';

import React, { useMemo, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoNote, DemoStat, LabeledSlider } from '@/components/shared/DemoControls';
import { fixed, sig } from '@/components/QFT/Vacuum/plot';
import { betaForMean, boltzmannShares, exchange, shareEntropy } from '@/lib/thermo/partition';
import { INK, disc, drawAxes, label, makePlot, useCanvas } from '../shared/canvas';
import { Key, Legend, clamp } from '../shared/ui';
import { line } from '../Gas/shared';
import { SMALL, useDrag } from '../SecondLaw/shared';

/** All the ways to spread a crowd over four levels with a given average energy: a map of their entropy, with its summit at Boltzmann's shares. */

const CELLS = 150;
const MAP = { left: 12, right: 12, top: 26, bottom: 14 };
const RAMP = [
  [12, 10, 40],
  [76, 29, 149],
  [167, 139, 250],
  [250, 232, 255],
];

function violet(t: number): [number, number, number] {
  const s = clamp(t, 0, 0.9999) * (RAMP.length - 1);
  const i = Math.floor(s);
  const f = s - i;
  return [0, 1, 2].map((c) => RAMP[i][c] + (RAMP[i + 1][c] - RAMP[i][c]) * f) as [number, number, number];
}

export function EvenPanel() {
  const [u, setU] = useState(0.8);
  const [move, setMove] = useState<[number, number]>([0.12, -0.02]);

  const best = useMemo(() => {
    const beta = betaForMean(4, u);
    return { beta, p: boltzmannShares(4, beta) };
  }, [u]);
  const summit = shareEntropy(best.p);

  // The corners of the region where no share is negative: where two of the four edges p = 0 cross inside the others.
  const bounds = useMemo(() => {
    const { p } = best;
    const edges = [
      [1, 0],
      [-2, 1],
      [1, -2],
      [0, 1],
    ];
    const corners: [number, number][] = [];
    for (let i = 0; i < 4; i++) {
      for (let j = 0; j < i; j++) {
        const det = edges[i][0] * edges[j][1] - edges[i][1] * edges[j][0];
        if (det === 0) continue;
        const a = (-p[i] * edges[j][1] + p[j] * edges[i][1]) / det;
        const b = (-p[j] * edges[i][0] + p[i] * edges[j][0]) / det;
        if (Math.min(...exchange(p, a, b)) > -1e-9) corners.push([a, b]);
      }
    }
    const as = corners.map((c) => c[0]);
    const bs = corners.map((c) => c[1]);
    const [aLo, aHi, bLo, bHi] = [Math.min(...as), Math.max(...as), Math.min(...bs), Math.max(...bs)];
    const padA = 0.04 * (aHi - aLo);
    const padB = 0.04 * (bHi - bLo);
    return { aLo: aLo - padA, aHi: aHi + padA, bLo: bLo - padB, bHi: bHi + padB };
  }, [best]);

  /** The nearest allowed move along the way from the summit. */
  const allowed = useMemo(() => {
    let k = 1;
    if (Math.min(...exchange(best.p, move[0], move[1])) < 0) {
      let lo = 0;
      let hi = 1;
      for (let i = 0; i < 40; i++) {
        const mid = (lo + hi) / 2;
        if (Math.min(...exchange(best.p, mid * move[0], mid * move[1])) < 0) hi = mid;
        else lo = mid;
      }
      k = lo;
    }
    return [k * move[0], k * move[1]] as [number, number];
  }, [best, move]);
  const p = exchange(best.p, allowed[0], allowed[1]).map((x) => Math.max(0, x));
  const S = shareEntropy(p);
  const fewer = 1000 * (summit - S) * Math.LOG10E;
  const away = Math.hypot(allowed[0], allowed[1]);

  const image = useMemo(() => {
    let least = Infinity;
    const values: number[] = [];
    for (let j = 0; j < CELLS; j++) {
      for (let i = 0; i < CELLS; i++) {
        const a = bounds.aLo + ((i + 0.5) / CELLS) * (bounds.aHi - bounds.aLo);
        const b = bounds.bHi - ((j + 0.5) / CELLS) * (bounds.bHi - bounds.bLo);
        const v = shareEntropy(exchange(best.p, a, b));
        values.push(v);
        if (v < least) least = v;
      }
    }
    return { values, least };
  }, [best, bounds]);

  const plotFor = (w: number, h: number) => makePlot(w, h, [bounds.aLo, bounds.aHi], [bounds.bLo, bounds.bHi], MAP);
  const mapRef = useCanvas(
    (ctx, w, h) => {
      const plot = plotFor(w, h);
      const cw = plot.width / CELLS;
      const ch = plot.height / CELLS;
      image.values.forEach((v, k) => {
        if (!Number.isFinite(v)) return;
        const t = (v - image.least) / Math.max(1e-9, summit - image.least);
        const band = Math.floor(t * 12) % 2 ? 0.9 : 1;
        const [r, g, b] = violet(0.15 + 0.85 * t * t);
        ctx.fillStyle = `rgb(${Math.round(r * band)}, ${Math.round(g * band)}, ${Math.round(b * band)})`;
        ctx.fillRect(plot.left + (k % CELLS) * cw, plot.top + Math.floor(k / CELLS) * ch, cw + 0.6, ch + 0.6);
      });
      label(ctx, 'entropy of every spread with this energy', w / 2, 12, INK.entropy, 'center', SMALL);
      const x0 = plot.x(0);
      const y0 = plot.y(0);
      line(ctx, x0 - 9, y0, x0 + 9, y0, INK.exact, 2.5);
      line(ctx, x0, y0 - 9, x0, y0 + 9, INK.exact, 2.5);
      disc(ctx, plot.x(allowed[0]), plot.y(allowed[1]), 8, INK.accent);
      ctx.strokeStyle = INK.background;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(plot.x(allowed[0]), plot.y(allowed[1]), 8, 0, 2 * Math.PI);
      ctx.stroke();
    },
    [image, allowed, bounds],
  );
  const drag = useDrag((x, y) => {
    const el = mapRef.current;
    if (!el) return;
    const plot = plotFor(el.clientWidth, el.clientHeight);
    const b = bounds.bLo + ((plot.top + plot.height - y) / plot.height) * (bounds.bHi - bounds.bLo);
    setMove([plot.xInv(x), b]);
  });

  const barRef = useCanvas(
    (ctx, w, h) => {
      const plot = makePlot(w, h, [-0.6, 3.6], [0, 1], { left: 58, right: 12, top: 26, bottom: 38 });
      drawAxes(ctx, plot, [0, 1, 2, 3], [0, 0.25, 0.5, 0.75, 1], { xLabel: 'level (energy in quanta)', yLabel: 'share of the crowd', fmtY: (v) => fixed(v, 2) });
      label(ctx, 'the spread you chose', plot.left + 6, 12, INK.accent, 'left', SMALL);
      const half = plot.width / 13;
      p.forEach((x, i) => {
        const y = plot.y(x);
        ctx.fillStyle = INK.accent;
        ctx.globalAlpha = 0.75;
        ctx.fillRect(plot.x(i) - half, y, 2 * half, plot.top + plot.height - y);
        ctx.globalAlpha = 1;
        line(ctx, plot.x(i) - half * 1.25, plot.y(best.p[i]), plot.x(i) + half * 1.25, plot.y(best.p[i]), INK.exact, 2.5, [5, 3]);
        label(ctx, fixed(x, 3), plot.x(i), y - 9, INK.text, 'center', SMALL);
      });
    },
    [allowed, best],
  );

  return (
    <div>
      <div className="grid sm:grid-cols-2" style={{ background: INK.background }}>
        <canvas
          ref={mapRef}
          className="h-[290px] w-full cursor-move touch-none"
          role="img"
          aria-label="A map of the entropy of every spread over four levels with the chosen average energy. Drag the point; the summit is Boltzmann’s."
          {...drag}
        />
        <canvas ref={barRef} className="h-[290px] w-full" role="img" aria-label={`Shares of the four levels: ${p.map((x) => fixed(x, 3)).join(', ')}.`} />
      </div>
      <DemoControls>
        <LabeledSlider label="Average energy per member, held fixed" value={u} displayValue={`${fixed(u, 2)} quanta`} min={0.1} max={1.45} step={0.05} onValueChange={setU} tone="orange" />
        <div className="flex flex-wrap gap-2">
          <ActionButton onClick={() => setMove([0, 0])}>Go to the summit</ActionButton>
          <ActionButton onClick={() => setMove([(2 * best.p[1] + best.p[2]) / 3, (best.p[1] + 2 * best.p[2]) / 3])}>Only the top and bottom</ActionButton>
          <ActionButton onClick={() => setMove([Math.max(0, 1 - u) - best.p[0], -best.p[3]])}>Bunched in the middle</ActionButton>
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={`${fixed(S, 4)} k`} label="entropy per member of this spread" tone="violet" />
          <DemoStat value={`${fixed(summit, 4)} k`} label="at the summit" tone="teal" />
          <DemoStat value={sig(1 / best.beta, 3)} label="kT at the summit, in quanta" tone="teal" />
          <DemoStat value={fewer < 0.3 ? 'about equal' : `1 to 10^{${fixed(fewer, 1)}}`} label="arrangements here against those at the summit, for a thousand members" />
        </div>
        <DemoCallout>
          {away < 0.015
            ? 'At the summit each level has the same factor fewer than the one below it. Any exchange that keeps the energy makes the spread a little less even.'
            : 'Every point of the map is a way to spread the crowd over the four levels with this same average energy. Nothing has been said about exponentials. Climb to the brightest point and read the bars.'}
        </DemoCallout>
        <Legend>
          <Key colour={INK.entropy}>entropy, −Σ p ln p</Key>
          <Key colour={INK.accent}>your spread</Key>
          <Key colour={INK.exact} dashed>
            Boltzmann’s shares, the summit
          </Key>
        </Legend>
        <DemoNote>
          Four levels 0, 1, 2 and 3 quanta up. Four shares, fixed in number and in energy, leave two directions to move in: across the map, two members of level 1 step apart, to 0 and 2;
          up it, two of level 2 step apart, to 1 and 3. Beyond the edges some share would be negative. The entropy is k times −Σ p ln p per member, and a thousand members at two spreads differ in
          arrangements by about e to the thousand times the difference.
        </DemoNote>
      </DemoControls>
    </div>
  );
}
