import { ArnoldsGame } from '@/components/GaloisTheory/Arnold/ArnoldsGame';
import { NestTheLoops } from '@/components/GaloisTheory/Arnold/NestTheLoops';
import { TwoPrimes } from '@/components/GaloisTheory/Arnold/TwoPrimes';
import { EquationGroup } from '@/components/GaloisTheory/Loops/EquationGroup';
import { LoopRecorder } from '@/components/GaloisTheory/Loops/LoopRecorder';
import { RootBraid } from '@/components/GaloisTheory/Loops/RootBraid';
import { testDemos } from '../quantum-mechanics/demoHarness';

testDemos('loops of roots', { LoopRecorder, RootBraid, EquationGroup, ArnoldsGame, NestTheLoops, TwoPrimes });
