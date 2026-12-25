'use client';

import React, { useMemo, useState } from 'react';
import * as THREE from 'three';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { Scene3D } from '@/components/ComplexAnalysis/shared/Scene3D';
import { publishedSchemes } from '@/lib/fast-multiplication/published';
import { STRASSEN, WINOGRAD, schoolbookScheme, wanted, type Scheme } from '@/lib/fast-multiplication/scheme';
import { Board, Caption, Key } from '../shared/Kit';
import { INK } from '../shared/palette';

const CHOICES: Record<string, () => Scheme> = {
  school: () => schoolbookScheme(2, 2, 2),
  strassen: () => STRASSEN,
  winograd: () => WINOGRAD,
  laderman: () => publishedSchemes().find((p) => p.id === '3×3×3:23')!.scheme,
};

/**
 * The multiplication tensor as a cube of cells, one for each entry of A, of B and of C, with a 1 wherever a·b belongs
 * in c. Each product of a scheme is a block: every cell it touches gets the product of three coefficients. Add the
 * blocks one at a time and watch them sum to the tensor.
 */
export function TensorCube() {
  const [which, setWhich] = useState('strassen');
  const [shown, setShown] = useState(3);
  const s = useMemo(() => CHOICES[which](), [which]);
  const r = s.u.length;
  const t = Math.min(shown, r);
  const [da, db, dc] = [s.m * s.n, s.n * s.p, s.m * s.p];
  const { sum, block } = useMemo(() => {
    const sum = new Float64Array(da * db * dc);
    const block = new Float64Array(da * db * dc);
    for (let k = 0; k < t; k++)
      for (let a = 0; a < da; a++)
        for (let b = 0; b < db; b++)
          for (let c = 0; c < dc; c++) {
            const v = s.u[k][a] * s.v[k][b] * s.w[k][c];
            sum[(a * db + b) * dc + c] += v;
            if (k === t - 1) block[(a * db + b) * dc + c] = v;
          }
    return { sum, block };
  }, [s, t, da, db, dc]);
  let right = 0;
  let extra = 0;
  for (let a = 0; a < da; a++)
    for (let b = 0; b < db; b++)
      for (let c = 0; c < dc; c++) {
        const v = sum[(a * db + b) * dc + c];
        const want = wanted(s, a, b, c);
        if (v === want && want) right++;
        if (v !== want && v !== 0) extra++;
      }
  const ones = s.m * s.n * s.p;

  const build = () => {
    const root = new THREE.Group();
    const size = Math.max(da, db, dc);
    const gap = 1.1;
    const geo = new THREE.BoxGeometry(0.8, 0.8, 0.8);
    const frame = new THREE.BoxGeometry(da * gap, db * gap, dc * gap);
    const edges = new THREE.LineSegments(new THREE.EdgesGeometry(frame), new THREE.LineBasicMaterial({ color: new THREE.Color(INK.faint) }));
    root.add(edges);
    const at = (a: number, b: number, c: number) => new THREE.Vector3((a - (da - 1) / 2) * gap, (b - (db - 1) / 2) * gap, ((dc - 1) / 2 - c) * gap);
    for (let a = 0; a < da; a++)
      for (let b = 0; b < db; b++)
        for (let c = 0; c < dc; c++) {
          const i = (a * db + b) * dc + c;
          const v = sum[i];
          const want = wanted(s, a, b, c);
          const inBlock = block[i] !== 0;
          let colour: string | null = null;
          let opacity = 0.9;
          if (inBlock) colour = block[i] > 0 ? INK.picked : INK.wrong;
          else if (v !== 0 && v === want) colour = INK.c;
          else if (v !== 0) {
            colour = INK.product;
            opacity = 0.55;
          } else if (want) {
            colour = INK.c;
            opacity = 0.14;
          }
          if (!colour) continue;
          const m = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ color: new THREE.Color(colour), transparent: opacity < 1, opacity }));
          m.position.copy(at(a, b, c));
          if (size > 6) m.scale.setScalar(0.8);
          root.add(m);
        }
    return root;
  };

  return (
    <DemoFrame>
      <Board>
        <Caption>
          A {da} × {db} × {dc} cube: across for the entries of A, deep for B, down for C. Faint green cells are the {ones} ones of the tensor. Each product of the scheme is a block of cells; the newest block is yellow, or rose where it
          subtracts. Solid green cells are already right, and violet ones hold leftovers that later blocks must cancel.
        </Caption>
        <Scene3D build={build} contentKey={`${which}-${t}`} label={`The multiplication tensor with ${t} of ${r} blocks added`} distance={Math.max(da, db, dc) * 2.4 + 3} height={400} />
        <Key items={[[INK.picked, 'newest block, adding'], [INK.wrong, 'newest block, subtracting'], [INK.c, 'cells already right'], [INK.product, 'leftovers still to cancel']]} />
      </Board>
      <DemoControls>
        <OptionGroup aria-label="Scheme" value={which} onValueChange={(w) => { setWhich(w); setShown(1); }} options={[{ value: 'school', label: 'Ordinary: 8' }, { value: 'strassen', label: 'Strassen: 7' }, { value: 'winograd', label: 'Winograd: 7' }, { value: 'laderman', label: '3 × 3: 23' }]} />
        <LabeledSlider label="Blocks added" value={t} min={0} max={r} onValueChange={setShown} />
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={`${right} of ${ones}`} label="ones in place" tone="emerald" />
          <DemoStat value={extra} label="leftover cells" alarming={extra > 0 && t === r} tone="violet" />
          <DemoStat value={`${t} of ${r}`} label="blocks" />
        </div>
        <DemoCallout tone={t === r && !extra ? 'emerald' : undefined}>
          {t === r && !extra
            ? `All ${r} blocks together are exactly the tensor: every one of its ${ones} ones is in place and every leftover has cancelled. That is what it means for a scheme to be correct, and ${r} is the number of blocks it uses.`
            : which === 'school'
              ? 'The ordinary method uses one block per one: each block is a single cell, so it needs as many blocks as there are ones.'
              : `So far ${extra} cell${extra === 1 ? ' holds' : 's hold'} a leftover. The blocks are bigger than single cells, so each covers several ones at once, and the leftovers it brings must be cancelled by others.`}
        </DemoCallout>
        <DemoNote>The smallest number of blocks that sum to a tensor is its rank. The rank of the 2 × 2 tensor is 7; for 3 × 3, over the real or complex numbers, it is somewhere from 19 to 23.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
