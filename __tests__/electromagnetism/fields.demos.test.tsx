import { CoulombBalanceDemo } from '@/components/Electromagnetism/Fields/CoulombBalanceDemo';
import { DipoleFieldDemo } from '@/components/Electromagnetism/Fields/DipoleFieldDemo';
import { ElectricFieldVectorDemo } from '@/components/Electromagnetism/Fields/ElectricFieldVectorDemo';
import { PointChargeFieldDemo } from '@/components/Electromagnetism/Fields/PointChargeFieldDemo';
import { ConductorShieldingDemo } from '@/components/Electromagnetism/Gauss/ConductorShieldingDemo';
import { FluxCalculatorDemo } from '@/components/Electromagnetism/Gauss/FluxCalculatorDemo';
import { SymmetricFieldDemo } from '@/components/Electromagnetism/Gauss/SymmetricFieldDemo';
import { EquipotentialMapDemo } from '@/components/Electromagnetism/Potential/EquipotentialMapDemo';
import { GradientRelationDemo } from '@/components/Electromagnetism/Potential/GradientRelationDemo';
import { ParallelPlateDemo } from '@/components/Electromagnetism/Potential/ParallelPlateDemo';
import { FieldPainterDemo } from '@/components/Electromagnetism/Conductors/FieldPainterDemo';
import { ImageChargeDemo } from '@/components/Electromagnetism/Conductors/ImageChargeDemo';
import { LightningDemo } from '@/components/Electromagnetism/Conductors/LightningDemo';
import { testDemos } from '../quantum-mechanics/demoHarness';

testDemos('Electromagnetism demos: fields', {
  CoulombBalanceDemo,
  DipoleFieldDemo,
  ElectricFieldVectorDemo,
  PointChargeFieldDemo,
  ConductorShieldingDemo,
  FluxCalculatorDemo,
  SymmetricFieldDemo,
  EquipotentialMapDemo,
  GradientRelationDemo,
  ParallelPlateDemo,
  FieldPainterDemo,
  ImageChargeDemo,
  LightningDemo,
});
