import { ChaosOrNoiseDemo } from '@/components/Chaos/Data/ChaosOrNoiseDemo';
import { DiffusingCloudDemo } from '@/components/Chaos/Islands/DiffusingCloudDemo';
import { FindTheRulesDemo } from '@/components/Chaos/Learning/FindTheRulesDemo';
import { CalmWindowsDemo } from '@/components/Chaos/Open/CalmWindowsDemo';
import { CalmSpellsDemo } from '@/components/Chaos/Roads/CalmSpellsDemo';
import { FlowSculptorDemo } from '@/components/Chaos/Shape/FlowSculptorDemo';
import { FirefliesDemo } from '@/components/Chaos/Step/FirefliesDemo';
import { AimDemo } from '@/components/Chaos/Taming/AimDemo';
import { IceAgeDemo } from '@/components/Chaos/Tipping/IceAgeDemo';
import { testDemos } from '../quantum-mechanics/demoHarness';

testDemos('Chaos demos, part e', {
  ChaosOrNoiseDemo,
  DiffusingCloudDemo,
  FindTheRulesDemo,
  CalmWindowsDemo,
  CalmSpellsDemo,
  FlowSculptorDemo,
  FirefliesDemo,
  AimDemo,
  IceAgeDemo,
});
