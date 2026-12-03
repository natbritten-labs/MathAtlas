'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, OptionGroup } from '@/components/shared/DemoControls';
import { makeBoard, useBoard, type Board } from '@/components/Geometry/shared/board';
import { vec, type Vec } from '@/lib/geometry/core';
import type { Complex, Matrix } from '@/lib/langlands/modular';
import { act } from '@/lib/langlands/modularity';
import {
  bestGamma0,
  distanceToLattice,
  heegnerForms,
  latticeCoordinates,
  parametrise,
  pointAt,
  realLocusOffset,
  reduceModLattice,
  snapToRealLocus,
  termsNeeded,
} from '@/lib/bsd/heegner';
import { INK, drawRealCurve, useCanvas } from '../shared/canvas';
import { Key, Legend } from '../shared/ui';
import { useAfterMount } from '../LFunction/shared';
import { E, LATTICE, W1, W2, coefficients37, complexText, fixed, num } from './shared';

/**
 * The modular parametrisation of 37a1. Drag τ in a window of the upper half
 * plane; z(τ) = Σ (a(n)/n) qⁿ moves in the period rectangle ℂ/Λ, and
 * (℘(z), (℘′(z) − 1)/2) is the point of the curve, real when z lies on one of
 * the two horizontal lines that are the real curve. The faint lines in the half
 * plane are the τ whose image is real. A matrix γ of Γ₀(37) sends τ to γτ, far
 * lower down; the series there needs many more terms but lands on the same z
 * modulo Λ: the raw sums differ by a whole lattice vector.
 */

const H_VIEW = { xMin: -0.52, xMax: 0.52, yMin: -0.03, yMax: 0.42 };
const IM_MIN = 0.015;
const IM_MAX = 0.4;
const TORUS_VIEW = { xMin: -0.3, xMax: W1 + 0.3, yMin: -0.35, yMax: W2 + 0.35 };
const CURVE_VIEW = { xMin: -1.7, xMax: 2.4, yMin: -2.3, yMax: 1.5 };
const TRAIL = 80;

const D7 = heegnerForms(37, -7)?.forms[0].tau ?? { re: -17 / 74, im: Math.sqrt(7) / 74 };

type Mode = 'free' | 'real';

function clampTau(p: Vec): Vec {
  return vec(Math.min(0.5, Math.max(-0.5, p.x)), Math.min(IM_MAX, Math.max(IM_MIN, p.y)));
}

function snapTau(p: Vec): Vec {
  const c = clampTau(p);
  const s = snapToRealLocus(coefficients37(), LATTICE, { re: c.x, im: c.y }, IM_MIN);
  if (!s || s.im > IM_MAX || Math.abs(s.re) > 0.5) return c;
  return vec(s.re, s.im);
}

interface Segment {
  a: Vec;
  b: Vec;
  egg: boolean;
}

/** The τ in the window whose image lies on the real curve, by marching squares on sin(2πt). */
function realPreimage(cols = 220, rows = 120): Segment[] {
  const a = coefficients37();
  const x0 = -0.5;
  const x1 = 0.5;
  const y0 = 0.02;
  const y1 = IM_MAX + 0.02;
  const g = new Float64Array((cols + 1) * (rows + 1));
  const c = new Float64Array((cols + 1) * (rows + 1));
  for (let j = 0; j <= rows; j++) {
    const y = y0 + ((y1 - y0) * j) / rows;
    for (let i = 0; i <= cols; i++) {
      const x = x0 + ((x1 - x0) * i) / cols;
      const z = parametrise(a, { re: x, im: y }, termsNeeded(y, 1e-9)).z;
      const t = latticeCoordinates(LATTICE, z)[1];
      g[j * (cols + 1) + i] = Math.sin(2 * Math.PI * t);
      c[j * (cols + 1) + i] = Math.cos(2 * Math.PI * t);
    }
  }
  const at = (i: number, j: number) => vec(x0 + ((x1 - x0) * i) / cols, y0 + ((y1 - y0) * j) / rows);
  const out: Segment[] = [];
  for (let j = 0; j < rows; j++) {
    for (let i = 0; i < cols; i++) {
      const idx = [j * (cols + 1) + i, j * (cols + 1) + i + 1, (j + 1) * (cols + 1) + i + 1, (j + 1) * (cols + 1) + i];
      const corners = [at(i, j), at(i + 1, j), at(i + 1, j + 1), at(i, j + 1)];
      const crossings: { p: Vec; egg: boolean }[] = [];
      for (let e = 0; e < 4; e++) {
        const u = idx[e];
        const v = idx[(e + 1) % 4];
        if ((g[u] > 0) === (g[v] > 0)) continue;
        // only genuine zeros, not the jump of sin through ±1 far from the real curve
        if (Math.abs(g[u]) > 0.9 || Math.abs(g[v]) > 0.9) continue;
        const s = g[u] / (g[u] - g[v]);
        const p = vec(corners[e].x + s * (corners[(e + 1) % 4].x - corners[e].x), corners[e].y + s * (corners[(e + 1) % 4].y - corners[e].y));
        crossings.push({ p, egg: c[u] + c[v] < 0 });
      }
      if (crossings.length === 2) out.push({ a: crossings[0].p, b: crossings[1].p, egg: crossings[0].egg });
    }
  }
  return out;
}

interface Image {
  raw: Complex;
  terms: number;
  qSize: number;
  reduced: { z: Complex; s: number; t: number };
  offset: number;
  piece: 'branch' | 'egg';
  point: { x: Complex; y: Complex } | null;
}

function imageOf(tau: Complex): Image {
  const v = parametrise(coefficients37(), tau);
  const reduced = reduceModLattice(LATTICE, v.z);
  const { offset, piece } = realLocusOffset(LATTICE, v.z);
  return { raw: v.z, terms: v.terms, qSize: v.qSize, reduced, offset, piece, point: pointAt(E, LATTICE, v.z) };
}

export function TheModularParametrisation() {
  const [mode, setMode] = useState<Mode>('free');
  const [skip, setSkip] = useState(0);
  const [trail, setTrail] = useState<Vec[]>([]);
  const preimage = useAfterMount(() => realPreimage(), 'preimage');
  const mounted = useAfterMount(() => true, 'mounted') !== null;

  const board = useBoard<'T'>({
    view: H_VIEW,
    initial: { T: vec(0.12, 0.15) },
    constrain: (_id, p) => (mode === 'real' ? snapTau(p) : clampTau(p)),
    draw: (b, pts) => {
      const t = { re: pts.T.x, im: pts.T.y };
      const g = bestGamma0(37, t, skip);
      drawHalfPlane(b, pts.T, g ? act(g, t) : null, preimage);
    },
    deps: [preimage, skip, mode],
  });
  const T = board.points.T;
  const tau = useMemo(() => ({ re: T.x, im: T.y }), [T.x, T.y]);
  const image = useMemo(() => imageOf(tau), [tau]);
  const gamma: Matrix | null = useMemo(() => bestGamma0(37, tau, skip), [tau, skip]);
  const gammaTau = gamma ? act(gamma, tau) : null;
  const image2 = useMemo(() => (gammaTau ? imageOf(gammaTau) : null), [gammaTau?.re, gammaTau?.im]); // eslint-disable-line react-hooks/exhaustive-deps
  const diff = image2 ? distanceToLattice(LATTICE, { re: image2.raw.re - image.raw.re, im: image2.raw.im - image.raw.im }) : null;

  // Keep a short trail of where z has been.
  const zr = image.reduced.z;
  useEffect(() => {
    setTrail((old) => {
      const last = old[old.length - 1];
      if (last && Math.hypot(last.x - zr.re, last.y - zr.im) < 0.03) return old;
      return [...old.slice(-TRAIL + 1), vec(zr.re, zr.im)];
    });
  }, [zr.re, zr.im]);

  const place = (p: Vec) => {
    board.setPoints({ T: mode === 'real' ? snapTau(p) : clampTau(p) });
  };

  const onReal = Math.abs(image.offset) < 1e-6;
  const nearReal = Math.abs(image.offset) < 0.06;

  return (
    <DemoFrame>
      <div className="space-y-3 p-4">
        <div>
          <div className="mb-1 text-xs text-muted-foreground">The upper half plane (a window of it): drag τ</div>
          <canvas ref={board.ref} {...board.bind} className="h-[300px] w-full touch-none rounded-lg" aria-label="A window of the upper half plane with a draggable point tau and the point gamma tau" />
        </div>
        <div className="grid gap-3 sm:grid-cols-2">
          <div>
            <div className="mb-1 text-xs text-muted-foreground">The torus ℂ/Λ: where z(τ) lands</div>
            <TorusCanvas z={zr} z2={image2?.reduced.z ?? null} trail={trail} />
          </div>
          <div>
            <div className="mb-1 text-xs text-muted-foreground">The real curve y² + y = x³ − x</div>
            <CurveCanvas image={image} />
          </div>
        </div>
      </div>
      <DemoControls>
        <div className="flex flex-wrap items-center gap-2">
          <OptionGroup
            aria-label="How τ moves"
            options={[
              { value: 'free', label: 'Drag freely' },
              { value: 'real', label: 'Keep the image on the real curve' },
            ]}
            value={mode}
            onValueChange={(m) => {
              setMode(m);
              if (m === 'real') board.setPoints({ T: snapTau(T) });
            }}
          />
        </div>
        <div className="flex flex-wrap gap-2">
          <ActionButton onClick={() => place(vec(0, 0.15))}>τ on the imaginary axis</ActionButton>
          <ActionButton onClick={() => place(vec(D7.re, D7.im))}>The Heegner point for D = −7</ActionButton>
          <ActionButton onClick={() => setSkip((s) => (s + 1) % 6)}>Another γ</ActionButton>
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={complexText(tau, 4)} label="τ" tone="amber" />
          <DemoStat value={fixed(image.qSize, 4)} label="|q| = e^{−2π Im τ}" />
          <DemoStat value={String(image.terms)} label="terms of Σ (a_n/n) q^n for 16 digits" />
          <DemoStat value={`${fixed(image.reduced.s, 4)}, ${fixed(image.reduced.t, 4)}`} label="z = s·ω_1 + t·ω_2: (s, t)" tone="cyan" />
          <DemoStat value={image.point ? complexText(image.point.x, 5) : 'O'} label="x = ℘(z)" tone="cyan" />
          <DemoStat value={image.point ? complexText(image.point.y, 5) : 'O'} label="y = (℘′(z) − 1)/2" tone="cyan" />
          <DemoStat
            value={gamma ? `(${gamma.a} ${gamma.b} | ${gamma.c} ${gamma.d})` : '—'}
            label="γ in Γ_0(37): rows (a b | c d), 37 divides c"
            tone="rose"
          />
          <DemoStat value={gammaTau && image2 ? `${num(gammaTau.im, 3)} · ${image2.terms} terms` : '—'} label="Im γτ, and terms needed there" tone="rose" />
        </div>
        <DemoCallout tone="rose">
          {diff && image2 ? (
            <>
              Two routes, one point. Summed at τ ({image.terms} terms) and at γτ ({image2.terms} terms), the series give different complex numbers, but they differ
              by {diff.m}·ω<sub>1</sub> + {diff.n}·ω<sub>2</sub>, a whole period, up to {mounted ? num(diff.distance, 2) : '…'}: the same point of ℂ/Λ, so the same
              point of the curve.
            </>
          ) : (
            'No matrix of Γ₀(37) found for this τ.'
          )}
        </DemoCallout>
        <DemoCallout tone="amber">
          {image.point === null
            ? 'z is a lattice point: the image is O, the point at infinity.'
            : onReal
              ? `The image lies on the real curve, on the ${image.piece === 'egg' ? 'egg' : 'branch'}: x and y are real numbers.`
              : nearReal
                ? `The image is close to the ${image.piece === 'egg' ? 'egg' : 'branch'} but not on it, so x and y are complex. Drag τ onto one of the faint lines, or choose “Keep the image on the real curve”.`
                : 'This point of the curve has complex coordinates: most of the torus is not the real curve. The faint lines in the half plane are the τ whose image is real.'}
        </DemoCallout>
        <Legend>
          <Key colour={INK.handle}>τ, which you drag</Key>
          <Key colour={INK.sum}>γτ and its image (the second route)</Key>
          <Key colour={INK.point}>z(τ) and the point (x, y)</Key>
          <Key colour={INK.curve}>the real curve: two lines in the torus, egg and branch on the curve</Key>
          <Key colour={INK.generator}>the generator (0, 0)</Key>
        </Legend>
        <DemoNote>
          The coefficients a<sub>n</sub> come from counting points of 37a1 modulo primes. ℘ and ℘′ are summed as fast-converging q-series in the lattice, whose periods
          ω<sub>1</sub> ≈ {fixed(W1, 6)} and ω<sub>2</sub> ≈ {fixed(W2, 6)}i come from the AGM. The faint lines in the half plane (amber for the branch, sky for the
          egg) are drawn from a grid, so they are approximate near the bottom edge, where they crowd towards the real axis.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}

function drawHalfPlane(b: Board, T: Vec, gammaTau: Complex | null, preimage: Segment[] | null) {
  const { ctx } = b;
  // |q| levels
  for (const y of [0.1, 0.2, 0.3, 0.4]) {
    b.segment(vec(-0.5, y), vec(0.5, y), { colour: INK.grid, width: 1 });
    b.text(vec(-0.5, y), `Im τ = ${y}`, { colour: INK.dim, dx: 4, dy: -8 });
  }
  for (const x of [-0.5, 0, 0.5]) b.segment(vec(x, 0), vec(x, H_VIEW.yMax), { colour: INK.grid, width: 1 });
  b.segment(vec(H_VIEW.xMin, 0), vec(H_VIEW.xMax, 0), { colour: INK.axis, width: 1.5 });
  b.text(vec(0.5, 0), 'real axis', { colour: INK.dim, align: 'right', dy: 12 });
  if (preimage) {
    ctx.save();
    ctx.globalAlpha = 0.55;
    for (const s of preimage) b.segment(s.a, s.b, { colour: s.egg ? INK.point : INK.curve, width: 1.2 });
    ctx.restore();
  } else {
    b.text(vec(0, 0.3), 'computing the real preimage…', { colour: INK.dim, align: 'center' });
  }
  // the Heegner point for D = −7
  b.point(vec(D7.re, D7.im), INK.generator, 3.5);
  b.text(vec(D7.re, D7.im), 'D = −7', { colour: INK.generator, dx: 6, dy: -8 });
  if (gammaTau) {
    const g = vec(gammaTau.re, gammaTau.im);
    b.point(g, INK.sum, 4.5);
    b.segment(g, T, { colour: INK.sum, width: 1, dash: [4, 4] });
    b.text(g, 'γτ', { colour: INK.sum, dx: 6, dy: -10 });
  }
  b.handle(T, 'τ');
}

function TorusCanvas({ z, z2, trail }: { z: Complex; z2: Complex | null; trail: Vec[] }) {
  const ref = useCanvas(
    (ctx, width, height) => {
      const b = makeBoard(ctx, width, height, TORUS_VIEW);
      b.polygon([vec(0, 0), vec(W1, 0), vec(W1, W2), vec(0, W2)], { colour: INK.chord, width: 1.2, dash: [5, 4], fill: 'rgba(148, 163, 184, 0.05)' });
      b.segment(vec(0, 0), vec(W1, 0), { colour: INK.curve, width: 2.5 });
      b.segment(vec(0, W2), vec(W1, W2), { colour: INK.curve, width: 2.5 });
      b.segment(vec(0, W2 / 2), vec(W1, W2 / 2), { colour: INK.curve, width: 2.5 });
      b.text(vec(W1 / 2, 0), 'branch', { colour: INK.curve, align: 'center', dy: 12 });
      b.text(vec(W1 / 2, W2 / 2), 'egg', { colour: INK.curve, align: 'center', dy: -10 });
      for (const c of [vec(0, 0), vec(W1, 0), vec(0, W2), vec(W1, W2)]) b.point(c, INK.text, 3);
      b.text(vec(0, 0), 'O', { colour: INK.text, dx: -12, dy: 10 });
      b.text(vec(W1, 0), 'ω₁', { colour: INK.dim, dx: 6, dy: 10 });
      b.text(vec(0, W2), 'ω₂', { colour: INK.dim, dx: -18, dy: -8 });
      ctx.save();
      trail.forEach((p, i) => {
        ctx.globalAlpha = 0.15 + (0.5 * i) / Math.max(1, trail.length);
        b.point(p, INK.point, 2);
      });
      ctx.restore();
      if (z2) {
        ctx.save();
        ctx.strokeStyle = INK.sum;
        ctx.lineWidth = 2;
        const [sx, sy] = b.toScreen(vec(z2.re, z2.im));
        ctx.beginPath();
        ctx.arc(sx, sy, 9, 0, 2 * Math.PI);
        ctx.stroke();
        ctx.restore();
      }
      b.point(vec(z.re, z.im), INK.point, 5);
      b.text(vec(z.re, z.im), 'z(τ)', { colour: INK.point, dx: 8, dy: -10 });
    },
    [z.re, z.im, z2?.re, z2?.im, trail],
  );
  return <canvas ref={ref} className="h-[240px] w-full rounded-lg" aria-label="The period rectangle of 37a1 with the image point z" />;
}

function CurveCanvas({ image }: { image: Image }) {
  const ref = useCanvas(
    (ctx, width, height) => {
      const b = makeBoard(ctx, width, height, CURVE_VIEW);
      b.grid(1);
      b.axes(1);
      drawRealCurve(b, E);
      b.point(vec(0, 0), INK.generator, 4);
      b.text(vec(0, 0), '(0, 0)', { colour: INK.generator, dx: 6, dy: 12 });
      if (image.point === null) {
        b.text(vec(0.35, 1.3), 'the image is O, at infinity', { colour: INK.text, align: 'center' });
        return;
      }
      const exact = Math.abs(image.offset) < 1e-6;
      if (exact) {
        b.point(vec(image.point.x.re, image.point.y.re), INK.point, 6);
        return;
      }
      if (Math.abs(image.offset) < 0.06) {
        // the nearest real point: same s, t moved onto the line
        const s = image.reduced.s;
        const t = image.piece === 'egg' ? 0.5 : 0;
        const near = pointAt(E, LATTICE, { re: s * W1, im: t * W2 });
        if (near) {
          ctx.save();
          ctx.strokeStyle = INK.point;
          ctx.lineWidth = 2;
          ctx.setLineDash([3, 3]);
          const [sx, sy] = b.toScreen(vec(near.x.re, near.y.re));
          ctx.beginPath();
          ctx.arc(sx, sy, 8, 0, 2 * Math.PI);
          ctx.stroke();
          ctx.restore();
          b.text(vec(near.x.re, near.y.re), 'nearest real point', { colour: INK.point, dx: 10, dy: -12 });
        }
      }
      b.text(vec(0.35, 1.3), 'the image is not a real point', { colour: INK.dim, align: 'center' });
    },
    [image],
  );
  return <canvas ref={ref} className="h-[240px] w-full rounded-lg" aria-label="The real curve y squared plus y equals x cubed minus x, with the image point when it is real" />;
}
