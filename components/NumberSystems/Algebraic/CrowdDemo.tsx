'use client';

import { useMemo, useRef, useState } from 'react';
import { ActionButton, DemoControls, DemoFrame, DemoNote } from '@/components/shared/DemoControls';
import { useWheelZoom } from '@/hooks/useWheelZoom';
import { crowd, type Crowd } from '@/lib/number-systems/build';
import { BOLD, Callout, clamp, comma, disc, fade, glow, INK, Keep, Key, label, LabeledSlider, Legend, line, Row, Rows, sgn, SMALL, Stage, useGlide } from '../shared/kit';

const [LO, HI] = [-0.2, 4.2];
const HUES = [INK.exact, INK.exact, INK.one, INK.two, INK.out, INK.good];
const NAMES = ['', 'fractions', 'degree 2', 'degree 3', 'degree 4', 'degree 5'];
/** The largest coefficient for each degree, which keeps the work under a tenth of a second or so. */
const LIMIT = [0, 12, 12, 8, 4, 2];
const PLACES: { name: string; x: number }[] = [{ name: '√2', x: Math.SQRT2 }, { name: '∛2', x: Math.cbrt(2) }, { name: 'golden ratio', x: (1 + Math.sqrt(5)) / 2 }, { name: 'e', x: Math.E }, { name: 'π', x: Math.PI }];
const TELL = 1e-9;
/** The simplest equation in the family that has this root. */
export function equationOf(x: number, degree: number, size: number): string | null {
  const c = new Array<number>(degree + 1).fill(-size);
  c[degree] = 1;
  let best: number[] | null = null;
  let cost = Infinity;
  for (;;) {
    let v = 0;
    for (let k = degree; k >= 0; k--) v = v * x + c[k];
    if (Math.abs(v) < 1e-8) { const s = c.reduce((a, b) => a + Math.abs(b), 0); if (s < cost) { cost = s; best = c.slice(); } }
    let k = 0;
    while (k <= degree) { c[k]++; if (c[k] <= size) break; c[k] = k === degree ? 1 : -size; k++; }
    if (k > degree) break;
  }
  return best && best.reduceRight((out, a, k) => (a ? `${out}${out ? (a < 0 ? ' − ' : ' + ') : a < 0 ? '−' : ''}${Math.abs(a) === 1 && k ? '' : Math.abs(a)}${k ? 'x' : ''}${k > 1 ? `^${k}` : ''}` : out), '');
}
export function nearestIn({ x, degree }: Crowd, at: number): { x: number; degree: number } {
  let [best, d] = [0, Infinity];
  for (let i = 0; i < x.length; i++) { const e = Math.abs(x[i] - at); if (e < d) [best, d] = [i, e]; }
  return { x: x[best], degree: degree[best] };
}
export function CrowdDemo() {
  const [degree, setDegree] = useState(3);
  const [size, setSize] = useState(6);
  const [at, setAt] = useState(Math.E);
  const [zoom, setZoom] = useState(0);
  const box = useRef<HTMLDivElement>(null);
  const drag = useRef({ x: 0, w: 1, at: 0, moved: false });
  const s = Math.min(size, LIMIT[degree]);
  const all = useMemo(() => crowd(degree, s, LO, HI), [degree, s]);
  const near = useMemo(() => nearestIn(all, at), [all, at]);
  const eq = useMemo(() => equationOf(near.x, near.degree, s), [near, s]);
  const z = useGlide(zoom);
  const span = (HI - LO) / 2 ** z;
  const mid = clamp(at, LO + span / 2, HI - span / 2);
  const gap = Math.abs(near.x - at);
  const hit = gap < TELL;
  useWheelZoom(box, ({ factor }) => { const n = clamp(zoom + Math.log2(factor), 0, 14); if (n === zoom) return false; setZoom(n); return true; });
  const known = PLACES.find((p) => Math.abs(p.x - at) < 1e-12);
  return (
    <DemoFrame>
      <div ref={box}>
        <Stage
          height={() => 90 + 58 * degree}
          label={`${all.x.length} different roots between ${LO} and ${HI}. The one nearest to ${at.toFixed(5)} is ${near.x.toFixed(5)}.`}
          pointer={{
            start: (x, _y, w) => { drag.current = { x, w, at: mid, moved: false }; return true; },
            move: (x, _y, _s, w) => { if (Math.abs(x - drag.current.x) > 5) drag.current.moved = true; if (drag.current.moved && zoom > 0) setAt(clamp(drag.current.at - ((x - drag.current.x) * span) / w, LO, HI)); else if (drag.current.moved) setAt(clamp(mid - span / 2 + (x / w) * span, LO, HI)); },
            end: () => { const { x, w, moved } = drag.current; if (!moved) setAt(clamp(mid - span / 2 + (x / w) * span, LO, HI)); },
          }}
          draw={(ctx, w, h) => {
            const X = (v: number) => ((v - mid) / span + 0.5) * w;
            const y0 = 36;
            const base = h - 30;
            const x = X(at);
            for (let d = 1; d <= degree; d++) { ctx.fillStyle = fade(HUES[d], 0.05); ctx.fillRect(0, y0 + 58 * (d - 1), w, 54); }
            // In each band simpler places are higher: a cheap spread that keeps neighbours apart.
            const r = clamp(1 + z * 0.35, 1.1, 4);
            for (let i = 0; i < all.x.length; i++) {
              const v = all.x[i];
              const px = X(v);
              if (px < -4 || px > w + 4) continue;
              const d = all.degree[i];
              const y = y0 + 58 * (d - 1) + 5 + 44 * ((((i * 0.61803398875) % 1) + 1) % 1);
              ctx.fillStyle = fade(HUES[d], d < 3 ? 0.9 : 0.6);
              ctx.fillRect(px - r / 2, y - r / 2, r, r);
            }
            for (let d = 1; d <= degree; d++) { ctx.fillStyle = INK.background; ctx.fillRect(2, y0 + 58 * (d - 1), 58, 18); }
            for (let d = 1; d <= degree; d++) label(ctx, NAMES[d], 6, y0 + 58 * (d - 1) + 9, HUES[d], 'left', SMALL);
            line(ctx, 0, base, w, base, INK.axis, 1.5);
            const step = 10 ** Math.floor(Math.log10(span / 2));
            const tick = span / step > 6 ? step * 2 : step;
            for (let k = Math.ceil((mid - span / 2) / tick); k * tick < mid + span / 2; k++) { const v = k * tick; const px = X(v); if (px < 16 || px > w - 16) continue; line(ctx, px, base, px, base + 5, INK.axis); label(ctx, sgn(Number(v.toFixed(8))), px, base + 15, INK.dim, 'center', SMALL); }
            line(ctx, x, 26, x, base, fade(INK.bad, 0.9), 1.6);
            glow(ctx, x, base, 5, INK.bad);
            label(ctx, known ? known.name : 'your place', clamp(x, 34, w - 34), 14, INK.bad, 'center', BOLD);
            const nx = X(near.x);
            if (Math.abs(nx - x) > 3 && nx > 0 && nx < w) disc(ctx, nx, base, 5, HUES[near.degree]);
          }}
        />
      </div>
      <Legend>
        <Key colour={INK.exact}>fractions</Key>
        <Key colour={INK.one}>new with degree 2</Key>
        {degree > 2 ? <Key colour={INK.two}>new with degree 3</Key> : null}
        {degree > 3 ? <Key colour={INK.out}>new with degree 4</Key> : null}
        {degree > 4 ? <Key colour={INK.good}>new with degree 5</Key> : null}
        <Key colour={INK.bad}>your place</Key>
      </Legend>
      <DemoControls>
        <div className="flex flex-wrap items-center gap-2"><span className="text-sm text-muted-foreground">Stand at</span>{PLACES.map((p) => <ActionButton key={p.name} onClick={() => setAt(p.x)}>{p.name}</ActionButton>)}</div>
        <LabeledSlider label="Zoom" value={Math.round(zoom * 10)} min={0} max={140} displayValue={`${comma(Math.round(2 ** zoom))}×`} onValueChange={(v) => setZoom(v / 10)} />
        <div className="grid gap-3 sm:grid-cols-2">
          <LabeledSlider label="Highest degree" value={degree} min={1} max={5} onValueChange={setDegree} />
          <LabeledSlider label="Largest coefficient" value={s} min={1} max={LIMIT[degree]} onValueChange={setSize} />
        </div>
        <Callout tone={hit ? 'emerald' : undefined}>
          {hit ? <><strong>You are standing on a root.</strong> {known ? `${known.name[0].toUpperCase()}${known.name.slice(1)}` : 'Your place'} solves {eq ? <Eq text={eq} /> : 'one of the equations'}.</>
            : <>The nearest root is {sgn(near.x.toFixed(8))}, from {eq ? <Eq text={eq} /> : 'one of the equations'}. It misses you by {gap < 1e-5 ? 'less than a hundred-thousandth' : gap.toFixed(5)}. {known && (known.name === 'e' || known.name === 'π') ? <strong>Allow larger equations, and the roots come closer. None will ever stand on {known.name}.</strong> : ''}</>}
        </Callout>
        <Rows>
          <Row name="equations solved">{comma(all.equations)}</Row>
          <Row name="different roots in this stretch">{comma(all.x.length)}</Row>
        </Rows>
        <DemoNote>Each root is shown once, in the band of the lowest degree that has it here. Its height inside the band means nothing and only keeps the dots apart. Higher degrees come with a lower limit for the coefficients, to keep your device quick: {LIMIT[degree]} for degree {degree}.</DemoNote>
        <Keep name="place" value={at} min={LO} max={HI} onRestore={setAt} />
      </DemoControls>
    </DemoFrame>
  );
}
function Eq({ text }: { text: string }) {
  return <span className="whitespace-nowrap">{text.split(/(\^\d)/).map((s, i) => (s.startsWith('^') ? <sup key={i}>{s.slice(1)}</sup> : s))} = 0</span>;
}
