import { AlwaysRoomDemo } from '@/components/FunctionalAnalysis/Compact/AlwaysRoomDemo';
import { AnySlopeDemo } from '@/components/FunctionalAnalysis/Distributions/AnySlopeDemo';
import { StillUnknownDemo } from '@/components/FunctionalAnalysis/Duals/StillUnknownDemo';
import { WalkDemo } from '@/components/FunctionalAnalysis/Gaps/WalkDemo';
import { LandscapeDemo } from '@/components/FunctionalAnalysis/Mislead/LandscapeDemo';
import { ArrowsDemo } from '@/components/FunctionalAnalysis/Points/ArrowsDemo';
import { ConvexSetsDemo } from '@/components/FunctionalAnalysis/Shadows/ConvexSetsDemo';
import { ButterflyDemo } from '@/components/FunctionalAnalysis/Spectrum/ButterflyDemo';
import { TwoEndsDemo } from '@/components/FunctionalAnalysis/Strange/TwoEndsDemo';
import { testDemos } from '../quantum-mechanics/demoHarness';

testDemos('Functional Analysis demos, part c', {
  AlwaysRoomDemo,
  AnySlopeDemo,
  StillUnknownDemo,
  WalkDemo,
  LandscapeDemo,
  ArrowsDemo,
  ConvexSetsDemo,
  ButterflyDemo,
  TwoEndsDemo,
});
