'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { Plane } from '@/components/ComplexAnalysis/shared/Plane';
import { cx, type Complex } from '@/lib/complex/arithmetic';
import type { View } from '@/lib/complex/portrait';
import { buildSky, polyText, SIZES, type Stars } from '@/lib/schanuel/sky';
import { Chips, DemoCallout, DemoControls, DemoFrame, DemoNote, Key, LabeledSlider, Board, signed, small, Stat, whole, withMath } from '../shared/Kit';
import { INK } from '../shared/palette';
import { DEGREE_INKS, heights, paintStars } from '../shared/starlight';

const HOME: View = { re: 0, im: 0.35, half: 2.05 };
const ASPECT = 1.18;
const MOST = 8;
/** The list holds simple polynomials only, so there is nothing more to see further in. */
const CLOSEST = 4e-3;
const PLACES: readonly { id: string; label: string; z: Complex; half: number; says: React.ReactNode }[] = [
  { id: 'home', label: 'The whole sky', z: cx(HOME.re, HOME.im), half: HOME.half, says: null },
  { id: 'i', label: 'i', z: cx(0, 1), half: 0.45, says: <>The number <i>i</i> is a root of x<sup>2</sup> + 1. A simple number clears a dark space round itself, because no other simple number can be very near it.</> },
  { id: 'phi', label: 'golden ratio', z: cx((1 + Math.sqrt(5)) / 2, 0), half: 0.2, says: <>The golden ratio is a root of x<sup>2</sup> − x − 1. There is a star exactly under the marker.</> },
  { id: 'e', label: 'e', z: cx(Math.E, 0), half: 0.2, says: <>The marker is on <i>e</i>. Charles Hermite proved in 1873 that no star lies there, however long the list of polynomials.</> },
  { id: 'pi', label: 'π', z: cx(Math.PI, 0), half: 0.2, says: <>The marker is on π. Ferdinand Lindemann proved in 1882 that no star lies there either.</> },
];
type Layer = { stars: Stars; size: Uint8Array };
const cache = new Map<number, Layer>();
const layer = (d: number): Layer => {
  let l = cache.get(d);
  if (!l) {
    const stars = buildSky(d, SIZES[d]);
    cache.set(d, (l = { stars, size: heights(stars) }));
  }
  return l;
};

/** The roots of simple whole-number polynomials, as stars. */
export function TheAlgebraicSky() {
  const [view, setView] = useState<View>(HOME);
  const [degree, setDegree] = useState(5);
  const [ready, setReady] = useState(1);
  const [place, setPlace] = useState('home');
  const [picked, setPicked] = useState<Complex | null>(null);
  // One degree at a time, so that the page never freezes while the sky fills up.
  useEffect(() => {
    if (ready >= degree) return;
    const t = setTimeout(() => {
      layer(ready + 1);
      setReady(ready + 1);
    }, 0);
    return () => clearTimeout(t);
  }, [ready, degree]);
  const shown = Math.min(ready, degree);
  const layers = useMemo(() => Array.from({ length: shown }, (_, k) => layer(k + 1)), [shown]);
  const { picture, inView } = useMemo(() => {
    if (typeof document === 'undefined') return { picture: null, inView: 0 };
    const canvas = document.createElement('canvas');
    const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    canvas.width = Math.round(Math.min(760, window.innerWidth) * dpr);
    canvas.height = Math.round(canvas.width / ASPECT);
    return { inView: paintStars(canvas, layers, view, dpr), picture: canvas };
  }, [layers, view]);
  const total = layers.reduce((s, l) => s + l.stars.count, 0);
  const goTo = (id: string) => {
    const p = PLACES.find((q) => q.id === id)!;
    setPlace(id);
    setPicked(null);
    setView({ re: p.z.re, im: p.z.im, half: p.half });
  };
  const look = (v: View) => {
    const half = Math.max(CLOSEST, Math.min(6, v.half));
    setView({ re: Math.max(-6, Math.min(6, v.re)), im: Math.max(-6, Math.min(6, v.im)), half });
  };
  const star = useMemo(() => {
    if (!picked) return null;
    let best: { d: number; l: Layer; k: number } | null = null;
    for (const l of layers) {
      for (let k = 0; k < l.stars.count; k++) {
        // Of two stars about equally near the finger, take the simpler one.
        const d = Math.hypot(l.stars.at[2 * k] - picked.re, l.stars.at[2 * k + 1] - picked.im) * (1 + 0.03 * l.stars.degree * l.size[k]);
        if (!best || d < best.d) best = { d, l, k };
      }
    }
    if (!best) return null;
    const { l: { stars }, k } = best;
    const id = stars.of[k];
    return { z: cx(stars.at[2 * k], stars.at[2 * k + 1]), poly: polyText([...stars.polys.slice(id * (stars.degree + 1), (id + 1) * (stars.degree + 1))]), degree: stars.degree };
  }, [picked, layers]);
  const at = PLACES.find((p) => p.id === place)!;
  const target = place === 'e' || place === 'pi';
  return (
    <DemoFrame>
      <Board>
        <Plane
          view={view}
          onView={look}
          home={HOME}
          aspect={ASPECT}
          backdrop={picture}
          onTap={(z) => setPicked(z)}
          label={`${whole(total)} algebraic numbers drawn as stars, ${whole(inView)} of them in this window`}
          overlay={(pen) => {
            for (const p of PLACES.slice(1)) {
              if (p.id !== place) continue;
              pen.ctx.strokeStyle = target ? INK.free : INK.white;
              pen.ctx.lineWidth = 2;
              for (const s of [-1, 1]) {
                pen.ctx.beginPath();
                pen.ctx.moveTo(pen.x(p.z.re), pen.y(p.z.im) + s * 12);
                pen.ctx.lineTo(pen.x(p.z.re), pen.y(p.z.im) + s * 34);
                pen.ctx.stroke();
              }
              pen.text(p.z, p.label, target ? INK.free : INK.white, { dx: 7, dy: -24, size: 15 });
            }
            if (star) pen.ring(star.z, INK.path, 9);
          }}
        />
        <Key items={DEGREE_INKS.slice(1, degree + 1).map((c, i) => [c, `degree ${i + 1}`] as const)} />
      </Board>
      <DemoControls>
        <Chips label="Fly to" options={PLACES.map((p) => ({ value: p.id, label: p.label, name: `Fly to ${p.label}` }))} value={place} onPick={goTo} />
        <LabeledSlider label="Highest degree shown" value={degree} min={1} max={MOST} onValueChange={(d) => { setDegree(d); setPicked(null); }} />
        <div className="grid grid-cols-2 gap-3">
          <Stat value={whole(total)} label="stars on the list" />
          <Stat value={whole(inView)} label="in this window" />
        </div>
        <DemoCallout>
          {star ? (
            <>The ringed star, near {signed(star.z.re, 4)}{star.z.im ? ` ${star.z.im < 0 ? '−' : '+'} ${signed(Math.abs(star.z.im), 4)}i` : ''}, is a root of {withMath(star.poly)}.{target && Math.hypot(star.z.re - at.z.re, star.z.im - at.z.im) < 0.5 ? withMath(` It misses the marker by about ${small(Math.hypot(star.z.re - at.z.re, star.z.im - at.z.im), 1)}.`) : ''}</>
          ) : (
            at.says ?? <>Every star is a root of a polynomial with whole-number coefficients. The simpler the polynomial, the larger the star. Press any star to see its polynomial.</>
          )}
        </DemoCallout>
        <DemoNote>
          The list has every polynomial with coefficients no larger than {Array.from({ length: degree }, (_, k) => SIZES[k + 1]).join(', ')}{degree > 1 ? `, for degrees 1 to ${degree} in turn` : ', for degree 1'}. The full sky has infinitely many stars, and they come arbitrarily close to every point.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
