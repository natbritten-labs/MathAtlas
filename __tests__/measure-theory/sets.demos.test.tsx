import { CoverTheFractions } from '@/components/MeasureTheory/Why/CoverTheFractions';
import { CutAndRebuild } from '@/components/MeasureTheory/Why/CutAndRebuild';
import { SameNumberOfPoints } from '@/components/MeasureTheory/Why/SameNumberOfPoints';
import { CompleteTheFamily } from '@/components/MeasureTheory/Sigma/CompleteTheFamily';
import { EndlessUnions } from '@/components/MeasureTheory/Sigma/EndlessUnions';
import { SigmaAlgebraDemo } from '@/components/MeasureTheory/Sigma/SigmaAlgebraDemo';
import { DensityLens } from '@/components/MeasureTheory/Lebesgue/DensityLens';
import { OuterMeasureDemo } from '@/components/MeasureTheory/Lebesgue/OuterMeasureDemo';
import { StretchTheSet } from '@/components/MeasureTheory/Lebesgue/StretchTheSet';
import { testDemos } from '../quantum-mechanics/demoHarness';

testDemos('Measure Theory demos: sets', { CutAndRebuild, SameNumberOfPoints, CoverTheFractions, SigmaAlgebraDemo, CompleteTheFamily, EndlessUnions, OuterMeasureDemo, StretchTheSet, DensityLens });
