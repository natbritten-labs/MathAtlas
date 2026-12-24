import { ChaosGame } from '@/components/Fractals/ChaosGame/ChaosGame';
import { AnyStart } from '@/components/Fractals/ChaosGame/AnyStart';
import { IfsStudio } from '@/components/Fractals/ChaosGame/IfsStudio';
import { Fern } from '@/components/Fractals/ChaosGame/Fern';
import { RuleEditor } from '@/components/Fractals/Growth/RuleEditor';
import { Garden } from '@/components/Fractals/Growth/Garden';
import { FillTheSquare } from '@/components/Fractals/Growth/FillTheSquare';
import { GameOfLife } from '@/components/Fractals/CellularAutomata/GameOfLife';
import { PascalAndRules } from '@/components/Fractals/CellularAutomata/PascalAndRules';
import { DamageSpreading } from '@/components/Fractals/CellularAutomata/DamageSpreading';
import { BrownianZoom } from '@/components/Fractals/Random/BrownianZoom';
import { FrostGrowth } from '@/components/Fractals/Random/FrostGrowth';
import { Percolation } from '@/components/Fractals/Random/Percolation';
import { NarrowRange } from '@/components/Fractals/World/NarrowRange';
import { LungTree } from '@/components/Fractals/World/LungTree';
import { PriceCharts } from '@/components/Fractals/World/PriceCharts';
import { testDemos } from '../quantum-mechanics/demoHarness';

testDemos('Fractals demos: rules', {
  ChaosGame,
  AnyStart,
  IfsStudio,
  Fern,
  RuleEditor,
  Garden,
  FillTheSquare,
  GameOfLife,
  PascalAndRules,
  DamageSpreading,
  BrownianZoom,
  FrostGrowth,
  Percolation,
  NarrowRange,
  LungTree,
  PriceCharts,
});
