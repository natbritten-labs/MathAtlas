import { DigitsRunOutDemo } from '@/components/Chaos/Exact/DigitsRunOutDemo';
import { HenonWordsDemo } from '@/components/Chaos/Fold/HenonWordsDemo';
import { DrawRuleDemo } from '@/components/Chaos/Lasting/DrawRuleDemo';
import { BuyingTimeDemo } from '@/components/Chaos/Measure/BuyingTimeDemo';
import { BraidRodsDemo } from '@/components/Chaos/Mixing/BraidRodsDemo';
import { MillionPendulumsDemo } from '@/components/Chaos/Pendulum/MillionPendulumsDemo';
import { HeavyPlanetsDemo } from '@/components/Chaos/Solar/HeavyPlanetsDemo';
import { SitnikovDemo } from '@/components/Chaos/Tangle/SitnikovDemo';
import { FiftyTomorrowsDemo } from '@/components/Chaos/Weather/FiftyTomorrowsDemo';
import { testDemos } from '../quantum-mechanics/demoHarness';

testDemos('Chaos demos, part b', {
  DigitsRunOutDemo,
  HenonWordsDemo,
  DrawRuleDemo,
  BuyingTimeDemo,
  BraidRodsDemo,
  MillionPendulumsDemo,
  HeavyPlanetsDemo,
  SitnikovDemo,
  FiftyTomorrowsDemo,
});
