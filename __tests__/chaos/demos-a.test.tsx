import { PartingDemo } from '@/components/Chaos/Data/PartingDemo';
import { SixDigitsDemo } from '@/components/Chaos/Exact/SixDigitsDemo';
import { StandardMapDemo } from '@/components/Chaos/Islands/StandardMapDemo';
import { LearnStormDemo } from '@/components/Chaos/Learning/LearnStormDemo';
import { TwoRhythmsDemo } from '@/components/Chaos/Roads/TwoRhythmsDemo';
import { ThirdDimensionDemo } from '@/components/Chaos/Shape/ThirdDimensionDemo';
import { SecretMessageDemo } from '@/components/Chaos/Taming/SecretMessageDemo';
import { NeuronDemo } from '@/components/Chaos/Tipping/NeuronDemo';
import { AssimilateDemo } from '@/components/Chaos/Weather/AssimilateDemo';
import { testDemos } from '../quantum-mechanics/demoHarness';

testDemos('Chaos demos, part a', {
  PartingDemo,
  SixDigitsDemo,
  StandardMapDemo,
  LearnStormDemo,
  TwoRhythmsDemo,
  ThirdDimensionDemo,
  SecretMessageDemo,
  NeuronDemo,
  AssimilateDemo,
});
