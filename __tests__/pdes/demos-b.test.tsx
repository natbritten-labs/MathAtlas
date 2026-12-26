import { testDemos } from '../quantum-mechanics/demoHarness';
import { TwoHalvesDemo } from '@/components/PartialDifferentialEquations/Strings/TwoHalvesDemo';
import { WhoCanKnowDemo } from '@/components/PartialDifferentialEquations/Strings/WhoCanKnowDemo';
import { JointDemo } from '@/components/PartialDifferentialEquations/Strings/JointDemo';
import { AnyDrumDemo } from '@/components/PartialDifferentialEquations/Drum/AnyDrumDemo';
import { SameSoundDemo } from '@/components/PartialDifferentialEquations/Drum/SameSoundDemo';
import { HearAreaDemo } from '@/components/PartialDifferentialEquations/Drum/HearAreaDemo';

testDemos('Strings and drums', { TwoHalvesDemo, WhoCanKnowDemo, JointDemo, AnyDrumDemo, SameSoundDemo, HearAreaDemo });
