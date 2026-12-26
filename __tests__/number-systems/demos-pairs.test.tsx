import { BrokenRuleDemo } from '@/components/NumberSystems/Pairs/BrokenRuleDemo';
import { DebtPairsDemo } from '@/components/NumberSystems/Pairs/DebtPairsDemo';
import { FractionPairsDemo } from '@/components/NumberSystems/Pairs/FractionPairsDemo';
import { LoavesDemo } from '@/components/NumberSystems/Pairs/LoavesDemo';
import { SignedAreaDemo } from '@/components/NumberSystems/Pairs/SignedAreaDemo';
import { SignRuleDemo } from '@/components/NumberSystems/Pairs/SignRuleDemo';
import { testDemos } from '../quantum-mechanics/demoHarness';

testDemos('debts and shares', { DebtPairsDemo, SignRuleDemo, SignedAreaDemo, FractionPairsDemo, BrokenRuleDemo, LoavesDemo });
