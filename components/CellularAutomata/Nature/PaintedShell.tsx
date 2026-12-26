'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { useThreeScene } from '@/components/Calculus/shared/three';
import { shellRows, type ShellRule } from '@/lib/cellular-automata/media';
import { ActionButton, CellBoard, DemoCallout, DemoControls, DemoFrame, DemoNote, INK, LabeledSlider, OptionGroup, rgb } from '../shared/Kit';

const W = 220;
const ROWS = 1400;
const KINDS: Record<string, { name: string; rule: ShellRule }> = {
  tents: { name: 'Zigzags', rule: { lit: 4, tired: 12, spark: 1, spread: 100 } },
  large: { name: 'Large tents', rule: { lit: 6, tired: 18, spark: 0.3, spread: 100 } },
  rough: { name: 'Rough lines', rule: { lit: 5, tired: 12, spark: 8, spread: 60 } },
  bands: { name: 'Bands along the coil', rule: { lit: 14, tired: 3, spark: 1, spread: 25 } },
};
const BARE = rgb('#f5e6cc');
const INKED = rgb('#7c2d12');
const paint = (v: number, lit: number, data: Uint8ClampedArray | Uint8Array, at: number) => {
  const c = v >= 1 && v <= lit ? INKED : BARE;
  for (let k = 0; k < 3; k++) data[at + k] = c[k];
};
const TURNS = 4.6;
/** A coiled tube whose size grows by the same factor in every turn. `u` runs along the coil, `v` round the opening. */
function coil(): THREE.BufferGeometry {
  const [nu, nv] = [420, 48];
  const pos = new Float32Array((nu + 1) * (nv + 1) * 3);
  const uv = new Float32Array((nu + 1) * (nv + 1) * 2);
  const index: number[] = [];
  const grow = Math.log(1.95) / (2 * Math.PI);
  for (let i = 0; i <= nu; i++) {
    const a = (i / nu) * TURNS * 2 * Math.PI;
    const s = Math.exp(grow * (a - TURNS * 2 * Math.PI));
    for (let j = 0; j <= nv; j++) {
      const b = (j / nv) * 2 * Math.PI;
      const r = s * (1.15 + 1.02 * Math.cos(b));
      const z = s * (1.45 * Math.sin(b) - 3.1) + 2.3;
      const k = (i * (nv + 1) + j) * 3;
      pos[k] = r * Math.cos(a);
      pos[k + 1] = r * Math.sin(a);
      pos[k + 2] = z;
      // Growth is even in the logarithm of the size: later rows are spread over a wider tube.
      uv[(i * (nv + 1) + j) * 2] = j / nv;
      uv[(i * (nv + 1) + j) * 2 + 1] = i / nu;
      if (i < nu && j < nv) {
        const p = i * (nv + 1) + j;
        index.push(p, p + nv + 1, p + 1, p + 1, p + nv + 1, p + nv + 2);
      }
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  g.setIndex(index);
  g.computeVertexNormals();
  return g;
}

export function PaintedShell() {
  const [kind, setKind] = useState('tents');
  const [rule, setRule] = useState<ShellRule>(KINDS.tents.rule);
  const [seed, setSeed] = useState(3);
  const cells = useMemo(() => shellRows(rule, W, ROWS, seed), [rule, seed]);
  const texture = useRef<THREE.DataTexture | null>(null);
  const fill = () => {
    const t = texture.current;
    if (!t) return;
    const data = t.image.data as Uint8Array;
    for (let i = 0; i < W * ROWS; i++) {
      paint(cells[i], rule.lit, data, i * 4);
      data[i * 4 + 3] = 255;
    }
    t.needsUpdate = true;
  };
  const height = 420;
  const container = useThreeScene({ height, cameraPosition: [4.6, -6.4, 1.6], target: [0, 0, 0], minDistance: 4, maxDistance: 16, fov: 36 }, ({ scene }) => {
    const t = new THREE.DataTexture(new Uint8Array(W * ROWS * 4), W, ROWS, THREE.RGBAFormat);
    t.colorSpace = THREE.SRGBColorSpace;
    t.magFilter = THREE.LinearFilter;
    t.minFilter = THREE.LinearMipmapLinearFilter;
    t.generateMipmaps = true;
    t.anisotropy = 4;
    texture.current = t;
    fill();
    scene.add(new THREE.Mesh(coil(), new THREE.MeshStandardMaterial({ map: t, roughness: 0.42, side: THREE.DoubleSide })));
    return undefined;
  });
  useEffect(fill, [cells, rule]);
  const own = (next: Partial<ShellRule>) => {
    setRule({ ...rule, ...next });
    setKind('own');
  };
  const dark = useMemo(() => cells.reduce((n, v) => n + (v >= 1 && v <= rule.lit ? 1 : 0), 0) / cells.length, [cells, rule]);
  const shown = 150;
  const inkColours = useMemo(() => (v: number, data: Uint8ClampedArray, at: number) => paint(v, rule.lit, data, at), [rule]);
  return (
    <DemoFrame>
      <div ref={container} role="img" aria-label="A coiled shell painted by the automaton" style={{ height, background: INK.background }} />
      <DemoControls>
        <OptionGroup aria-label="Pattern" value={kind} onValueChange={(k) => { setKind(k); if (KINDS[k]) setRule(KINDS[k].rule); }} options={[...Object.keys(KINDS).map((k) => ({ value: k, label: KINDS[k].name })), ...(kind === 'own' ? [{ value: 'own', label: 'Yours' }] : [])]} />
        <div>
          <p className="mb-1 text-xs text-muted-foreground">The last {shown} rows, unrolled. The newest is at the bottom, at the edge of the shell.</p>
          <CellBoard width={W} height={shown} read={() => cells.subarray((ROWS - shown) * W)} colours={inkColours} redraw={cells} label="The pattern of the shell laid flat" />
        </div>
        <LabeledSlider label="Rows a cell makes pigment" min={1} max={20} value={rule.lit} onValueChange={(lit) => own({ lit })} />
        <LabeledSlider label="Rows it then needs to recover" min={1} max={30} value={rule.tired} onValueChange={(tired) => own({ tired })} />
        <LabeledSlider label="Chance to set off a neighbour" min={0} max={100} step={5} value={rule.spread} displayValue={`${rule.spread}%`} onValueChange={(spread) => own({ spread })} />
        <LabeledSlider label="Cells that start by themselves, per thousand and row" min={0} max={20} step={0.1} value={rule.spark} displayValue={rule.spark.toFixed(1)} onValueChange={(spark) => own({ spark })} />
        <ActionButton onClick={() => setSeed(seed + 1)}>Another shell</ActionButton>
        <DemoCallout>
          {dark === 0
            ? 'No cell makes pigment, so the shell stays plain.'
            : rule.spread <= 30
              ? 'Pigment hardly spreads from cell to cell, so each place on the edge keeps its own rhythm.'
              : rule.lit >= rule.tired * 2
                ? 'The cells spend most of the time making pigment, and the shell is mostly dark.'
                : 'A slanted line is a wave of pigment running along the growing edge. Where two waves meet they cancel, and the lines close to a V. Where a cell starts by itself, two new lines set out.'}
        </DemoCallout>
        <DemoNote>A mollusc adds to its shell only at the edge, so the pattern is a record of time, row by row. The rule here is a simple cousin of the chemical models Hans Meinhardt fitted to real shells. The likeness is suggestive. It does not show that the animals work this way.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
