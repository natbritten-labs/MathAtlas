import { MakeNumberDemo } from '@/components/NumberSystems/Surreal/MakeNumberDemo';
import { SurrealCalculatorDemo } from '@/components/NumberSystems/Surreal/SurrealCalculatorDemo';
import { SurrealTreeDemo } from '@/components/NumberSystems/Surreal/SurrealTreeDemo';
import { testDemos } from '../quantum-mechanics/demoHarness';

testDemos('surreal numbers', { SurrealTreeDemo, MakeNumberDemo, SurrealCalculatorDemo });
