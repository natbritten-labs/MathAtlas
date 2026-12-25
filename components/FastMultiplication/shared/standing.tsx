import React from 'react';
import type { Standing } from '@/lib/fast-multiplication/records';
import { INK, SERIES } from './palette';

export const STANDING_COLOUR: Record<Standing, string> = {
  refereed: INK.c,
  thesis: INK.a,
  preprint: INK.b,
  certificate: SERIES[5],
  'lean-rechecked': INK.product,
  'lean-claimed': INK.wrong,
};

/** A record's value as its source states it, with log₂ written properly. */
export function Shown({ text }: { text: string }) {
  const [before, after] = text.split('log₂');
  if (after === undefined) return <>{text}</>;
  return (
    <>
      {before}log<sub>2</sub>
      {after}
    </>
  );
}
