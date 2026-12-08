/**
 * How well the Hardy–Littlewood prediction fits the published twin counts π₂(10ⁿ).
 */
import { twinPrediction, twinPredictionSimple } from './hardy-littlewood';
import { TWIN_COUNTS } from './twin-counts';

export interface FitRow {
  exponent: number;
  count: number;
  /** 2C₂ Li₂(10ⁿ). */
  prediction: number;
  /** 2C₂ 10ⁿ/(n log 10)². */
  simple: number;
  /** count / prediction. */
  ratio: number;
  /** count − prediction. */
  difference: number;
  /** |count − prediction| / √(10ⁿ). */
  differenceOverRoot: number;
}

export function fitRows(): FitRow[] {
  return TWIN_COUNTS.map(({ exponent, count }) => {
    const x = 10 ** exponent;
    const prediction = twinPrediction(x);
    return {
      exponent,
      count,
      prediction,
      simple: twinPredictionSimple(x),
      ratio: count / prediction,
      difference: count - prediction,
      differenceOverRoot: Math.abs(count - prediction) / Math.sqrt(x),
    };
  });
}
