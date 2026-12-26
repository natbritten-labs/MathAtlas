import { DigitHuntDemo } from '@/components/NumberSystems/Leftward/DigitHuntDemo';
import { LeftwardDemo } from '@/components/NumberSystems/Leftward/LeftwardDemo';
import { DualDemo } from '@/components/NumberSystems/Small/DualDemo';
import { InfiniteNDemo } from '@/components/NumberSystems/Small/InfiniteNDemo';
import { ThreePlanesDemo } from '@/components/NumberSystems/Small/ThreePlanesDemo';
import { testDemos } from '../quantum-mechanics/demoHarness';

testDemos('leftward numbers', { LeftwardDemo, DigitHuntDemo });
testDemos('infinitely small', { DualDemo, ThreePlanesDemo, InfiniteNDemo });
