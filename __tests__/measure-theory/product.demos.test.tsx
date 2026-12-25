import { FindASubsequence } from '@/components/MeasureTheory/Modes/FindASubsequence';
import { SequenceLab } from '@/components/MeasureTheory/Modes/SequenceLab';
import { WhatImpliesWhat } from '@/components/MeasureTheory/Modes/WhatImpliesWhat';
import { BallsBySlices } from '@/components/MeasureTheory/Products/BallsBySlices';
import { SliceTheLand } from '@/components/MeasureTheory/Products/SliceTheLand';
import { TheLedger } from '@/components/MeasureTheory/Products/TheLedger';
import { testDemos } from '../quantum-mechanics/demoHarness';

testDemos('Measure Theory demos: convergence and products', { SequenceLab, WhatImpliesWhat, FindASubsequence, SliceTheLand, TheLedger, BallsBySlices });
