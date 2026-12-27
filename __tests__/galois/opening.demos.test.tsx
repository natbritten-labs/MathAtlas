import { PairTheRoots } from '@/components/GaloisTheory/Lagrange/PairTheRoots';
import { ThreeRealRoots } from '@/components/GaloisTheory/Lagrange/ThreeRealRoots';
import { TurnTheRoots } from '@/components/GaloisTheory/Lagrange/TurnTheRoots';
import { CubePieces } from '@/components/GaloisTheory/Quest/CubePieces';
import { FormulaRace } from '@/components/GaloisTheory/Quest/FormulaRace';
import { ParisYears } from '@/components/GaloisTheory/Quest/ParisYears';
import { TheLastLetter } from '@/components/GaloisTheory/Quest/TheLastLetter';
import { ManyValues } from '@/components/GaloisTheory/Symmetry/ManyValues';
import { SymmetricReducer } from '@/components/GaloisTheory/Symmetry/SymmetricReducer';
import { WhereRootsMeet } from '@/components/GaloisTheory/Symmetry/WhereRootsMeet';
import { testDemos } from '../quantum-mechanics/demoHarness';

testDemos('formulas and symmetry', { FormulaRace, CubePieces, Paris: () => ParisYears({ switcher: null }), TheLastLetter, ManyValues, SymmetricReducer, WhereRootsMeet, TurnTheRoots, ThreeRealRoots, PairTheRoots });
