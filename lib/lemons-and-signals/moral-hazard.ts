import { mulberry32 } from '../supply-and-demand/markets';

/**
 * Two models of hidden action.
 *
 * Fire insurance: a homeowner can take care (at a private cost k, spread
 * uniformly on [0, careCostMax] across homeowners) to cut the chance of a
 * fire from pCareless to pCareful. With a share s of the loss insured she
 * takes care only if the expected saving on her own uninsured share pays
 * for it: (pCareless − pCareful)(1 − s)L ≥ k.
 *
 * Sharecropping (the linear principal–agent model of Holmström and Milgrom):
 * a farmer chooses effort e at cost c·e²/2; the crop is base + a·e + σ·z with
 * z standard normal. The landlord pays a fixed amount plus a share β of the
 * crop. A risk-averse farmer (constant absolute risk aversion r) values the
 * risky pay at its mean minus the risk premium r·β²σ²/2, and works e = aβ/c.
 * The fixed payment is set so the farmer is just willing to sign (his
 * certainty equivalent, net of effort, equals his outside option), so the
 * landlord keeps the rest of the surplus and chooses β to maximise it.
 */

export interface FireModel {
  pCareless: number;
  pCareful: number;
  loss: number;
  careCostMax: number;
}

/** Share of homeowners who take care when a share s of the loss is insured. */
export function careShare(m: FireModel, s: number): number {
  return Math.min(1, Math.max(0, ((m.pCareless - m.pCareful) * (1 - s) * m.loss) / m.careCostMax));
}

/** Chance that a given house burns this year. */
export function fireRate(m: FireModel, s: number): number {
  return m.pCareless - careShare(m, s) * (m.pCareless - m.pCareful);
}

/** Break-even premium for insuring a share s of the loss, once behaviour adjusts. */
export function breakEvenPremium(m: FireModel, s: number): number {
  return fireRate(m, s) * s * m.loss;
}

/** Expected cost to society per house: fire damage plus the care actually taken. */
export function socialCost(m: FireModel, s: number): number {
  const kStar = Math.min(m.careCostMax, Math.max(0, (m.pCareless - m.pCareful) * (1 - s) * m.loss));
  return fireRate(m, s) * m.loss + (kStar * kStar) / (2 * m.careCostMax);
}

export interface AgencyModel {
  /** crop value per unit of effort */
  productivity: number;
  /** effort cost is effortCost · e² / 2 */
  effortCost: number;
  /** standard deviation of the weather’s effect on the crop */
  noise: number;
  /** the farmer’s coefficient of absolute risk aversion */
  riskAversion: number;
  /** crop with no effort at all */
  base: number;
  /** what the farmer could earn elsewhere, for certain */
  outside: number;
}

export function effort(m: AgencyModel, share: number): number {
  return (m.productivity * share) / m.effortCost;
}

export function riskPremium(m: AgencyModel, share: number): number {
  return (m.riskAversion * share * share * m.noise * m.noise) / 2;
}

export function effortCostAt(m: AgencyModel, share: number): number {
  const e = effort(m, share);
  return (m.effortCost * e * e) / 2;
}

export function expectedCrop(m: AgencyModel, share: number): number {
  return m.base + m.productivity * effort(m, share);
}

/** Expected crop minus effort cost minus the farmer’s risk premium: the total surplus of the relationship. */
export function surplus(m: AgencyModel, share: number): number {
  return expectedCrop(m, share) - effortCostAt(m, share) - riskPremium(m, share);
}

/** The landlord’s expected profit once the farmer is paid just enough to sign. */
export function landlordProfit(m: AgencyModel, share: number): number {
  return surplus(m, share) - m.outside;
}

/** The surplus-maximising crop share β* = 1 / (1 + r σ² c / a²). */
export function optimalShare(m: AgencyModel): number {
  return 1 / (1 + (m.riskAversion * m.noise * m.noise * m.effortCost) / (m.productivity * m.productivity));
}

/** The fixed payment that leaves the farmer exactly indifferent to signing. */
export function fixedPay(m: AgencyModel, share: number): number {
  return m.outside + effortCostAt(m, share) + riskPremium(m, share) - share * expectedCrop(m, share);
}

export interface Season {
  crop: number;
  farmer: number;
  landlord: number;
}

/** Standard normal weather shocks from a seeded generator (Box–Muller). */
export function weatherShocks(count: number, seed: number): number[] {
  const rand = mulberry32(seed);
  return Array.from({ length: count }, () => Math.sqrt(-2 * Math.log(1 - rand())) * Math.cos(2 * Math.PI * rand()));
}

/** One season under crop share β with weather shock z. */
export function seasonOutcome(m: AgencyModel, share: number, z: number): Season {
  const crop = expectedCrop(m, share) + m.noise * z;
  const farmer = fixedPay(m, share) + share * crop;
  return { crop, farmer, landlord: crop - farmer };
}
