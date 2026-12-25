import { EdgesAgainstSize } from '@/components/MeasureTheory/BanachTarski/EdgesAgainstSize';
import { HideAHole } from '@/components/MeasureTheory/BanachTarski/HideAHole';
import { OnePieceBecomesThree } from '@/components/MeasureTheory/BanachTarski/OnePieceBecomesThree';
import { WalkTheSphere } from '@/components/MeasureTheory/BanachTarski/WalkTheSphere';
import { ParitySwitch } from '@/components/MeasureTheory/NonMeasurable/ParitySwitch';
import { SlideOverItself } from '@/components/MeasureTheory/NonMeasurable/SlideOverItself';
import { VitaliSetDemo } from '@/components/MeasureTheory/NonMeasurable/VitaliSetDemo';
import { testDemos } from '../quantum-mechanics/demoHarness';

testDemos('Measure Theory demos: paradoxes', { VitaliSetDemo, SlideOverItself, ParitySwitch, WalkTheSphere, OnePieceBecomesThree, HideAHole, EdgesAgainstSize });
