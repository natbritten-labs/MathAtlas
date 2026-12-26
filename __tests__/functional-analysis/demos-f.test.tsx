import { CoefficientsDemo } from '@/components/FunctionalAnalysis/Coordinates/CoefficientsDemo';
import { EdgeDemo } from '@/components/FunctionalAnalysis/Duals/EdgeDemo';
import { UnblurDemo } from '@/components/FunctionalAnalysis/Finite/UnblurDemo';
import { OneBoundDemo } from '@/components/FunctionalAnalysis/Great/OneBoundDemo';
import { EveryLimitDemo } from '@/components/FunctionalAnalysis/Planes/EveryLimitDemo';
import { BoundaryDemo } from '@/components/FunctionalAnalysis/Quantum/BoundaryDemo';
import { ParallelogramDemo } from '@/components/FunctionalAnalysis/Size/ParallelogramDemo';
import { MultiplierDemo } from '@/components/FunctionalAnalysis/Spectrum/MultiplierDemo';
import { ZigzagDemo } from '@/components/FunctionalAnalysis/Weak/ZigzagDemo';
import { testDemos } from '../quantum-mechanics/demoHarness';

testDemos('Functional Analysis demos, part f', {
  CoefficientsDemo,
  EdgeDemo,
  UnblurDemo,
  OneBoundDemo,
  EveryLimitDemo,
  BoundaryDemo,
  ParallelogramDemo,
  MultiplierDemo,
  ZigzagDemo,
});
