import { InteractiveGraphBuilder } from '@/components/GraphTheory/Foundations/InteractiveGraphBuilder';
import { ShapeFromLinks } from '@/components/GraphTheory/Foundations/ShapeFromLinks';
import { AdjacencyMatrixDemo } from '@/components/GraphTheory/Foundations/AdjacencyMatrixDemo';
import { DegreeCalculator } from '@/components/GraphTheory/Properties/DegreeCalculator';
import { ConnectedComponentsDemo } from '@/components/GraphTheory/Properties/ConnectedComponentsDemo';
import { FriendshipParadox } from '@/components/GraphTheory/Properties/FriendshipParadox';
import { PruferCode } from '@/components/GraphTheory/Trees/PruferCode';
import { SpanningTreeFinder } from '@/components/GraphTheory/Trees/SpanningTreeFinder';
import { KirchhoffCount } from '@/components/GraphTheory/Trees/KirchhoffCount';
import { testDemos } from '../quantum-mechanics/demoHarness';

testDemos('Graph Theory demos: dots, degrees and trees', {
  InteractiveGraphBuilder,
  ShapeFromLinks,
  AdjacencyMatrixDemo,
  DegreeCalculator,
  ConnectedComponentsDemo,
  FriendshipParadox,
  PruferCode,
  SpanningTreeFinder,
  KirchhoffCount,
});
