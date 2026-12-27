import { GroupFinder } from '@/components/GaloisTheory/Finder/GroupFinder';
import { SuspectsList } from '@/components/GaloisTheory/Finder/SuspectsList';
import { TrinomialMap } from '@/components/GaloisTheory/Finder/TrinomialMap';
import { testDemos } from '../quantum-mechanics/demoHarness';

testDemos('finding the group', { GroupFinder, SuspectsList, TrinomialMap });
