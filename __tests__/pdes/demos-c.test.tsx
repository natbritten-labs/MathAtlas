import { testDemos } from '../quantum-mechanics/demoHarness';
import { WaveTankDemo } from '@/components/PartialDifferentialEquations/Ripples/WaveTankDemo';
import { ClapDemo } from '@/components/PartialDifferentialEquations/Ripples/ClapDemo';
import { TimeMirrorDemo } from '@/components/PartialDifferentialEquations/Ripples/TimeMirrorDemo';
import { SoapFilmDemo } from '@/components/PartialDifferentialEquations/Laplace/SoapFilmDemo';
import { ObstacleDemo } from '@/components/PartialDifferentialEquations/Laplace/ObstacleDemo';
import { PasteDemo } from '@/components/PartialDifferentialEquations/Laplace/PasteDemo';
import { WalkersDemo } from '@/components/PartialDifferentialEquations/Walkers/WalkersDemo';
import { MazeDemo } from '@/components/PartialDifferentialEquations/Walkers/MazeDemo';
import { ManyDimensionsDemo } from '@/components/PartialDifferentialEquations/Walkers/ManyDimensionsDemo';
import { MirrorImagesDemo } from '@/components/PartialDifferentialEquations/Sources/MirrorImagesDemo';
import { SwapDemo } from '@/components/PartialDifferentialEquations/Sources/SwapDemo';
import { FindTheLeakDemo } from '@/components/PartialDifferentialEquations/Sources/FindTheLeakDemo';

testDemos('Ripples, equilibrium, walkers and sources', { WaveTankDemo, ClapDemo, TimeMirrorDemo, SoapFilmDemo, ObstacleDemo, PasteDemo, WalkersDemo, MazeDemo, ManyDimensionsDemo, MirrorImagesDemo, SwapDemo, FindTheLeakDemo });
