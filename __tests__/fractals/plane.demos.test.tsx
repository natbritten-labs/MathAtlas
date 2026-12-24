import { FollowAPoint } from '@/components/Fractals/Julia/FollowAPoint';
import { JuliaExplorer } from '@/components/Fractals/Julia/JuliaExplorer';
import { PullBack } from '@/components/Fractals/Julia/PullBack';
import { MandelbrotExplorer } from '@/components/Fractals/Mandelbrot/MandelbrotExplorer';
import { EscapeRadius } from '@/components/Fractals/Mandelbrot/EscapeRadius';
import { JuliaAtlas } from '@/components/Fractals/Mandelbrot/JuliaAtlas';
import { BulbFractions } from '@/components/Fractals/Inside/BulbFractions';
import { ExternalRays } from '@/components/Fractals/Inside/ExternalRays';
import { RealAxis } from '@/components/Fractals/Inside/RealAxis';
import { AreaEstimate } from '@/components/Fractals/Inside/AreaEstimate';
import { NewtonBasins } from '@/components/Fractals/Newton/NewtonBasins';
import { EveryColourMeets } from '@/components/Fractals/Newton/EveryColourMeets';
import { NeverSettles } from '@/components/Fractals/Newton/NeverSettles';
import { testDemos } from '../quantum-mechanics/demoHarness';

testDemos('Fractals demos: plane', {
  FollowAPoint,
  JuliaExplorer,
  PullBack,
  MandelbrotExplorer,
  EscapeRadius,
  JuliaAtlas,
  BulbFractions,
  ExternalRays,
  RealAxis,
  AreaEstimate,
  NewtonBasins,
  EveryColourMeets,
  NeverSettles,
});
