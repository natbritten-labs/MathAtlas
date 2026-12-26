import { testDemos } from '../quantum-mechanics/demoHarness';
import { DrawTrafficDemo } from '@/components/PartialDifferentialEquations/Traffic/DrawTrafficDemo';
import { RedLightDemo } from '@/components/PartialDifferentialEquations/Traffic/RedLightDemo';
import { WhichIsRealDemo } from '@/components/PartialDifferentialEquations/Traffic/WhichIsRealDemo';
import { CollideDemo } from '@/components/PartialDifferentialEquations/Solitons/CollideDemo';
import { BreakBumpDemo } from '@/components/PartialDifferentialEquations/Solitons/BreakBumpDemo';
import { PendulumsDemo } from '@/components/PartialDifferentialEquations/Solitons/PendulumsDemo';

testDemos('Traffic and solitons', { DrawTrafficDemo, RedLightDemo, WhichIsRealDemo, CollideDemo, BreakBumpDemo, PendulumsDemo });
