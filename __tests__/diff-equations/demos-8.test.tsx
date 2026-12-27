import { testDemos } from '../quantum-mechanics/demoHarness';
import { CuspDemo } from '@/components/DiffEquations/Bifurcations/CuspDemo';
import { HopfBifurcationDemo } from '@/components/DiffEquations/Bifurcations/HopfBifurcationDemo';
import { PaintTheRestsDemo } from '@/components/DiffEquations/Bifurcations/PaintTheRestsDemo';
import { ConvectionDemo } from '@/components/DiffEquations/Lorenz/ConvectionDemo';
import { SureBoxesDemo } from '@/components/DiffEquations/Lorenz/SureBoxesDemo';
import { WhichWayDemo } from '@/components/DiffEquations/Lorenz/WhichWayDemo';
import { LinearizationDemo } from '@/components/DiffEquations/Stability/LinearizationDemo';
import { LyapunovDemo } from '@/components/DiffEquations/Stability/LyapunovDemo';
import { ShowerDemo } from '@/components/DiffEquations/Stability/ShowerDemo';

testDemos('Differential equations, part 8', { LinearizationDemo, LyapunovDemo, ShowerDemo, CuspDemo, PaintTheRestsDemo, HopfBifurcationDemo, ConvectionDemo, WhichWayDemo, SureBoxesDemo });
