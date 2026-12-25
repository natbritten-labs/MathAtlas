import { FogClearsDemo } from '@/components/Cosmology/Afterglow/FogClearsDemo';
import { FakeSkiesDemo } from '@/components/Cosmology/Changing/FakeSkiesDemo';
import { WeighClusterDemo } from '@/components/Cosmology/DarkMatter/WeighClusterDemo';
import { HowLargeDemo } from '@/components/Cosmology/Energy/HowLargeDemo';
import { RedshiftDemo } from '@/components/Cosmology/Expansion/RedshiftDemo';
import { AgeDemo } from '@/components/Cosmology/Horizons/AgeDemo';
import { HorizonDemo } from '@/components/Cosmology/Inflation/HorizonDemo';
import { ParallaxDemo } from '@/components/Cosmology/Ladder/ParallaxDemo';
import { FirstMinutesDemo } from '@/components/Cosmology/Nuclei/FirstMinutesDemo';
import { OneWaveDemo } from '@/components/Cosmology/Peaks/OneWaveDemo';
import { RulerSkyDemo } from '@/components/Cosmology/Ruler/RulerSkyDemo';
import { NeutrinosDemo } from '@/components/Cosmology/Unknowns/NeutrinosDemo';
import { GrowWebDemo } from '@/components/Cosmology/Web/GrowWebDemo';
import { testDemos } from '../quantum-mechanics/demoHarness';

testDemos('Cosmology demos, part c', {
  FogClearsDemo,
  FakeSkiesDemo,
  WeighClusterDemo,
  HowLargeDemo,
  RedshiftDemo,
  AgeDemo,
  HorizonDemo,
  ParallaxDemo,
  FirstMinutesDemo,
  OneWaveDemo,
  RulerSkyDemo,
  NeutrinosDemo,
  GrowWebDemo,
});
