import { testDemos } from '../quantum-mechanics/demoHarness';
import { FoldThePlaneDemo } from '@/components/DiffEquations/Linear/FoldThePlaneDemo';
import { OrderMattersDemo } from '@/components/DiffEquations/Linear/OrderMattersDemo';
import { PipesDemo } from '@/components/DiffEquations/Linear/PipesDemo';
import { BringItDownDemo } from '@/components/DiffEquations/Push/BringItDownDemo';
import { CrowdBridgeDemo } from '@/components/DiffEquations/Push/CrowdBridgeDemo';
import { ProtectTowerDemo } from '@/components/DiffEquations/Push/ProtectTowerDemo';

testDemos('Differential equations, part 3', { FoldThePlaneDemo, OrderMattersDemo, PipesDemo, BringItDownDemo, ProtectTowerDemo, CrowdBridgeDemo });
