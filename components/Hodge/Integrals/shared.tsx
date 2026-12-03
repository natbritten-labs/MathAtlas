'use client';

import React from 'react';
import type { Mesh } from '@/lib/hodge/mesh';
import { INK, SURFACE } from '../shared/canvas';

/** The name of standard loop number `index` (a₁, b₁, a₂, b₂, …) in its colour. */
export function LoopName({ index }: { index: number }) {
  const a = index % 2 === 0;
  return (
    <span style={{ color: a ? INK.loopA : INK.loopB }}>
      {a ? 'a' : 'b'}
      <sub>{Math.floor(index / 2) + 1}</sub>
    </span>
  );
}

const hex = (c: string) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16) / 255);
const BASE = hex(SURFACE);
const HILL = hex(INK.exact);
const VALLEY = hex('#0b1220');

/**
 * Face colours for a potential given per vertex: the plain surface at 0, tinting to sky on hills and to
 * near-black in valleys, full strength at ±`limit`.
 */
export function potentialColours(mesh: Mesh, values: ArrayLike<number>, limit: number): Float32Array {
  const out = new Float32Array(3 * mesh.faceCount);
  for (let f = 0; f < mesh.faceCount; f++) {
    const v = (values[mesh.faces[3 * f]] + values[mesh.faces[3 * f + 1]] + values[mesh.faces[3 * f + 2]]) / 3;
    const t = limit > 0 && Number.isFinite(v) ? Math.max(-1, Math.min(1, v / limit)) : 0;
    const target = t < 0 ? VALLEY : HILL;
    const u = Math.abs(t) * 0.85;
    for (let c = 0; c < 3; c++) out[3 * f + c] = BASE[c] + (target[c] - BASE[c]) * u;
  }
  return out;
}
