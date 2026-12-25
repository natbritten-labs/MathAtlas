import { PriceList } from '@/components/MeasureTheory/Building/PriceList';
import { SplitTheMass } from '@/components/MeasureTheory/Building/SplitTheMass';
import { WeighIntervals } from '@/components/MeasureTheory/Building/WeighIntervals';
import { AddTheDust } from '@/components/MeasureTheory/Cantor/AddTheDust';
import { CantorSetDemo } from '@/components/MeasureTheory/Cantor/CantorSetDemo';
import { DevilsStaircaseDemo } from '@/components/MeasureTheory/Cantor/DevilsStaircaseDemo';
import { FatDust } from '@/components/MeasureTheory/Cantor/FatDust';
import { testDemos } from '../quantum-mechanics/demoHarness';

testDemos('Measure Theory demos: mass and dust', { PriceList, WeighIntervals, SplitTheMass, CantorSetDemo, DevilsStaircaseDemo, AddTheDust, FatDust });
