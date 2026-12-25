import { BandOfHeights } from '@/components/MeasureTheory/Functions/BandOfHeights';
import { BuyUniformity } from '@/components/MeasureTheory/Functions/BuyUniformity';
import { StepsFromBelow } from '@/components/MeasureTheory/Functions/StepsFromBelow';
import { GapRace } from '@/components/MeasureTheory/Integral/GapRace';
import { LebesgueVsRiemannDemo } from '@/components/MeasureTheory/Integral/LebesgueVsRiemannDemo';
import { PourIntoOrder } from '@/components/MeasureTheory/Integral/PourIntoOrder';
import { ConvergenceTheoremsDemo } from '@/components/MeasureTheory/Limits/ConvergenceTheoremsDemo';
import { FatouCells } from '@/components/MeasureTheory/Limits/FatouCells';
import { WhereAreaEscapes } from '@/components/MeasureTheory/Limits/WhereAreaEscapes';
import { testDemos } from '../quantum-mechanics/demoHarness';

testDemos('Measure Theory demos: integrals and limits', { BandOfHeights, StepsFromBelow, BuyUniformity, LebesgueVsRiemannDemo, GapRace, PourIntoOrder, ConvergenceTheoremsDemo, WhereAreaEscapes, FatouCells });
