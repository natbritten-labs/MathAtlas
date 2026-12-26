import { RuleDemo } from '@/components/FunctionalAnalysis/Calculus/RuleDemo';
import { DecayDemo } from '@/components/FunctionalAnalysis/Coordinates/DecayDemo';
import { KernelMachineDemo } from '@/components/FunctionalAnalysis/Duals/KernelMachineDemo';
import { CauchyDemo } from '@/components/FunctionalAnalysis/Gaps/CauchyDemo';
import { MachineBenchDemo } from '@/components/FunctionalAnalysis/Machines/MachineBenchDemo';
import { ExtendDemo } from '@/components/FunctionalAnalysis/Planes/ExtendDemo';
import { PacketDemo } from '@/components/FunctionalAnalysis/Quantum/PacketDemo';
import { ShapeBallDemo } from '@/components/FunctionalAnalysis/Size/ShapeBallDemo';
import { RoomsDemo } from '@/components/FunctionalAnalysis/Strange/RoomsDemo';
import { testDemos } from '../quantum-mechanics/demoHarness';

testDemos('Functional Analysis demos, part a', {
  RuleDemo,
  DecayDemo,
  KernelMachineDemo,
  CauchyDemo,
  MachineBenchDemo,
  ExtendDemo,
  PacketDemo,
  ShapeBallDemo,
  RoomsDemo,
});
