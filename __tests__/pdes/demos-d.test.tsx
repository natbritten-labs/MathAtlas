import { testDemos } from '../quantum-mechanics/demoHarness';
import { TypeDiscDemo } from '@/components/PartialDifferentialEquations/Families/TypeDiscDemo';
import { WhatItNeedsDemo } from '@/components/PartialDifferentialEquations/Families/WhatItNeedsDemo';
import { SoundBarrierDemo } from '@/components/PartialDifferentialEquations/Families/SoundBarrierDemo';
import { HeatedBoxDemo } from '@/components/PartialDifferentialEquations/Separate/HeatedBoxDemo';
import { StillLinesDemo } from '@/components/PartialDifferentialEquations/Separate/StillLinesDemo';
import { RingABallDemo } from '@/components/PartialDifferentialEquations/Separate/RingABallDemo';

testDemos('Families and separate variables', { TypeDiscDemo, WhatItNeedsDemo, SoundBarrierDemo, HeatedBoxDemo, StillLinesDemo, RingABallDemo });
