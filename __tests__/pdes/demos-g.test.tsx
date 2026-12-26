import { testDemos } from '../quantum-mechanics/demoHarness';
import { TooLargeAStepDemo } from '@/components/PartialDifferentialEquations/Computer/TooLargeAStepDemo';
import { MeshEditorDemo } from '@/components/PartialDifferentialEquations/Computer/MeshEditorDemo';
import { WriteEquationDemo } from '@/components/PartialDifferentialEquations/Computer/WriteEquationDemo';
import { CornerDemo } from '@/components/PartialDifferentialEquations/Rough/CornerDemo';
import { LeastEnergyDemo } from '@/components/PartialDifferentialEquations/Rough/LeastEnergyDemo';
import { MixtureDemo } from '@/components/PartialDifferentialEquations/Rough/MixtureDemo';
import { BlowUpDemo } from '@/components/PartialDifferentialEquations/Exist/BlowUpDemo';
import { NoSolutionDemo } from '@/components/PartialDifferentialEquations/Exist/NoSolutionDemo';
import { FamilyAlbumDemo } from '@/components/PartialDifferentialEquations/Exist/FamilyAlbumDemo';

testDemos('Computers, corners and existence', { TooLargeAStepDemo, MeshEditorDemo, WriteEquationDemo, CornerDemo, LeastEnergyDemo, MixtureDemo, BlowUpDemo, NoSolutionDemo, FamilyAlbumDemo });
