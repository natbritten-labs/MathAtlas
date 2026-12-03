'use client';

import React, { useState } from 'react';
import {
  ActionButton,
  DemoCallout,
  DemoControls,
  DemoFrame,
  DemoNote,
  DemoStat,
  ToggleButton,
} from '@/components/shared/DemoControls';
import { fixed } from '@/components/QFT/Vacuum/plot';
import {
  type Vec,
  add,
  altitudeFoot,
  angles,
  dist,
  intersectLines,
  midpoint,
  perp,
  sub,
  toDegrees,
  vec,
} from '@/lib/geometry/core';
import { type CentresReport, type Location, centresReport } from '@/lib/geometry/constructions-catalogue';
import { type Board, type View, useBoard } from '../shared/board';
import { INK } from '../shared/canvas';
import { Key, Legend } from '../shared/ui';
import { keepInside } from './draw';

/**
 * A triangle the reader drags, with its four classical centres, each where
 * three lines meet, then the Euler line through O, G and H and the circle
 * through nine special points.
 */

const VIEW: View = { xMin: -5, xMax: 5, yMin: -3.6, yMax: 4 };
const inside = keepInside(VIEW);

const COLOUR = {
  O: '#e879f9',
  I: '#38bdf8',
  G: '#fbbf24',
  H: '#fb7185',
  euler: '#f8fafc',
  nine: INK.result,
};

type Pts = Record<'A' | 'B' | 'C', Vec>;
type PresetId = 'scalene' | 'equilateral' | 'isosceles' | 'right' | 'obtuse';

const H3 = Math.sqrt(3);
const PRESETS: { id: PresetId; label: string; pts: Pts }[] = [
  { id: 'scalene', label: 'Acute', pts: { A: vec(-3, -2), B: vec(3.2, -2), C: vec(0.8, 2.6) } },
  { id: 'equilateral', label: 'Equilateral', pts: { A: vec(-2.6, -1.8), B: vec(2.6, -1.8), C: vec(0, -1.8 + 2.6 * H3) } },
  { id: 'isosceles', label: 'Isosceles', pts: { A: vec(-2, -2), B: vec(2, -2), C: vec(0, 3) } },
  { id: 'right', label: 'Right-angled', pts: { A: vec(-2.5, -2), B: vec(3, -2), C: vec(-2.5, 2.5) } },
  { id: 'obtuse', label: 'Obtuse', pts: { A: vec(-3.6, -1.8), B: vec(3.6, -1.8), C: vec(-2, 0.4) } },
];

type Show = { O: boolean; I: boolean; G: boolean; H: boolean; euler: boolean; nine: boolean };

const WHERE: Record<Location, string> = { inside: 'inside', on: 'on the triangle', outside: 'outside' };

export function FourCentres() {
  const [show, setShow] = useState<Show>({ O: true, I: false, G: true, H: true, euler: true, nine: false });
  const toggle = (k: keyof Show) => (v: boolean) => setShow((s) => ({ ...s, [k]: v }));

  const { ref, points, setPoints, bind } = useBoard<'A' | 'B' | 'C'>({
    view: VIEW,
    initial: PRESETS[0].pts,
    constrain: (_id, p) => inside(p),
    draw: (b, pts) => drawCentres(b, pts, show),
    deps: [show],
  });

  const { A, B, C } = points;
  const rep = centresReport(A, B, C);
  const ang = angles(A, B, C);
  const degs = [ang.A, ang.B, ang.C].map(toDegrees);
  const scale = rep?.R ?? 1;
  const isosceles = rep !== null && (rep.incentreOffEuler === null || rep.incentreOffEuler < 2e-3);

  let story: string;
  if (!rep) story = 'The three points are in a line, so there is no triangle and none of the centres exists.';
  else if (rep.hgOverGo === null)
    story = 'Equilateral: all four centres sit at one point. With O, G and H the same, there is no line through them, so the Euler line is undefined.';
  else if (rep.where.H === 'on')
    story = 'A right angle: the altitudes from the other two corners are the legs themselves, so H sits on the right-angle corner, and O at the midpoint of the hypotenuse.';
  else if (rep.where.H === 'outside')
    story = 'An obtuse angle: the altitudes must be extended beyond the triangle to meet, so H lies outside, and O lies outside on the far side.';
  else story = 'Every angle is acute, so O and H both lie inside. Drag a corner until an angle opens past 90° and watch them leave.';

  return (
    <DemoFrame>
      <canvas
        ref={ref}
        {...bind}
        className="h-[380px] w-full touch-none"
        aria-label="A triangle with its centres. Drag the blue corners A, B and C, or focus the board and use the arrow keys; Space picks the next corner."
      />
      <DemoControls>
        <div className="flex flex-wrap gap-2">
          <ToggleButton pressed={show.O} onPressedChange={toggle('O')} tone="fuchsia">
            Circumcentre O
          </ToggleButton>
          <ToggleButton pressed={show.I} onPressedChange={toggle('I')} tone="cyan">
            Incentre I
          </ToggleButton>
          <ToggleButton pressed={show.G} onPressedChange={toggle('G')} tone="amber">
            Centroid G
          </ToggleButton>
          <ToggleButton pressed={show.H} onPressedChange={toggle('H')} tone="rose">
            Orthocentre H
          </ToggleButton>
          <ToggleButton pressed={show.euler} onPressedChange={toggle('euler')}>
            Euler line
          </ToggleButton>
          <ToggleButton pressed={show.nine} onPressedChange={toggle('nine')} tone="emerald">
            Nine-point circle
          </ToggleButton>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs text-muted-foreground">Triangles:</span>
          {PRESETS.map((p) => (
            <ActionButton key={p.id} onClick={() => setPoints(p.pts)}>
              {p.label}
            </ActionButton>
          ))}
        </div>
        <DemoCallout>{story}</DemoCallout>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={rep?.hgOverGo != null ? fixed(rep.hgOverGo, 3) : '—'} label="HG ÷ GO (Euler: exactly 2)" tone="rose" />
          <DemoStat value={rep ? fixed(rep.nineOverR, 3) : '—'} label="nine-point radius ÷ circumradius (exactly ½)" tone="emerald" />
          <DemoStat value={rep ? WHERE[rep.where.O] : '—'} label="where O is" tone="fuchsia" />
          <DemoStat value={rep ? WHERE[rep.where.H] : '—'} label="where H is" tone="rose" />
          <DemoStat value={rep ? `${fixed(degs[0], 2)}°` : '—'} label="∠A" tone="violet" />
          <DemoStat value={rep ? `${fixed(degs[1], 2)}°` : '—'} label="∠B" tone="violet" />
          <DemoStat value={rep ? `${fixed(degs[2], 2)}°` : '—'} label="∠C" tone="violet" />
          <DemoStat
            value={rep ? (rep.incentreOffEuler === null ? '—' : isosceles ? 'on it' : `${fixed(rep.incentreOffEuler * scale, 2)} units`) : '—'}
            label={rep?.incentreOffEuler === null && rep ? 'I to the Euler line (no line)' : 'I to the Euler line'}
            tone="cyan"
          />
        </div>
        {rep && show.nine && (
          <p className="text-xs text-muted-foreground">
            The nine marked points are all within {fixed(rep.nineSpread * rep.R, 6)} units of the circle through the three midpoints.
          </p>
        )}
        <Legend>
          <Key colour={COLOUR.O}>perpendicular bisectors → O</Key>
          <Key colour={COLOUR.I}>angle bisectors → I</Key>
          <Key colour={COLOUR.G}>medians → G</Key>
          <Key colour={COLOUR.H}>altitudes → H</Key>
          <Key colour={COLOUR.nine}>nine-point circle</Key>
        </Legend>
        <DemoNote>
          Each centre is computed from its own definition and each ratio is measured from the figure, so agreement is a
          check, not an assumption. “On the triangle” means within 0.2% of the longest side, about the width of a line.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}

function drawCentres(b: Board, pts: Pts, show: Show) {
  b.grid(1);
  const { A, B, C } = pts;
  const rep = centresReport(A, B, C);
  b.polygon([A, B, C], { colour: INK.measured, width: 2, fill: 'rgba(148, 163, 184, 0.08)' });
  if (rep) drawFamilies(b, pts, rep, show);
  b.handle(A, 'A');
  b.handle(B, 'B');
  b.handle(C, 'C');
}

function drawFamilies(b: Board, { A, B, C }: Pts, rep: CentresReport, show: Show) {
  const V = [A, B, C];
  const thin = (colour: string) => ({ colour, width: 1.25 });

  if (show.O) {
    b.circle(rep.O, rep.R, { colour: COLOUR.O, width: 1.25, dash: [6, 5] });
    for (let i = 0; i < 3; i++) {
      const p = V[(i + 1) % 3];
      const q = V[(i + 2) % 3];
      const m = midpoint(p, q);
      b.line(m, add(m, perp(sub(q, p))), thin(COLOUR.O));
      b.ticks(p, m, 1, COLOUR.O);
      b.ticks(m, q, 1, COLOUR.O);
    }
  }
  if (show.I) {
    b.circle(rep.I, rep.r, { colour: COLOUR.I, width: 1.25, dash: [6, 5] });
    for (let i = 0; i < 3; i++) {
      const end = intersectLines(V[i], rep.I, V[(i + 1) % 3], V[(i + 2) % 3]);
      if (end) b.segment(V[i], end, thin(COLOUR.I));
    }
  }
  if (show.G) {
    for (let i = 0; i < 3; i++) b.segment(V[i], midpoint(V[(i + 1) % 3], V[(i + 2) % 3]), thin(COLOUR.G));
  }
  if (show.H) {
    for (let i = 0; i < 3; i++) {
      const p = V[(i + 1) % 3];
      const q = V[(i + 2) % 3];
      const foot = altitudeFoot(V[i], p, q);
      b.segment(V[i], foot, thin(COLOUR.H));
      // Extend the altitude (and the side) dashed when H lies outside the triangle.
      if (rep.where.H === 'outside') {
        b.segment(V[i], rep.H, { colour: COLOUR.H, width: 1, dash: [4, 4] });
        b.segment(foot, dist(foot, p) < dist(foot, q) ? p : q, { colour: INK.measured, width: 1, dash: [3, 4] });
      }
      if (dist(foot, V[i]) > 1e-6) b.angle(foot, V[i], dist(foot, p) > 1e-6 ? p : q, { colour: COLOUR.H, radiusPx: 10 });
    }
  }
  if (show.euler && rep.hgOverGo !== null) b.line(rep.O, rep.H, { colour: COLOUR.euler, width: 1.75 });
  if (show.nine) {
    b.circle(rep.nine.c, rep.nine.r, { colour: COLOUR.nine, width: 2 });
    for (const p of rep.ninePoints) b.point(p, COLOUR.nine, 3);
  }
  const marks: [keyof Show, Vec, string][] = [
    ['O', rep.O, 'O'],
    ['I', rep.I, 'I'],
    ['G', rep.G, 'G'],
    ['H', rep.H, 'H'],
  ];
  const euler = show.euler && rep.hgOverGo !== null;
  for (const [k, p, name] of marks) {
    const visible = show[k] || (euler && k !== 'I');
    if (!visible) continue;
    const colour = COLOUR[k as 'O' | 'I' | 'G' | 'H'];
    b.point(p, colour, 5);
    b.text(p, name, { colour, dx: 8, dy: name === 'G' ? 14 : -10 });
  }
}
