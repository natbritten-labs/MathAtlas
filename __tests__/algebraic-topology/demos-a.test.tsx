import { LeakDemo } from '@/components/AlgebraicTopology/Boundary/LeakDemo';
import { PaintBoundaryDemo } from '@/components/AlgebraicTopology/Boundary/PaintBoundaryDemo';
import { SmithReduceDemo } from '@/components/AlgebraicTopology/Boundary/SmithReduceDemo';
import { AttachDiscDemo } from '@/components/AlgebraicTopology/Building/AttachDiscDemo';
import { ScaffoldDemo } from '@/components/AlgebraicTopology/Building/ScaffoldDemo';
import { SensorsDemo } from '@/components/AlgebraicTopology/Building/SensorsDemo';
import { ColourWheelDemo } from '@/components/AlgebraicTopology/Cohomology/ColourWheelDemo';
import { ImpossibleStairsDemo } from '@/components/AlgebraicTopology/Cohomology/ImpossibleStairsDemo';
import { TorsionMovesDemo } from '@/components/AlgebraicTopology/Cohomology/TorsionMovesDemo';
import { CoverAtlasDemo } from '@/components/AlgebraicTopology/Covers/CoverAtlasDemo';
import { SurfaceOverSurfaceDemo } from '@/components/AlgebraicTopology/Covers/SurfaceOverSurfaceDemo';
import { WireSheetsDemo } from '@/components/AlgebraicTopology/Covers/WireSheetsDemo';
import { BandsDemo } from '@/components/AlgebraicTopology/Cutting/BandsDemo';
import { testDemos } from '../quantum-mechanics/demoHarness';

testDemos('Algebraic Topology demos', { LeakDemo, PaintBoundaryDemo, SmithReduceDemo, AttachDiscDemo, ScaffoldDemo, SensorsDemo, ColourWheelDemo, ImpossibleStairsDemo, TorsionMovesDemo, CoverAtlasDemo, SurfaceOverSurfaceDemo, WireSheetsDemo, BandsDemo });
