import { testDemos } from '../quantum-mechanics/demoHarness';
import { MethodComparisonDemo } from '@/components/DiffEquations/Solvers/MethodComparisonDemo';
import { OrbitYearsDemo } from '@/components/DiffEquations/Solvers/OrbitYearsDemo';
import { StiffnessDemo } from '@/components/DiffEquations/Solvers/StiffnessDemo';
import { FenceDemo } from '@/components/DiffEquations/Living/FenceDemo';
import { IndividualsDemo } from '@/components/DiffEquations/Living/IndividualsDemo';
import { PredatorPreyDemo } from '@/components/DiffEquations/Living/PredatorPreyDemo';
import { VanDerPolDemo } from '@/components/DiffEquations/Living/VanDerPolDemo';
import { OrbitMechanicsDemo } from '@/components/DiffEquations/Uses/OrbitMechanicsDemo';
import { PursuitDemo } from '@/components/DiffEquations/Uses/PursuitDemo';
import { SIRModelDemo } from '@/components/DiffEquations/Uses/SIRModelDemo';

testDemos('Differential equations, part 4', { PredatorPreyDemo, IndividualsDemo, FenceDemo, VanDerPolDemo, SIRModelDemo, OrbitMechanicsDemo, PursuitDemo });
testDemos('Differential equations, solvers', { MethodComparisonDemo, OrbitYearsDemo, StiffnessDemo });
