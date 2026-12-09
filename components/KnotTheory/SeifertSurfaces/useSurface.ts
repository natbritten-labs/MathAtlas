'use client';

import { useMemo } from 'react';
import type { Diagram } from '@/lib/knots/diagram';
import { drawDiagram } from '@/lib/knots/layout';
import { seifert, seifertPicture, seifertSurface } from '@/lib/knots/seifert';

/** Seifert's algorithm on a diagram, with its picture in the plane and its surface in space. */
export function useSurface(d: Diagram, level = 0.32) {
  const S = useMemo(() => seifert(d), [d]);
  const pic = useMemo(() => seifertPicture(d, S, drawDiagram(d)), [d, S]);
  const surface = useMemo(() => seifertSurface(d, S, pic, { level }), [d, S, pic, level]);
  return { S, pic, surface };
}
