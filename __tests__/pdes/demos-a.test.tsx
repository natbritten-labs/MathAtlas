import { testDemos } from '../quantum-mechanics/demoHarness';
import { OneShapeFourLawsDemo } from '@/components/PartialDifferentialEquations/Laws/OneShapeFourLawsDemo';
import { NeighbourAverageDemo } from '@/components/PartialDifferentialEquations/Laws/NeighbourAverageDemo';
import { FindTheLawDemo } from '@/components/PartialDifferentialEquations/Laws/FindTheLawDemo';
import { PaintHeatDemo } from '@/components/PartialDifferentialEquations/Heat/PaintHeatDemo';
import { UnblurDemo } from '@/components/PartialDifferentialEquations/Heat/UnblurDemo';
import { CookEggDemo } from '@/components/PartialDifferentialEquations/Heat/CookEggDemo';
import { SpikesDemo } from '@/components/PartialDifferentialEquations/Smoothing/SpikesDemo';
import { HowFarDemo } from '@/components/PartialDifferentialEquations/Smoothing/HowFarDemo';
import { MaximumDemo } from '@/components/PartialDifferentialEquations/Smoothing/MaximumDemo';

testDemos('Neighbours, heat and smoothing', { OneShapeFourLawsDemo, NeighbourAverageDemo, FindTheLawDemo, PaintHeatDemo, UnblurDemo, CookEggDemo, SpikesDemo, HowFarDemo, MaximumDemo });
