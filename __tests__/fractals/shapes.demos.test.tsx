import { ZoomFourShapes } from '@/components/Fractals/Intro/ZoomFourShapes';
import { BendALine } from '@/components/Fractals/Intro/BendALine';
import { PictureOrRule } from '@/components/Fractals/Intro/PictureOrRule';
import { CantorSet } from '@/components/Fractals/Geometry/CantorSet';
import { KochSnowflake } from '@/components/Fractals/Geometry/KochSnowflake';
import { SierpinskiTriangle } from '@/components/Fractals/Geometry/SierpinskiTriangle';
import { DragonCurve } from '@/components/Fractals/Geometry/DragonCurve';
import { CountTheCopies } from '@/components/Fractals/Dimension/CountTheCopies';
import { DimensionMeter } from '@/components/Fractals/Dimension/DimensionMeter';
import { UnequalPieces } from '@/components/Fractals/Dimension/UnequalPieces';
import { WalkTheCoast } from '@/components/Fractals/Coastline/WalkTheCoast';
import { RichardsonPlot } from '@/components/Fractals/Coastline/RichardsonPlot';
import { OneBorder } from '@/components/Fractals/Coastline/OneBorder';
import { testDemos } from '../quantum-mechanics/demoHarness';

testDemos('Fractals demos: shapes', {
  ZoomFourShapes,
  BendALine,
  PictureOrRule,
  CantorSet,
  KochSnowflake,
  SierpinskiTriangle,
  DragonCurve,
  CountTheCopies,
  DimensionMeter,
  UnequalPieces,
  WalkTheCoast,
  RichardsonPlot,
  OneBorder,
});
