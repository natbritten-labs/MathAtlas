import { PlanarityTester } from '@/components/GraphTheory/Planar/PlanarityTester';
import { KuratowskiTheorem } from '@/components/GraphTheory/Planar/KuratowskiTheorem';
import { EulerFormulaDemo } from '@/components/GraphTheory/Planar/EulerFormulaDemo';
import { TouchingCoins } from '@/components/GraphTheory/Planar/TouchingCoins';
import { FewestCrossings } from '@/components/GraphTheory/Planar/FewestCrossings';
import { DrawOnTorus } from '@/components/GraphTheory/Surfaces/DrawOnTorus';
import { BandsAndHandles } from '@/components/GraphTheory/Surfaces/BandsAndHandles';
import { SevenCountries } from '@/components/GraphTheory/Surfaces/SevenCountries';
import { testDemos } from '../quantum-mechanics/demoHarness';

testDemos('Graph Theory demos: drawings and colours', { PlanarityTester, KuratowskiTheorem, EulerFormulaDemo, TouchingCoins, FewestCrossings, DrawOnTorus, BandsAndHandles, SevenCountries });
