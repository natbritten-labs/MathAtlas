import { describe, it } from 'vitest';
import { exerciseComponent } from '../proofs/driveDemo';
import { GrowthDemo } from '@/components/Finance/CompoundInterest/GrowthDemo';
import { FrequencyDemo } from '@/components/Finance/CompoundInterest/FrequencyDemo';
import { Rule72Demo } from '@/components/Finance/CompoundInterest/Rule72Demo';
import { DiscountDemo } from '@/components/Finance/PresentValue/DiscountDemo';
import { ProjectDemo } from '@/components/Finance/PresentValue/ProjectDemo';
import { AnnuityDemo } from '@/components/Finance/PresentValue/AnnuityDemo';
import { AmortisationDemo } from '@/components/Finance/Loans/AmortisationDemo';
import { OverpayDemo } from '@/components/Finance/Loans/OverpayDemo';
import { CompareDemo } from '@/components/Finance/Loans/CompareDemo';
import { PurchasingPowerDemo } from '@/components/Finance/Inflation/PurchasingPowerDemo';
import { FisherDemo } from '@/components/Finance/Inflation/FisherDemo';
import { RealReturnsDemo } from '@/components/Finance/Inflation/RealReturnsDemo';
import { PriceYieldDemo } from '@/components/Finance/Bonds/PriceYieldDemo';
import { DurationDemo } from '@/components/Finance/Bonds/DurationDemo';
import { HorizonDemo } from '@/components/Finance/Bonds/HorizonDemo';
import { YieldCurveDemo } from '@/components/Finance/Bonds/YieldCurveDemo';
import { DividendModelDemo } from '@/components/Finance/Stocks/DividendModelDemo';
import { GrowthStoryDemo } from '@/components/Finance/Stocks/GrowthStoryDemo';
import { PayoutDemo } from '@/components/Finance/Stocks/PayoutDemo';
import { MeansDemo } from '@/components/Finance/Risk/MeansDemo';
import { SpreadDemo } from '@/components/Finance/Risk/SpreadDemo';
import { SequenceDemo } from '@/components/Finance/Risk/SequenceDemo';
import { TwoAssetDemo } from '@/components/Finance/Diversification/TwoAssetDemo';
import { ManyStocksDemo } from '@/components/Finance/Diversification/ManyStocksDemo';
import { FrontierDemo } from '@/components/Finance/Diversification/FrontierDemo';
import { CorrelationDemo } from '@/components/Finance/Diversification/CorrelationDemo';
import { BetaDemo } from '@/components/Finance/Market/BetaDemo';
import { CapitalLineDemo } from '@/components/Finance/Market/CapitalLineDemo';
import { BetaEvidenceDemo } from '@/components/Finance/Market/BetaEvidenceDemo';
import { IndexFundsDemo } from '@/components/Finance/Market/IndexFundsDemo';
import { RandomWalkDemo } from '@/components/Finance/Efficient/RandomWalkDemo';
import { PredictDemo } from '@/components/Finance/Efficient/PredictDemo';
import { LuckDemo } from '@/components/Finance/Efficient/LuckDemo';
import { ForesightDemo } from '@/components/Finance/Efficient/ForesightDemo';
import { PayoffDemo } from '@/components/Finance/Options/PayoffDemo';
import { ParityDemo } from '@/components/Finance/Options/ParityDemo';
import { BuilderDemo } from '@/components/Finance/Options/BuilderDemo';
import { OneStepDemo } from '@/components/Finance/Pricing/OneStepDemo';
import { TreeDemo } from '@/components/Finance/Pricing/TreeDemo';
import { BlackScholesDemo } from '@/components/Finance/Pricing/BlackScholesDemo';
import { HedgeDemo } from '@/components/Finance/Pricing/HedgeDemo';
import { TailHistogramDemo } from '@/components/Finance/Tails/TailHistogramDemo';
import { LeverageDemo } from '@/components/Finance/Tails/LeverageDemo';
import { LtcmDemo } from '@/components/Finance/Tails/LtcmDemo';
import { KellyCurveDemo } from '@/components/Finance/Kelly/KellyCurveDemo';
import { BetRaceDemo } from '@/components/Finance/Kelly/BetRaceDemo';
import { GuessDemo } from '@/components/Finance/Kelly/GuessDemo';

globalThis.ResizeObserver ??= class {
  observe() {}
  unobserve() {}
  disconnect() {}
};

/** Every control to its extremes, and awkward text in every box, with nothing on screen going NaN. */
const DEMOS: Record<string, React.ComponentType[]> = {
  'compound-interest': [GrowthDemo, FrequencyDemo, Rule72Demo],
  'present-value': [DiscountDemo, ProjectDemo, AnnuityDemo],
  'loans-and-mortgages': [AmortisationDemo, OverpayDemo, CompareDemo],
  'inflation-and-real-returns': [PurchasingPowerDemo, FisherDemo, RealReturnsDemo],
  bonds: [PriceYieldDemo, DurationDemo, HorizonDemo, YieldCurveDemo],
  stocks: [DividendModelDemo, GrowthStoryDemo, PayoutDemo],
  'risk-and-return': [MeansDemo, SpreadDemo, SequenceDemo],
  diversification: [TwoAssetDemo, ManyStocksDemo, FrontierDemo, CorrelationDemo],
  'the-market-portfolio': [BetaDemo, CapitalLineDemo, BetaEvidenceDemo, IndexFundsDemo],
  'efficient-markets': [RandomWalkDemo, PredictDemo, LuckDemo, ForesightDemo],
  options: [PayoffDemo, ParityDemo, BuilderDemo],
  'pricing-options': [OneStepDemo, TreeDemo, BlackScholesDemo, HedgeDemo],
  'fat-tails-and-leverage': [TailHistogramDemo, LeverageDemo, LtcmDemo],
  'how-much-to-bet': [KellyCurveDemo, BetRaceDemo, GuessDemo],
};

describe.each(Object.entries(DEMOS))('%s demos', (_, demos) => {
  it.each(demos.map((d) => [d.name, d] as const))('%s stays finite', (_name, Demo) => exerciseComponent(Demo), 30000);
});
