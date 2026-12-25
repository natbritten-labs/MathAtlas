import { EventsOnALine } from '@/components/MeasureTheory/Chance/EventsOnALine';
import { InfinitelyOften } from '@/components/MeasureTheory/Chance/InfinitelyOften';
import { RandomSigns } from '@/components/MeasureTheory/Chance/RandomSigns';
import { ScrambleAPicture } from '@/components/MeasureTheory/Ergodic/ScrambleAPicture';
import { TimeAgainstSpace } from '@/components/MeasureTheory/Ergodic/TimeAgainstSpace';
import { WaitForTheReturn } from '@/components/MeasureTheory/Ergodic/WaitForTheReturn';
import { CheapestCover } from '@/components/MeasureTheory/Hausdorff/CheapestCover';
import { PriceJump } from '@/components/MeasureTheory/Hausdorff/PriceJump';
import { WeighWithABall } from '@/components/MeasureTheory/Hausdorff/WeighWithABall';
import { testDemos } from '../quantum-mechanics/demoHarness';

testDemos('Measure Theory demos: dimension, chance and motion', { PriceJump, CheapestCover, WeighWithABall, EventsOnALine, InfinitelyOften, RandomSigns, ScrambleAPicture, TimeAgainstSpace, WaitForTheReturn });
