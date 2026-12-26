import { CatalogueDemo } from '@/components/FunctionalAnalysis/Compact/CatalogueDemo';
import { NeedleDemo } from '@/components/FunctionalAnalysis/Distributions/NeedleDemo';
import { PaintOperatorDemo } from '@/components/FunctionalAnalysis/Finite/PaintOperatorDemo';
import { DodgeDemo } from '@/components/FunctionalAnalysis/Great/DodgeDemo';
import { TransientDemo } from '@/components/FunctionalAnalysis/Mislead/TransientDemo';
import { NearAndFarDemo } from '@/components/FunctionalAnalysis/Points/NearAndFarDemo';
import { RopeDemo } from '@/components/FunctionalAnalysis/Shadows/RopeDemo';
import { GrowingBoxDemo } from '@/components/FunctionalAnalysis/Spectrum/GrowingBoxDemo';
import { LayersDemo } from '@/components/FunctionalAnalysis/Weak/LayersDemo';
import { testDemos } from '../quantum-mechanics/demoHarness';

testDemos('Functional Analysis demos, part d', {
  CatalogueDemo,
  NeedleDemo,
  PaintOperatorDemo,
  DodgeDemo,
  TransientDemo,
  NearAndFarDemo,
  RopeDemo,
  GrowingBoxDemo,
  LayersDemo,
});
