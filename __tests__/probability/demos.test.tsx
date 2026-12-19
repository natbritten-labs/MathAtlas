import { afterEach, describe, it } from 'vitest';
import { cleanup } from '@testing-library/react';
import { CoinUpdatingDemo } from '@/components/Probability/Bayes/CoinUpdatingDemo';
import { NaturalFrequencyDemo } from '@/components/Probability/Bayes/NaturalFrequencyDemo';
import { TwoDeathsDemo } from '@/components/Probability/Bayes/TwoDeathsDemo';
import { DiceSumsDemo } from '@/components/Probability/CentralLimit/DiceSumsDemo';
import { GaltonBoardDemo } from '@/components/Probability/CentralLimit/GaltonBoardDemo';
import { HeavyTailsDemo } from '@/components/Probability/CentralLimit/HeavyTailsDemo';
import { ConditionDemo } from '@/components/Probability/Conditional/ConditionDemo';
import { MontyHallDemo } from '@/components/Probability/Conditional/MontyHallDemo';
import { TwoChildrenDemo } from '@/components/Probability/Conditional/TwoChildrenDemo';
import { BirthdayDemo } from '@/components/Probability/Counting/BirthdayDemo';
import { PokerDemo } from '@/components/Probability/Counting/PokerDemo';
import { SelectionsDemo } from '@/components/Probability/Counting/SelectionsDemo';
import { BinomialPoissonDemo } from '@/components/Probability/Distributions/BinomialPoissonDemo';
import { FamilyExplorerDemo } from '@/components/Probability/Distributions/FamilyExplorerDemo';
import { NormalApproxDemo } from '@/components/Probability/Distributions/NormalApproxDemo';
import { CouponDemo } from '@/components/Probability/Expectation/CouponDemo';
import { HatCheckDemo } from '@/components/Probability/Expectation/HatCheckDemo';
import { LongRunDemo } from '@/components/Probability/Expectation/LongRunDemo';
import { StPetersburgDemo } from '@/components/Probability/Expectation/StPetersburgDemo';
import { AxiomsDemo } from '@/components/Probability/Foundations/AxiomsDemo';
import { PointsDemo } from '@/components/Probability/Foundations/PointsDemo';
import { RationalsDemo } from '@/components/Probability/Foundations/RationalsDemo';
import { EventsDemo } from '@/components/Probability/Independence/EventsDemo';
import { StreakBiasDemo } from '@/components/Probability/Independence/StreakBiasDemo';
import { StreaksDemo } from '@/components/Probability/Independence/StreaksDemo';
import { StrongLawDemo } from '@/components/Probability/LawOfLargeNumbers/StrongLawDemo';
import { WeakLawDemo } from '@/components/Probability/LawOfLargeNumbers/WeakLawDemo';
import { WhenItFailsDemo } from '@/components/Probability/LawOfLargeNumbers/WhenItFailsDemo';
import { BoardGameDemo } from '@/components/Probability/MarkovChains/BoardGameDemo';
import { OneginDemo } from '@/components/Probability/MarkovChains/OneginDemo';
import { PageRankDemo } from '@/components/Probability/MarkovChains/PageRankDemo';
import { WeatherDemo } from '@/components/Probability/MarkovChains/WeatherDemo';
import { BuffonDemo } from '@/components/Probability/MonteCarlo/BuffonDemo';
import { ImportanceDemo } from '@/components/Probability/MonteCarlo/ImportanceDemo';
import { PiDartsDemo } from '@/components/Probability/MonteCarlo/PiDartsDemo';
import { BertrandDemo } from '@/components/Probability/Paradoxes/BertrandDemo';
import { EnvelopesDemo } from '@/components/Probability/Paradoxes/EnvelopesDemo';
import { RegressionDemo } from '@/components/Probability/Paradoxes/RegressionDemo';
import { SimpsonDemo } from '@/components/Probability/Paradoxes/SimpsonDemo';
import { ArrivalsDemo } from '@/components/Probability/PoissonProcesses/ArrivalsDemo';
import { BusesDemo } from '@/components/Probability/PoissonProcesses/BusesDemo';
import { HorseKicksDemo } from '@/components/Probability/PoissonProcesses/HorseKicksDemo';
import { ArcsineDemo } from '@/components/Probability/RandomWalks/ArcsineDemo';
import { GamblersRuinDemo } from '@/components/Probability/RandomWalks/GamblersRuinDemo';
import { PolyaDemo } from '@/components/Probability/RandomWalks/PolyaDemo';
import { ChebyshevDemo } from '@/components/Probability/Variance/ChebyshevDemo';
import { SpreadDemo } from '@/components/Probability/Variance/SpreadDemo';
import { SumsDemo } from '@/components/Probability/Variance/SumsDemo';
import { EquallyLikelyDemo } from '@/components/Probability/WhatIsProbability/EquallyLikelyDemo';
import { FrequencyDemo } from '@/components/Probability/WhatIsProbability/FrequencyDemo';
import { SampleSpaceDemo } from '@/components/Probability/WhatIsProbability/SampleSpaceDemo';
import { exerciseComponent } from '../proofs/driveDemo';

afterEach(cleanup);

/**
 * Every Probability demo, mounted and driven through all its options, sliders and buttons: no
 * number on screen or in a drawing may become NaN or infinite.
 */
const DEMOS = { CoinUpdatingDemo, NaturalFrequencyDemo, TwoDeathsDemo, DiceSumsDemo, GaltonBoardDemo, HeavyTailsDemo, ConditionDemo, MontyHallDemo, TwoChildrenDemo, BirthdayDemo, PokerDemo, SelectionsDemo, BinomialPoissonDemo, FamilyExplorerDemo, NormalApproxDemo, CouponDemo, HatCheckDemo, LongRunDemo, StPetersburgDemo, AxiomsDemo, PointsDemo, RationalsDemo, EventsDemo, StreakBiasDemo, StreaksDemo, StrongLawDemo, WeakLawDemo, WhenItFailsDemo, BoardGameDemo, OneginDemo, PageRankDemo, WeatherDemo, BuffonDemo, ImportanceDemo, PiDartsDemo, BertrandDemo, EnvelopesDemo, RegressionDemo, SimpsonDemo, ArrivalsDemo, BusesDemo, HorseKicksDemo, ArcsineDemo, GamblersRuinDemo, PolyaDemo, ChebyshevDemo, SpreadDemo, SumsDemo, EquallyLikelyDemo, FrequencyDemo, SampleSpaceDemo };

describe('Probability demos stay finite under every control', () => {
  for (const [name, Demo] of Object.entries(DEMOS))
    it(name, () => {
      exerciseComponent(Demo);
    }, 120_000);
});
