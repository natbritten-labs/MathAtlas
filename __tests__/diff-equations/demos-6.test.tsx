import { expect, test } from 'vitest';
import { polyDegree, readPlanar } from '@/lib/diff-equations/plane';
import { testDemos } from '../quantum-mechanics/demoHarness';
import { GeneSwitchDemo } from '@/components/DiffEquations/Portraits/GeneSwitchDemo';
import { PhasePortraitDemo } from '@/components/DiffEquations/Portraits/PhasePortraitDemo';
import { WholePlaneDemo } from '@/components/DiffEquations/Portraits/WholePlaneDemo';
import { DrawnRoadDemo } from '@/components/DiffEquations/Springs/DrawnRoadDemo';
import { SpringMassDemo } from '@/components/DiffEquations/Springs/SpringMassDemo';
import { TwoSolutionsDemo } from '@/components/DiffEquations/Springs/TwoSolutionsDemo';

testDemos('Differential equations, part 6', { SpringMassDemo, DrawnRoadDemo, TwoSolutionsDemo, PhasePortraitDemo, GeneSwitchDemo, WholePlaneDemo });

test('the degree of a typed law is found, and other formulas are refused', () => {
  const degree = (f: string, g: string) => polyDegree(readPlanar(f, g).value!.law);
  expect(degree('y', '(1 - x^2)*y - x')).toBe(3);
  expect(degree('x', '-y')).toBe(1);
  expect(degree('x*y', 'x^5 - y')).toBe(5);
  expect(degree('sin(x)', 'y')).toBeNull();
  expect(degree('x/(1+x^2)', 'y')).toBeNull();
});
