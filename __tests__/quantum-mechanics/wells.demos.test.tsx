import { DrawWellDemo } from '@/components/QuantumMechanics/Wells/DrawWellDemo';
import { ShootingDemo } from '@/components/QuantumMechanics/Wells/ShootingDemo';
import { DotsDemo } from '@/components/QuantumMechanics/Wells/DotsDemo';
import { BarrierDemo } from '@/components/QuantumMechanics/Tunnelling/BarrierDemo';
import { AlphaDemo } from '@/components/QuantumMechanics/Tunnelling/AlphaDemo';
import { MicroscopeDemo } from '@/components/QuantumMechanics/Tunnelling/MicroscopeDemo';
import { LadderDemo } from '@/components/QuantumMechanics/Oscillator/LadderDemo';
import { SwingDemo } from '@/components/QuantumMechanics/Oscillator/SwingDemo';
import { BondDemo } from '@/components/QuantumMechanics/Oscillator/BondDemo';
import { LooksDemo } from '@/components/QuantumMechanics/Measurement/LooksDemo';
import { BornDemo } from '@/components/QuantumMechanics/Measurement/BornDemo';
import { ZenoDemo } from '@/components/QuantumMechanics/Measurement/ZenoDemo';
import { testDemos } from './demoHarness';

testDemos('Quantum Mechanics demos: wells', {
  DrawWellDemo,
  ShootingDemo,
  DotsDemo,
  BarrierDemo,
  AlphaDemo,
  MicroscopeDemo,
  LadderDemo,
  SwingDemo,
  BondDemo,
  LooksDemo,
  BornDemo,
  ZenoDemo,
});
