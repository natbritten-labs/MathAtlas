import { EMSpectrumDemo } from '@/components/Electromagnetism/Waves/EMSpectrumDemo';
import { PolarizationDemo } from '@/components/Electromagnetism/Waves/PolarizationDemo';
import { WavePropagationDemo } from '@/components/Electromagnetism/Waves/WavePropagationDemo';
import { PhasedArrayDemo } from '@/components/Electromagnetism/Radiation/PhasedArrayDemo';
import { ShakenChargeDemo } from '@/components/Electromagnetism/Radiation/ShakenChargeDemo';
import { SuddenStopDemo } from '@/components/Electromagnetism/Radiation/SuddenStopDemo';
import { LCCircuitDemo } from '@/components/Electromagnetism/Energy/LCCircuitDemo';
import { PoyntingVectorDemo } from '@/components/Electromagnetism/Energy/PoyntingVectorDemo';
import { StandingWavesDemo } from '@/components/Electromagnetism/Energy/StandingWavesDemo';
import { FieldMixerDemo } from '@/components/Electromagnetism/Frames/FieldMixerDemo';
import { MagnetAndCoilDemo } from '@/components/Electromagnetism/Frames/MagnetAndCoilDemo';
import { RideTheWireDemo } from '@/components/Electromagnetism/Frames/RideTheWireDemo';
import { testDemos } from '../quantum-mechanics/demoHarness';

testDemos('Electromagnetism demos: waves', {
  EMSpectrumDemo,
  PolarizationDemo,
  WavePropagationDemo,
  PhasedArrayDemo,
  ShakenChargeDemo,
  SuddenStopDemo,
  LCCircuitDemo,
  PoyntingVectorDemo,
  StandingWavesDemo,
  FieldMixerDemo,
  MagnetAndCoilDemo,
  RideTheWireDemo,
});
