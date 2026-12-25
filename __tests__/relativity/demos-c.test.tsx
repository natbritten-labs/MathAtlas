import { RindlerDemo } from '@/components/Relativity/Acceleration/RindlerDemo';
import { BellSpaceshipsDemo } from '@/components/Relativity/Acceleration/BellSpaceshipsDemo';
import { SpinningRingDemo } from '@/components/Relativity/Acceleration/SpinningRingDemo';
import { EinsteinsElevator } from '@/components/Relativity/Falling/EinsteinsElevator';
import { FallingLightBeam } from '@/components/Relativity/Falling/FallingLightBeam';
import { PoundRebkaExperiment } from '@/components/Relativity/Falling/PoundRebkaExperiment';
import { testDemos } from '../quantum-mechanics/demoHarness';

testDemos('Relativity demos: acceleration, falling and curvature', {
  RindlerDemo,
  BellSpaceshipsDemo,
  SpinningRingDemo,
  EinsteinsElevator,
  FallingLightBeam,
  PoundRebkaExperiment,
});
