'use client';

import { useState } from 'react';
import { ActionButton, DemoControls, DemoFrame, DemoStat } from '@/components/shared/DemoControls';
import { corrected, HUBBLE_VALUES } from '@/lib/relativity/data/hubble';
import { Callout, clamp, disc, fmt, Grip, INK, Key, label, LabeledSlider, Legend, line, makePlot, Pair, Panel, polyline, SMALL, Stage } from '../shared/kit';

const COLOUR = { ruler: INK.home, ladder: INK.data, other: INK.exact } as const;
const early = HUBBLE_VALUES.find((v) => v.name === 'SPT, ACT, Planck')!;
const late = HUBBLE_VALUES.find((v) => v.name === 'Distance Network')!;

const MAG = [-0.1, 0.3] as const;
const SHORT = [-0.03, 0.12] as const;
/** How far apart the two measurements are, in standard errors, after two supposed mistakes. */
function apart(mag: number, short: number) {
  const a = corrected(early, mag, short);
  const b = corrected(late, mag, short);
  return (b.value - a.value) / Math.hypot(a.error, b.error);
}
/** For a supposed brightness error, the ruler error that leaves the two `target` standard errors apart. */
function ruler(mag: number, target: number) {
  let [lo, hi] = [-0.5, 0.5];
  for (let i = 0; i < 40; i++) {
    const m = (lo + hi) / 2;
    if (apart(mag, m) > target) lo = m;
    else hi = m;
  }
  return lo;
}
const MAGS = Array.from({ length: 41 }, (_, i) => MAG[0] + ((MAG[1] - MAG[0]) * i) / 40);
const EDGES = [1.5, 0, -1.5].map((t) => MAGS.map((m) => [m, ruler(m, t)] as const));
/** The errors the two teams quote, as a magnitude and as a fraction of the ruler. */
const QUOTED = { mag: (5 * late.error) / (late.value * Math.LN10), short: early.error / early.value };

/** Look for the mistake that would make two measurements of the universe agree. */
export function HubbleTensionDemo() {
  const [mag, setMag] = useState(0);
  const [short, setShort] = useState(0);
  const a = corrected(early, mag, short);
  const b = corrected(late, mag, short);
  const gap = b.value - a.value;
  const sigma = Math.abs(gap) / Math.hypot(a.error, b.error);
  const agrees = sigma < 1.5;
  const map = (w: number, h: number) => makePlot(w, h, [...MAG], [...SHORT], { left: 40, right: 14, top: 26, bottom: 40 });

  return (
    <DemoFrame>
      <Pair>
      <Panel title="What was measured, and what your corrections make of it">
      <Stage
        label="Seven measurements of the Hubble constant with their errors"
        height={() => 360}
        draw={(ctx, w, h) => {
          const names = 112;
          const p = makePlot(w, h, [62, 78], [0, HUBBLE_VALUES.length], { left: names, right: 14, top: 14, bottom: 42 });
          for (let v = 62; v <= 78; v += 4) {
            line(ctx, p.x(v), p.top, p.x(v), p.top + p.height, INK.grid);
            label(ctx, String(v), clamp(p.x(v), 0, w - 12), p.top + p.height + 12, INK.dim, 'center', SMALL);
          }
          label(ctx, 'kilometres a second for each megaparsec', p.left + p.width / 2, h - 9, INK.dim, 'center', SMALL);
          for (const [q, c] of [[a, 'rgba(56,189,248,0.16)'], [b, 'rgba(251,113,133,0.16)']] as const) {
            const [l, r] = [clamp(q.value - q.error, 62, 78), clamp(q.value + q.error, 62, 78)];
            ctx.fillStyle = c;
            ctx.fillRect(p.x(l), p.top, p.x(r) - p.x(l), p.height);
          }
          HUBBLE_VALUES.forEach((v, i) => {
            const y = p.y(HUBBLE_VALUES.length - 0.5 - i);
            const q = corrected(v, mag, short);
            label(ctx, v.name, p.left - 8, y - 7, INK.text, 'right', SMALL);
            label(ctx, String(v.year), p.left - 8, y + 7, INK.dim, 'right', SMALL);
            if (Math.abs(q.value - v.value) > 0.05) disc(ctx, p.x(clamp(v.value, 62, 78)), y, 3, 'rgba(148,163,184,0.6)');
            line(ctx, p.x(clamp(q.value - q.error, 62, 78)), y, p.x(clamp(q.value + q.error, 62, 78)), y, COLOUR[v.kind], 2.6);
            disc(ctx, p.x(clamp(q.value, 62, 78)), y, 5.5, COLOUR[v.kind]);
          });
        }}
      />
      </Panel>
      <Panel title="Every pair of mistakes. Drag the ring." tone={INK.mover}>
        <Stage
          label="Map of two supposed mistakes, with the band in which the measurements agree"
          height={() => 360}
          draw={(ctx, w, h) => {
            const p = map(w, h);
            label(ctx, 'ruler of sound really shorter by', 8, 12, INK.dim, 'left', SMALL);
            for (const v of [0, 0.05, 0.1]) {
              line(ctx, p.left, p.y(v), p.left + p.width, p.y(v), v ? INK.grid : INK.axis);
              label(ctx, `${Math.round(100 * v)}%`, p.left - 6, p.y(v), INK.dim, 'right', SMALL);
            }
            for (const v of [0, 0.1, 0.2]) {
              line(ctx, p.x(v), p.top, p.x(v), p.top + p.height, v ? INK.grid : INK.axis);
              label(ctx, fmt(v, 1), p.x(v), p.top + p.height + 12, INK.dim, 'center', SMALL);
            }
            label(ctx, 'supernovae really brighter by (magnitudes)', p.left + p.width / 2, h - 9, INK.dim, 'center', SMALL);
            ctx.save();
            ctx.beginPath();
            ctx.rect(p.left, p.top, p.width, p.height);
            ctx.clip();
            ctx.fillStyle = INK.exactSoft;
            ctx.beginPath();
            for (const [m, s] of EDGES[0]) ctx.lineTo(p.x(m), p.y(s));
            for (const [m, s] of [...EDGES[2]].reverse()) ctx.lineTo(p.x(m), p.y(s));
            ctx.fill();
            polyline(ctx, EDGES[1].map(([m, s]) => [p.x(m), p.y(s)]), INK.exact, 2);
            ctx.restore();
            label(ctx, 'they agree', p.x(0.2), p.y(ruler(0.2, 0)) + 26, INK.exact, 'center', SMALL);
            // The errors that the two teams themselves allow for.
            ctx.strokeStyle = INK.event;
            ctx.lineWidth = 1.6;
            ctx.beginPath();
            ctx.ellipse(p.x(0), p.y(0), p.x(QUOTED.mag) - p.x(0), p.y(0) - p.y(QUOTED.short), 0, 0, 2 * Math.PI);
            ctx.stroke();
            line(ctx, p.x(0), p.y(0), p.x(mag), p.y(short), INK.mover, 1.6, [4, 4]);
          }}
          overlay={(w, h) => {
            const p = map(w, h);
            const put = (m: number, s: number) => {
              setMag(Math.round(clamp(m, ...MAG) * 200) / 200);
              setShort(Math.round(clamp(s, ...SHORT) * 1000) / 1000);
            };
            return <Grip x={p.x(mag)} y={p.y(short)} colour={agrees ? INK.exact : INK.mover} size={18} name="Supposed mistakes" value={`supernovae brighter by ${fmt(mag, 3)}, ruler shorter by ${fmt(100 * short, 1)}%`} onMove={(x, y) => put(p.xInv(x), SHORT[0] + ((p.top + p.height - y) / p.height) * (SHORT[1] - SHORT[0]))} onNudge={(dx, dy) => put(mag + 0.005 * dx, short + 0.002 * dy)} />;
          }}
        />
      </Panel>
      </Pair>
      <DemoControls>
        <Legend>
          <Key colour={INK.home} dot>from the young universe, by a ruler of sound</Key>
          <Key colour={INK.data} dot>from nearby, by a ladder of distances</Key>
          <Key colour={INK.exact} dot>from delays in lensed quasars</Key>
          <Key colour={INK.exact}>the bands agree within 1.5σ</Key>
          <Key colour={INK.event}>size of the errors the two teams quote</Key>
        </Legend>
        <div className="grid gap-4 sm:grid-cols-2">
          <LabeledSlider label="Suppose nearby supernovae are really brighter by (magnitudes)" value={mag} min={-0.1} max={0.3} step={0.005} displayValue={fmt(mag, 3)} onValueChange={setMag} />
          <LabeledSlider label="Suppose the ruler of sound is shorter by" value={short} min={-0.03} max={0.12} step={0.001} displayValue={`${fmt(100 * short, 1)}%`} onValueChange={setShort} />
        </div>
        <ActionButton onClick={() => { setMag(0); setShort(0); }}>As published</ActionButton>
        <div className="grid grid-cols-2 gap-3">
          <DemoStat value={`${fmt(sigma, 1)}σ`} label="apart: the two shaded bands" alarming={!agrees} />
          <DemoStat value={`${fmt(Math.abs(gap), 1)}`} label="km/s/Mpc between them" />
        </div>
        <Callout>
          {agrees ? (
            Math.abs(mag) > 0.02 && Math.abs(short) > 0.005 ? (
              <>{mag > 0 && short > 0 ? 'Two mistakes together close the gap. Each can then be smaller, but you need both.' : 'That closes it, though one of your two corrections pulls the wrong way and makes the other larger.'}</>
            ) : Math.abs(mag) > 0.02 ? (
              <>
                That closes it. Supernovae that are {fmt(100 * (10 ** (mag / 2.5) - 1), 0)}% brighter than believed would do. But several kinds of star have been used to set their brightness, and the Webb telescope has checked the crowding of stars in the images. No error of this size has been found.
              </>
            ) : (
              <>That closes it. A ruler {fmt(100 * short, 0)}% shorter needs the young universe to have expanded faster than we think, for instance because of an extra form of energy that later vanished. No such model fits everything else well.</>
            )
          ) : mag === 0 && short === 0 ? (
            <>The bands are the microwave background seen by SPT, ACT and Planck, and the ladder of the Local Distance Network. Chance hardly ever opens a gap this wide. Either one side has overlooked an error, or the model that links the young universe to today is missing something. The small white oval is the size of error the two teams allow for. Drag the ring out to the green band and see how far it is.</>
          ) : gap < 0 ? (
            <>Too much: now the order is reversed, and the nearby value is the lower one.</>
          ) : (
            <>{sigma < apart(0, 0) ? 'Closer' : 'Farther apart'}. The gap is {fmt(gap, 1)} km/s/Mpc, or {fmt(sigma, 1)}σ.</>
          )}
        </Callout>
        <p className="text-xs leading-relaxed text-muted-foreground">Sources: {HUBBLE_VALUES.map((v) => `${v.name}, ${v.source}`).join('; ')}. Read in December 2026. Many of these share data, so they are not seven independent votes.</p>
      </DemoControls>
    </DemoFrame>
  );
}
