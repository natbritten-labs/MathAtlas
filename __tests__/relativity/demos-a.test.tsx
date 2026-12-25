import { MichelsonDemo } from '@/components/Relativity/Light/MichelsonDemo';
import { LightClockDemo } from '@/components/Relativity/Light/LightClockDemo';
import { VelocityAddition } from '@/components/Relativity/Light/VelocityAddition';
import { SimultaneityBreakdown } from '@/components/Relativity/Frames/SimultaneityBreakdown';
import { BuildABoostDemo } from '@/components/Relativity/Frames/BuildABoostDemo';
import { MinkowskiDiagramBuilder } from '@/components/Relativity/Frames/MinkowskiDiagramBuilder';
import { LengthContractionDemo } from '@/components/Relativity/Frames/LengthContractionDemo';
import { WorldlineComposer } from '@/components/Relativity/Diagrams/WorldlineComposer';
import { LightConeExplorer } from '@/components/Relativity/Diagrams/LightConeExplorer';
import { PenroseDiagramFlat } from '@/components/Relativity/Diagrams/PenroseDiagramFlat';
import { TwinParadoxSimulator } from '@/components/Relativity/Twins/TwinParadoxSimulator';
import { LongestTimeDemo } from '@/components/Relativity/Twins/LongestTimeDemo';
import { RocketTripDemo } from '@/components/Relativity/Twins/RocketTripDemo';
import { SmallUniverseDemo } from '@/components/Relativity/Twins/SmallUniverseDemo';
import { testDemos } from '../quantum-mechanics/demoHarness';

testDemos('Relativity demos: space and time', {
  MichelsonDemo,
  LightClockDemo,
  VelocityAddition,
  SimultaneityBreakdown,
  BuildABoostDemo,
  MinkowskiDiagramBuilder,
  LengthContractionDemo,
  WorldlineComposer,
  LightConeExplorer,
  PenroseDiagramFlat,
  TwinParadoxSimulator,
  LongestTimeDemo,
  RocketTripDemo,
  SmallUniverseDemo,
});
