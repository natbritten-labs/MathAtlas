import { describe, expect, it } from 'vitest';
import { torusCurve } from '@/lib/knots/curves';
import { projectCurves } from '@/lib/knots/project';
import { nameDiagram } from '@/components/KnotTheory/shared/naming';

describe('naming a knot from an unclean view', () => {
  it('reports the view instead of crashing on T(5,6) head-on', () => {
    const p = projectCurves(torusCurve(5, 6, 240));
    expect(p.clean).toBe(false);
    expect(nameDiagram(p.diagram).short).toBe('–');
  });
});
