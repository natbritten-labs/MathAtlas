import { MichelsonDemo } from '@/components/Relativity/Light/MichelsonDemo';
import { LightClockDemo } from '@/components/Relativity/Light/LightClockDemo';
import { VelocityAddition } from '@/components/Relativity/Light/VelocityAddition';
import { testDemos } from '../quantum-mechanics/demoHarness';

testDemos('Relativity demos: space and time', {
  MichelsonDemo,
  LightClockDemo,
  VelocityAddition,
});
