import { RindlerDemo } from '@/components/Relativity/Acceleration/RindlerDemo';
import { BellSpaceshipsDemo } from '@/components/Relativity/Acceleration/BellSpaceshipsDemo';
import { SpinningRingDemo } from '@/components/Relativity/Acceleration/SpinningRingDemo';
import { EinsteinsElevator } from '@/components/Relativity/Falling/EinsteinsElevator';
import { FallingLightBeam } from '@/components/Relativity/Falling/FallingLightBeam';
import { PoundRebkaExperiment } from '@/components/Relativity/Falling/PoundRebkaExperiment';
import { TimeCurvatureDemo } from '@/components/Relativity/Curvature/TimeCurvatureDemo';
import { ParallelTransportCurved } from '@/components/Relativity/Curvature/ParallelTransportCurved';
import { MetricTensorVisualizer } from '@/components/Relativity/Curvature/MetricTensorVisualizer';
import { GeodesicEquationStepper } from '@/components/Relativity/Orbits/GeodesicEquationStepper';
import { SchwarzschildOrbitSim } from '@/components/Relativity/Orbits/SchwarzschildOrbitSim';
import { MercuryDemo } from '@/components/Relativity/Orbits/MercuryDemo';
import { testDemos } from '../quantum-mechanics/demoHarness';

testDemos('Relativity demos: acceleration, falling and curvature', {
  RindlerDemo,
  BellSpaceshipsDemo,
  SpinningRingDemo,
  EinsteinsElevator,
  FallingLightBeam,
  PoundRebkaExperiment,
  TimeCurvatureDemo,
  ParallelTransportCurved,
  MetricTensorVisualizer,
  GeodesicEquationStepper,
  SchwarzschildOrbitSim,
  MercuryDemo,
});
