'use client';

import React, { useCallback, useMemo, useState } from 'react';
import { ActionButton, DemoControls, DemoFrame, DemoStat, LabeledSlider, OptionGroup, ToggleButton } from '@/components/shared/DemoControls';
import { Plane, type Handle, type Pen } from '@/components/ComplexAnalysis/shared/Plane';
import { cx } from '@/lib/complex/arithmetic';
import { boxDimension, countPictureBoxes } from '@/lib/fractals/dimension';
import { FERN, IFS_PRESETS, applyMap, areaChances, attractorPoints, chaosGame, isSimilarity, moranDimension, overlapShare, similarity, stretches, type Affine } from '@/lib/fractals/ifs';
import { cloudPicture } from '../shared/cloud';
import { DemoCallout, INK, PIECES } from '../shared/kit';

const VIEW = { re: 0.5, im: 0.46, half: 0.72 };
const ASPECT = 1.25;
const MOST = 8;
const TOO_BIG = 0.985;
const SQUARE = [[0, 0], [1, 0], [1, 1], [0, 1]] as const;

/** Barnsley's fern, moved and scaled into the unit square. */
const FERN_MAPS: Affine[] = FERN.map(({ map: m }) => {
  // The fern stands on (0, 0), about 10 tall; here it stands on (0.45, 0) and is 1 tall.
  const [s, x] = [0.1, 0.45];
  return { ...m, e: s * m.e + x - m.a * x, f: s * m.f - m.c * x };
});
const PRESETS = [...IFS_PRESETS.map((p) => ({ id: p.id, name: p.name, maps: p.maps })), { id: 'fern', name: 'Fern', maps: FERN_MAPS }];

/** Drag the frames, and the only shape made of its own images under them follows. */
export function IfsStudio() {
  const [maps, setMaps] = useState<readonly Affine[]>(PRESETS[0].maps);
  const [picked, setPicked] = useState(2);
  const [rigid, setRigid] = useState(true);
  const [method, setMethod] = useState<'exact' | 'game'>('exact');
  const [dots, setDots] = useState(20000);
  const k = Math.min(picked, maps.length - 1);
  const m = maps[k];
  const shrinks = maps.every((q) => stretches(q)[0] < TOO_BIG);

  const cloud = useMemo(() => {
    if (!shrinks) return null;
    if (method === 'exact') {
      const { points, first } = attractorPoints(maps, 0.0022, 50000);
      return { points, group: first };
    }
    const { points, last } = chaosGame(maps, areaChances(maps), dots, 5);
    return { points, group: last };
  }, [maps, shrinks, method, dots]);
  const picture = useMemo(() => {
    if (!cloud) return null;
    const [w, h] = [960, Math.round(960 / ASPECT)];
    const unit = w / (2 * VIEW.half);
    return cloudPicture(w, h, cloud.points, cloud.group, PIECES, (v) => w / 2 + (v - VIEW.re) * unit, (v) => h / 2 - (v - VIEW.im) * unit, cloud.group.length < 25000 ? 2 : 1);
  }, [cloud]);

  const facts = useMemo(() => {
    if (!shrinks) return null;
    const { points, first } = attractorPoints(maps, 0.0032, 40000);
    let [x0, x1, y0, y1] = [Infinity, -Infinity, Infinity, -Infinity];
    for (let i = 0; i < points.length; i += 2) [x0, x1, y0, y1] = [Math.min(x0, points[i]), Math.max(x1, points[i]), Math.min(y0, points[i + 1]), Math.max(y1, points[i + 1])];
    const n = 256;
    const side = Math.max(x1 - x0, y1 - y0) * 1.0001 || 1;
    const cells = new Uint8Array(n * n);
    for (let i = 0; i < points.length; i += 2) cells[Math.floor(((points[i + 1] - y0) / side) * n) * n + Math.floor(((points[i] - x0) / side) * n)] = 1;
    const box = boxDimension([2, 4, 8, 16, 32].map((s) => ({ size: s, count: countPictureBoxes(cells, n, n, s) })));
    return { box: box?.slope ?? 0, overlap: overlapShare(points, first, 96), similar: maps.every(isSimilarity), moran: moranDimension(maps.map((q) => stretches(q)[0])) };
  }, [maps, shrinks]);

  const change = useCallback((next: Affine) => setMaps((old) => old.map((q, i) => (i === k ? next : q))), [k]);
  const corner = cx(m.e, m.f);
  const right = cx(m.a + m.e, m.c + m.f);
  const up = cx(m.b + m.e, m.d + m.f);
  const flipped = m.a * m.d - m.b * m.c < 0;
  const handles: Handle[] = [
    { id: 'corner', label: 'corner of the chosen frame, which moves it', z: corner, colour: PIECES[k], onMove: (z) => change({ ...m, e: z.re, f: z.im }) },
    {
      id: 'base', label: 'end of the frame’s base, which turns and sizes it', z: right, colour: INK.exact,
      onMove: (z) => {
        const [a, c] = [z.re - m.e, z.im - m.f];
        change(rigid ? { ...m, a, c, b: flipped ? c : -c, d: flipped ? -a : a } : { ...m, a, c });
      },
    },
    ...(rigid ? [] : [{ id: 'side', label: 'end of the frame’s side, which slants it', z: up, colour: INK.exact, onMove: (z: { re: number; im: number }) => change({ ...m, b: z.re - m.e, d: z.im - m.f }) }]),
  ];
  const overlay = useCallback((pen: Pen) => {
    pen.line(SQUARE.map(([x, y]) => cx(x, y)), 'rgba(226, 232, 240, 0.35)', { width: 1, dash: [4, 4], closed: true });
    maps.forEach((q, i) => {
      const at = SQUARE.map((p) => applyMap(q, p)).map(([x, y]) => cx(x, y));
      pen.line(at, PIECES[i], { width: i === k ? 2.5 : 1.25, closed: true });
      // The base is drawn heavier, so that turned and mirrored frames can be told apart.
      pen.line([at[0], at[1]], PIECES[i], { width: i === k ? 5 : 3 });
    });
  }, [maps, k]);

  const overlapping = !!facts && facts.overlap > 0.12;
  return (
    <DemoFrame>
      <Plane view={VIEW} backdrop={picture} overlay={overlay} aspect={ASPECT} axes={false} handles={handles} label="Frames of the maps and the shape they make" />
      <DemoControls>
        <div className="flex flex-wrap gap-2" role="group" aria-label="Examples">
          {PRESETS.map((p) => (
            <ActionButton
              key={p.id}
              onClick={() => {
                setMaps(p.maps);
                setPicked(p.maps.length > 2 ? 2 : 0);
                setRigid(p.id !== 'fern');
              }}
            >
              {p.name}
            </ActionButton>
          ))}
        </div>
        <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Frame to change">
          {maps.map((_, i) => (
            <ActionButton key={i} primary={i === k} onClick={() => setPicked(i)} aria-label={`Frame ${i + 1}`}>
              <span aria-hidden className="mr-1 inline-block h-2.5 w-2.5 rounded-full ring-1 ring-black/40" style={{ background: PIECES[i] }} />
              {i + 1}
            </ActionButton>
          ))}
          <ActionButton onClick={() => (setMaps([...maps, similarity(0.35, 0.3, 0.35, 0.3)]), setPicked(maps.length))} disabled={maps.length >= MOST}>Add a frame</ActionButton>
          <ActionButton onClick={() => (setMaps(maps.filter((_, i) => i !== k)), setPicked(0))} disabled={maps.length <= 2}>Remove it</ActionButton>
          <ToggleButton pressed={rigid} onPressedChange={(v) => {
            setRigid(v);
            if (v && !isSimilarity(m)) change({ ...m, b: flipped ? m.c : -m.c, d: flipped ? -m.a : m.a });
          }}>Keep frames square</ToggleButton>
        </div>
        <div className="flex flex-wrap items-end gap-4">
          <OptionGroup aria-label="Drawing method" value={method} onValueChange={setMethod} options={[{ value: 'exact', label: 'Cut up exactly' }, { value: 'game', label: 'Random jumps' }]} />
          {method === 'game' && <LabeledSlider className="min-w-40 flex-1" label="Jumps" displayValue={dots.toLocaleString('en-US')} value={dots} min={200} max={60000} step={200} onValueChange={setDots} />}
        </div>
        <div className="grid grid-cols-2 gap-3">
          <DemoStat
            value={!facts ? '—' : !facts.similar ? 'needs square frames' : facts.moran === null ? '—' : `${overlapping ? 'at most ' : ''}${Math.min(9.99, facts.moran).toFixed(3)}`}
            label="similarity dimension, from Moran’s equation"
            tone="amber"
          />
          <DemoStat value={facts ? facts.box.toFixed(2) : '—'} label="box-count estimate from the picture" />
        </div>
        <DemoCallout>
          {!shrinks
            ? 'One frame is as large as the dashed square or larger, so its map does not shrink the picture. Repeating it would never settle, and nothing is drawn. Make the frame smaller.'
            : overlapping
              ? 'Some pieces overlap. The picture is still the only one that fits its frames, but Moran’s equation counts the shared parts twice, so it gives an upper limit and not the dimension.'
              : !facts!.similar
                ? 'These frames are slanted or squashed, so the pieces are distorted copies. There is no simple formula for the dimension then, and the box count is the best this demo can offer.'
                : 'The shape is made of one copy of itself in every frame. The pieces do not overlap noticeably, so the two estimates of the dimension should be close. Drag a frame and compare.'}
        </DemoCallout>
      </DemoControls>
    </DemoFrame>
  );
}
