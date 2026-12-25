import { AmperesLawDemo } from '@/components/Electromagnetism/Induction/AmperesLawDemo';
import { FaradayInductionDemo } from '@/components/Electromagnetism/Induction/FaradayInductionDemo';
import { LenzsLawDemo } from '@/components/Electromagnetism/Induction/LenzsLawDemo';
import { GeneratorDemo } from '@/components/Electromagnetism/Motors/GeneratorDemo';
import { MotorDemo } from '@/components/Electromagnetism/Motors/MotorDemo';
import { TurningFieldDemo } from '@/components/Electromagnetism/Motors/TurningFieldDemo';
import { EddyBrakeDemo } from '@/components/Electromagnetism/Work/EddyBrakeDemo';
import { InductionHobDemo } from '@/components/Electromagnetism/Work/InductionHobDemo';
import { PowerLineDemo } from '@/components/Electromagnetism/Work/PowerLineDemo';
import { DisplacementCurrentDemo } from '@/components/Electromagnetism/Maxwell/DisplacementCurrentDemo';
import { FourEquationsDemo } from '@/components/Electromagnetism/Maxwell/FourEquationsDemo';
import { MaxwellSymmetryDemo } from '@/components/Electromagnetism/Maxwell/MaxwellSymmetryDemo';
import { testDemos } from '../quantum-mechanics/demoHarness';

testDemos('Electromagnetism demos: machines', {
  AmperesLawDemo,
  FaradayInductionDemo,
  LenzsLawDemo,
  GeneratorDemo,
  MotorDemo,
  TurningFieldDemo,
  EddyBrakeDemo,
  InductionHobDemo,
  PowerLineDemo,
  DisplacementCurrentDemo,
  FourEquationsDemo,
  MaxwellSymmetryDemo,
});
