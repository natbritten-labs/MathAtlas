'use client';

import React, { useCallback, useMemo, useState } from 'react';
import { dodecahedron, FLAT_DIHEDRAL_DEGREES, GENERATOR_NAMES, glueDodecahedron, summariseGroup } from '@/lib/poincare/dodecahedral';
import { formatAbelian, formatWord, reduce } from '@/lib/poincare/groups';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, OptionGroup } from '@/components/shared/DemoControls';
import { INK } from '../shared/canvas';
import { Key, Legend, SimButtons } from '../shared/ui';
import { OutsideScene, type ColourBy } from './OutsideScene';
import { FlyInsideScene } from './FlyInsideScene';
import { faceLabel, pairColour, TWISTS, type TwistValue } from './palette';

/**
 * Glue a dodecahedron: tap a face to watch it slide and turn onto the opposite face, colour the edges
 * and corners by the classes the gluing makes, and read off V − E + F − C and the group. A second view
 * flies a ship around inside, coming back through the opposite face turned by the twist.
 */

const HEIGHT = 380;
/** Coset enumeration gives up after this many cosets (the Seifert–Weber group is infinite). */
const MAX_COSETS = 20_000;
const WORD_SHOWN = 24;

type Mode = 'outside' | 'inside';

const fmtDeg = (x: number) => `${x.toFixed(x % 1 === 0 ? 0 : 2)}°`;

export function GlueDodecahedron() {
  const [mode, setMode] = useState<Mode>('outside');
  const [twist, setTwist] = useState<TwistValue>(1);
  const [colourBy, setColourBy] = useState<ColourBy>('faces');
  const [selected, setSelected] = useState<number | null>(null);
  const [flightKey, setFlightKey] = useState(0);
  // Flying inside.
  const [running, setRunning] = useState(false);
  const [hopKey, setHopKey] = useState(0);
  const [resetKey, setResetKey] = useState(0);
  const [path, setPath] = useState<{ faces: number[]; last: { face: number; entered: number } | null }>({ faces: [], last: null });

  const d = dodecahedron();
  const gluing = glueDodecahedron(twist);
  const group = useMemo(() => (gluing ? summariseGroup(gluing.presentation, MAX_COSETS) : null), [gluing]);

  const pick = useCallback((face: number) => {
    setSelected(face);
    setFlightKey((k) => k + 1);
  }, []);
  const changeTwist = (t: TwistValue) => {
    setTwist(t);
    setSelected(null);
    setPath({ faces: [], last: null });
    setRunning(false);
  };
  const onCross = useCallback((face: number) => {
    setPath((p) => ({ faces: [...p.faces, face], last: { face, entered: dodecahedron().opposite[face] } }));
  }, []);
  const resetFlight = () => {
    setRunning(false);
    setResetKey((k) => k + 1);
    setPath({ faces: [], last: null });
  };

  if (!gluing || !group) return null;
  const { V, E, F, C, euler } = gluing.counts;
  const perClass = gluing.cycles[0].edges.length;
  const angle = gluing.requiredDihedral;
  const geometry = angle > FLAT_DIHEDRAL_DEGREES + 1e-9 ? 'spherical' : 'hyperbolic';

  const word = reduce(path.faces.map((f) => (gluing.pairOf[f] + 1) * gluing.sign[f]));
  const wordText = formatWord(word.slice(-WORD_SHOWN), GENERATOR_NAMES);
  const turnDeg = twist * 36;

  let message: string;
  if (mode === 'inside') {
    message = path.last
      ? `Out through face ${faceLabel(gluing, path.last.face)}, back in through face ${faceLabel(gluing, path.last.entered)}, turned ${turnDeg}° about the direction you were flying. The room is the same room: there is nothing beyond the faces, only more of it.`
      : 'Press Play to fly forward, and drag (or use the arrow keys) to steer. Watch what happens as you reach a face.';
  } else if (selected !== null) {
    const partner = d.opposite[selected];
    message = `Face ${faceLabel(gluing, selected)} slides across to face ${faceLabel(gluing, partner)} and turns ${turnDeg}° on the way; the coloured dots show which corner lands on which. Slid straight across without turning, the corners would miss: opposite faces are offset by 36°.`;
  } else if (colourBy === 'edges') {
    message = `The 30 edges fall into ${E} classes of ${perClass}: edges of one colour become a single edge after gluing, with ${perClass} copies of the dodecahedron round it. Their angles must add up to 360°, so each must be ${fmtDeg(angle)}; a flat dodecahedron’s is ${fmtDeg(FLAT_DIHEDRAL_DEGREES)}.`;
  } else if (colourBy === 'corners') {
    message = `The 20 corners fall into ${V} ${V === 1 ? 'class' : 'classes'}: corners of one colour become a single point after gluing.`;
  } else {
    message = 'Tap a face to watch where the gluing sends it. Faces of the same colour are glued to each other.';
  }
  const verdict =
    twist === 1
      ? `With a one-tenth turn the result is the Poincaré homology sphere: its group has ${group.order} elements, yet H₁ = ${formatAbelian(group.homology)}, exactly the homology of S³.`
      : twist === 3
        ? `With a three-tenths turn the result is the Seifert–Weber space: the enumeration gave up after ${group.defined.toLocaleString('en-GB')} cosets (the group is infinite) and H₁ = ${formatAbelian(group.homology)}.`
        : `A half turn glues each point to its opposite, x to −x: the result is ℝP³, with a group of ${group.order} elements and H₁ = ${formatAbelian(group.homology)}.`;

  return (
    <DemoFrame>
      <div className="relative">
        {mode === 'outside' ? (
          <OutsideScene twist={twist} colourBy={colourBy} selected={selected} flightKey={flightKey} onPick={pick} height={HEIGHT} />
        ) : (
          <FlyInsideScene twist={twist} running={running} hopKey={hopKey} resetKey={resetKey} onCross={onCross} height={HEIGHT} />
        )}
        <div className="pointer-events-none absolute left-3 top-3 rounded bg-black/50 px-2 py-1 text-xs text-slate-200">
          {mode === 'outside' ? 'Drag to turn, tap a face' : 'Drag or arrow keys to steer'}
        </div>
      </div>
      <DemoControls>
        <div className="flex flex-wrap items-center gap-3">
          <OptionGroup
            aria-label="View"
            options={[
              { value: 'outside', label: 'From outside' },
              { value: 'inside', label: 'Fly inside' },
            ]}
            value={mode}
            onValueChange={(m) => {
              setMode(m);
              setRunning(false);
            }}
          />
          <OptionGroup aria-label="Twist" options={TWISTS.map((t) => ({ value: t.value, label: t.label }))} value={twist} onValueChange={changeTwist} />
        </div>
        {mode === 'outside' ? (
          <div className="flex flex-wrap items-center gap-3">
            <OptionGroup
              aria-label="Colour by"
              options={[
                { value: 'faces', label: 'Face pairs' },
                { value: 'edges', label: 'Edge classes' },
                { value: 'corners', label: 'Corner classes' },
              ]}
              value={colourBy}
              onValueChange={setColourBy}
            />
            <div className="flex flex-wrap gap-1" role="group" aria-label="Show the gluing of a face">
              {GENERATOR_NAMES.map((name, k) => {
                const face = gluing.pairOf.findIndex((p, f) => p === k && gluing.sign[f] > 0);
                return (
                  <ActionButton key={name} size="sm" primary={selected === face} onClick={() => pick(face)} title={`Glue face ${name} to face ${name}⁻¹`}>
                    <span style={{ color: selected === face ? undefined : pairColour(k) }}>{name}</span>
                  </ActionButton>
                );
              })}
              {selected !== null && (
                <ActionButton size="sm" onClick={() => setSelected(null)}>
                  Clear
                </ActionButton>
              )}
            </div>
          </div>
        ) : (
          <SimButtons running={running} onToggle={() => setRunning((r) => !r)} onStep={() => setHopKey((k) => k + 1)} onReset={resetFlight} />
        )}
        {mode === 'outside' ? (
          <div className="grid grid-cols-3 gap-3 sm:grid-cols-5">
            <DemoStat value={V} label="V: corners after gluing" />
            <DemoStat value={E} label="E: edges after gluing" />
            <DemoStat value={F} label="F: faces after gluing" />
            <DemoStat value={C} label="C: solid pieces" />
            <DemoStat value={euler} label="χ = V − E + F − C" tone={euler === 0 ? 'emerald' : undefined} />
            <DemoStat value={perClass} label="edges glued into each" />
            <DemoStat value={fmtDeg(angle)} label={`angle each edge needs (${geometry})`} />
            <DemoStat value={group.order === null ? '—' : group.order} label={group.order === null ? `order of π₁: gave up after ${group.defined.toLocaleString('en-GB')} cosets` : 'order of π₁ (coset enumeration)'} />
            <DemoStat value={formatAbelian(group.homology)} label="H₁ (abelianised π₁)" tone={group.homology.rank === 0 && group.homology.torsion.length === 0 ? 'emerald' : undefined} />
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            <DemoStat value={path.faces.length} label="faces crossed" />
            <DemoStat value={`${turnDeg}°`} label="turn at each crossing" />
            <DemoStat value={word.length} label="letters in the path’s word (reduced)" />
            <DemoStat value={word.length === 0 ? '1' : `${word.length > WORD_SHOWN ? '…' : ''}${wordText}`} label="the path as a word in a–f" />
          </div>
        )}
        <DemoCallout>{message}</DemoCallout>
        <DemoCallout tone={twist === 1 ? 'emerald' : undefined}>{verdict}</DemoCallout>
        <Legend>
          {GENERATOR_NAMES.map((name, k) => (
            <Key key={name} colour={pairColour(k)}>
              {name} and {name}⁻¹
            </Key>
          ))}
          {mode === 'inside' && <Key colour={INK.loop}>your path</Key>}
        </Legend>
        <DemoNote>
          Face a is glued to face a⁻¹, b to b⁻¹, and so on, by sliding straight across and turning by the chosen twist (anticlockwise seen from outside). V, E and the
          group are computed from the gluing: one generator for each pair of faces and one relation for each class of glued edges, with the order found by Todd–Coxeter
          coset enumeration. Inside, the room is drawn flat; in the real space the dodecahedron is curved so that its edges fit together (see The Eight Geometries).
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
