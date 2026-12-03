'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { faceVectors, hodgeDecomposition } from '@/lib/hodge/dec';
import { meshBumpFlow, smoothRandomFlow, splitReport, type MeshBumpKind } from '@/lib/hodge/grid-flow';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, OptionGroup } from '@/components/shared/DemoControls';
import { SurfaceView, divergingFaceColours } from '../shared/SurfaceView';
import { INK } from '../shared/canvas';
import { Key, Legend } from '../shared/ui';
import { arrowScale, fmt, sci, useSurface, type Surface } from './shared';

/**
 * The same split on a curved surface of genus 0 to 3: a smooth random flow (or one built from clicked
 * sources, sinks and swirls) goes through `hodgeDecomposition` once, and the reader views the flow or
 * any one of its parts. The readouts check the split: energies add, the parts are perpendicular, and
 * the harmonic part has neither swirl nor net outflow anywhere.
 */

type View = 'flow' | 'exact' | 'coexact' | 'harmonic';

const VIEWS: { value: View; label: string; tone?: 'blue' | 'rose' | 'emerald' }[] = [
  { value: 'flow', label: 'The flow' },
  { value: 'exact', label: 'Gradient part', tone: 'blue' },
  { value: 'coexact', label: 'Rotation part', tone: 'rose' },
  { value: 'harmonic', label: 'Harmonic part', tone: 'emerald' },
];

const CLICKS: { value: MeshBumpKind; label: string }[] = [
  { value: 'source', label: 'Source' },
  { value: 'sink', label: 'Sink' },
  { value: 'swirlLeft', label: 'Swirl anticlockwise' },
  { value: 'swirlRight', label: 'Swirl clockwise' },
];

const COLOUR: Record<View, string> = { flow: INK.measured, exact: INK.exact, coexact: INK.coexact, harmonic: INK.harmonic };
const MAX_ARROWS = 700;
const RESOLUTION = 14;

export function OnACurvedSurface() {
  const [genus, setGenus] = useState(2);
  const surface = useSurface(genus, RESOLUTION);
  return (
    <DemoFrame>
      <DemoControls className="border-b border-t-0">
        <OptionGroup
          options={[0, 1, 2, 3].map((g) => ({ value: g, label: g === 0 ? 'Sphere (genus 0)' : g === 1 ? 'Doughnut (genus 1)' : `Genus ${g}` }))}
          value={genus}
          onValueChange={setGenus}
          aria-label="Which surface"
        />
      </DemoControls>
      {surface ? (
        <SurfacePanel key={genus} surface={surface} />
      ) : (
        <div className="flex h-[380px] items-center justify-center text-sm text-muted-foreground">Computing the surface…</div>
      )}
    </DemoFrame>
  );
}

function SurfacePanel({ surface }: { surface: Surface }) {
  const { mesh, stars, genus } = surface;
  const [view, setView] = useState<View>('flow');
  const [random, setRandom] = useState(true);
  const [seed, setSeed] = useState(3);
  const [click, setClick] = useState<MeshBumpKind>('swirlLeft');
  const [bumps, setBumps] = useState<{ kind: MeshBumpKind; vertex: number }[]>([]);
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);

  const width = genus === 0 ? 0.45 : 0.32;
  const flow = useMemo(() => {
    const w = random ? smoothRandomFlow(mesh, stars, seed + 10 * genus) : new Float64Array(mesh.edgeCount);
    for (const b of bumps) {
      const add = meshBumpFlow(mesh, stars, b.kind, b.vertex, width);
      for (let e = 0; e < w.length; e++) w[e] += add[e];
    }
    return w;
  }, [mesh, stars, random, seed, genus, bumps, width]);
  const dec = useMemo(() => hodgeDecomposition(mesh, stars, flow), [mesh, stars, flow]);
  const report = useMemo(() => splitReport(mesh, stars, flow, dec), [mesh, stars, flow, dec]);

  const flowVectors = useMemo(() => faceVectors(mesh, flow), [mesh, flow]);
  const scale = useMemo(() => arrowScale(surface, flowVectors, MAX_ARROWS), [surface, flowVectors]);
  const vectors = useMemo(() => {
    if (view === 'flow') return flowVectors;
    return faceVectors(mesh, view === 'exact' ? dec.exact : view === 'coexact' ? dec.coexact : dec.harmonic);
  }, [view, flowVectors, mesh, dec]);
  const faceColours = useMemo(() => {
    if (view === 'exact') {
      // The height the gradient part runs down, −α, averaged over each face.
      const h = new Float64Array(mesh.faceCount);
      for (let f = 0; f < mesh.faceCount; f++) h[f] = -(dec.potential[mesh.faces[3 * f]] + dec.potential[mesh.faces[3 * f + 1]] + dec.potential[mesh.faces[3 * f + 2]]) / 3;
      return divergingFaceColours(h);
    }
    if (view === 'coexact') return divergingFaceColours(dec.stream);
    return null;
  }, [view, mesh, dec]);
  const markers = useMemo(() => bumps.map((b) => ({ vertex: b.vertex, colour: b.kind === 'source' || b.kind === 'sink' ? INK.exact : INK.coexact })), [bumps]);

  const zero = !(report.total > 1e-12);
  const rel = (x: number) => (zero ? null : Math.abs(x) / report.total);
  const sum = report.exact + report.coexact + report.harmonic;
  const share = (e: number) => (zero ? '—' : `${fmt((100 * e) / report.total, 1)}%`);
  const noHoles = genus === 0;

  return (
    <>
      <SurfaceView
        mesh={mesh}
        faceColours={faceColours}
        vectors={vectors}
        vectorColour={COLOUR[view]}
        vectorScale={scale}
        maxArrows={MAX_ARROWS}
        markers={markers}
        onPickVertex={(vertex) => setBumps((old) => [...old.slice(-15), { kind: click, vertex }])}
        ariaLabel="A closed surface carrying a flow drawn as arrows, or one of its three parts. Drag to turn it; click or tap to add the chosen source, sink or swirl."
      />
      <DemoControls>
        <OptionGroup options={VIEWS} value={view} onValueChange={setView} aria-label="What to show" />
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs text-muted-foreground">A click on the surface adds:</span>
          <OptionGroup options={CLICKS} value={click} onValueChange={setClick} aria-label="What a click adds" />
        </div>
        <div className="flex flex-wrap gap-2">
          <ActionButton
            primary={random}
            onClick={() => {
              setRandom(true);
              setSeed((s) => s + 1);
            }}
          >
            New random flow
          </ActionButton>
          <ActionButton
            onClick={() => {
              setRandom(false);
              setBumps([]);
            }}
          >
            Start from nothing
          </ActionButton>
          <ActionButton onClick={() => setBumps([])} disabled={bumps.length === 0}>
            Remove the clicks
          </ActionButton>
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={`${fmt(report.exact, 3)} (${share(report.exact)})`} label="gradient energy" tone="blue" />
          <DemoStat value={`${fmt(report.coexact, 3)} (${share(report.coexact)})`} label="rotation energy" tone="rose" />
          <DemoStat value={noHoles ? (mounted ? sci(report.harmonic) : '0') : `${fmt(report.harmonic, 3)} (${share(report.harmonic)})`} label="harmonic energy" tone="emerald" />
          <DemoStat value={`${fmt(sum, 3)} = ${fmt(report.total, 3)}`} label="sum of the three against the flow’s energy" tone="cyan" />
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={mounted ? sci(rel(report.inner[0])) : '—'} label="gradient · rotation, as a share of the energy" />
          <DemoStat value={mounted ? sci(rel(report.inner[1])) : '—'} label="gradient · harmonic, as a share" />
          <DemoStat value={mounted ? sci(rel(report.inner[2])) : '—'} label="rotation · harmonic, as a share" />
          <DemoStat value={mounted ? `${sci(report.curlOfHarmonic)} / ${sci(report.outflowOfHarmonic)}` : '—'} label="largest swirl / net outflow of the harmonic part" tone="emerald" />
        </div>
        <DemoCallout>
          {zero ? (
            <>The flow is zero. Click the surface to add sources, sinks and swirls, or ask for a new random flow.</>
          ) : noHoles ? (
            <>
              No holes, nothing harmonic: on the sphere every flow is a gradient plus a rotation, and the harmonic part is zero up to
              rounding. Choose a surface with holes and an emerald part appears.
            </>
          ) : (
            <>
              The three parts are perpendicular (the cross terms are rounding), so their energies add up to the flow’s. The harmonic
              part has no swirl and no net outflow anywhere; it is what lets the flow go round the {genus === 1 ? 'hole' : `${genus} holes`}.
              Clicked sources and sinks only ever change the gradient part, and swirls only the rotation part.
            </>
          )}
        </DemoCallout>
        <Legend>
          <Key colour={INK.measured}>the flow</Key>
          <Key colour={INK.exact}>gradient part (shading: the height it runs down, emerald high)</Key>
          <Key colour={INK.coexact}>rotation part (shading: stream function, emerald anticlockwise)</Key>
          <Key colour={INK.harmonic}>harmonic part</Key>
        </Legend>
        <DemoNote>
          The flow is a number on each edge of a mesh of {mesh.faceCount.toLocaleString('en-GB')} triangles, and the split is exact
          linear algebra on that mesh, so the cross terms and the swirl of the harmonic part are rounding, not approximation. Every view
          uses the flow’s arrow scale, so a small part draws short arrows. The mesh’s harmonic part stands in for the smooth one.
        </DemoNote>
      </DemoControls>
    </>
  );
}
