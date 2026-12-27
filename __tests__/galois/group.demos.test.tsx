import { FixedByAverage } from '@/components/GaloisTheory/Correspondence/FixedByAverage';
import { MovedFields } from '@/components/GaloisTheory/Correspondence/MovedFields';
import { TwoLattices } from '@/components/GaloisTheory/Correspondence/TwoLattices';
import { GroupTable } from '@/components/GaloisTheory/Group/GroupTable';
import { MovingField } from '@/components/GaloisTheory/Group/MovingField';
import { RespectTheRules } from '@/components/GaloisTheory/Group/RespectTheRules';
import { testDemos } from '../quantum-mechanics/demoHarness';

testDemos('groups and fields', { RespectTheRules, MovingField, GroupTable, TwoLattices, FixedByAverage, MovedFields });
