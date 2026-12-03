'use client';

import React from 'react';
import { INK } from '../shared/canvas';

/** The colour of standard loop number `index` (a₁, b₁, a₂, b₂, …): a-loops amber, b-loops violet. */
export const loopColour = (index: number) => (index % 2 === 0 ? INK.loopA : INK.loopB);

/** The name of standard loop number `index` in its colour. */
export function LoopName({ index }: { index: number }) {
  return (
    <span style={{ color: loopColour(index) }}>
      {index % 2 === 0 ? 'a' : 'b'}
      <sub>{Math.floor(index / 2) + 1}</sub>
    </span>
  );
}
