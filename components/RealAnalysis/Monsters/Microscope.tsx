'use client';

import React, { useMemo, useRef, useState } from 'react';
import { ActionButton, DemoControls, DemoFrame, LabeledSlider, OptionGroup, ToggleButton } from '@/components/shared/DemoControls';
import { formula } from '@/lib/real-analysis/formula';
import { DEEPEST, TAKAGI, WEIERSTRASS, formulaStrip, popcorn, roughStrip, roughValue, shift, spot, spotNumber, spotQ, straightness, type Strip } from '@/lib/real-analysis/microscope';
import { decimalQ, exact, q, textQ } from '@/lib/real-analysis/rational';
import { Digits, INK, Key, Legend, SMALL, Stage, Stat, DemoCallout, axes, box, caption, clamp, disc, line, makeFrame, sci, trace, useSimLoop, type Frame } from '../shared/kit';

const SMOOTH = formula('sin(3x)/2 + x^2/3');
const WILD = formula('x sin(1/x)');
const LIST = {
  weierstrass: { name: 'Weierstrass', whole: (x: number) => roughValue(WEIERSTRASS, x), strip: (c: bigint, h: number, n: number) => roughStrip(WEIERSTRASS, c, h, n), start: exact('0.2718281828459045') },
  takagi: { name: 'Takagi', whole: (x: number) => roughValue(TAKAGI, x), strip: (c: bigint, h: number, n: number) => roughStrip(TAKAGI, c, h, n), start: q(1, 3) },
  thomae: { name: 'Thomae', whole: null, strip: null, start: exact('0.4142135623730950488016887242096980785696718753769480731766797379907324784621') },
  wild: { name: 'x sin(1/x)', whole: WILD.f, strip: (c: bigint, h: number, n: number) => formulaStrip(WILD.expr, c, h, Math.min(n, 700)), start: q(0) },
  smooth: { name: 'a smooth curve', whole: SMOOTH.f, strip: (c: bigint, h: number, n: number) => formulaStrip(SMOOTH.expr, c, h, Math.min(n, 300)), start: exact('0.3') },
} as const;
type Id = keyof typeof LIST;

/** A zoom that goes on a hundred powers of ten past the end of ordinary arithmetic. */
export function Microscope() {
  const [id, setId] = useState<Id>('weierstrass');
  const [centre, setCentre] = useState(() => spot(LIST.weierstrass.start));
  const [zoom, setZoom] = useState(1);
  const [dive, setDive] = useState(false);
  const [equal, setEqual] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const last = useRef<number | null>(null);
  const it = LIST[id];
  const half = 10 ** -zoom;
  useSimLoop((dt) => {
    const next = Math.min(DEEPEST, zoom + dt * 1.1);
    setZoom(next);
    if (next >= DEEPEST) setDive(false);
  }, dive, ref);
  const strip = useMemo<Strip | null>(() => (it.strip ? it.strip(centre, half, 1100) : null), [it, centre, half]);
  const corn = useMemo(() => (id === 'thomae' ? popcorn(centre, half) : null), [id, centre, half]);
  const line0 = useMemo(() => strip && straightness(strip, half), [strip, half]);
  const [low, high] = useMemo(() => {
    if (!strip) return [0, 1];
    let [a, b] = [0, 0];
    for (const v of strip.y) if (Number.isFinite(v)) [a, b] = [Math.min(a, v), Math.max(b, v)];
    return a === b ? [-half, half] : [a, b];
  }, [strip, half]);
  const whole = useMemo(() => {
    const w = it.whole;
    return w ? Array.from({ length: 1401 }, (_, i): [number, number] => [-1 + i / 700, w(-1 + i / 700)]) : null;
  }, [it]);
  const small = useMemo(() => (id === 'thomae' ? popcorn(spot(q(0)), 1, 24) : null), [id]);
  const over = (f: Frame) => makeFrame(f.w, f.h, [-1, 1], id === 'thomae' ? [0, 1.08] : spanWhole(whole!), { left: 10, right: 10, top: 10, bottom: f.h - 88 });
  const pick = (v: Id) => {
    setId(v);
    setCentre(spot(LIST[v].start));
    setZoom(1);
    setDive(false);
  };
  const x = spotNumber(centre);
  const digits = Math.min(152, Math.ceil(zoom) + 3);
  const bend = line0 && Number.isFinite(line0.bend) ? line0.bend : null;
  const rough = id === 'weierstrass' || id === 'takagi';
  return (
    <DemoFrame>
      <div ref={ref}>
        <Stage
          height={(w) => clamp(w * 0.62, 370, 520)}
          label={`${it.name} function magnified ten to the ${zoom.toFixed(1)} times`}
          frame={(w, h) => {
            const m = { left: 10, right: 10, top: 118, bottom: 30 };
            if (id === 'thomae') return makeFrame(w, h, [-1, 1], [0, 1.1], m);
            if (equal) {
              const tall = ((h - 148) / (w - 20)) * half;
              return makeFrame(w, h, [-1, 1], [-tall, tall], m);
            }
            const room = (high - low) * 0.08;
            return makeFrame(w, h, [-1, 1], [low - room, high + room], m);
          }}
          deps={[strip, corn, centre, equal]}
          onKey={(e) => {
            const by = e.key === 'ArrowLeft' ? -0.1 : e.key === 'ArrowRight' ? 0.1 : 0;
            if (by) setCentre(shift(centre, by * half));
            else if (e.key === '+' || e.key === '=' || e.key === 'ArrowUp') setZoom(Math.min(DEEPEST, zoom + 0.2));
            else if (e.key === '-' || e.key === 'ArrowDown') setZoom(Math.max(0, zoom - 0.2));
            else return;
            e.preventDefault();
            e.stopPropagation();
          }}
          scrub={(t, y, phase, f) => {
            if (phase === 'end' || phase === 'cancel') last.current = null;
            else if (phase === 'start' && f.y(y) < 100) {
              // the overview chooses a new place
              setCentre(spot(exact(clamp(over(f).xInv(f.x(t)), -1, 1))));
              setDive(false);
            } else {
              const from = last.current;
              if (from !== null) setCentre((c) => {
                const next = shift(c, (from - t) * half);
                return Math.abs(spotNumber(next)) <= 1 ? next : c;
              });
              last.current = t;
            }
          }}
          draw={(ctx, f) => {
            const o = over(f);
            box(ctx, 0, 0, f.w, 98, 'rgba(148, 163, 184, 0.05)');
            if (whole) trace(ctx, o, whole, 'rgba(52, 211, 153, 0.75)', 1.2);
            small?.peaks.forEach((p) => line(ctx, o.x(p.t), o.y(0), o.x(p.t), o.y(p.h), 'rgba(52, 211, 153, 0.7)', 1.2));
            const wide = Math.max(3, o.x(x + half) - o.x(x - half));
            box(ctx, o.x(x) - wide / 2, 4, wide, 92, 'rgba(251, 191, 36, 0.15)', INK.point);
            ctx.fillStyle = 'rgba(251, 191, 36, 0.07)';
            ctx.beginPath();
            ctx.moveTo(o.x(x) - wide / 2, 96);
            ctx.lineTo(o.x(x) + wide / 2, 96);
            ctx.lineTo(f.left + f.width, f.top);
            ctx.lineTo(f.left, f.top);
            ctx.fill();
            axes(ctx, f, [-1, -0.5, 0, 0.5, 1], [], (t) => (t === 0 ? 'centre' : f.w < 500 && Math.abs(t) < 1 ? '' : `${t < 0 ? '−' : '+'}${sci(Math.abs(t) * half)}`));
            if (strip) {
              trace(ctx, f, Array.from(strip.t, (t, i): [number, number] => [t, strip.y[i]]), INK.curve, rough ? 1.8 : 3, [], 10);
              if (Number.isFinite(strip.y[strip.y.length >> 1])) disc(ctx, f.x(0), f.y(0), 4.5, INK.point);
            }
            if (corn) {
              for (const p of corn.peaks) {
                line(ctx, f.x(p.t), f.y(0), f.x(p.t), f.y(p.h), 'rgba(52, 211, 153, 0.45)', 1.2);
                disc(ctx, f.x(p.t), f.y(p.h), p.h > 0.3 ? 4 : 2, INK.curve);
              }
              line(ctx, f.left, f.y(0), f.left + f.width, f.y(0), INK.curve, 2.5);
              const top = corn.peaks.find((p) => p.h === 1);
              if (top && corn.tallest!.d < BigInt(1e9)) {
                ctx.font = SMALL;
                ctx.textAlign = 'center';
                ctx.fillStyle = INK.text;
                ctx.fillText(textQ(top.x), clamp(f.x(top.t), 30, f.w - 30), f.y(1) - 9);
              }
            }
            caption(ctx, 'the whole curve: tap to choose a place', 12, 107);
          }}
        />
      </div>
      <DemoControls>
        <Legend>
          <Key colour={INK.curve}>the function</Key>
          <Key colour={INK.point}>where you are looking; drag the large picture to move</Key>
        </Legend>
        <OptionGroup aria-label="Function" options={(Object.keys(LIST) as Id[]).map((v) => ({ value: v, label: LIST[v].name }))} value={id} onValueChange={pick} />
        <LabeledSlider label="Magnification" displayValue={<>10<sup>{zoom.toFixed(1)}</sup></>} value={zoom} min={0} max={DEEPEST} step={0.1} onValueChange={(v) => (setDive(false), setZoom(v))} />
        <div className="flex flex-wrap gap-2">
          <ActionButton primary onClick={() => (!dive && zoom >= DEEPEST && setZoom(0), setDive(!dive))}>{dive ? 'Stop' : 'Dive'}</ActionButton>
          <ActionButton onClick={() => (setDive(false), setZoom(0))}>Back out</ActionButton>
          {id !== 'thomae' && <ToggleButton pressed={equal} onPressedChange={setEqual}>Same scale up as across</ToggleButton>}
        </div>
        <div className="max-h-28 overflow-y-auto rounded-lg bg-[#0a0a1a] p-3 text-slate-300">
          <span className="text-xs text-slate-400">centre </span>
          <Digits>{decimalQ(spotQ(centre), digits).slice(0, 19)}<span className="text-amber-300">{decimalQ(spotQ(centre), digits).slice(19)}</span></Digits>
        </div>
        <div className="grid grid-cols-2 gap-3">
          {corn ? (
            <Stat value={corn.tallest!.d < BigInt(1e6) ? textQ(corn.tallest!) : `a fraction with ${corn.tallest!.d.toString().length} digits underneath`} label="tallest spike in the window" />
          ) : (
            <Stat value={sci(high - low)} label={`height of the curve in this window, which is ${sci(2 * half)} wide`} />
          )}
          {corn ? (
            <Stat value={sci(1 / Number(corn.tallest!.d))} label="its height" tone="amber" />
          ) : (
            <Stat value={bend === null ? 'none' : `${(100 * bend).toPrecision(2)}%`} label="how far the curve strays from the best straight line, as a share of its height" alarming={bend !== null && bend > 0.03} />
          )}
        </div>
        <DemoCallout>
          {id === 'smooth'
            ? 'An ordinary curve gives up quickly. After a few powers of ten it is a straight line, and stays one all the way down. That is what it means to have a derivative.'
            : id === 'thomae'
              ? 'At a fraction p/q in lowest terms the value is 1/q, and at every irrational number it is 0. Each window has a tallest spike, and the closer you zoom in on an irrational number, the shorter the spikes become. So the function is continuous at every irrational number, and broken at every fraction.'
              : id === 'wild'
                ? 'Away from 0 this curve straightens like any other. At 0 it never does: every window shows the same kind of swinging between the lines y = x and y = −x. One bad point is no monster yet.'
                : `${id === 'weierstrass' ? `At every depth the curve is as rough as at the start. When the window gets 3 times narrower, its height shrinks only by about a half.${equal ? ' With the same scale both ways it therefore soon looks almost vertical.' : ''}` : 'The curve is a sum of zigzag lines, each half as wide and half as high as the one before. However deep you go, the next one is there to bend it again.'} It has no derivative anywhere.${zoom > 16 ? ' The amber digits of the centre are beyond the reach of ordinary computer numbers.' : ''}`}
        </DemoCallout>
      </DemoControls>
    </DemoFrame>
  );
}

function spanWhole(pts: readonly [number, number][]): [number, number] {
  let [a, b] = [Infinity, -Infinity];
  for (const [, y] of pts) if (Number.isFinite(y)) [a, b] = [Math.min(a, y), Math.max(b, y)];
  return [a - (b - a) * 0.06, b + (b - a) * 0.06];
}
