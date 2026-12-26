import { WhatIsChaosDemo } from '@/components/Chaos/Exact/WhatIsChaosDemo';
import { HorseshoeDemo } from '@/components/Chaos/Fold/HorseshoeDemo';
import { SameClimateDemo } from '@/components/Chaos/Lasting/SameClimateDemo';
import { StretchBallDemo } from '@/components/Chaos/Measure/StretchBallDemo';
import { TakeItBackDemo } from '@/components/Chaos/Mixing/TakeItBackDemo';
import { RealPendulumDemo } from '@/components/Chaos/Pendulum/RealPendulumDemo';
import { KirkwoodDemo } from '@/components/Chaos/Solar/KirkwoodDemo';
import { SmallMistakeDemo } from '@/components/Chaos/Tangle/SmallMistakeDemo';
import { FlapDemo } from '@/components/Chaos/Weather/FlapDemo';
import { testDemos } from '../quantum-mechanics/demoHarness';

testDemos('Chaos demos, part c', {
  WhatIsChaosDemo,
  HorseshoeDemo,
  SameClimateDemo,
  StretchBallDemo,
  TakeItBackDemo,
  RealPendulumDemo,
  KirkwoodDemo,
  SmallMistakeDemo,
  FlapDemo,
});
