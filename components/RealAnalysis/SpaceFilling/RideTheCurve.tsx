'use client';

import React, { useMemo, useRef, useState } from 'react';
import { DemoControls, DemoFrame, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { addDigits, around, base, pointAt, polyline as cells, SIDE, timeDigits, type CurveName } from '@/lib/real-analysis/space-filling';
import { q } from '@/lib/real-analysis/rational';
import { Digits, INK, Key, Legend, PlayButtons, Stage, Stat, DemoCallout, box, caption, clamp, count, disc, equalScales, line, useSimLoop, useStill } from '../shared/kit';

const DEPTH = 110;
const DEEPEST = 80;
const start = (c: CurveName) => timeDigits(c, q(29, 97), DEPTH);
const DETAIL: Record<CurveName, number> = { hilbert: 4, peano: 2 };
const hue = (t: number) => `hsl(${Math.round(150 + 170 * t)}, 80%, 66%)`;

/** Travel along a curve that fills a square, at any magnification, with nothing rounded away. */
export function RideTheCurve() {
  const still = useStill();
  const root = useRef<HTMLDivElement>(null);
  const [curve, setCurve] = useState<CurveName>('hilbert');
  const [digits, setDigits] = useState(() => start('hilbert'));
  const [zoom, setZoom] = useState(1);
  const [play, setPlay] = useState(!still);
  const owed = useRef(0);
  const b = base(curve);
  const S = SIDE[curve];
  const level = Math.floor(zoom);
  useSimLoop((dt) => {
    // about the same speed on the screen at every depth
    const at = Math.min(DEPTH, level + DETAIL[curve] + 2);
    owed.current += Math.min(0.1, dt) * 9 * b;
    const n = Math.floor(owed.current);
    if (!n) return;
    owed.current -= n;
    const next = addDigits(digits.slice(0, at), n, b);
    setDigits(next ? [...next, ...digits.slice(at)] : new Array<number>(DEPTH).fill(0));
  }, play, root);
  const local = useMemo(() => around(curve, digits, zoom, DETAIL[curve]), [curve, digits, zoom]);
  const whole = useMemo(() => cells(curve, curve === 'hilbert' ? 4 : 2), [curve]);
  const t = digits.slice(0, 24).reduceRight((s, d) => (s + d) / b, 0);
  const [x, y] = pointAt(curve, t);
  const shown = level + 8;
  return (
    <DemoFrame>
      <div ref={root} className="grid sm:grid-cols-[minmax(0,1fr)_200px]">
        <Stage
          height={(w) => Math.min(w, 440)}
          label={`The ${curve === 'hilbert' ? 'Hilbert' : 'Peano'} curve around the traveller, ${level} levels down`}
          frame={(w, h) => equalScales(w, h, [-0.95, 0.95], [-0.95, 0.95], { left: 0, right: 0, top: 0, bottom: 0 })}
          deps={[local]}
          draw={(ctx, f) => {
            ctx.lineWidth = 2.4;
            ctx.lineJoin = ctx.lineCap = 'round';
            const { path, when } = local;
            // colours count the squares before and after the traveller's own
            let own = 0;
            for (let i = 0; i < when.length; i++) if (Math.hypot(path[2 * i], path[2 * i + 1]) < Math.hypot(path[2 * own], path[2 * own + 1]) || Number.isNaN(path[2 * own])) own = i;
            for (let i = 1; i < when.length; i++) {
              if (Number.isNaN(when[i]) || Number.isNaN(when[i - 1])) continue;
              ctx.strokeStyle = hue(clamp(0.5 + (0.9 * (i - own)) / when.length + 0.12 * Math.sign(i - own - 0.5), 0, 1));
              ctx.beginPath();
              ctx.moveTo(f.x(path[2 * i - 2]), f.y(path[2 * i - 1]));
              ctx.lineTo(f.x(path[2 * i]), f.y(path[2 * i + 1]));
              ctx.stroke();
            }
            disc(ctx, f.x(0), f.y(0), 13, 'rgba(251, 191, 36, 0.25)');
            disc(ctx, f.x(0), f.y(0), 6, INK.point);
          }}
        />
        <Stage
          height={(w) => (w > 260 ? 220 : 440)}
          className="border-t border-white/10 sm:border-l sm:border-t-0"
          label="Where the traveller is in the whole square, and how much of the time has gone"
          frame={(w, h) => equalScales(w, h, [-0.03, 1.03], [-0.15, 1.03], { left: 12, right: 12, top: 26, bottom: 14 })}
          deps={[whole, x, y, t]}
          draw={(ctx, f) => {
            box(ctx, f.x(0), f.y(1), f.x(1) - f.x(0), f.y(0) - f.y(1), 'rgba(52, 211, 153, 0.07)', INK.grid);
            const n = whole.length / 2;
            for (let i = 1; i < n; i++) line(ctx, f.x(whole[2 * i - 2]), f.y(whole[2 * i - 1]), f.x(whole[2 * i]), f.y(whole[2 * i + 1]), i / n < t ? INK.curve : 'rgba(148, 163, 184, 0.35)', 1.5);
            disc(ctx, f.x(x), f.y(y), 5, INK.point);
            box(ctx, f.x(0), f.y(-0.07), f.x(1) - f.x(0), 6, INK.grid);
            box(ctx, f.x(0), f.y(-0.07), t * (f.x(1) - f.x(0)), 6, INK.curve);
            caption(ctx, 'the whole square, and the time', 8, 11);
          }}
        />
      </div>
      <DemoControls>
        <Legend>
          <Key colour={INK.point} dot>you</Key>
          <Key colour={hue(0.1)}>behind you in time</Key>
          <Key colour={hue(0.9)}>ahead of you in time</Key>
        </Legend>
        <OptionGroup aria-label="Curve" options={[{ value: 'hilbert' as CurveName, label: 'Hilbert, 1891' }, { value: 'peano' as CurveName, label: 'Peano, 1890' }]} value={curve} onValueChange={(c) => {
          setCurve(c);
          setDigits(start(c));
        }} />
        <LabeledSlider label="Depth" displayValue={zoom.toFixed(1)} value={zoom} min={0} max={DEEPEST} step={0.05} onValueChange={setZoom} />
        <PlayButtons running={play} onToggle={() => setPlay(!play)} />
        <div className="space-y-1">
          <p className="text-xs text-muted-foreground">The time so far, written in base {b}. Each digit names one of the {b} smaller squares.</p>
          <Digits>0.<span className="text-emerald-600 dark:text-emerald-400">{digits.slice(0, level).join('')}</span><span className="text-amber-600 dark:text-amber-400">{digits.slice(level, shown).join('')}</span>…</Digits>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <Stat value={zoom < 12 ? `${count(Math.round(S ** zoom))}×` : `10^${(zoom * Math.log10(S)).toFixed(0)}×`} label="magnification" tone="blue" />
          <Stat value={`1 in ${level < 8 ? count(b ** level) : `10^${(level * Math.log10(b)).toFixed(0)}`}`} label="squares of this size, visited one after the other" />
        </div>
        <DemoCallout>
          Every level looks like the last one, however deep you go. The lines drawn here join the middles of small squares. The curve itself is what they close in on, and it leaves out no point of the square. The digits are whole numbers handled exactly, so nothing blurs, even 80 levels down.
        </DemoCallout>
      </DemoControls>
    </DemoFrame>
  );
}
