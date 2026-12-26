import { CutDemo } from '@/components/NumberSystems/Line/CutDemo';
import { TwoNamesDemo } from '@/components/NumberSystems/Line/TwoNamesDemo';
import { ZoomDemo } from '@/components/NumberSystems/Line/ZoomDemo';
import { testDemos } from '../quantum-mechanics/demoHarness';

testDemos('the holes in the line', { ZoomDemo, CutDemo, TwoNamesDemo });
