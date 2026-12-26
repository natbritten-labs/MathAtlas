import { OneWireDemo } from '@/components/Chaos/Data/OneWireDemo';
import { LastCurveDemo } from '@/components/Chaos/Islands/LastCurveDemo';
import { LearnCircuitDemo } from '@/components/Chaos/Learning/LearnCircuitDemo';
import { SeenAndProvedDemo } from '@/components/Chaos/Open/SeenAndProvedDemo';
import { HearDoublingDemo } from '@/components/Chaos/Roads/HearDoublingDemo';
import { NeverCrossDemo } from '@/components/Chaos/Shape/NeverCrossDemo';
import { HalfAndHalfDemo } from '@/components/Chaos/Step/HalfAndHalfDemo';
import { HoldStillDemo } from '@/components/Chaos/Taming/HoldStillDemo';
import { LakeDemo } from '@/components/Chaos/Tipping/LakeDemo';
import { testDemos } from '../quantum-mechanics/demoHarness';

testDemos('Chaos demos, part f', {
  OneWireDemo,
  LastCurveDemo,
  LearnCircuitDemo,
  SeenAndProvedDemo,
  HearDoublingDemo,
  NeverCrossDemo,
  HalfAndHalfDemo,
  HoldStillDemo,
  LakeDemo,
});
