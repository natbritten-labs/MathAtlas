import { CobwebPlot } from '@/components/Fractals/Bifurcation/CobwebPlot';
import { BifurcationDiagram } from '@/components/Fractals/Bifurcation/BifurcationDiagram';
import { FeigenbaumZoom } from '@/components/Fractals/Bifurcation/FeigenbaumZoom';
import { ForcedCycles } from '@/components/Fractals/Bifurcation/ForcedCycles';
import { ForecastHorizon } from '@/components/Fractals/Lorenz/ForecastHorizon';
import { PeakToPeak } from '@/components/Fractals/Lorenz/PeakToPeak';
import { StretchAndFold } from '@/components/Fractals/Attractors/StretchAndFold';
import { Attractor2DGallery } from '@/components/Fractals/Attractors/Attractor2DGallery';
import { AttractorDimension } from '@/components/Fractals/Attractors/AttractorDimension';
import { testDemos } from '../quantum-mechanics/demoHarness';

testDemos('Fractals demos: chaos', {
  CobwebPlot,
  BifurcationDiagram,
  FeigenbaumZoom,
  ForcedCycles,
  ForecastHorizon,
  PeakToPeak,
  StretchAndFold,
  Attractor2DGallery,
  AttractorDimension,
});
