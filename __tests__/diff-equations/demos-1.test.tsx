import { testDemos } from '../quantum-mechanics/demoHarness';
import { DrawASolutionDemo } from '@/components/DiffEquations/Change/DrawASolutionDemo';
import { SkydiverDemo } from '@/components/DiffEquations/Change/SkydiverDemo';
import { TypeAnyLawDemo } from '@/components/DiffEquations/Change/TypeAnyLawDemo';

testDemos('Differential equations, part 1', { TypeAnyLawDemo, SkydiverDemo, DrawASolutionDemo });
