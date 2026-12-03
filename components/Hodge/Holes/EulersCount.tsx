'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { eulerCharacteristic, genus as genusOf, genusMesh, sphereMesh } from '@/lib/hodge/mesh';
import { homologyGenerators } from '@/lib/hodge/dec';
import { treeCotree } from '@/lib/hodge/loop-classes';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider, ToggleButton } from '@/components/shared/DemoControls';
import { INK, useAnimationLoop } from '../shared/canvas';
import { Key, Legend, SimButtons } from '../shared/ui';
import { GluingPolygon } from './GluingPolygon';
import { LOOP_COLOURS, TreeCotreeView } from './TreeCotreeView';
import { signed } from './shared';

/**
 * Two routes to 2g on a triangulated surface. Euler: V − E + F = 2 − 2g. Tree–cotree: a spanning tree
 * of the vertices uses V − 1 edges, a spanning tree of the faces across the remaining edges uses F − 1,
 * and exactly E − (V − 1) − (F − 1) = 2g edges are left over, each closing one loop round or through a
 * hole. The trees grow on screen; the counts agree for every surface and every fineness.
 */

const FINENESS = ['coarse', 'medium', 'fine'];
const SPHERE_LEVEL = [1, 2, 3];
const GENUS_RESOLUTION = [8, 11, 14];
/** Seconds for the trees to grow from nothing to finished. */
const GROW_TIME = 8;

export function EulersCount() {
  const [g, setG] = useState(2);
  const [fine, setFine] = useState(1);
  const [wireframe, setWireframe] = useState(true);
  const [running, setRunning] = useState(false);

  const mesh = useMemo(() => (g === 0 ? sphereMesh(SPHERE_LEVEL[fine]) : genusMesh(g, GENUS_RESOLUTION[fine])), [g, fine]);
  const split = useMemo(() => treeCotree(mesh), [mesh]);
  const loops = useMemo(() => homologyGenerators(mesh), [mesh]);

  const V = mesh.vertexCount;
  const E = mesh.edgeCount;
  const F = mesh.faceCount;
  const chi = eulerCharacteristic(mesh);
  const eulerGenus = genusOf(mesh);
  const T = split.tree.length;
  const C = split.cotree.length;
  const L = split.leftover.length;
  const total = T + C + L;

  // How many tree edges, then dual edges, then leftover edges are drawn: everything to begin with.
  const [shown, setShown] = useState<number | null>(null);
  const revealed = shown === null ? total : Math.min(shown, total);
  useAnimationLoop((dt) => setShown((s) => Math.min(total, (s ?? 0) + (dt * total) / GROW_TIME)), running);
  useEffect(() => {
    if (running && revealed >= total) setRunning(false);
  }, [running, revealed, total]);

  const reset = (keepRunning = false) => {
    setShown(0);
    setRunning(keepRunning);
  };
  const stepStage = () => {
    // Jump to the end of the next stage: the vertex tree, then the face tree, then the leftover edges one at a time.
    const r = revealed;
    if (r < T) setShown(T);
    else if (r < T + C) setShown(T + C);
    else if (r < total) setShown(Math.floor(r) + 1 >= total ? null : Math.floor(r) + 1);
    else setShown(0);
  };

  const treeShown = Math.min(T, Math.floor(revealed));
  const dualShown = Math.max(0, Math.min(C, Math.floor(revealed) - T));
  const leftShown = Math.max(0, Math.floor(revealed) - T - C);
  const agree = 2 * eulerGenus === L;

  return (
    <DemoFrame>
      <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_260px] lg:items-center">
        <TreeCotreeView
          mesh={mesh}
          split={split}
          loops={loops}
          revealed={revealed}
          wireframe={wireframe}
          ariaLabel={`A ${g === 0 ? 'sphere' : `surface with ${g} ${g === 1 ? 'hole' : 'holes'}`} made of ${F} triangles, with a spanning tree of its vertices, a spanning tree of its faces, and the ${L} edges left over, each closing a loop. Drag to turn it.`}
        />
        <div className="px-4 pb-2 lg:px-2 lg:pb-0">
          <GluingPolygon genus={g} />
        </div>
      </div>
      <DemoControls>
        <Legend>
          <Key colour={INK.exact}>tree of vertices ({treeShown} of V − 1)</Key>
          <Key colour={INK.coexact}>tree of faces, across edges ({dualShown} of F − 1)</Key>
          <Key colour={INK.harmonic}>edges left over ({leftShown} of {L})</Key>
          {L > 0 && <Key colour={LOOP_COLOURS[0]}>the loop each one closes (one colour each)</Key>}
        </Legend>
        <div className="grid gap-4 sm:grid-cols-2">
          <LabeledSlider
            label="Number of holes g"
            value={g}
            displayValue={g === 0 ? '0 (sphere)' : String(g)}
            min={0}
            max={4}
            onValueChange={(v) => {
              setG(v);
              setShown(null);
              setRunning(false);
            }}
          />
          <LabeledSlider
            label="Mesh fineness"
            value={fine}
            displayValue={FINENESS[fine]}
            min={0}
            max={2}
            onValueChange={(v) => {
              setFine(v);
              setShown(null);
              setRunning(false);
            }}
          />
        </div>
        <SimButtons
          running={running}
          onToggle={() => {
            if (running) setRunning(false);
            else if (revealed >= total) reset(true);
            else setRunning(true);
          }}
          onStep={stepStage}
          onReset={() => reset(false)}
          resetLabel="Clear the trees"
        >
          <ToggleButton pressed={wireframe} onPressedChange={setWireframe}>
            Show triangles
          </ToggleButton>
        </SimButtons>
        <div className="grid grid-cols-3 gap-3 sm:grid-cols-6">
          <DemoStat value={V} label="vertices V" />
          <DemoStat value={E} label="edges E" />
          <DemoStat value={F} label="faces F" />
          <DemoStat value={signed(chi)} label="V − E + F" />
          <DemoStat value={eulerGenus} label="g from V − E + F = 2 − 2g" tone="cyan" />
          <DemoStat value={L} label="edges left over: E − (V − 1) − (F − 1)" tone="emerald" />
        </div>
        <DemoCallout tone={agree ? 'emerald' : 'rose'}>
          Euler’s route: (2 − ({signed(chi)})) / 2 = {eulerGenus}, so 2g = {2 * eulerGenus}. Tree route: {E} − {V - 1} − {F - 1} = {L} edges
          left over, {L === 0 ? 'so no loop is needed: every loop on the sphere shrinks away' : `closing ${loops.length} loops`}.{' '}
          {agree ? 'The two counts agree' : 'The two counts disagree'}, and they keep agreeing as the fineness changes V, E and F.
        </DemoCallout>
        <DemoNote>
          Press Play to grow the trees: first a tree through every vertex (V − 1 edges, no loops), then a tree through every face
          that crosses only edges the first tree missed (F − 1 edges). What is left over is exactly 2g edges, and each one closes a
          loop through the first tree. These loops are a computer’s choice of 2g loops, valid but jagged; any 2g independent loops
          would do. The polygon beside shows the same count another way: its 4g edges, glued in pairs, make the surface.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
