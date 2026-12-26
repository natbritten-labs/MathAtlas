import { KneadDemo } from '@/components/Chaos/Fold/KneadDemo';
import { ShadowDemo } from '@/components/Chaos/Lasting/ShadowDemo';
import { WordFractalDemo } from '@/components/Chaos/Measure/WordFractalDemo';
import { TwoRodsDemo } from '@/components/Chaos/Mixing/TwoRodsDemo';
import { SeveralComputersDemo } from '@/components/Chaos/Pendulum/SeveralComputersDemo';
import { MercuryOddsDemo } from '@/components/Chaos/Solar/MercuryOddsDemo';
import { AgreeingCrowdDemo } from '@/components/Chaos/Step/AgreeingCrowdDemo';
import { TangleDemo } from '@/components/Chaos/Tangle/TangleDemo';
import { RealForecastsDemo } from '@/components/Chaos/Weather/RealForecastsDemo';
import { testDemos } from '../quantum-mechanics/demoHarness';

testDemos('Chaos demos, part d', {
  KneadDemo,
  ShadowDemo,
  WordFractalDemo,
  TwoRodsDemo,
  SeveralComputersDemo,
  MercuryOddsDemo,
  AgreeingCrowdDemo,
  TangleDemo,
  RealForecastsDemo,
});
