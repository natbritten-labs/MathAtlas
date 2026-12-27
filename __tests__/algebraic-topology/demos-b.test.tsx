import { DoodleDemo } from '@/components/AlgebraicTopology/Cutting/DoodleDemo';
import { SawDemo } from '@/components/AlgebraicTopology/Cutting/SawDemo';
import { CombDemo } from '@/components/AlgebraicTopology/Degree/CombDemo';
import { GaussMapDemo } from '@/components/AlgebraicTopology/Degree/GaussMapDemo';
import { WrapSphereDemo } from '@/components/AlgebraicTopology/Degree/WrapSphereDemo';
import { CountingPointsDemo } from '@/components/AlgebraicTopology/Fixed/CountingPointsDemo';
import { TorusMapDemo } from '@/components/AlgebraicTopology/Fixed/TorusMapDemo';
import { TraceTwoWaysDemo } from '@/components/AlgebraicTopology/Fixed/TraceTwoWaysDemo';
import { FloodDemo } from '@/components/AlgebraicTopology/Flood/FloodDemo';
import { GradientLinesDemo } from '@/components/AlgebraicTopology/Flood/GradientLinesDemo';
import { ReebDemo } from '@/components/AlgebraicTopology/Flood/ReebDemo';
import { HopfHandDemo } from '@/components/AlgebraicTopology/Higher/HopfHandDemo';
import { SwapBlocksDemo } from '@/components/AlgebraicTopology/Higher/SwapBlocksDemo';
import { testDemos } from '../quantum-mechanics/demoHarness';

testDemos('Algebraic Topology demos', { DoodleDemo, SawDemo, CombDemo, GaussMapDemo, WrapSphereDemo, CountingPointsDemo, TorusMapDemo, TraceTwoWaysDemo, FloodDemo, GradientLinesDemo, ReebDemo, HopfHandDemo, SwapBlocksDemo });
