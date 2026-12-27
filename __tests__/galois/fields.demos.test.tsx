import { AdjoinARoot } from '@/components/GaloisTheory/Fields/AdjoinARoot';
import { FieldCalculator } from '@/components/GaloisTheory/Fields/FieldCalculator';
import { OneNumberForAll } from '@/components/GaloisTheory/Fields/OneNumberForAll';
import { ShadowsOfANumber } from '@/components/GaloisTheory/Fields/ShadowsOfANumber';
import { TowerBuilder } from '@/components/GaloisTheory/Fields/TowerBuilder';
import { UntangleRoots } from '@/components/GaloisTheory/Fields/UntangleRoots';
import { FourThousandYears } from '@/components/GaloisTheory/Quest/FourThousandYears';
import { testDemos } from '../quantum-mechanics/demoHarness';

testDemos('fields and history', { FourThousandYears, AdjoinARoot, FieldCalculator, ShadowsOfANumber, TowerBuilder, OneNumberForAll, UntangleRoots });
