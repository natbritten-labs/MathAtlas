import { SilverDemo } from '@/components/QuantumMechanics/Spin/SilverDemo';
import { ChainDemo } from '@/components/QuantumMechanics/Spin/ChainDemo';
import { NeutronDemo } from '@/components/QuantumMechanics/Spin/NeutronDemo';
import { SphereDemo } from '@/components/QuantumMechanics/Angular/SphereDemo';
import { TiltDemo } from '@/components/QuantumMechanics/Angular/TiltDemo';
import { TumblingDemo } from '@/components/QuantumMechanics/Angular/TumblingDemo';
import { OrbitalDemo } from '@/components/QuantumMechanics/Hydrogen/OrbitalDemo';
import { LevelsDemo } from '@/components/QuantumMechanics/Hydrogen/LevelsDemo';
import { SloshDemo } from '@/components/QuantumMechanics/Hydrogen/SloshDemo';
import { LinesDemo } from '@/components/QuantumMechanics/Hydrogen/LinesDemo';
import { PairDemo } from '@/components/QuantumMechanics/Identical/PairDemo';
import { MirrorDemo } from '@/components/QuantumMechanics/Identical/MirrorDemo';
import { FillDemo } from '@/components/QuantumMechanics/Identical/FillDemo';
import { testDemos } from './demoHarness';

testDemos('Quantum Mechanics demos: atoms', {
  SilverDemo,
  ChainDemo,
  NeutronDemo,
  SphereDemo,
  TiltDemo,
  TumblingDemo,
  OrbitalDemo,
  LevelsDemo,
  SloshDemo,
  LinesDemo,
  PairDemo,
  MirrorDemo,
  FillDemo,
});
