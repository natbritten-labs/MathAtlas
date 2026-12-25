import { LadderBarnDemo } from '@/components/Relativity/Paradoxes/LadderBarnDemo';
import { TachyonTelegraphDemo } from '@/components/Relativity/Paradoxes/TachyonTelegraphDemo';
import { LaserSpotDemo } from '@/components/Relativity/Paradoxes/LaserSpotDemo';
import { testDemos } from '../quantum-mechanics/demoHarness';

testDemos('Relativity demos: puzzles, sights and energy', {
  LadderBarnDemo,
  TachyonTelegraphDemo,
  LaserSpotDemo,
});
