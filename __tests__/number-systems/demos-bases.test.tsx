import { ScalesDemo } from '@/components/NumberSystems/Bases/ScalesDemo';
import { StrangeCounterDemo } from '@/components/NumberSystems/Bases/StrangeCounterDemo';
import { TwindragonDemo } from '@/components/NumberSystems/Bases/TwindragonDemo';
import { testDemos } from '../quantum-mechanics/demoHarness';

testDemos('digits in strange bases', { StrangeCounterDemo, TwindragonDemo, ScalesDemo });
