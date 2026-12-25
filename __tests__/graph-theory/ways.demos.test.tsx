import { EulerianPathFinder } from '@/components/GraphTheory/Paths/EulerianPathFinder';
import { OneStroke } from '@/components/GraphTheory/Paths/OneStroke';
import { DijkstraShortestPath } from '@/components/GraphTheory/Paths/DijkstraShortestPath';
import { TourRace } from '@/components/GraphTheory/Tours/TourRace';
import { KnightsTour } from '@/components/GraphTheory/Tours/KnightsTour';
import { HamiltonianPathExplorer } from '@/components/GraphTheory/Tours/HamiltonianPathExplorer';
import { HallsCondition } from '@/components/GraphTheory/Matchings/HallsCondition';
import { Blossoms } from '@/components/GraphTheory/Matchings/Blossoms';
import { DominoBoard } from '@/components/GraphTheory/Matchings/DominoBoard';
import { FordFulkersonDemo } from '@/components/GraphTheory/Flow/FordFulkersonDemo';
import { CutItOut } from '@/components/GraphTheory/Flow/CutItOut';
import { OutOfTheRace } from '@/components/GraphTheory/Flow/OutOfTheRace';
import { testDemos } from '../quantum-mechanics/demoHarness';

testDemos('Graph Theory demos: paths, tours and matchings', {
  EulerianPathFinder,
  OneStroke,
  DijkstraShortestPath,
  TourRace,
  KnightsTour,
  HamiltonianPathExplorer,
  HallsCondition,
  Blossoms,
  DominoBoard,
  FordFulkersonDemo,
  CutItOut,
  OutOfTheRace,
});
