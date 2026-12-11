'use client';

import React, { useMemo, useRef, useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoStat, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { walkPolygon, type P2 } from '@/lib/topology/polygonWalk';
import { analyse, displayLabel, parseFaces } from '@/lib/topology/surfaceWords';
import { INK } from '../shared/palette';
import { PolygonWordView, letterColours } from './PolygonWordView';

/**
 * A walker on a glued polygon. It goes straight, leaves through an edge and comes back in through
 * the partner edge. It carries a yellow dot on its left side; after a twisted gluing the dot is on
 * its right in the picture, because the walker has come back as its mirror image.
 */

const WORDS = [
  { value: 'aba⁻¹b⁻¹', label: 'Torus' },
  { value: 'abab⁻¹', label: 'Klein bottle' },
  { value: 'abab', label: 'Projective plane' },
  { value: 'abcb', label: 'Möbius band' },
  { value: 'abcb⁻¹', label: 'Annulus' },
  { value: 'abca⁻¹b⁻¹c⁻¹', label: 'Hexagon torus' },
];


function Walker({ at, heading, mirrored, colour, faded = false }: { at: P2; heading: P2; mirrored: boolean; colour: string; faded?: boolean }) {
  // Screen coordinates have y down.
  const p: P2 = [at[0], -at[1]];
  const h: P2 = [heading[0], -heading[1]];
  const s = 0.09;
  const tip: P2 = [p[0] + h[0] * s * 1.4, p[1] + h[1] * s * 1.4];
  const nrm: P2 = [h[1], -h[0]]; // the walker's left on screen
  const l: P2 = [p[0] - h[0] * s + nrm[0] * s * 0.8, p[1] - h[1] * s + nrm[1] * s * 0.8];
  const r: P2 = [p[0] - h[0] * s - nrm[0] * s * 0.8, p[1] - h[1] * s - nrm[1] * s * 0.8];
  const side = mirrored ? -1 : 1;
  const dot: P2 = [p[0] + nrm[0] * s * 0.9 * side, p[1] + nrm[1] * s * 0.9 * side];
  return (
    <g opacity={faded ? 0.45 : 1}>
      <polygon points={[tip, l, r].map((q) => q.join(',')).join(' ')} fill={colour} stroke={INK.background} strokeWidth={0.012} />
      <circle cx={dot[0]} cy={dot[1]} r={0.035} fill={INK.highlight} />
    </g>
  );
}

export function WalkOnGlued() {
  const [text, setText] = useState('abab⁻¹');
  const [angle, setAngle] = useState(70);
  const [distance, setDistance] = useState(25);
  const [start, setStart] = useState<P2>([0.15, -0.3]);
  const svgRef = useRef<HTMLDivElement>(null);
  const word = useMemo(() => {
    const parsed = parseFaces(text);
    return parsed.ok ? parsed.faces[0] : [];
  }, [text]);
  const info = useMemo(() => analyse([word]), [word]);
  const colours = useMemo(() => letterColours(word.map((x) => x.label)), [word]);
  // Distances are counted in edge lengths of the polygon (circumradius 1).
  const length = (distance / 10) * 2 * Math.sin(Math.PI / Math.max(word.length, 2));
  const walk = useMemo(() => walkPolygon(word, start, (angle * Math.PI) / 180, length), [word, start, angle, length]);
  const flips = walk.crossings.filter((c) => c.flips).length;
  const startHeading: P2 = [Math.cos((angle * Math.PI) / 180), Math.sin((angle * Math.PI) / 180)];

  const pick = (e: React.PointerEvent<HTMLDivElement>) => {
    const box = svgRef.current?.querySelector('svg')?.getBoundingClientRect();
    if (!box || !box.width) return;
    const x = ((e.clientX - box.left) / box.width) * 2.7 - 1.35;
    const y = -(((e.clientY - box.top) / box.height) * 2.7 - 1.35);
    // Keep the start well inside the polygon.
    const r = Math.hypot(x, y);
    const max = word.length === 4 ? 0.62 : 0.75;
    const k = r > max ? max / r : 1;
    if (Number.isFinite(x) && Number.isFinite(y)) setStart([x * k, y * k]);
  };

  let callout: string;
  if (walk.stoppedAt !== null) {
    callout = `The walker reached the edge ${displayLabel(word[walk.stoppedAt].label)}, which is not glued to anything: it is the boundary of the ${info.name}, and the walk stops there.`;
  } else if (walk.crossings.length === 0) {
    callout = 'Lengthen the walk. When the walker reaches an edge it reappears on the edge with the same letter, at the point the arrows match up.';
  } else if (flips === 0) {
    callout = info.orientable
      ? `${walk.crossings.length} crossings and the yellow dot is still on the walker’s left. On the ${info.name} no gluing turns anything over, which is what orientable means.`
      : `${walk.crossings.length} crossings so far, none through a twisted pair. Change the direction and the walker will find one.`;
  } else {
    callout = `${flips} of the ${walk.crossings.length} crossings went through a twisted pair (ringed in rose), and each one swapped the walker’s left and right. ${
      walk.mirrored ? 'Right now the yellow dot is on its right: it has come back as its own mirror image.' : 'An even number of swaps puts the dot back on the left.'
    } No sliding on an orientable surface can do that.`;
  }

  return (
    <DemoFrame>
      <div className="grid gap-0 md:grid-cols-[1fr_14rem]">
        <div className="p-3" ref={svgRef} onPointerDown={pick}>
          <PolygonWordView
            word={word}
            colours={colours}
            size={380}
            ariaLabel={`The ${info.name} as a polygon ${text}, with a walker’s straight path drawn across it. Click inside to move the start.`}
          >
            {walk.pieces.map(([a, b], i) => (
              <line
                key={i}
                x1={a[0]}
                y1={-a[1]}
                x2={b[0]}
                y2={-b[1]}
                stroke={INK.path}
                strokeWidth={0.018}
                strokeOpacity={0.25 + (0.75 * (i + 1)) / walk.pieces.length}
              />
            ))}
            {walk.crossings.map((c, i) => (
              <circle key={i} cx={c.at[0]} cy={-c.at[1]} r={c.flips ? 0.045 : 0.03} fill="none" stroke={c.flips ? INK.closed : colours.get(c.label)} strokeWidth={0.015} />
            ))}
            <Walker at={start} heading={startHeading} mirrored={false} colour={INK.dim} faded />
            <Walker at={walk.end} heading={walk.heading} mirrored={walk.mirrored} colour={INK.path} />
          </PolygonWordView>
        </div>
        <div className="grid grid-cols-3 content-start gap-3 p-4 md:grid-cols-1">
          <DemoStat value={walk.crossings.length} label="Edges crossed" />
          <DemoStat value={flips} label="Through a twisted pair" alarming={flips > 0} />
          <DemoStat value={walk.mirrored ? 'right' : 'left'} label="Yellow dot is on the walker’s" tone={walk.mirrored ? 'rose' : 'emerald'} />
        </div>
      </div>
      <DemoControls>
        <OptionGroup aria-label="Surface" options={WORDS} value={text} onValueChange={setText} />
        <div className="grid gap-3 md:grid-cols-2">
          <LabeledSlider label="Direction" value={angle} displayValue={`${angle}°`} min={0} max={359} onValueChange={setAngle} />
          <LabeledSlider label="Distance walked (in edge lengths)" value={distance} displayValue={(distance / 10).toFixed(1)} min={0} max={200} onValueChange={setDistance} />
        </div>
        <DemoCallout>{callout}</DemoCallout>
      </DemoControls>
    </DemoFrame>
  );
}
