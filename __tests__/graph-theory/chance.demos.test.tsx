import { HearTheGraph } from '@/components/GraphTheory/Spectral/HearTheGraph';
import { DrawnByVibrations } from '@/components/GraphTheory/Spectral/DrawnByVibrations';
import { NetOfWires } from '@/components/GraphTheory/Spectral/NetOfWires';
import { ForgetfulWalk } from '@/components/GraphTheory/Expanders/ForgetfulWalk';
import { FindTheBottleneck } from '@/components/GraphTheory/Expanders/FindTheBottleneck';
import { RoomToGrow } from '@/components/GraphTheory/Expanders/RoomToGrow';
import { testDemos } from '../quantum-mechanics/demoHarness';

testDemos('Graph Theory demos: spectra, chance and networks', { HearTheGraph, DrawnByVibrations, NetOfWires, ForgetfulWalk, FindTheBottleneck, RoomToGrow });
