import { ShellsDemo } from '@/components/QuantumMechanics/Periodic/ShellsDemo';
import { IonisationDemo } from '@/components/QuantumMechanics/Periodic/IonisationDemo';
import { ExceptionsDemo } from '@/components/QuantumMechanics/Periodic/ExceptionsDemo';
import { ShareDemo } from '@/components/QuantumMechanics/Molecules/ShareDemo';
import { CurveDemo } from '@/components/QuantumMechanics/Molecules/CurveDemo';
import { ShakeDemo } from '@/components/QuantumMechanics/Molecules/ShakeDemo';
import { AddWellsDemo } from '@/components/QuantumMechanics/Solids/AddWellsDemo';
import { BandsDemo } from '@/components/QuantumMechanics/Solids/BandsDemo';
import { FillBandsDemo } from '@/components/QuantumMechanics/Solids/FillBandsDemo';
import { NewtonDemo } from '@/components/QuantumMechanics/Classical/NewtonDemo';
import { CatDemo } from '@/components/QuantumMechanics/Classical/CatDemo';
import { RecordsDemo } from '@/components/QuantumMechanics/Classical/RecordsDemo';
import { DustDemo } from '@/components/QuantumMechanics/Classical/DustDemo';
import { testDemos } from './demoHarness';

testDemos('Quantum Mechanics demos: matter', {
  ShellsDemo,
  IonisationDemo,
  ExceptionsDemo,
  ShareDemo,
  CurveDemo,
  ShakeDemo,
  AddWellsDemo,
  BandsDemo,
  FillBandsDemo,
  NewtonDemo,
  CatDemo,
  RecordsDemo,
  DustDemo,
});
