import { testDemos } from '../quantum-mechanics/demoHarness';
import { LeopardSpotsDemo } from '@/components/PartialDifferentialEquations/Patterns/LeopardSpotsDemo';
import { CoatDemo } from '@/components/PartialDifferentialEquations/Patterns/CoatDemo';
import { GrowingSkinDemo } from '@/components/PartialDifferentialEquations/Patterns/GrowingSkinDemo';
import { RuleMapDemo } from '@/components/PartialDifferentialEquations/Patterns/RuleMapDemo';
import { LightFireDemo } from '@/components/PartialDifferentialEquations/Fires/LightFireDemo';
import { SpiralsDemo } from '@/components/PartialDifferentialEquations/Fires/SpiralsDemo';
import { NerveDemo } from '@/components/PartialDifferentialEquations/Fires/NerveDemo';

testDemos('Patterns and fronts', { LeopardSpotsDemo, CoatDemo, GrowingSkinDemo, RuleMapDemo, LightFireDemo, SpiralsDemo, NerveDemo });
