import { StaircaseDemo } from '@/components/FunctionalAnalysis/Calculus/StaircaseDemo';
import { ShiftDemo } from '@/components/FunctionalAnalysis/Coordinates/ShiftDemo';
import { RepresenterDemo } from '@/components/FunctionalAnalysis/Duals/RepresenterDemo';
import { MissingMinimumDemo } from '@/components/FunctionalAnalysis/Gaps/MissingMinimumDemo';
import { PlaneNormDemo } from '@/components/FunctionalAnalysis/Machines/PlaneNormDemo';
import { SeparateShapesDemo } from '@/components/FunctionalAnalysis/Planes/SeparateShapesDemo';
import { TraceDemo } from '@/components/FunctionalAnalysis/Quantum/TraceDemo';
import { SolidBallDemo } from '@/components/FunctionalAnalysis/Size/SolidBallDemo';
import { RoundSlicesDemo } from '@/components/FunctionalAnalysis/Strange/RoundSlicesDemo';
import { testDemos } from '../quantum-mechanics/demoHarness';

testDemos('Functional Analysis demos, part b', {
  StaircaseDemo,
  ShiftDemo,
  RepresenterDemo,
  MissingMinimumDemo,
  PlaneNormDemo,
  SeparateShapesDemo,
  TraceDemo,
  SolidBallDemo,
  RoundSlicesDemo,
});
