import { BeltDemo } from '@/components/AlgebraicTopology/Twice/BeltDemo';
import { OrientEverythingDemo } from '@/components/AlgebraicTopology/Twice/OrientEverythingDemo';
import { ProjectiveLoopDemo } from '@/components/AlgebraicTopology/Twice/ProjectiveLoopDemo';
import { LiftTorusLoopDemo } from '@/components/AlgebraicTopology/Unwrap/LiftTorusLoopDemo';
import { OctagonWalkDemo } from '@/components/AlgebraicTopology/Unwrap/OctagonWalkDemo';
import { TreeDemo } from '@/components/AlgebraicTopology/Unwrap/TreeDemo';
import { NecklaceDemo } from '@/components/AlgebraicTopology/Uses/NecklaceDemo';
import { RobotArmsDemo } from '@/components/AlgebraicTopology/Uses/RobotArmsDemo';
import { TwoCartsDemo } from '@/components/AlgebraicTopology/Uses/TwoCartsDemo';
import { WeatherDemo } from '@/components/AlgebraicTopology/Uses/WeatherDemo';
import { GraphLoopsDemo } from '@/components/AlgebraicTopology/Words/GraphLoopsDemo';
import { PushToTheRimDemo } from '@/components/AlgebraicTopology/Words/PushToTheRimDemo';
import { WordSpaceDemo } from '@/components/AlgebraicTopology/Words/WordSpaceDemo';
import { testDemos } from '../quantum-mechanics/demoHarness';

testDemos('Algebraic Topology demos', { BeltDemo, OrientEverythingDemo, ProjectiveLoopDemo, LiftTorusLoopDemo, OctagonWalkDemo, TreeDemo, NecklaceDemo, RobotArmsDemo, TwoCartsDemo, WeatherDemo, GraphLoopsDemo, PushToTheRimDemo, WordSpaceDemo });
