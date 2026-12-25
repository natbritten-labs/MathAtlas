import { LadderBarnDemo } from '@/components/Relativity/Paradoxes/LadderBarnDemo';
import { TachyonTelegraphDemo } from '@/components/Relativity/Paradoxes/TachyonTelegraphDemo';
import { LaserSpotDemo } from '@/components/Relativity/Paradoxes/LaserSpotDemo';
import { FlyThroughDemo } from '@/components/Relativity/Seeing/FlyThroughDemo';
import { TerrellRotationDemo } from '@/components/Relativity/Seeing/TerrellRotationDemo';
import { StarshipSkyDemo } from '@/components/Relativity/Seeing/StarshipSkyDemo';
import { CollisionLabDemo } from '@/components/Relativity/Energy/CollisionLabDemo';
import { InvariantMassDemo } from '@/components/Relativity/Energy/InvariantMassDemo';
import { ThresholdDemo } from '@/components/Relativity/Energy/ThresholdDemo';
import { testDemos } from '../quantum-mechanics/demoHarness';

testDemos('Relativity demos: puzzles, sights and energy', {
  LadderBarnDemo,
  TachyonTelegraphDemo,
  LaserSpotDemo,
  FlyThroughDemo,
  TerrellRotationDemo,
  StarshipSkyDemo,
  CollisionLabDemo,
  InvariantMassDemo,
  ThresholdDemo,
});
