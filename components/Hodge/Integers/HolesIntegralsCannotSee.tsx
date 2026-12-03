'use client';

import React, { useMemo, useRef, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, OptionGroup } from '@/components/shared/DemoControls';
import { makeBoard } from '@/components/Geometry/shared/board';
import { seededRandom } from '@/lib/hodge/dec';
import { classOrder, closedCochainBasis, coboundary, pairCochain, squareHomology, SURFACES, type SurfaceId } from '@/lib/hodge/torsion';
import { INK, useAnimationLoop, useCanvas } from '../shared/canvas';
import { Key, Legend, SimButtons } from '../shared/ui';
import { fmt } from './format';
import { SmithStepper } from './SmithStepper';
import { drawSquare, drawTwice, EDGE_COLOUR, LOOPS, TWICE_CAPTIONS, TWICE_PHASES, vertexColour } from './square';

/**
 * A square with its sides glued in pairs: sphere, torus, Klein bottle, projective plane. The library
 * builds the cell complex, reduces its boundary matrices to Smith normal form (shown step by step in
 * SmithStepper) and reads off the homology. A loop drawn on the square gets its class's order, computed
 * exactly, and the integral of a random closed flow round it. On the projective plane an animation shows
 * the loop once across failing to bound, and twice across running round the boundary of the square.
 */

const VIEW = { xMin: -0.22, xMax: 1.22, yMin: -0.2, yMax: 1.2 };
const ORDER_TEXT = (o: number | null) => (o === null ? '—' : o === Infinity ? '∞' : String(o));

function useClosedFlow(surface: SurfaceId, seed: number) {
  return useMemo(() => {
    const { complex } = squareHomology(SURFACES[surface].sides);
    const basis = closedCochainBasis(complex);
    const rand = seededRandom(1000 + seed * 7 + surface.length);
    const omega = complex.edges.map(() => 0);
    for (const k of basis) {
      const r = Math.round((rand() * 3 - 1.5) * 100) / 100 || 0.6;
      k.forEach((x, j) => (omega[j] += r * x));
    }
    // Add a gradient, the coboundary of a random function on the vertices: it changes no loop integral.
    const f = Array.from({ length: complex.vertices }, () => Math.round((rand() * 2 - 1) * 100) / 100);
    const exact = coboundary(complex, f);
    return omega.map((w, j) => w + exact[j]);
  }, [surface, seed]);
}

export function HolesIntegralsCannotSee() {
  const [surfaceId, setSurfaceId] = useState<SurfaceId>('projective');
  const [loopIndex, setLoopIndex] = useState(0);
  const [seed, setSeed] = useState(0);
  const [running, setRunning] = useState(false);
  const [time, setTime] = useState(TWICE_PHASES);

  const surface = SURFACES[surfaceId];
  const homology = useMemo(() => squareHomology(surface.sides), [surface]);
  const { complex } = homology;
  const loops = LOOPS[surfaceId];
  const loop = loops[Math.min(loopIndex, loops.length - 1)];
  const order = useMemo(() => classOrder(complex, loop.chain), [complex, loop]);
  const omega = useClosedFlow(surfaceId, seed);
  const once = pairCochain(omega, loop.chain);
  const twice = pairCochain(omega, loop.chain.map((c) => 2 * c));
  const animated = surfaceId === 'projective';

  const timeRef = useRef(time);
  timeRef.current = time;
  useAnimationLoop((dt) => {
    const next = timeRef.current + dt * 0.55;
    if (next >= TWICE_PHASES) {
      setTime(TWICE_PHASES);
      setRunning(false);
    } else setTime(next);
  }, running);

  const ref = useCanvas(
    (ctx, w, h) => {
      const b = makeBoard(ctx, w, h, VIEW);
      drawSquare(b, surface, complex.cornerVertex, 'rgba(148, 163, 184, 0.06)');
      if (animated) drawTwice(b, loop, time);
      else
        loops.forEach((l, i) => {
          const chosen = i === loopIndex;
          b.segment(l.from, l.to, { colour: chosen ? INK.harmonic : 'rgba(52, 211, 153, 0.3)', width: chosen ? 4 : 2, dash: chosen ? [] : [5, 5] });
          if (chosen) {
            b.point(l.from, INK.accent, 5);
            b.point(l.to, INK.accent, 5);
          }
        });
      // The closed flow's value on each edge, written beside the bottom and right sides.
      omega.forEach((wv, j) => {
        const label = complex.edges[j];
        const k = surface.sides.findIndex((s) => s.label === label);
        const mid = k === 0 ? { x: 0.5, y: -0.14 } : { x: 1.14, y: 0.5 };
        b.text(mid, `ω(${label}) = ${fmt(wv, 2)}`, { colour: EDGE_COLOUR[label], align: 'center', font: '11px ui-monospace, monospace' });
      });
    },
    [surface, complex, loop, loops, loopIndex, omega, time, animated],
  );

  const choose = (id: SurfaceId) => {
    setSurfaceId(id);
    setLoopIndex(0);
    setRunning(false);
    setTime(TWICE_PHASES);
  };

  const phase = Math.min(TWICE_PHASES - 1, Math.floor(time));
  const torsion = order !== null && order !== Infinity && order > 1;

  return (
    <DemoFrame>
      <div className="grid gap-4 p-3 md:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
        <div>
          <canvas
            ref={ref}
            className="h-[340px] w-full rounded-md"
            aria-label={`The square for the ${surface.name.toLowerCase()}, boundary word ${surface.word}: sides with the same letter are glued so that their arrows match. The chosen loop is drawn across it, with the closed flow's values on the edges.`}
          />
          {animated && <p className="mt-1 min-h-[2.5rem] text-xs text-muted-foreground">{TWICE_CAPTIONS[phase]}</p>}
        </div>
        <SmithStepper key={surfaceId} homology={homology} />
      </div>
      <DemoControls>
        <OptionGroup
          options={(['sphere', 'torus', 'klein', 'projective'] as SurfaceId[]).map((id) => ({ value: id, label: SURFACES[id].name }))}
          value={surfaceId}
          onValueChange={choose}
          aria-label="Which surface to glue from the square"
        />
        <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
          <span>Loop:</span>
          <OptionGroup options={loops.map((l, i) => ({ value: i, label: l.name }))} value={loopIndex} onValueChange={setLoopIndex} aria-label="Which loop to follow" />
          <ActionButton onClick={() => setSeed((s) => s + 1)}>Another closed flow</ActionButton>
        </div>
        {animated && (
          <SimButtons
            running={running}
            onToggle={() => {
              if (time >= TWICE_PHASES) setTime(0);
              setRunning((r) => !r);
            }}
            onStep={() => setTime((t) => (t >= TWICE_PHASES ? 1 : Math.min(TWICE_PHASES, Math.floor(t) + 1)))}
            onReset={() => {
              setRunning(false);
              setTime(0);
            }}
          />
        )}
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={surface.word} label="boundary word of the square" />
          <DemoStat value={ORDER_TEXT(order)} label="order of the loop’s class (exact)" tone={torsion ? 'amber' : undefined} />
          <DemoStat value={fmt(once, 3)} label="∫ of the flow round the loop" tone="emerald" />
          <DemoStat value={fmt(twice, 3)} label="∫ round the loop twice" tone="emerald" />
        </div>
        <DemoCallout tone={torsion ? 'amber' : 'emerald'}>
          {order === 1
            ? 'This loop bounds a piece of the surface, so its class is zero, and every closed flow integrates to zero round it.'
            : torsion
              ? `The loop is not a boundary, but ${order} times it is. So ∫ round the loop = (1/${order}) × ∫ round ${order} times the loop = (1/${order}) × ∫ over a boundary = 0, for every closed flow. A real number cannot record a class of finite order: integrals do not see this hole.`
              : 'This class has infinite order, and closed flows do see it: change the flow and the integral changes, and twice the loop gives twice the integral.'}
        </DemoCallout>
        <Legend>
          <Key colour={INK.loopA}>side a (one arrowhead)</Key>
          <Key colour={INK.loopB}>side b (two arrowheads)</Key>
          {animated ? (
            <>
              <Key colour={INK.loopA}>first pass</Key>
              <Key colour={INK.coexact} dashed>
                second pass
              </Key>
              <Key colour={INK.accent}>the square it bounds</Key>
            </>
          ) : (
            <Key colour={INK.harmonic}>the chosen loop</Key>
          )}
          {Array.from({ length: complex.vertices }, (_, v) => (
            <Key key={v} colour={vertexColour(v)}>
              {`corner class v${'₁₂₃'[v] ?? v + 1}`}
            </Key>
          ))}
        </Legend>
        <DemoNote>
          Sides with the same letter are glued so their arrows agree, and corners of one colour become one point. A closed flow here is a real number on each
          edge that adds up to zero round the face (the library’s basis of closed cochains plus a random gradient); its integral round a loop is the sum
          over the edges the loop follows. None of these four surfaces is a complex variety, and two cannot even be oriented: they are only the simplest
          places to see torsion. The same thing happens on complex projective varieties: an Enriques surface has first homology ℤ/2.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
