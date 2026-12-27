import { testDemos } from '../quantum-mechanics/demoHarness';
import { ContourStreamDemo } from '@/components/DiffEquations/First/ContourStreamDemo';
import { MedicineDemo } from '@/components/DiffEquations/First/MedicineDemo';
import { SeparableEquationDemo } from '@/components/DiffEquations/First/SeparableEquationDemo';
import { DrawTheRuleDemo } from '@/components/DiffEquations/Growth/DrawTheRuleDemo';
import { FitGrowthDemo } from '@/components/DiffEquations/Growth/FitGrowthDemo';
import { HarvestDemo } from '@/components/DiffEquations/Growth/HarvestDemo';

testDemos('Differential equations, part 5', { SeparableEquationDemo, MedicineDemo, ContourStreamDemo, FitGrowthDemo, HarvestDemo, DrawTheRuleDemo });
