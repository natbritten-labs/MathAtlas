'use client';

import { useState } from 'react';
import { ActionButton, DemoControls, DemoFrame, DemoStat, LabeledSlider } from '@/components/shared/DemoControls';
import { corrected, HUBBLE_VALUES } from '@/lib/relativity/data/hubble';
import { Callout, clamp, disc, fmt, INK, Key, label, Legend, line, makePlot, SMALL, Stage } from '../shared/kit';

const COLOUR = { ruler: INK.home, ladder: INK.data, other: INK.exact } as const;
const early = HUBBLE_VALUES.find((v) => v.name === 'SPT, ACT, Planck')!;
const late = HUBBLE_VALUES.find((v) => v.name === 'Distance Network')!;

/** Look for the mistake that would make two measurements of the universe agree. */
export function HubbleTensionDemo() {
  const [mag, setMag] = useState(0);
  const [short, setShort] = useState(0);
  const a = corrected(early, mag, short);
  const b = corrected(late, mag, short);
  const gap = b.value - a.value;
  const sigma = Math.abs(gap) / Math.hypot(a.error, b.error);
  const agrees = sigma < 1.5;

  return (
    <DemoFrame>
      <Stage
        label="Seven measurements of the Hubble constant with their errors"
        height={(w) => clamp(w * 0.5, 340, 400)}
        draw={(ctx, w, h) => {
          const names = w < 560 ? 112 : 170;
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
      <DemoControls>
        <Legend>
          <Key colour={INK.home} dot>from the young universe, by a ruler of sound</Key>
          <Key colour={INK.data} dot>from nearby, by a ladder of distances</Key>
          <Key colour={INK.exact} dot>from delays in lensed quasars</Key>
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
              <>Two mistakes together would close the gap. Each could then be smaller, but you need both.</>
            ) : Math.abs(mag) > 0.02 ? (
              <>
                That closes it. Supernovae that are {fmt(100 * (10 ** (mag / 2.5) - 1), 0)}% brighter than believed would do. But several kinds of star have been used to set their brightness, and the Webb telescope has checked the crowding of stars in the images. No error of this size has been found.
              </>
            ) : (
              <>That closes it. A ruler {fmt(100 * short, 0)}% shorter needs the young universe to have expanded faster than we think, for instance because of an extra form of energy that later vanished. No such model fits everything else well.</>
            )
          ) : mag === 0 && short === 0 ? (
            <>If both were right, the odds against such a gap would be enormous. Either one side has overlooked an error, or the model that links the young universe to today is missing something. Find a single change that would reconcile them.</>
          ) : gap < 0 ? (
            <>Too much: now the order is reversed.</>
          ) : (
            <>Closer. {fmt(gap, 1)} still to go.</>
          )}
        </Callout>
        <p className="text-xs leading-relaxed text-muted-foreground">Sources: {HUBBLE_VALUES.map((v) => `${v.name}, ${v.source}`).join('; ')}. Read in December 2026. Many of these share data, so they are not seven independent votes.</p>
      </DemoControls>
    </DemoFrame>
  );
}
