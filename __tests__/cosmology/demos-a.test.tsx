import { AfterglowDemo } from '@/components/Cosmology/Afterglow/AfterglowDemo';
import { FateMapDemo } from '@/components/Cosmology/Build/FateMapDemo';
import { TwoNumbersDemo } from '@/components/Cosmology/Changing/TwoNumbersDemo';
import { FitSkyDemo } from '@/components/Cosmology/Energy/FitSkyDemo';
import { EveryCentreDemo } from '@/components/Cosmology/Expansion/EveryCentreDemo';
import { LastLightDemo } from '@/components/Cosmology/Future/LastLightDemo';
import { MessageDemo } from '@/components/Cosmology/Horizons/MessageDemo';
import { LadderDemo } from '@/components/Cosmology/Ladder/LadderDemo';
import { FlyOutDemo } from '@/components/Cosmology/Looking/FlyOutDemo';
import { ReadOffDemo } from '@/components/Cosmology/Nuclei/ReadOffDemo';
import { FindRulerDemo } from '@/components/Cosmology/Ruler/FindRulerDemo';
import { ShorterRulerDemo } from '@/components/Cosmology/Tension/ShorterRulerDemo';
import { TooEarlyDemo } from '@/components/Cosmology/Unknowns/TooEarlyDemo';
import { testDemos } from '../quantum-mechanics/demoHarness';

testDemos('Cosmology demos, part a', {
  AfterglowDemo,
  FateMapDemo,
  TwoNumbersDemo,
  FitSkyDemo,
  EveryCentreDemo,
  LastLightDemo,
  MessageDemo,
  LadderDemo,
  FlyOutDemo,
  ReadOffDemo,
  FindRulerDemo,
  ShorterRulerDemo,
  TooEarlyDemo,
});
