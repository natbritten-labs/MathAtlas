import { LensLabDemo } from '@/components/Relativity/Lensing/LensLabDemo';
import { EclipseDemo } from '@/components/Relativity/Lensing/EclipseDemo';
import { MicrolensingDemo } from '@/components/Relativity/Lensing/MicrolensingDemo';
import { testDemos } from '../quantum-mechanics/demoHarness';

testDemos('Relativity demos: lenses, tests, waves and the universe', {
  LensLabDemo,
  EclipseDemo,
  MicrolensingDemo,
});
