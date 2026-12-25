import { AnyShapeDemo } from '@/components/Electromagnetism/Circuits/AnyShapeDemo';
import { CircuitBenchDemo } from '@/components/Electromagnetism/Circuits/CircuitBenchDemo';
import { PinballElectronsDemo } from '@/components/Electromagnetism/Circuits/PinballElectronsDemo';
import { CurrentLoopFieldDemo } from '@/components/Electromagnetism/Magnetism/CurrentLoopFieldDemo';
import { LorentzForceDemo } from '@/components/Electromagnetism/Magnetism/LorentzForceDemo';
import { WireMagneticFieldDemo } from '@/components/Electromagnetism/Magnetism/WireMagneticFieldDemo';
import { CosmicRayDemo } from '@/components/Electromagnetism/Particles/CosmicRayDemo';
import { CyclotronDemo } from '@/components/Electromagnetism/Particles/CyclotronDemo';
import { TrappedParticleDemo } from '@/components/Electromagnetism/Particles/TrappedParticleDemo';
import { CompassTableDemo } from '@/components/Electromagnetism/Magnets/CompassTableDemo';
import { HalbachDemo } from '@/components/Electromagnetism/Magnets/HalbachDemo';
import { HysteresisDemo } from '@/components/Electromagnetism/Magnets/HysteresisDemo';
import { testDemos } from '../quantum-mechanics/demoHarness';

testDemos('Electromagnetism demos: currents', {
  AnyShapeDemo,
  CircuitBenchDemo,
  PinballElectronsDemo,
  CurrentLoopFieldDemo,
  LorentzForceDemo,
  WireMagneticFieldDemo,
  CosmicRayDemo,
  CyclotronDemo,
  TrappedParticleDemo,
  CompassTableDemo,
  HalbachDemo,
  HysteresisDemo,
});
