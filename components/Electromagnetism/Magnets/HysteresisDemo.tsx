'use client';

import React, { useEffect, useRef, useState } from 'react';
import { ActionButton, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { makeFilm, meanM, stepFilm, type Film } from '@/lib/electromagnetism/domains';
import { mulberry } from '@/lib/electromagnetism/random';
import { DemoCallout, Grips, INK, Key, Legend, PlayButtons, above, clamp, disc, drawAxes, drawCurve, fmt, line, paintGrid, panel, tick, useCanvas, useLatest, useOverlay, useRedraw, useRunning, useSimLoop } from '../shared/kit';

/** Magnetic domains in a thin film, and the loop its magnetisation traces as an outside field swings. */

const N = 128;
const MOST = 0.6;
/** Steps in one full swing of the field, and per frame. */
const SWING = 2600;
const PER_FRAME = 2;
const KEEP = 5600;
type Kind = 'soft' | 'hard';
const KINDS: Record<Kind, { stray: number; pinning: number }> = { soft: { stray: 0.75, pinning: 0.12 }, hard: { stray: 0.14, pinning: 0.12 } };
type Drive = 'swing' | 'fade' | 'hand';
interface Sim {
  film: Film;
  H: number;
  /** Where the swing has got to, in steps, and how wide it still is. */
  phase: number;
  width: number;
  trace: [number, number][];
  /** Area of the loop now being drawn and of the last whole one: the work turned to heat. */
  area: number;
  lost: number | null;
  random: () => number;
}
/**
 * How far the swing moves on in one step. Nothing much happens while the film is all one colour, so it is
 * hurried through, and it lingers while domains form and their walls move.
 */
const pace = (film: Film, M: number) => {
  let s = 0;
  for (const v of film.m) s += (v - M) ** 2;
  const mixed = Math.sqrt(s / film.m.length);
  return mixed < 0.1 ? 3.5 : mixed < 0.25 ? 1 : 0.55;
};
/** A triangle wave that starts at zero and rises. */
const swing = (t: number) => {
  const u = (((t + 0.25) % 1) + 1) % 1;
  return u < 0.5 ? 4 * u - 1 : 3 - 4 * u;
};

export function HysteresisDemo() {
  const [kind, setKind] = useState<Kind>('soft');
  const [T, setT] = useState(0);
  const [drive, setDrive] = useState<Drive>('swing');
  const [running, setRunning] = useRunning();
  const [box, w, h] = useOverlay();
  const [now, redraw] = useRedraw();
  const sim = useRef<Sim | null>(null);
  const live = useLatest({ T, drive });

  const step = (count: number) => {
    const s = sim.current;
    if (!s) return;
    const { T: heat, drive: how } = live.current;
    s.film.T = heat;
    for (let k = 0; k < count; k++) {
      const before = s.H;
      let turned = false;
      if (how !== 'hand') {
        const on = pace(s.film, meanM(s.film));
        turned = Math.floor(s.phase / SWING) !== Math.floor((s.phase + on) / SWING);
        s.phase += on;
        if (how === 'fade') s.width = Math.max(0, s.width - on / (7 * SWING));
        s.H = MOST * s.width * swing(s.phase / SWING);
      }
      // A little noise stands for the jostling of heat.
      stepFilm(s.film, s.H, 0.25, 0.02 + 0.1 * heat, s.random);
      const M = meanM(s.film);
      s.area += M * (s.H - before);
      if (how === 'swing' && turned) {
        // The first swing starts from a film with no history and does not close.
        s.lost = s.phase > 1.5 * SWING ? Math.abs(s.area) : null;
        s.area = 0;
      }
    }
    s.trace.push([s.H, meanM(s.film)]);
    if (s.trace.length > KEEP / PER_FRAME) s.trace.shift();
  };

  useEffect(() => {
    const random = mulberry(8);
    sim.current = { film: makeFilm(N, random, KINDS[kind]), H: 0, phase: 0, width: 1, trace: [], area: 0, lost: null, random };
    // Begin with a pattern that has already formed.
    for (let i = 0; i < 90; i++) stepFilm(sim.current.film, 0, 0.25, 0.02, random);
    sim.current.trace = [[0, meanM(sim.current.film)]];
    redraw();
  }, [kind, redraw]);

  useSimLoop(
    (dt) => {
      if (dt <= 0) return;
      step(PER_FRAME);
      redraw();
    },
    running,
    box,
  );

  const beside = w >= 640;
  const side = beside ? h : Math.min(w, h * 0.55);
  const film = { x: beside ? 0 : (w - side) / 2, y: 0, w: side, h: side };
  const chart = panel(w, h, beside ? { x: side, y: 0, w: w - side, h } : { x: 0, y: side, w, h: h - side }, [-MOST, MOST], [-1.4, 1.4], { left: 48, right: 16, top: 32, bottom: 42 });
  const s = sim.current;
  const M = s ? meanM(s.film) : 0;
  const H = s?.H ?? 0;

  const ref = useCanvas(
    (ctx) => {
      if (!w || !s) return;
      ctx.fillStyle = INK.background;
      ctx.fillRect(0, 0, w, h);
      const { m } = s.film;
      paintGrid(ctx, N, N, film, (k, c) => {
        const v = clamp(m[k], -1.1, 1.1);
        const t = (v + 1.1) / 2.2;
        c[0] = 46 + (45 - 46) * t + 60 * (1 - Math.abs(v)) * 0.2;
        c[1] = 28 + (212 - 28) * t;
        c[2] = 92 + (191 - 92) * t;
      });
      drawAxes(ctx, chart, [-0.5, 0, 0.5], [-1, -0.5, 0, 0.5, 1], { xLabel: 'outside field', fmtX: tick, fmtY: tick });
      above(ctx, chart, 'magnetisation of the whole film');
      line(ctx, chart.x(0), chart.top, chart.x(0), chart.top + chart.height, INK.axis, 1);
      line(ctx, chart.left, chart.y(0), chart.left + chart.width, chart.y(0), INK.axis, 1);
      drawCurve(ctx, chart, s.trace, INK.B, 2.2);
      disc(ctx, chart.x(s.H), chart.y(clamp(M, -1.4, 1.4)), 6, INK.measured);
    },
    [now, w, h, kind, T, drive],
  );

  const flat = Math.abs(H) < 0.04;
  return (
    <DemoFrame>
      <div ref={box} className="relative h-[620px] w-full overflow-hidden sm:h-[400px]" style={{ background: INK.background }}>
        <canvas ref={ref} className="absolute inset-0 h-full w-full" role="img" aria-label={`Magnetic domains in a film, and its hysteresis loop. The magnetisation is ${fmt(M, 2)} in a field of ${fmt(H, 2)}.`} />
        {w > 0 && (
          <Grips
            grips={[{ x: chart.x(H), y: chart.top + chart.height - 12, name: 'Outside field', value: fmt(H, 2), colour: INK.measured }]}
            step={(0.05 * chart.width) / (2 * MOST)}
            onMove={(_, x) => {
              setDrive('hand');
              if (!s) return;
              s.H = clamp(((x - chart.left) / chart.width) * 2 * MOST - MOST, -MOST, MOST);
              if (!running) step(PER_FRAME);
              redraw();
            }}
          />
        )}
      </div>
      <DemoControls>
        <div className="flex flex-wrap gap-3">
          <OptionGroup aria-label="Kind of magnet" options={[{ value: 'hard', label: 'Hard magnet' }, { value: 'soft', label: 'Soft magnet' }]} value={kind} onValueChange={setKind} />
          <OptionGroup
            aria-label="How the field changes"
            options={[{ value: 'swing', label: 'Swing the field' }, { value: 'fade', label: 'Swing it less and less' }, { value: 'hand', label: 'By hand' }]}
            value={drive}
            onValueChange={(d) => {
              if (s && d !== 'hand') s.width = 1;
              setDrive(d);
            }}
          />
        </div>
        <div className="flex flex-wrap items-end gap-3">
          <LabeledSlider className="min-w-[220px] flex-1" label="Temperature, where 1 is the Curie point" value={T} displayValue={fmt(T, 2)} min={0} max={1.4} step={0.05} onValueChange={setT} />
          <PlayButtons running={running} onToggle={() => setRunning(!running)} />
          <ActionButton onClick={() => { if (s) s.trace = s.trace.slice(-1); redraw(); }}>Clear the track</ActionButton>
        </div>
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={fmt(M, 2)} label="magnetisation now" />
          <DemoStat value={fmt(H, 2)} label="outside field now" />
          <DemoStat value={drive === 'swing' && s?.lost != null ? fmt(s.lost, 2) : '—'} label="heat made in the last full swing: the area of the loop" />
        </div>
        <DemoCallout>
          {T >= 1 ? (
            <>Too hot. Heat has beaten the pull of each atom on its neighbours, and the film only leans with the outside field. Take the field away and nothing is left.</>
          ) : drive === 'fade' && (s?.width ?? 1) < 0.05 ? (
            <>Smaller and smaller loops have wound in to the middle. The atoms are as magnetic as ever, but the domains now cancel. This is how a tape or a ship is demagnetised.</>
          ) : flat && Math.abs(M) > 0.45 ? (
            <>The outside field is close to zero and the magnetisation is {fmt(M, 2)}. The film remembers. That is a permanent magnet.</>
          ) : kind === 'soft' ? (
            <>A soft magnet breaks up into stripes on its own, and its walls slide easily. The loop is thin, little is wasted, and little is remembered. The core of a transformer should be like this.</>
          ) : (
            <>A hard magnet holds on until the field against it is strong, then gives way in a rush as reversed domains spread. The wide loop is what you want in a loudspeaker or a hard disk.</>
          )}
        </DemoCallout>
        <Legend>
          <Key colour={INK.B}>magnetised up; also the track of the loop</Key>
          <Key colour="#5b3a9e">magnetised down</Key>
          <Key colour={INK.measured} dot>where it is now; drag the ring along the axis</Key>
        </Legend>
        <DemoNote>
          A film seen from above whose atoms prefer to point up or down (a Landau model with the film’s own stray field counted in full). Each atom pulls its neighbours into line, while the stray field rewards a mixture. Units are scaled: 1 is the magnetisation of one domain at zero temperature, and fields are in proportion. The picture repeats at its edges. The swing of the field hurries while the film is all one colour and lingers while the domains are changing.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
