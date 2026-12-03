'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { genusMesh, sphereMesh, standardLoopPoints, torusLoopPoints, torusMesh, type Mesh } from '@/lib/hodge/mesh';
import { loopThroughPoints, type Loop } from '@/lib/hodge/dec';
import {
  type ClassFinder,
  classFinderSteps,
  figureEightPoints,
  isZeroClass,
  loopClass,
  loopThroughVertices,
  waistPoints,
} from '@/lib/hodge/loop-classes';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, OptionGroup } from '@/components/shared/DemoControls';
import { SurfaceView, type SurfaceLoop } from '../shared/SurfaceView';
import { INK } from '../shared/canvas';
import { Key, Legend } from '../shared/ui';
import { fixed, formatClass, sci } from './shared';

/**
 * Draw a loop on a sphere, a torus or a surface with two or three holes by clicking points; the loop
 * through them is snapped to the mesh's edges. Its class in the standard basis a₁, b₁, … is found by
 * integrating the 2g harmonic forms round it and solving against their integrals round the standard
 * loops. The answer is a vector of integers, up to a rounding error shown beside it.
 */

type SurfaceId = 'sphere' | 'torus' | 'genus2' | 'genus3';

const SURFACES: { value: SurfaceId; label: string }[] = [
  { value: 'sphere', label: 'Sphere' },
  { value: 'torus', label: 'Torus' },
  { value: 'genus2', label: 'Two holes' },
  { value: 'genus3', label: 'Three holes' },
];

type P3 = [number, number, number];

interface Surface {
  id: SurfaceId;
  mesh: Mesh;
  genus: number;
  /** the standard loops drawn smoothly, a little above the surface */
  shown: P3[][];
  /** the standard loops snapped to edges, for the periods */
  standard: Loop[];
  presets: Preset[];
}

interface Preset {
  name: string;
  points: P3[];
  /** what to say about it, besides its class */
  note?: string;
}

function twice(points: P3[]): P3[] {
  // Go round once, then again starting a quarter of the way along, so the second lap is not merged with the first.
  const q = Math.floor(points.length / 4);
  return [...points, ...points.slice(q), ...points.slice(0, q)];
}

function buildSurface(id: SurfaceId): Surface {
  if (id === 'sphere') {
    const equator: P3[] = Array.from({ length: 64 }, (_, k) => [Math.cos((2 * Math.PI * k) / 64), Math.sin((2 * Math.PI * k) / 64), 0]);
    return {
      id,
      mesh: sphereMesh(3),
      genus: 0,
      shown: [],
      standard: [],
      presets: [{ name: 'Round the equator', points: equator, note: 'Slide it up towards the pole and it shrinks to a point.' }],
    };
  }
  if (id === 'torus') {
    const mesh = torusMesh(32, 16);
    const [a, b] = torusLoopPoints(1.6, 0.6, 64, 1);
    return {
      id,
      mesh,
      genus: 1,
      shown: torusLoopPoints(1.6, 0.6, 64, 1.04),
      standard: [a, b].map((p) => loopThroughPoints(mesh, p)),
      presets: [
        { name: 'Round the tube', points: a },
        { name: 'Round the hole', points: b },
        { name: 'Twice round the tube', points: twice(a) },
      ],
    };
  }
  const g = id === 'genus2' ? 2 : 3;
  const mesh = genusMesh(g, g === 2 ? 14 : 12);
  const raw = standardLoopPoints(g, 64, 1);
  return {
    id,
    mesh,
    genus: g,
    shown: standardLoopPoints(g, 64, 1.04),
    standard: raw.map((p) => loopThroughPoints(mesh, p)),
    presets: [
      { name: 'Round a tube', points: raw[0] },
      { name: 'Round a hole', points: raw[1] },
      { name: 'Figure-of-eight round two holes', points: figureEightPoints(g, 0)! },
      {
        name: 'A loop that separates the holes',
        points: waistPoints(g, 0)!,
        note: 'It cannot be shrunk to a point, but it cuts the surface into two pieces and is the edge of either one, so its class is 0.',
      },
    ],
  };
}

const DEFAULT_PRESET: Record<SurfaceId, string> = {
  sphere: 'Round the equator',
  torus: 'Round the hole',
  genus2: 'Figure-of-eight round two holes',
  genus3: 'Figure-of-eight round two holes',
};

export function LoopsThatWillNotShrink() {
  const [id, setId] = useState<SurfaceId>('genus2');
  const surface = useMemo(() => buildSurface(id), [id]);
  const { mesh, genus } = surface;

  // ---------------------------------------------------------------- the harmonic forms, computed a step at a time
  const cache = useRef(new Map<SurfaceId, ClassFinder | null>());
  const [finderState, setFinderState] = useState<{ id: SurfaceId; finder: ClassFinder | null; progress: number } | null>(null);
  useEffect(() => {
    if (cache.current.has(id)) {
      setFinderState({ id, finder: cache.current.get(id)!, progress: 1 });
      return;
    }
    setFinderState({ id, finder: null, progress: 0 });
    const steps = classFinderSteps(surface.mesh, surface.standard);
    let cancelled = false;
    let timer = 0;
    const pump = () => {
      if (cancelled) return;
      const r = steps.next();
      if (r.done) {
        cache.current.set(id, r.value);
        setFinderState({ id, finder: r.value, progress: 1 });
        return;
      }
      setFinderState({ id, finder: null, progress: r.value });
      timer = window.setTimeout(pump, 0);
    };
    timer = window.setTimeout(pump, 30);
    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [id, surface]);
  const ready = finderState?.id === id && finderState.progress === 1;
  const finder = ready ? finderState.finder : null;

  // ---------------------------------------------------------------- the reader's loop
  const [waypoints, setWaypoints] = useState<number[]>([]);
  const [closed, setClosed] = useState(false);
  const [presetName, setPresetName] = useState<string | null>(DEFAULT_PRESET[id]);
  const preset = surface.presets.find((p) => p.name === presetName) ?? null;
  const setPreset = (p: Preset | null) => setPresetName(p ? p.name : null);

  const choose = (next: SurfaceId) => {
    setId(next);
    setWaypoints([]);
    setClosed(false);
    setPresetName(DEFAULT_PRESET[next]);
  };

  const onPick = useCallback(
    (v: number) => {
      setPresetName(null);
      if (closed) {
        setClosed(false);
        setWaypoints([v]);
        return;
      }
      setWaypoints((old) => (old[old.length - 1] === v ? old : [...old, v]));
    },
    [closed],
  );

  const loop = useMemo<Loop | null>(() => {
    if (preset) {
      try {
        return loopThroughPoints(mesh, preset.points);
      } catch {
        return null;
      }
    }
    return loopThroughVertices(mesh, waypoints);
  }, [mesh, preset, waypoints]);

  const cls = useMemo(() => (finder && loop ? loopClass(finder, loop) : null), [finder, loop]);
  const tooFew = !preset && waypoints.length > 0 && !loop;

  // ---------------------------------------------------------------- drawing
  const loops = useMemo<SurfaceLoop[]>(() => {
    const out: SurfaceLoop[] = surface.shown.map((points, i) => ({ points, colour: i % 2 === 0 ? INK.loopA : INK.loopB, width: 0.004 }));
    if (loop) out.push({ loop, colour: preset || closed ? INK.accent : INK.measured, width: 0.011 });
    return out;
  }, [surface, loop, preset, closed]);
  const markers = useMemo(
    () => waypoints.map((vertex, i) => ({ vertex, colour: i === 0 ? '#f8fafc' : INK.handle })),
    [waypoints],
  );

  // ---------------------------------------------------------------- words
  let story: React.ReactNode;
  if (genus > 0 && !ready) story = `Finding the ${2 * genus} harmonic forms that detect the holes… ${Math.round(100 * (finderState?.id === id ? finderState.progress : 0))}%`;
  else if (genus > 0 && !finder) story = 'The harmonic forms could not be computed on this mesh, so no class is shown.';
  else if (!loop)
    story = tooFew
      ? 'Keep clicking: a loop needs at least three different points, and the path through them must not simply fold back on itself.'
      : 'Click points on the surface to draw a loop (drag to turn it), or choose one of the loops below.';
  else if (genus === 0) story = 'On the sphere every loop can be shrunk to a point, so every class is 0: there are no holes to go round.';
  else if (cls && isZeroClass(cls))
    story = preset?.note
      ? `Class 0. ${preset.note}`
      : 'Class 0: this loop can be shrunk to a point (or is a boundary). Try a loop that goes round a tube or through a hole.';
  else if (cls) story = `This loop goes round the holes: its class is ${formatClass(cls.coefficients)}.`;

  const classText = !loop ? '—' : genus === 0 ? '0' : cls ? (isZeroClass(cls) ? '0' : formatClass(cls.coefficients)) : '…';

  return (
    <DemoFrame>
      <DemoControls className="border-b border-t-0">
        <OptionGroup options={SURFACES} value={id} onValueChange={choose} aria-label="Which surface" />
      </DemoControls>
      <SurfaceView
        mesh={mesh}
        loops={loops}
        markers={markers}
        onPickVertex={onPick}
        ariaLabel={`A ${SURFACES.find((s) => s.value === id)!.label.toLowerCase()} with ${genus === 0 ? 'no holes' : `its ${2 * genus} standard loops drawn faintly`}. Click points on it to draw a loop; drag to turn it.`}
      />
      <DemoControls>
        <Legend>
          {genus > 0 && <Key colour={INK.loopA}>a-loops: round a tube</Key>}
          {genus > 0 && <Key colour={INK.loopB}>b-loops: round a hole</Key>}
          <Key colour={INK.accent}>your loop</Key>
          {!preset && !closed && waypoints.length > 0 && <Key colour={INK.measured}>still open: closes back to the white first point</Key>}
        </Legend>
        <div className="flex flex-wrap gap-2">
          {surface.presets.map((p) => (
            <ActionButton
              key={p.name}
              primary={preset?.name === p.name}
              onClick={() => {
                setPreset(p);
                setWaypoints([]);
                setClosed(false);
              }}
            >
              {p.name}
            </ActionButton>
          ))}
        </div>
        <div className="flex flex-wrap gap-2">
          <ActionButton onClick={() => setClosed(true)} disabled={!!preset || closed || !loop}>
            Close loop
          </ActionButton>
          <ActionButton
            onClick={() => {
              setClosed(false);
              setWaypoints((old) => old.slice(0, -1));
            }}
            disabled={!!preset || waypoints.length === 0}
          >
            Undo point
          </ActionButton>
          <ActionButton
            onClick={() => {
              setPreset(null);
              setWaypoints([]);
              setClosed(false);
            }}
            disabled={!preset && waypoints.length === 0}
          >
            Clear
          </ActionButton>
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat className="col-span-2" value={classText} label="class of the loop in the standard basis" tone="cyan" />
          <DemoStat value={genus === 0 ? '—' : cls ? sci(cls.error) : '—'} label={genus === 0 ? 'rounding error (nothing to round)' : 'rounding error: distance from whole numbers'} />
          <DemoStat value={loop ? loop.edges.length : '—'} label="edges in the loop" />
        </div>
        {cls && cls.raw.length > 0 && (
          <div className="relative overflow-x-auto">
            <p className="whitespace-nowrap font-mono text-xs text-muted-foreground">
              before rounding: {cls.raw.map((x) => fixed(x, 9)).join(',  ')}
            </p>
          </div>
        )}
        <DemoCallout>{story}</DemoCallout>
        <DemoNote>
          The class is computed, not guessed: the {genus === 0 ? 'sphere has no' : `${2 * genus}`} harmonic forms (lessons 3 to 5
          explain them) are integrated round your loop and round each standard loop, and the integrals solved for the
          coefficients. A flow with no swirl gives the same integral round any two loops of the same class, exactly, on this mesh
          as in theory, so the coefficients come out whole numbers to within rounding. The loop that separates two holes cannot be
          shrunk to a point, yet its class is 0: that is the difference between deforming loops (homotopy) and the coarser
          counting by classes (homology), and the Hodge conjecture is about classes.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
