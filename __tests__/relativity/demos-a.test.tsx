import { MichelsonDemo } from '@/components/Relativity/Light/MichelsonDemo';
import { LightClockDemo } from '@/components/Relativity/Light/LightClockDemo';
import { VelocityAddition } from '@/components/Relativity/Light/VelocityAddition';
import { SimultaneityBreakdown } from '@/components/Relativity/Frames/SimultaneityBreakdown';
import { BuildABoostDemo } from '@/components/Relativity/Frames/BuildABoostDemo';
import { MinkowskiDiagramBuilder } from '@/components/Relativity/Frames/MinkowskiDiagramBuilder';
import { LengthContractionDemo } from '@/components/Relativity/Frames/LengthContractionDemo';
import { testDemos } from '../quantum-mechanics/demoHarness';

testDemos('Relativity demos: space and time', {
  MichelsonDemo,
  LightClockDemo,
  VelocityAddition,
  SimultaneityBreakdown,
  BuildABoostDemo,
  MinkowskiDiagramBuilder,
  LengthContractionDemo,
});
