import { FirasDemo } from '@/components/Cosmology/Afterglow/FirasDemo';
import { WhoRulesDemo } from '@/components/Cosmology/Build/WhoRulesDemo';
import { CollidingClustersDemo } from '@/components/Cosmology/DarkMatter/CollidingClustersDemo';
import { HillDemo } from '@/components/Cosmology/Energy/HillDemo';
import { HubbleLineDemo } from '@/components/Cosmology/Expansion/HubbleLineDemo';
import { LonelySkyDemo } from '@/components/Cosmology/Future/LonelySkyDemo';
import { FreezeDemo } from '@/components/Cosmology/Inflation/FreezeDemo';
import { LeavittDemo } from '@/components/Cosmology/Ladder/LeavittDemo';
import { StarlightDemo } from '@/components/Cosmology/Looking/StarlightDemo';
import { FitPeaksDemo } from '@/components/Cosmology/Peaks/FitPeaksDemo';
import { RippleDemo } from '@/components/Cosmology/Ruler/RippleDemo';
import { SirensDemo } from '@/components/Cosmology/Tension/SirensDemo';
import { ColdOrWarmDemo } from '@/components/Cosmology/Web/ColdOrWarmDemo';
import { testDemos } from '../quantum-mechanics/demoHarness';

testDemos('Cosmology demos, part b', {
  FirasDemo,
  WhoRulesDemo,
  CollidingClustersDemo,
  HillDemo,
  HubbleLineDemo,
  LonelySkyDemo,
  FreezeDemo,
  LeavittDemo,
  StarlightDemo,
  FitPeaksDemo,
  RippleDemo,
  SirensDemo,
  ColdOrWarmDemo,
});
