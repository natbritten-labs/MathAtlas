import { HighDimensionsDemo } from '@/components/FunctionalAnalysis/Compact/HighDimensionsDemo';
import { TentPoleDemo } from '@/components/FunctionalAnalysis/Distributions/TentPoleDemo';
import { ResonanceDemo } from '@/components/FunctionalAnalysis/Finite/ResonanceDemo';
import { GlidingHumpDemo } from '@/components/FunctionalAnalysis/Great/GlidingHumpDemo';
import { TruncationDemo } from '@/components/FunctionalAnalysis/Mislead/TruncationDemo';
import { SamplesDemo } from '@/components/FunctionalAnalysis/Points/SamplesDemo';
import { ShadowDemo } from '@/components/FunctionalAnalysis/Shadows/ShadowDemo';
import { HearOperatorDemo } from '@/components/FunctionalAnalysis/Spectrum/HearOperatorDemo';
import { ProbesDemo } from '@/components/FunctionalAnalysis/Weak/ProbesDemo';
import { testDemos } from '../quantum-mechanics/demoHarness';

testDemos('Functional Analysis demos, part e', {
  HighDimensionsDemo,
  TentPoleDemo,
  ResonanceDemo,
  GlidingHumpDemo,
  TruncationDemo,
  SamplesDemo,
  ShadowDemo,
  HearOperatorDemo,
  ProbesDemo,
});
