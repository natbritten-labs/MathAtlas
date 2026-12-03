'use client';

import React, { useState } from 'react';
import { DemoControls, DemoFrame, OptionGroup } from '@/components/shared/DemoControls';
import { CATALOGUE, type CatalogueId } from '@/lib/geometry/constructions-catalogue';
import { ToolkitPanel } from './ToolkitPanel';

/**
 * Eight classic constructions, each a recipe of straightedge and compass
 * steps. Pick one, watch it drawn step by step, and drag its free points at
 * any stage: the construction follows, and the readouts check the result.
 */

const SHORT: Record<CatalogueId, string> = {
  equilateral: 'Equilateral triangle (I.1)',
  bisector: 'Midpoint and perpendicular bisector',
  angle: 'Bisect an angle (I.9)',
  perpendicular: 'Drop a perpendicular (I.12)',
  copy: 'Copy an angle (I.23)',
  parallel: 'Parallel through a point (I.31)',
  square: 'Square on a segment (I.46)',
  hexagon: 'Hexagon in a circle (IV.15)',
};

const OPTIONS = CATALOGUE.map((c) => ({ value: c.id, label: SHORT[c.id] }));

export function EuclidsToolkit() {
  const [id, setId] = useState<CatalogueId>('equilateral');
  const c = CATALOGUE.find((x) => x.id === id) ?? CATALOGUE[0];
  return (
    <DemoFrame>
      <DemoControls className="border-b border-t-0">
        <OptionGroup options={OPTIONS} value={id} onValueChange={setId} aria-label="Construction" className="justify-start" />
        <p className="text-xs text-muted-foreground">
          {c.title}: {c.source}.
        </p>
      </DemoControls>
      <ToolkitPanel key={c.id} c={c} />
    </DemoFrame>
  );
}
