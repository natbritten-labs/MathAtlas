'use client';

import React, { useCallback, useState } from 'react';
import * as THREE from 'three';
import { DemoControls, DemoFrame, DemoStat, LabeledSlider, ToggleButton } from '@/components/shared/DemoControls';
import { Scene3D } from '@/components/ComplexAnalysis/shared/Scene3D';
import { CanvasBox, DemoCallout, INK, count, pixels, rgb, useCanvas } from '../shared/kit';

type Cell = readonly [number, number, number];
/** A cell of a 3 × 3 × 3 block survives unless two or more of its places are in the middle. */
const kept = (x: number, y: number, z: number) => Number(x === 1) + Number(y === 1) + Number(z === 1) < 2;
const KEPT: Cell[] = [];
for (let x = 0; x < 3; x++) for (let y = 0; y < 3; y++) for (let z = 0; z < 3; z++) if (kept(x, y, z)) KEPT.push([x, y, z]);

function cells(rounds: number): Cell[] {
  let list: Cell[] = [[0, 0, 0]];
  for (let k = 0; k < rounds; k++) list = list.flatMap(([x, y, z]) => KEPT.map(([a, b, c]) => [3 * x + a, 3 * y + b, 3 * z + c] as const));
  return list;
}

/** Whether a point of the unit cube is still there after so many rounds. */
function inSponge(x: number, y: number, z: number, rounds: number): boolean {
  if (Math.min(x, y, z) < 0 || Math.max(x, y, z) >= 1) return false;
  for (let k = 0; k < rounds; k++) {
    [x, y, z] = [3 * x, 3 * y, 3 * z];
    const [a, b, c] = [Math.floor(x), Math.floor(y), Math.floor(z)];
    if (!kept(a, b, c)) return false;
    [x, y, z] = [x - a, y - b, z - c];
  }
  return true;
}

const FINE = 5;
const POINT = rgb(INK.point);

/** Menger's sponge, whole or cut by a plane square to its long diagonal, with the cut drawn exactly. */
export function MengerSponge() {
  const [rounds, setRounds] = useState(3);
  const [cut, setCut] = useState(false);
  /** Where the plane meets the diagonal, from corner (0) to corner (100). */
  const [at, setAt] = useState(50);
  const build = useCallback(() => {
    const n = 3 ** rounds;
    const size = 3 / n;
    // Distances along the diagonal are measured from the corner nearest the reader.
    const depth = ([x, y, z]: Cell) => (n - 0.5 - x + y + 0.5 + (n - 0.5 - z)) / (3 * n);
    const list = cells(rounds).filter((c) => !cut || depth(c) >= at / 100 - 1e-9);
    const mesh = new THREE.InstancedMesh(new THREE.BoxGeometry(size, size, size), new THREE.MeshStandardMaterial({ roughness: 0.75 }), Math.max(1, list.length));
    mesh.count = list.length;
    const m = new THREE.Matrix4();
    const colour = new THREE.Color();
    list.forEach((c, k) => {
      const [x, y, z] = c;
      m.setPosition((x + 0.5) * size - 1.5, (y + 0.5) * size - 1.5, (z + 0.5) * size - 1.5);
      mesh.setMatrixAt(k, m);
      if (cut && depth(c) < at / 100 + 0.9 / n) colour.set(INK.point);
      else {
        // Darker towards the middle, so that the tunnels can be read.
        const d = Math.max(Math.abs(x + 0.5 - n / 2), Math.abs(y + 0.5 - n / 2), Math.abs(z + 0.5 - n / 2)) / (n / 2);
        colour.setHSL(0.48, 0.6, 0.1 + 0.42 * d ** 3);
      }
      mesh.setColorAt(k, colour);
    });
    return mesh;
  }, [rounds, cut, at]);

  const slice = useCanvas((ctx, w, h) => {
    const side = Math.min(420, Math.round(Math.min(w, h) * 1.5));
    const [r2, r6] = [Math.SQRT2, Math.sqrt(6)];
    const picture = pixels(side, side, (i, j, data, k) => {
      const [u, v] = [((i + 0.5) / side - 0.5) * 1.5, (0.5 - (j + 0.5) / side) * 1.5];
      const t = at / 100;
      const inside = inSponge(t + u / r2 - v / r6, t - u / r2 - v / r6, t + (2 * v) / r6, FINE);
      for (let q = 0; q < 3; q++) data[k + q] = inside ? POINT[q] : [10, 10, 26][q];
      data[k + 3] = 255;
    });
    const s = Math.min(w, h);
    if (picture) ctx.drawImage(picture, (w - s) / 2, (h - s) / 2, s, s);
  }, [at, cut]);

  return (
    <DemoFrame>
      <CanvasBox className={cut ? 'grid md:grid-cols-2' : ''}>
        <Scene3D build={build} contentKey={`${rounds}-${cut}-${at}`} height={380} distance={7.8} label={`Menger sponge after ${rounds} rounds`} />
        {cut && <canvas ref={slice} className="block h-80 w-full md:h-[380px]" role="img" aria-label="The cut face of the sponge" />}
      </CanvasBox>
      <DemoControls>
        <LabeledSlider label="Rounds" value={rounds} min={0} max={3} onValueChange={setRounds} />
        <div className="flex flex-wrap items-center gap-4">
          <ToggleButton pressed={cut} onPressedChange={setCut}>Slice it across the diagonal</ToggleButton>
          {cut && <LabeledSlider className="min-w-48 flex-1" label="Place of the cut along the diagonal" displayValue={`${at}%`} value={at} min={5} max={95} onValueChange={setAt} />}
        </div>
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={count(20 ** rounds)} label="cubes" />
          <DemoStat value={`${(100 * (20 / 27) ** rounds).toFixed(1)}%`} label="of the volume left" />
          <DemoStat value={(2 * (20 / 9) ** rounds + 4 * (8 / 9) ** rounds).toFixed(2)} label="surface, in faces of the first cube" />
        </div>
        <DemoCallout>
          {cut
            ? at === 50
              ? `Halfway along, a solid cube would show a hexagon. The sponge shows a hexagon pierced by six-pointed stars. The flat picture is the exact cut after ${FINE} rounds.`
              : 'Away from the middle the hexagon loses its symmetry and the stars turn into triangles. Bring the cut back to 50% to see them line up.'
            : rounds === 0
              ? 'A solid cube: volume 1, surface 6.'
              : 'Each round drills a square hole through the middle of every face of every cube. The volume falls towards 0 while the surface grows without limit.'}
        </DemoCallout>
      </DemoControls>
    </DemoFrame>
  );
}
