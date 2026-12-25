'use client';

import React, { useMemo, useRef, useState } from 'react';
import { burnside, patternOrbit, representatives } from '@/lib/group-theory/counting';
import { actionOn, axisAngle, mean, solid, turnGroup, type Mat3, type SolidName } from '@/lib/group-theory/solids';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoStat, INK, OptionGroup, count, several } from '../shared/kit';
import { Space, TILTED } from '../shared/Space';
import { drawAxis, drawGround, drawSolid, inOutline, type Spot, type View } from '../shared/perspective';
import { BEADS, tiles } from './NecklaceCounter';

const SOLIDS: { value: SolidName; label: string }[] = [
  { value: 'cube', label: 'Cube' }, { value: 'tetrahedron', label: 'Tetrahedron' }, { value: 'octahedron', label: 'Octahedron' }, { value: 'dodecahedron', label: 'Dodecahedron' }, { value: 'prism', label: 'Prism' },
];
const LETTER = ['A', 'B', 'C', 'D'];

/** Paint the faces of a solid. Its orbit is every way it can sit; its stabiliser is the turns that cannot be noticed. */
export function PaintedSolid() {
  const [name, setName] = useState<SolidName>('cube');
  const [colours, setColours] = useState(2);
  const [paint, setPaint] = useState<number[]>([0, 1, 0, 0, 1, 0]);
  const s = solid(name);
  const { turns } = turnGroup(name);
  const perms = useMemo(() => actionOn(turns, s.faces.map((f) => mean(f.map((i) => s.corners[i])))), [turns, s]);
  const tally = useMemo(() => burnside(perms, colours), [perms, colours]);
  const kinds = useMemo(() => representatives(s.faces.length, colours, perms), [s, colours, perms]);
  const { orbit, stabiliser } = useMemo(() => patternOrbit(paint, perms), [paint, perms]);
  const turnRef = useRef<Mat3>(TILTED);
  const seen = useRef<Mat3 | null>(null);
  const near = useRef<{ face: number; outline: Spot[] }[]>([]);
  const [face, setFace] = useState(0);
  const size = 1;
  const press = (f: number) => {
    setFace(f);
    setPaint((p) => p.map((c, i) => (i === f ? (c + 1) % colours : c)));
  };
  const axes = stabiliser.filter((i) => i !== 0).map((i) => axisAngle(turns[i]).axis);
  const which = useMemo(() => {
    const keys = new Set(orbit.map((o) => o.join()));
    return kinds?.findIndex((k) => keys.has(k.pattern.join())) ?? -1;
  }, [orbit, kinds]);

  return (
    <DemoFrame>
      <div className="grid gap-px bg-white/10 md:grid-cols-2">
        <Space
          height={400}
          scale={0.36}
          spin={0.25}
          turnRef={turnRef}
          label={`A painted ${name}. Faces: ${paint.map((c) => LETTER[c]).join(' ')}. Tap a face to change its colour, or press Enter for face ${face + 1} and N for the next face.`}
          draw={(ctx, view) => {
            drawGround(ctx, view);
            // The turns that cannot be noticed.
            for (const a of axes) drawAxis(ctx, view, a, INK.result, 1.32);
            near.current = drawSolid(ctx, view, s, (f) => ({ colour: BEADS[paint[f]], text: LETTER[paint[f]] }), { size, panel: 0.08 });
          }}
          onTap={(x, y) => {
            const hit = near.current.find((o) => inOutline(x, y, o.outline));
            if (hit) press(hit.face);
          }}
          onKey={(key) => {
            if (key === 'Enter' || key === ' ') press(face);
            else if (key.toLowerCase() === 'n') setFace((face + 1) % s.faces.length);
            else return false;
            return true;
          }}
        />
        <Space
          still
          height={400}
          label={`The ${orbit.length} ways this painted ${name} can sit.`}
          frame={() => {
            const changed = seen.current !== turnRef.current;
            seen.current = turnRef.current;
            return changed;
          }}
          draw={(ctx, view) => {
            const { columns, size: side } = tiles(orbit.length, view.width - 16, view.height - 16);
            const cell = Math.min(side, 190);
            const rows = Math.ceil(orbit.length / columns);
            const [x0, y0] = [(view.width - columns * cell) / 2, (view.height - rows * cell) / 2];
            orbit.forEach((o, k) => {
              const last = k >= columns * (rows - 1) ? (columns * rows - orbit.length) / 2 : 0;
              const mini: View = { width: cell, height: cell, cx: x0 + ((k % columns) + 0.5 + last) * cell, cy: y0 + (Math.floor(k / columns) + 0.5) * cell, scale: cell * 0.36, turn: turnRef.current };
              drawSolid(ctx, mini, s, (f) => ({ colour: BEADS[o[f]] }), { edge: 'rgba(2, 6, 23, 0.7)' });
            });
          }}
        />
      </div>
      <DemoControls>
        <div className="flex flex-wrap items-center gap-2">
          <OptionGroup aria-label="Solid" options={SOLIDS} value={name} onValueChange={(v) => {
            setName(v);
            setFace(0);
            setPaint(solid(v).faces.map((_, i) => (i === 0 ? 1 : 0)));
          }} />
          <OptionGroup aria-label="Colours" options={[2, 3, 4].map((v) => ({ value: v, label: `${v} colours` }))} value={colours} onValueChange={(k) => {
            setColours(k);
            setPaint((p) => p.map((c) => c % k));
          }} />
        </div>
        <div className="flex flex-wrap gap-2">
          <ActionButton primary onClick={() => {
            if (kinds) setPaint(kinds[(which + 1) % kinds.length].pattern);
            else setPaint((p) => p.map(() => Math.floor(Math.random() * colours)));
          }}>Another painting</ActionButton>
          <ActionButton onClick={() => setPaint((p) => p.map(() => 0))}>Strip the paint</ActionButton>
        </div>
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={orbit.length} label="ways it can sit" />
          <DemoStat value={stabiliser.length} label={stabiliser.length === 1 ? 'turn you cannot notice' : 'turns you cannot notice'} />
          <DemoStat value={count(tally.count)} label={`different in ${colours} colours`} />
        </div>
        <DemoCallout>
          <span className="block">
            <strong>{orbit.length} × {stabiliser.length} = {turns.length}</strong>, the number of turns of the {name}.{' '}
            {stabiliser.length === 1 ? 'Only standing still leaves this painting as it is, so all the turns give different views.' : stabiliser.length === turns.length ? 'No turn can be noticed, so there is only one view.' : `Besides standing still, ${several(stabiliser.length - 1, 'turn')} about the violet ${axes.length === 1 || axes.every((a) => Math.abs(Math.abs(a[0] * axes[0][0] + a[1] * axes[0][1] + a[2] * axes[0][2]) - 1) < 1e-6) ? 'axis' : 'axes'} cannot be noticed.`}
          </span>
          {which >= 0 ? `This is painting ${count(which + 1)} of ${count(tally.count)} that no turn can match up with one another.` : `Averaging what each turn leaves unchanged gives ${count(tally.count)} different paintings out of ${count(colours ** s.faces.length)}.`}
        </DemoCallout>
      </DemoControls>
    </DemoFrame>
  );
}
