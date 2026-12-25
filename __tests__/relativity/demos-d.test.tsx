import { LensLabDemo } from '@/components/Relativity/Lensing/LensLabDemo';
import { EclipseDemo } from '@/components/Relativity/Lensing/EclipseDemo';
import { MicrolensingDemo } from '@/components/Relativity/Lensing/MicrolensingDemo';
import { GpsDemo } from '@/components/Relativity/Tests/GpsDemo';
import { HafeleKeatingDemo } from '@/components/Relativity/Tests/HafeleKeatingDemo';
import { MuonDecayDemo } from '@/components/Relativity/Tests/MuonDecayDemo';
import { ShapiroTimeDelay } from '@/components/Relativity/Tests/ShapiroTimeDelay';
import { GyroscopeDemo } from '@/components/Relativity/Tests/GyroscopeDemo';
import { StressEnergyVisualizer } from '@/components/Relativity/Matter/StressEnergyVisualizer';
import { MetricInMatterOutDemo } from '@/components/Relativity/Matter/MetricInMatterOutDemo';
import { GravTimeDilationMap } from '@/components/Relativity/Matter/GravTimeDilationMap';
import { GravWaveVisualizer } from '@/components/Relativity/GravitationalWaves/GravWaveVisualizer';
import { PolarizationModes } from '@/components/Relativity/GravitationalWaves/PolarizationModes';
import { LIGODetectorSim } from '@/components/Relativity/GravitationalWaves/LIGODetectorSim';
import { InspiralChirpSignal } from '@/components/Relativity/GravitationalWaves/InspiralChirpSignal';
import { FriedmannExplorer } from '@/components/Relativity/Cosmology/FriedmannExplorer';
import { ObservableUniverse } from '@/components/Relativity/Cosmology/ObservableUniverse';
import { DarkEnergyDemo } from '@/components/Relativity/Cosmology/DarkEnergyDemo';
import { HubbleTensionDemo } from '@/components/Relativity/Cosmology/HubbleTensionDemo';
import { testDemos } from '../quantum-mechanics/demoHarness';

testDemos('Relativity demos: lenses, tests, waves and the universe', {
  LensLabDemo,
  EclipseDemo,
  MicrolensingDemo,
  GpsDemo,
  HafeleKeatingDemo,
  MuonDecayDemo,
  ShapiroTimeDelay,
  GyroscopeDemo,
  StressEnergyVisualizer,
  MetricInMatterOutDemo,
  GravTimeDilationMap,
  GravWaveVisualizer,
  PolarizationModes,
  LIGODetectorSim,
  InspiralChirpSignal,
  FriedmannExplorer,
  ObservableUniverse,
  DarkEnergyDemo,
  HubbleTensionDemo,
});
