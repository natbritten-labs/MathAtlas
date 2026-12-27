import { testDemos } from '../quantum-mechanics/demoHarness';
import { BroomDemo } from '@/components/DiffEquations/Balance/BroomDemo';
import { HoldTheDroneDemo } from '@/components/DiffEquations/Balance/HoldTheDroneDemo';
import { KapitzaDemo } from '@/components/DiffEquations/Balance/KapitzaDemo';
import { BlowUpDemo } from '@/components/DiffEquations/Forks/BlowUpDemo';
import { LeakingBucketDemo } from '@/components/DiffEquations/Forks/LeakingBucketDemo';
import { PicardDemo } from '@/components/DiffEquations/Forks/PicardDemo';

testDemos('Differential equations, part 2', { LeakingBucketDemo, PicardDemo, BlowUpDemo, BroomDemo, KapitzaDemo, HoldTheDroneDemo });
