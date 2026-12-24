import { CollapseDemo } from '@/components/QuantumMechanics/Failed/CollapseDemo';
import { SpectraDemo } from '@/components/QuantumMechanics/Failed/SpectraDemo';
import { VibrationsDemo } from '@/components/QuantumMechanics/Failed/VibrationsDemo';
import { ShapeDemo } from '@/components/QuantumMechanics/WaveFunction/ShapeDemo';
import { TwoHumpsDemo } from '@/components/QuantumMechanics/WaveFunction/TwoHumpsDemo';
import { DiffractionDemo } from '@/components/QuantumMechanics/WaveFunction/DiffractionDemo';
import { LaunchDemo } from '@/components/QuantumMechanics/Equation/LaunchDemo';
import { BeatsDemo } from '@/components/QuantumMechanics/Equation/BeatsDemo';
import { PaintLabDemo } from '@/components/QuantumMechanics/Equation/PaintLabDemo';
import { TwoViewsDemo } from '@/components/QuantumMechanics/Uncertainty/TwoViewsDemo';
import { GapDemo } from '@/components/QuantumMechanics/Uncertainty/GapDemo';
import { SmallestAtomDemo } from '@/components/QuantumMechanics/Uncertainty/SmallestAtomDemo';
import { testDemos } from './demoHarness';

testDemos('Quantum Mechanics demos: waves', {
  CollapseDemo,
  SpectraDemo,
  VibrationsDemo,
  ShapeDemo,
  TwoHumpsDemo,
  DiffractionDemo,
  LaunchDemo,
  BeatsDemo,
  PaintLabDemo,
  TwoViewsDemo,
  GapDemo,
  SmallestAtomDemo,
});
