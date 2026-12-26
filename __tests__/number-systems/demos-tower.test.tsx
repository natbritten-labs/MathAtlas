import { EquationMapDemo } from '@/components/NumberSystems/Tower/EquationMapDemo';
import { NumberTowerDemo } from '@/components/NumberSystems/Tower/NumberTowerDemo';
import { WithoutCountingDemo } from '@/components/NumberSystems/Tower/WithoutCountingDemo';
import { testDemos } from '../quantum-mechanics/demoHarness';

testDemos('what is a number', { NumberTowerDemo, EquationMapDemo, WithoutCountingDemo });
