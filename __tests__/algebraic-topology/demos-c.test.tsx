import { SweepSphereDemo } from '@/components/AlgebraicTopology/Higher/SweepSphereDemo';
import { CrushDemo } from '@/components/AlgebraicTopology/Holes/CrushDemo';
import { HoleFinderDemo } from '@/components/AlgebraicTopology/Holes/HoleFinderDemo';
import { NearSightedCountersDemo } from '@/components/AlgebraicTopology/Holes/NearSightedCountersDemo';
import { SeeTheFillingDemo } from '@/components/AlgebraicTopology/Homology/SeeTheFillingDemo';
import { SlicesDemo } from '@/components/AlgebraicTopology/Homology/SlicesDemo';
import { SpaceCalculatorDemo } from '@/components/AlgebraicTopology/Homology/SpaceCalculatorDemo';
import { CupOnTrianglesDemo } from '@/components/AlgebraicTopology/Products/CupOnTrianglesDemo';
import { DualCellsDemo } from '@/components/AlgebraicTopology/Products/DualCellsDemo';
import { SameHolesDemo } from '@/components/AlgebraicTopology/Products/SameHolesDemo';
import { CombThreeSphereDemo } from '@/components/AlgebraicTopology/Spheres/CombThreeSphereDemo';
import { RibbonLoopsDemo } from '@/components/AlgebraicTopology/Spheres/RibbonLoopsDemo';
import { StableStemsDemo } from '@/components/AlgebraicTopology/Spheres/StableStemsDemo';
import { testDemos } from '../quantum-mechanics/demoHarness';

testDemos('Algebraic Topology demos', { SweepSphereDemo, CrushDemo, HoleFinderDemo, NearSightedCountersDemo, SeeTheFillingDemo, SlicesDemo, SpaceCalculatorDemo, CupOnTrianglesDemo, DualCellsDemo, SameHolesDemo, CombThreeSphereDemo, RibbonLoopsDemo, StableStemsDemo });
