import { RindlerDemo } from '@/components/Relativity/Acceleration/RindlerDemo';
import { BellSpaceshipsDemo } from '@/components/Relativity/Acceleration/BellSpaceshipsDemo';
import { SpinningRingDemo } from '@/components/Relativity/Acceleration/SpinningRingDemo';
import { testDemos } from '../quantum-mechanics/demoHarness';

testDemos('Relativity demos: acceleration, falling and curvature', {
  RindlerDemo,
  BellSpaceshipsDemo,
  SpinningRingDemo,
});
