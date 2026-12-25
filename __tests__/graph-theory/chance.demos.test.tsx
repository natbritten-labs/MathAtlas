import { HearTheGraph } from '@/components/GraphTheory/Spectral/HearTheGraph';
import { DrawnByVibrations } from '@/components/GraphTheory/Spectral/DrawnByVibrations';
import { NetOfWires } from '@/components/GraphTheory/Spectral/NetOfWires';
import { testDemos } from '../quantum-mechanics/demoHarness';

testDemos('Graph Theory demos: spectra, chance and networks', { HearTheGraph, DrawnByVibrations, NetOfWires });
