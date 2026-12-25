import { BestGuess } from '@/components/MeasureTheory/Densities/BestGuess';
import { HistogramOfDust } from '@/components/MeasureTheory/Densities/HistogramOfDust';
import { LensOnAMixture } from '@/components/MeasureTheory/Densities/LensOnAMixture';
import { BallsInSpace } from '@/components/MeasureTheory/Lp/BallsInSpace';
import { DropAShadow } from '@/components/MeasureTheory/Lp/DropAShadow';
import { InequalitiesDemo } from '@/components/MeasureTheory/Lp/InequalitiesDemo';
import { LpNormDemo } from '@/components/MeasureTheory/Lp/LpNormDemo';
import { testDemos } from '../quantum-mechanics/demoHarness';

testDemos('Measure Theory demos: densities and spaces', { LensOnAMixture, HistogramOfDust, BestGuess, LpNormDemo, InequalitiesDemo, BallsInSpace, DropAShadow });
