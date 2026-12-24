'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ActionButton, DemoControls, LabeledSlider, OptionGroup, ToggleButton } from '@/components/shared/DemoControls';
import { DemoShare } from '@/components/shared/DemoShare';
import { FRACTAL_PALETTES, SHADINGS, type Shading } from '@/lib/fractals/coloring';
import type { Family } from '@/lib/fractals/escape';
import { formatFixed, fromFixed, toFixed, type Fixed } from '@/lib/fractals/fixed';
import { PLACES, locate } from '@/lib/fractals/places';
import { MAX_HALF, MAX_STEPS, MIN_HALF, makeView, placesFor, suggestedSteps, zoomView, type DeepView } from '@/lib/fractals/scene';
import { choice, numeric, readDemo } from '@/lib/share/demo';
import { DeepPicture } from '../shared/DeepPicture';
import type { PaintReport } from '../shared/deepPainter';
import { DemoCallout, count, sci, useStill } from '../shared/kit';
import { useEscapePicture } from '../shared/useRaster';

const FAMILY: Family = { kind: 'mandelbrot' };
const HOME = 1.75;
/** Shared links give the scale in pixels per unit on a picture 700 pixels wide. */
const SCALE = 350;
const LEGACY = 5;
const PARTS = 6;
const JULIA_VIEW = { re: 0, im: 0, half: 1.7 };

/** A 400-bit number as a sum of doubles, largest first; each takes what the ones before it left over. */
function split(v: Fixed): number[] {
  const out: number[] = [];
  let rest = v;
  for (let k = 0; k < PARTS; k++) {
    const d = fromFixed(rest);
    out.push(d);
    rest -= toFixed(d);
  }
  return out;
}
const join = (parts: readonly number[]) => parts.reduce((s, d) => s + toFixed(d), BigInt(0));

const DETAIL = [50, MAX_STEPS] as const;
const toSlider = (steps: number) => Math.round(100 * Math.log2(steps / DETAIL[0]));
const fromSlider = (v: number) => {
  const steps = DETAIL[0] * 2 ** (v / 100);
  return Math.min(DETAIL[1], Math.round(steps / (steps < 1000 ? 10 : 100)) * (steps < 1000 ? 10 : 100));
};

/** Notes the number of settings in a shared link before the Share button reads the link, so that short links and deep ones both fit. */
function LinkWatch({ onLink }: { onLink: (fields: number) => void }) {
  const latest = useRef(onLink);
  latest.current = onLink;
  useEffect(() => {
    const read = () => {
      const link = readDemo(location.hash);
      if (link?.id === 'mandelbrot') latest.current(link.values.length);
    };
    read();
    window.addEventListener('hashchange', read);
    return () => window.removeEventListener('hashchange', read);
  }, []);
  return null;
}

/** The Mandelbrot set to a magnification of more than 10⁸⁰, with the Julia set of the point under the pointer. */
export function MandelbrotExplorer() {
  const [view, setViewState] = useState<DeepView>(() => makeView(-0.5, 0, HOME));
  const [steps, setSteps] = useState(200);
  const [auto, setAuto] = useState(true);
  const [palette, setPalette] = useState(FRACTAL_PALETTES[0]);
  const [shading, setShading] = useState<Shading>('smooth');
  const [plain, setPlain] = useState(false);
  const [place, setPlace] = useState<string | null>('The whole set');
  const [report, setReport] = useState<PaintReport | null>(null);
  const [c, setC] = useState({ re: -0.7454, im: 0.1130 });
  const [diving, setDiving] = useState(false);
  const linked = useRef<number | null>(null);
  const still = useStill();

  const setView = useCallback((v: DeepView) => {
    linked.current = null;
    setDiving(false);
    setViewState(v);
    setPlace(null);
  }, []);
  const move = (v: DeepView) => {
    setView(v);
    if (auto) setSteps((s) => (v.half < view.half ? Math.max(s, suggestedSteps(v.half)) : Math.max(200, Math.min(s, suggestedSteps(v.half)))));
  };
  const visit = (name: string) => {
    const p = PLACES.find((q) => q.name === name);
    if (!p) return;
    setView({ centre: locate(p), half: p.half });
    setSteps(p.steps);
    setPlace(name);
  };

  // A dive from the whole set to the present place, holding its centre in the middle.
  const target = useRef(HOME);
  useEffect(() => {
    if (!diving) return;
    const id = setInterval(() => {
      setViewState((v) => {
        const half = Math.max(target.current, v.half / 1.35);
        if (half === target.current) setDiving(false);
        return { centre: v.centre, half };
      });
    }, 160);
    return () => clearInterval(id);
  }, [diving]);
  const dive = () => {
    target.current = view.half;
    setViewState({ centre: view.centre, half: HOME });
    setDiving(true);
  };

  const look = useMemo(() => ({ palette, shading }), [palette, shading]);
  const onReport = useCallback((r: PaintReport) => setReport(r), []);
  const julia = useEscapePicture(c, JULIA_VIEW, { width: 280, steps: 300, palette });
  const thumb = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    if (julia && thumb.current) thumb.current.getContext('2d')?.drawImage(julia, 0, 0, 280, 280);
  }, [julia]);

  const zoom = SCALE / view.half;
  const digits = placesFor(view);
  const magnified = HOME / view.half;
  const deep = view.half < 1e-12 || shading !== 'smooth' || view.centre.re !== toFixed(fromFixed(view.centre.re)) || view.centre.im !== toFixed(fromFixed(view.centre.im));

  const fields = () => {
    const [re, im] = [split(view.centre.re), split(view.centre.im)];
    /** Setting one part drops the smaller ones, which follow in the link. */
    const part = (axis: 're' | 'im', k: number) => (v: number) => setViewState((now) => ({ ...now, centre: { ...now.centre, [axis]: join([...split(now.centre[axis]).slice(0, k), v]) } }));
    const legacy = [
      numeric('x', re[0], -1e6, 1e6, part('re', 0)),
      numeric('y', im[0], -1e6, 1e6, part('im', 0)),
      numeric('zoom', zoom, 10, SCALE / MIN_HALF, (z) => {
        setPlace(null);
        setViewState((v) => ({ ...v, half: Math.max(MIN_HALF, Math.min(MAX_HALF, SCALE / z)) }));
      }),
      numeric('iterations', steps, 50, MAX_STEPS, (n) => {
        setAuto(false);
        setSteps(Math.round(n));
      }),
      choice('palette', palette, FRACTAL_PALETTES, setPalette),
    ];
    if (linked.current !== null ? linked.current === LEGACY : !deep) return legacy;
    return [...legacy, choice('shading', shading, SHADINGS, setShading), ...[1, 2, 3, 4, 5].flatMap((k) => [numeric(`x${k}`, re[k], -1, 1, part('re', k)), numeric(`y${k}`, im[k], -1, 1, part('im', k))])];
  };

  const note = PLACES.find((p) => p.name === place)?.note;
  const how = plain ? 'ordinary 64-bit numbers, for comparison' : report?.arithmetic === 'cpu' ? 'the processor' : 'the graphics card';
  const blocky = plain && view.half < 3e-13;

  return (
    <div className="overflow-hidden rounded-xl border bg-card text-card-foreground shadow-sm">
      <DeepPicture family={FAMILY} view={view} onView={move} steps={steps} look={look} plain={plain} aspect={1.4} label="Mandelbrot set explorer" onReport={onReport} onPoint={(re, im) => setC({ re, im })} />
      <DemoControls>
        <div className="flex items-start gap-3">
          <canvas ref={thumb} width={280} height={280} className="h-24 w-24 shrink-0 rounded-md border sm:h-32 sm:w-32" aria-label="Julia set of the point last pointed at" role="img" />
          <div className="min-w-0 space-y-1 text-xs text-muted-foreground">
            <p className="font-mono text-sm text-foreground">Magnified {magnified < 1e4 ? `${Number(magnified.toPrecision(3))}×` : <MathNumber v={magnified} />}</p>
            <p className="break-all font-mono">
              Centre: ({formatFixed(view.centre.re, digits)}, {formatFixed(view.centre.im, digits)})
            </p>
            <p>
              Worked out by {how}
              {report && !report.done ? ' …' : ''}
            </p>
            <p>
              Beside: the Julia set of <span className="font-mono">{c.re.toFixed(4).replace('-', '−')} {c.im < 0 ? '−' : '+'} {Math.abs(c.im).toFixed(4)}i</span>, the point you last pointed at or tapped
            </p>
          </div>
        </div>
        <div className="flex flex-wrap gap-2" role="group" aria-label="Places to visit">
          {PLACES.map((p) => (
            <ActionButton key={p.name} primary={place === p.name} onClick={() => visit(p.name)}>
              {p.name}
            </ActionButton>
          ))}
        </div>
        <DemoCallout>
          {blocky
            ? 'Neighbouring pixels now share the same 64-bit number, so the picture breaks into blocks. Switch ordinary numbers off to see what is really there.'
            : note ?? (view.half <= MIN_HALF * 1.01
              ? 'This is as far as the picture goes. The set does not end here; the arithmetic allowed for does.'
              : report && report.stuck > 0.35 && magnified > 50
                ? 'Much of this view has not escaped yet. Part of it may be the set, and part may only need more steps.'
                : magnified < 3
                  ? 'Point at the edge, not the inside: that is where all the detail is.'
                  : `At this magnification the whole set would be ${across(view.half)}.`)}
        </DemoCallout>
        <div className="flex flex-wrap items-center gap-2">
          <ActionButton onClick={dive} disabled={diving || magnified < 20 || still}>
            {diving ? 'Diving…' : 'Dive here from the whole set'}
          </ActionButton>
          <ActionButton onClick={() => move(zoomView(view, 10))} disabled={view.half <= MIN_HALF}>10× closer</ActionButton>
          <ActionButton onClick={() => move(zoomView(view, 0.1))} disabled={view.half >= HOME}>10× further</ActionButton>
          <ToggleButton pressed={plain} onPressedChange={setPlain}>Ordinary numbers</ToggleButton>
        </div>
        <LabeledSlider
          label="Steps before giving up on a point"
          displayValue={count(steps)}
          value={toSlider(steps)}
          min={0}
          max={toSlider(MAX_STEPS)}
          onValueChange={(v) => {
            setAuto(false);
            setSteps(fromSlider(v));
          }}
        />
        <div className="flex flex-wrap items-center gap-3">
          <label className="flex items-center gap-2 text-xs text-muted-foreground">
            Colours
            <select className="h-9 rounded-md border bg-background px-2 text-base text-foreground sm:text-sm" value={palette.name} onChange={(e) => setPalette(FRACTAL_PALETTES.find((p) => p.name === e.target.value) ?? FRACTAL_PALETTES[0])}>
              {FRACTAL_PALETTES.map((p) => (
                <option key={p.name} value={p.name}>
                  {p.name}
                </option>
              ))}
            </select>
          </label>
          <OptionGroup
            aria-label="Shading"
            value={shading}
            onValueChange={setShading}
            options={[
              { value: 'smooth', label: 'Smooth' },
              { value: 'bands', label: 'Bands' },
              { value: 'distance', label: 'Distance' },
            ]}
          />
        </div>
        <p className="text-xs text-muted-foreground">
          Near-black points had not escaped after {count(steps)} steps. {shading === 'distance' ? 'Elsewhere the shade is the estimated distance to the set, in pixels.' : 'Elsewhere the colour is the number of steps taken to escape.'} Drag, use the wheel, pinch with two
          fingers, or press the arrow keys, + and −.
        </p>
      </DemoControls>
      <LinkWatch onLink={(n) => (linked.current = n)} />
      <DemoShare name="mandelbrot" fields={fields} />
    </div>
  );
}

function MathNumber({ v }: { v: number }) {
  const [m, e] = sci(v).split(' × 10^');
  return (
    <>
      {m} × 10<sup>{e?.replace(/[{}]/g, '')}</sup> times
    </>
  );
}

/** How wide the whole set would be if this view were 10 cm across on the reader's screen. */
function across(half: number): string {
  const metres = (0.1 * 2.5) / (2 * half);
  const steps: [number, string][] = [
    [9.46e15 * 9e10, 'wider than the part of the universe we can see, if this picture were ten centimetres across'],
    [9.46e15 * 1e5, 'wider than the Milky Way, if this picture were ten centimetres across'],
    [9.46e15, 'light-years wide, if this picture were ten centimetres across'],
    [1.5e11, 'wider than the distance from the Earth to the Sun, if this picture were ten centimetres across'],
    [1.27e7, 'wider than the Earth, if this picture were ten centimetres across'],
    [1000, 'kilometres wide, if this picture were ten centimetres across'],
  ];
  return steps.find(([m]) => metres > m)?.[1] ?? `${metres < 10 ? metres.toFixed(1) : Math.round(metres)} metres wide, if this picture were ten centimetres across`;
}
