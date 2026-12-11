'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, LabeledSlider, OptionGroup, ToggleButton } from '@/components/shared/DemoControls';
import { gluedSurface, seams, type GluedKind } from '@/lib/topology/gluedSurfaces';
import { parseFaces } from '@/lib/topology/surfaceWords';
import { Viewer3D } from '../shared/Viewer3D';
import { parametricGeometry, reshapeParametric, twoToneMesh } from '../shared/parametricMesh';
import { INK_HEX } from '../shared/palette';
import { PolygonWordView, letterColours } from './PolygonWordView';

/**
 * Glue a square into a surface in space with a slider. The outside of the sheet is violet and the
 * inside amber, so a one-sided surface shows itself where the colours meet at a seam.
 */

const KINDS: { value: GluedKind; label: string; word: string; name: string }[] = [
  { value: 'torus', label: 'Torus', word: 'aba⁻¹b⁻¹', name: 'torus' },
  { value: 'mobius', label: 'Möbius band', word: 'abcb', name: 'Möbius band' },
  { value: 'klein', label: 'Klein bottle', word: 'aba⁻¹b', name: 'Klein bottle' },
  { value: 'projective', label: 'Projective plane', word: 'aa', name: 'projective plane' },
];

const RES: Record<GluedKind, [number, number]> = { torus: [96, 40], mobius: [120, 16], klein: [120, 64], projective: [40, 144] };

function wordOf(kind: GluedKind) {
  const r = parseFaces(KINDS.find((k) => k.value === kind)!.word);
  return r.ok ? r.faces[0] : [];
}

function phaseText(kind: GluedKind, t: number): string {
  if (t === 0) {
    return kind === 'projective'
      ? 'A flat disc whose rim is two edges, both called a. Gluing them with their arrows matched sends every rim point to the point opposite it.'
      : 'The flat square. Matching letters will be glued with their arrows lined up.';
  }
  const done = t >= 1;
  switch (kind) {
    case 'torus':
      if (t <= 0.5) return 'Rolling the square: the two a edges (sky) are coming together. When they meet, the square is a tube.';
      return done
        ? 'Both pairs glued. Violet stays outside and amber inside all the way round: the torus has two sides, and no gluing turned anything over.'
        : 'The tube is bending round so the two b edges (amber lines) meet. Their arrows point the same way along the tube, so the ends join without a twist.';
    case 'mobius':
      return done
        ? 'The ends have met after a half turn. Follow the violet face along the strip: at the seam it runs straight into amber. There is only one side.'
        : 'The strip bends round and twists as it goes, because the b arrows point opposite ways round the square.';
    case 'klein':
      if (t <= 0.5) return 'Rolling the square into a tube along a. The tube’s cross-section is drawn as a figure eight so that the next step can close up.';
      return done
        ? 'The ends have met after a half turn, which turns the figure eight over onto itself. The tube passes through its own wall along a circle: in three dimensions the Klein bottle can only be drawn crossing itself. The colours meet at the seam, so it has one side.'
        : 'Bending the tube round with a half twist so that the b edges meet reversed.';
    case 'projective':
      return done
        ? 'Boy’s surface: each rim point now sits on its opposite. The surface crosses itself along one curve that loops three times through a single triple point. It has one side, and it is a picture of the projective plane, which cannot sit in space without crossing itself.'
        : 'The disc rises and folds so that each point of the rim moves towards the point opposite it.';
  }
}

interface Built {
  geometry: THREE.BufferGeometry;
  seamLines: { line: THREE.Line; uv: [number, number][] }[];
  t: number;
}

export function GlueInSpace() {
  const [kind, setKind] = useState<GluedKind>('torus');
  const [t, setT] = useState(0);
  const [playing, setPlaying] = useState(false);
  const tRef = useRef(t);
  tRef.current = t;
  const kindRef = useRef(kind);
  kindRef.current = kind;
  const word = useMemo(() => wordOf(kind), [kind]);
  const colours = useMemo(() => letterColours(word.map((x) => x.label)), [word]);

  useEffect(() => {
    if (!playing) return;
    let frame = 0;
    let last = performance.now();
    const step = (now: number) => {
      const dt = (now - last) / 1000;
      last = now;
      setT((prev) => {
        const next = Math.min(1, prev + dt / 4);
        if (next >= 1) setPlaying(false);
        return next;
      });
      frame = requestAnimationFrame(step);
    };
    frame = requestAnimationFrame(step);
    return () => cancelAnimationFrame(frame);
  }, [playing]);

  const build = useCallback(() => {
    const k = kindRef.current;
    const [nu, nv] = RES[k];
    const f = gluedSurface(k, tRef.current);
    const geometry = parametricGeometry(f, nu, nv);
    // The square's parametrisations face their outside away from the default camera, so the violet front goes on that side.
    const group = k === 'projective' ? twoToneMesh(geometry, INK_HEX.space, INK_HEX.image) : twoToneMesh(geometry, INK_HEX.image, INK_HEX.space);
    const seamLines = seams(k).map((s) => {
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(s.uv.length * 3), 3));
      const line = new THREE.Line(g, new THREE.LineBasicMaterial({ color: new THREE.Color(colours.get(s.letter) ?? '#ffffff') }));
      group.add(line);
      return { line, uv: s.uv };
    });
    const built: Built = { geometry, seamLines, t: -1 };
    group.userData.built = built;
    return group;
  }, [colours]);

  const onFrame = useCallback((root: THREE.Object3D) => {
    const built = root.userData.built as Built | undefined;
    if (!built || built.t === tRef.current) return;
    const k = kindRef.current;
    const [nu, nv] = RES[k];
    const f = gluedSurface(k, tRef.current);
    reshapeParametric(built.geometry, f, nu, nv);
    for (const { line, uv } of built.seamLines) {
      const pos = line.geometry.getAttribute('position') as THREE.BufferAttribute;
      uv.forEach(([u, v], i) => {
        const [x, y, z] = f(u, v);
        pos.setXYZ(i, x, y, z);
      });
      pos.needsUpdate = true;
      line.geometry.computeBoundingSphere();
    }
    built.t = tRef.current;
  }, []);

  const current = KINDS.find((k) => k.value === kind)!;

  return (
    <DemoFrame>
      <div className="grid gap-0 md:grid-cols-[1fr_14rem]">
        <div className="p-2">
          <Viewer3D build={build} contentKey={kind} onFrame={onFrame} height={380} ariaLabel={`A ${current.name} being glued from a ${kind === 'projective' ? 'disc' : 'square'}. Drag to turn it.`} />
        </div>
        <div className="p-3">
          <PolygonWordView word={word} colours={colours} size={220} ariaLabel={`The ${kind === 'projective' ? 'disc' : 'square'} ${current.word}, with the edges to be glued coloured to match the lines on the surface.`} />
          <p className="mt-2 text-center font-mono text-sm text-muted-foreground">{current.word}</p>
        </div>
      </div>
      <DemoControls>
        <OptionGroup
          aria-label="Surface"
          options={KINDS.map((k) => ({ value: k.value, label: k.label }))}
          value={kind}
          onValueChange={(v) => {
            setKind(v);
            setT(0);
            setPlaying(false);
          }}
        />
        <div className="flex flex-wrap items-end gap-3">
          <LabeledSlider className="min-w-[12rem] flex-1" label="Gluing" value={Math.round(t * 100)} displayValue={`${Math.round(t * 100)}%`} min={0} max={100} onValueChange={(v) => { setPlaying(false); setT(v / 100); }} />
          <ToggleButton pressed={playing} onPressedChange={(p) => { if (p && t >= 1) setT(0); setPlaying(p); }}>
            {playing ? 'Pause' : 'Play'}
          </ToggleButton>
        </div>
        <DemoCallout>{phaseText(kind, t)}</DemoCallout>
        <DemoNote>
          Violet is the front of the sheet and amber the back. The coloured lines are the glued edges. The Klein bottle is the figure-eight immersion, and the projective plane is Boy’s
          surface in the parametrisation of Robert Bryant and Rob Kusner; the slider blends the flat disc into it.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
