'use client';

import React, { useState } from 'react';
import { DemoCallout, DemoControls, DemoNote, DemoStat, ToggleButton } from '@/components/shared/DemoControls';
import { MILESTONES, PQ_SHARE, decimalYear, formatDate } from '@/lib/crypto/status';
import { INK, disc, drawAxes, label, makePlot, pointerPos, useCanvas } from '../shared/canvas';
import { Key, Legend } from '../shared/ui';
import { Dark, SMALL, Source } from './shared';

/**
 * The share of traffic to Cloudflare using post-quantum key agreement, drawn only where a Cloudflare
 * post gives a dated figure: no curve is fitted between or beyond them. "Over" and "under" figures are
 * drawn as arrows. Faint lines mark browser releases that switched it on. Tap a point for its source.
 */

const X0 = 2023.75;
const X1 = 2027;
const MARGIN = { left: 44, right: 14, top: 16, bottom: 36 };
const POINTS = PQ_SHARE.map((p) => ({ ...p, t: decimalYear(p.date) }));
const RELEASES = MILESTONES.filter((m) => m.category === 'browsers' && decimalYear(m.date) >= X0).map((m) => ({ ...m, t: decimalYear(m.date) }));

export function AdoptionPanel() {
  const [selected, setSelected] = useState(POINTS.length - 1);
  const [showReleases, setShowReleases] = useState(true);

  const plotFor = (w: number, h: number) => makePlot(w, h, [X0, X1], [0, 100], MARGIN);
  const ref = useCanvas(
    (ctx, w, h) => {
      const plot = plotFor(w, h);
      drawAxes(ctx, plot, [2024, 2025, 2026, 2027], [0, 25, 50, 75, 100], { xLabel: 'date', yLabel: 'share (%)', fmtY: (v) => `${v}%` });
      if (showReleases) {
        RELEASES.forEach((r, i) => {
          const x = plot.x(r.t);
          ctx.strokeStyle = 'rgba(56, 189, 248, 0.35)';
          ctx.setLineDash([3, 3]);
          ctx.beginPath();
          ctx.moveTo(x, plot.top);
          ctx.lineTo(x, plot.top + plot.height);
          ctx.stroke();
          ctx.setLineDash([]);
          const short = r.title.split(':')[0].replace(' and macOS 26', '');
          label(ctx, short, x + 3, plot.top + 10 + (i % 3) * 12, INK.plain, 'left', SMALL);
        });
      }
      POINTS.forEach((p, i) => {
        const x = plot.x(p.t);
        const y = plot.y(p.percent);
        const isSel = i === selected;
        const colour = INK.public;
        const room = p.bound === 'over' ? y - plot.top : plot.top + plot.height - y;
        if (p.bound !== 'about' && room > 20) {
          const dir = p.bound === 'over' ? -1 : 1;
          ctx.strokeStyle = colour;
          ctx.fillStyle = colour;
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.moveTo(x, y);
          ctx.lineTo(x, y + dir * 16);
          ctx.stroke();
          ctx.beginPath();
          ctx.moveTo(x - 4, y + dir * 12);
          ctx.lineTo(x, y + dir * 18);
          ctx.lineTo(x + 4, y + dir * 12);
          ctx.closePath();
          ctx.fill();
          ctx.lineWidth = 1;
        }
        disc(ctx, x, y, isSel ? 7 : 5, colour);
        if (isSel) {
          ctx.strokeStyle = INK.text;
          ctx.lineWidth = 1.5;
          ctx.beginPath();
          ctx.arc(x, y, 10, 0, 2 * Math.PI);
          ctx.stroke();
          ctx.lineWidth = 1;
        }
        const text = `${p.bound === 'over' ? '>' : p.bound === 'under' ? '<' : '≈'}${p.percent}%`;
        label(ctx, text, x + (p.t > 2026.3 ? -9 : 9), y + (p.bound === 'under' ? -10 : 0), INK.text, p.t > 2026.3 ? 'right' : 'left', SMALL);
      });
    },
    [selected, showReleases],
  );

  const p = POINTS[selected];
  const first = POINTS[0];
  const last = POINTS[POINTS.length - 1];

  return (
    <>
      <Dark>
        <canvas
          ref={ref}
          className="h-[280px] w-full cursor-pointer rounded-md"
          aria-label="Share of traffic to Cloudflare using post-quantum key agreement, sourced points only"
          onClick={(e) => {
            const [px, py] = pointerPos(e);
            const plot = plotFor(e.currentTarget.clientWidth, e.currentTarget.clientHeight);
            let best = -1;
            let bestD = 30;
            POINTS.forEach((q, i) => {
              const d = Math.hypot(plot.x(q.t) - px, plot.y(q.percent) - py);
              if (d < bestD) {
                bestD = d;
                best = i;
              }
            });
            if (best >= 0) setSelected(best);
          }}
        />
        <Legend>
          <Key colour={INK.public}>a figure stated in a Cloudflare post (arrows: “over” or “under”)</Key>
          {showReleases && (
            <Key colour={INK.plain} dashed>
              browser releases that turned it on
            </Key>
          )}
        </Legend>
      </Dark>
      <DemoControls>
        <div className="flex flex-wrap items-center gap-2">
          {POINTS.map((q, i) => (
            <ToggleButton key={q.date} pressed={i === selected} onPressedChange={() => setSelected(i)}>
              {formatDate(q.date).replace(/^\d+ /, '')}
            </ToggleButton>
          ))}
          <ToggleButton pressed={showReleases} onPressedChange={setShowReleases}>
            Show browser releases
          </ToggleButton>
        </div>
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={`${p.bound === 'over' ? 'over ' : p.bound === 'under' ? 'under ' : 'about '}${p.percent}%`} label={formatDate(p.date)} tone="emerald" />
          <DemoStat value={`${first.percent}% → ${last.percent}%`} label={`${formatDate(first.date)} to ${formatDate(last.date)}`} />
          <DemoStat value={`${100 - last.percent}%`} label="still classical, about (latest figure)" />
        </div>
        <DemoCallout>
          <strong>{formatDate(p.date)}:</strong> {p.measure}. <Source url={p.url} />
          {selected === 1 ? ' Then almost all of it came from Chrome’s trial on 10% of users.' : ''}
        </DemoCallout>
        <DemoNote>
          Only dated figures from Cloudflare’s own posts are drawn, and the joins between them are left out on purpose. The measures differ a little (TLS 1.3
          connections, human traffic, browser traffic, client support), as each point says; they are one network’s view, not the whole web’s.
        </DemoNote>
      </DemoControls>
    </>
  );
}
