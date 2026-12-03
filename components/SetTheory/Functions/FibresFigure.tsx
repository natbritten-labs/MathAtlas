'use client';

import React from 'react';
import { ArrowDiagram } from '../shared/ArrowDiagram';
import { SERIES } from '../shared/canvas';

/**
 * For the counting drawer: a surjection from a 5-set onto a 3-set with each fibre (the inputs
 * sharing a target) in its own colour. The fibres are a partition of A into three blocks, and the
 * surjection is that partition plus a matching of the blocks with the targets.
 */
const F = [0, 1, 0, 2, 1];

export function FibresFigure() {
  return (
    <figure className="mx-auto my-3 max-w-xs">
      <ArrowDiagram
        n={5}
        m={3}
        value={F}
        readOnly
        arrowColours={F.map((t) => SERIES[t])}
        ariaLabel="A surjection from a five-element set onto a three-element set, arrows coloured by target"
      />
      <figcaption className="mt-1 text-center text-xs text-muted-foreground">
        The fibres {'{1, 3}'}, {'{2, 5}'} and {'{4}'} split A into three blocks; matching the blocks with a, b, c gives the surjection.
      </figcaption>
    </figure>
  );
}
