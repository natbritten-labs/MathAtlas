'use client';

import { useState } from 'react';
import { ActionButton, DemoControls, DemoFrame, DemoNote } from '@/components/shared/DemoControls';
import { gcd } from '@/lib/group-theory/perm';
import { arrow, Callout, clamp, disc, fade, fmt, Grip, INK, Key, label, LabeledSlider, Legend, line, ring, Row, Rows, Stage, type P2 } from '../shared/kit';

/** The marked ruler goes through B = (cos θ, sin θ) and through (−d, 0). Where it enters the unit circle, and how far that is from (−d, 0). */
export function ruler(theta: number, d: number): { D: P2; C: P2; gap: number } {
  const B: P2 = [Math.cos(theta), Math.sin(theta)];
  const D: P2 = [-d, 0];
  const L = Math.hypot(B[0] + d, B[1]);
  // The power of D is d² − 1 = DC · DB.
  const gap = (d * d - 1) / L;
  return { D, C: [D[0] + ((B[0] + d) * gap) / L, (B[1] * gap) / L], gap };
}
/** Where the marks fit: DC = 1 when d = 2cos(θ/3). */
export const fits = (theta: number) => 2 * Math.cos(theta / 3);
export function MarkedRuler() {
  const [deg, setDeg] = useState(60);
  const [d, setD] = useState(1.55);
  const theta = (deg * Math.PI) / 180;
  const { D, C, gap } = ruler(theta, d);
  const best = fits(theta);
  const fit = Math.abs(d - best) < 1e-9;
  const put = (v: number, w = 1000) => { const x = clamp(v, 1.02, 2.4); setD(Math.abs(x - best) < 5 / w + 0.012 ? best : x); };
  const g = gcd(deg, 360);
  const n = 360 / g;
  const easy = n % 3 !== 0;
  const view = (w: number, h: number) => { const u = Math.min((w - 24) / 3.75, (h - 30) / 2.3); return { u, X: (x: number) => w / 2 + (x + 0.72) * u, Y: (y: number) => h - 26 - (y + 0.28) * u * 1, x: (px: number) => (px - w / 2) / u - 0.72 }; };
  const alpha = Math.atan2(C[1] - D[1], C[0] - D[0]);
  return (
    <DemoFrame>
      <Stage height={(w) => Math.min(430, Math.max(250, 0.66 * w))} label={`An angle of ${deg} degrees and a ruler through B that meets the line at distance ${fmt(d, 3)}`} draw={(ctx, w, h) => {
        const v = view(w, h);
        const P = ([x, y]: P2): P2 => [v.X(x), v.Y(y)];
        const B: P2 = [Math.cos(theta), Math.sin(theta)];
        const O: P2 = [0, 0];
        ctx.save();
        ctx.beginPath();
        ctx.rect(0, 0, w, h);
        ctx.clip();
        ring(ctx, ...P(O), v.u, fade('#94a3b8', 0.7), 1.6);
        line(ctx, 0, v.Y(0), w, v.Y(0), INK.axis, 1.5);
        line(ctx, ...P(O), ...P(B), INK.one, 3);
        line(ctx, ...P(O), ...P([1, 0]), INK.one, 3);
        // The angle to be cut, and what the ruler shows.
        ctx.fillStyle = fade(INK.one, 0.25);
        ctx.beginPath(); ctx.moveTo(...P(O)); ctx.arc(...P(O), 0.28 * v.u, -theta, 0); ctx.fill();
        ctx.fillStyle = fade(fit ? INK.good : INK.two, 0.35);
        ctx.beginPath(); ctx.moveTo(...P(D)); ctx.arc(...P(D), 0.42 * v.u, -alpha, 0); ctx.fill();
        // The ruler, a strip along the line from D through B, with two marks one radius apart.
        const [dx, dy] = [Math.cos(alpha), Math.sin(alpha)];
        const along = (t: number, s = 0): P2 => P([D[0] + dx * t - dy * s, dy * t + dx * s]);
        ctx.fillStyle = 'rgba(248, 250, 252, 0.13)';
        ctx.beginPath(); ctx.moveTo(...along(-0.15)); ctx.lineTo(...along(3.6)); ctx.lineTo(...along(3.6, 0.13)); ctx.lineTo(...along(-0.15, 0.13)); ctx.fill();
        line(ctx, ...along(-0.15), ...along(3.6), INK.exact, 2);
        for (const t of [0, 1]) line(ctx, ...along(t), ...along(t, 0.13), INK.two, 4);
        line(ctx, ...P(O), ...P(C), fade(INK.exact, 0.6), 1.5, [5, 4]);
        disc(ctx, ...along(1), 5, INK.two);
        disc(ctx, ...P(C), 6, fit ? INK.good : INK.bad);
        disc(ctx, ...P(B), 6, INK.one);
        disc(ctx, ...P(O), 4, INK.exact);
        label(ctx, 'O', v.X(0) + 4, v.Y(0) + 15, INK.dim, 'left');
        label(ctx, 'B', v.X(B[0]) + 9, v.Y(B[1]) - 9, INK.one, 'left');
        label(ctx, 'C', v.X(C[0]) - 4, v.Y(C[1]) - 14, fit ? INK.good : INK.bad, 'right');
        label(ctx, 'D', v.X(D[0]), v.Y(0) + 17, INK.two, 'center');
        label(ctx, `${deg}°`, v.X(0) + 0.33 * v.u * Math.cos(theta / 2) + 4, v.Y(0.33 * Math.sin(theta / 2)), INK.one, 'left');
        label(ctx, `${fmt((alpha * 180) / Math.PI, 2)}°`, v.X(D[0]) + 0.47 * v.u, v.Y(0) - 9, fit ? INK.good : INK.two, 'left');
        if (!fit) { const y = v.Y(0) + 17; const to = v.X(-best); if (Math.abs(to - v.X(D[0])) > 26) arrow(ctx, v.X(D[0]) + Math.sign(to - v.X(D[0])) * 12, y, v.X(D[0]) + Math.sign(to - v.X(D[0])) * 30, y, INK.two, 2); }
        ctx.restore();
      }} overlay={(w, h) => { const v = view(w, h); return <Grip clear x={v.X(D[0])} y={v.Y(0)} colour={INK.two} name="End of the ruler" value={`${fmt(d, 3)} radii from O`} onMove={(x) => put(-v.x(x), v.u)} onNudge={(dx, dy) => put(d - 0.02 * (dx + dy))} />; }} />
      <Legend>
        <Key colour={INK.one}>the angle to cut in three</Key>
        <Key colour={INK.two}>two marks on the ruler, one radius apart</Key>
        <Key dot colour={INK.good}>C, where the ruler meets the circle</Key>
      </Legend>
      <DemoControls>
        <LabeledSlider label="Angle at O" value={deg} displayValue={`${deg}°`} min={3} max={135} onValueChange={(v) => { setDeg(v); if (fit) setD(1.55); }} />
        <LabeledSlider label="Slide the ruler" value={d} displayValue={fit ? 'it fits' : fmt(d, 3)} min={1.02} max={2.4} step={0.001} onValueChange={(v) => put(v, 1e6)} />
        <ActionButton onClick={() => setD(best)}>Slide it until it fits</ActionButton>
        <Callout>
          {fit ? <><strong>It fits: {fmt(deg / 3, 3)}° is one third of {deg}°.</strong> Both marks do their work: one on the line, one on the circle.</>
            : <><strong>The second mark is {gap < 1 ? 'past' : 'short of'} the circle.</strong> From D to C it is {fmt(gap, 3)} radii, and it should be exactly 1. Slide the end of the ruler.</>}
        </Callout>
        <Rows>
          <Row name="Without the marks">{easy ? <>ruler and compasses alone can cut this angle: {deg}° is {deg / g === 1 ? '' : `${deg / g} times `}360°/{n}, and 3 does not divide {n}</> : <>ruler and compasses alone cannot cut this angle: {deg}° is {deg / g === 1 ? '' : `${deg / g} times `}360°/{n}, and 3 divides {n}</>}</Row>
          <Row name="The equation">y = 2cos({fmt(deg / 3, 2)}°) solves y<sup>3</sup> − 3y = 2cos({deg}°). {easy ? 'Here it splits once cos of the angle is known' : 'Here it stays whole even when cos of the angle is known, and has degree 3'}</Row>
        </Rows>
        <DemoNote>The trick with two marks goes back to Archimedes. It is exact, but the usual rules forbid it: a ruler may only draw lines through points, not carry a length and slide.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
