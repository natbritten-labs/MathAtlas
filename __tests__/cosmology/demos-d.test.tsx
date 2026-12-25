import { BuildUniverseDemo } from '@/components/Cosmology/Build/BuildUniverseDemo';
import { HideMistakeDemo } from '@/components/Cosmology/Changing/HideMistakeDemo';
import { WeighGalaxyDemo } from '@/components/Cosmology/DarkMatter/WeighGalaxyDemo';
import { BoundOrNotDemo } from '@/components/Cosmology/Expansion/BoundOrNotDemo';
import { EndingsDemo } from '@/components/Cosmology/Future/EndingsDemo';
import { FourDistancesDemo } from '@/components/Cosmology/Horizons/FourDistancesDemo';
import { RollDemo } from '@/components/Cosmology/Inflation/RollDemo';
import { DarkNightDemo } from '@/components/Cosmology/Looking/DarkNightDemo';
import { FreezeOutDemo } from '@/components/Cosmology/Nuclei/FreezeOutDemo';
import { PolarisedDemo } from '@/components/Cosmology/Peaks/PolarisedDemo';
import { CenturyDemo } from '@/components/Cosmology/Tension/CenturyDemo';
import { OneSkyDemo } from '@/components/Cosmology/Unknowns/OneSkyDemo';
import { testDemos } from '../quantum-mechanics/demoHarness';

testDemos('Cosmology demos, part d', {
  BuildUniverseDemo,
  HideMistakeDemo,
  WeighGalaxyDemo,
  BoundOrNotDemo,
  EndingsDemo,
  FourDistancesDemo,
  RollDemo,
  DarkNightDemo,
  FreezeOutDemo,
  PolarisedDemo,
  CenturyDemo,
  OneSkyDemo,
});
