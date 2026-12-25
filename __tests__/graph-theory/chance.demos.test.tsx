import { HearTheGraph } from '@/components/GraphTheory/Spectral/HearTheGraph';
import { DrawnByVibrations } from '@/components/GraphTheory/Spectral/DrawnByVibrations';
import { NetOfWires } from '@/components/GraphTheory/Spectral/NetOfWires';
import { ForgetfulWalk } from '@/components/GraphTheory/Expanders/ForgetfulWalk';
import { FindTheBottleneck } from '@/components/GraphTheory/Expanders/FindTheBottleneck';
import { RoomToGrow } from '@/components/GraphTheory/Expanders/RoomToGrow';
import { TheGiant } from '@/components/GraphTheory/RandomGraphs/TheGiant';
import { OneEdgeAtATime } from '@/components/GraphTheory/RandomGraphs/OneEdgeAtATime';
import { SuddenChange } from '@/components/GraphTheory/RandomGraphs/SuddenChange';
import { SmallWorldDemo } from '@/components/GraphTheory/SmallWorlds/SmallWorldDemo';
import { ScaleFreeDemo } from '@/components/GraphTheory/SmallWorlds/ScaleFreeDemo';
import { PassTheLetter } from '@/components/GraphTheory/SmallWorlds/PassTheLetter';
import { CloseTheAirports } from '@/components/GraphTheory/RealNetworks/CloseTheAirports';
import { GroupsInABrain } from '@/components/GraphTheory/RealNetworks/GroupsInABrain';
import { BusyBridges } from '@/components/GraphTheory/RealNetworks/BusyBridges';
import { testDemos } from '../quantum-mechanics/demoHarness';

testDemos('Graph Theory demos: spectra, chance and networks', { HearTheGraph, DrawnByVibrations, NetOfWires, ForgetfulWalk, FindTheBottleneck, RoomToGrow, TheGiant, OneEdgeAtATime, SuddenChange, SmallWorldDemo, ScaleFreeDemo, PassTheLetter, CloseTheAirports, GroupsInABrain, BusyBridges });
