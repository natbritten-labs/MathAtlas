import { sky } from './boltzmann';
import { skyMap } from './map';
import { cook, STANDARD_NUCLEI } from './nuclei';
import type { Recipe } from './recombination';
import { ripple } from './ripple';
import { improve } from './skyfit';
import { growBox, type BoxPlan } from './web';

/** Calculations long enough to be handed to a worker. Inputs and answers are plain data. */
const TASKS = {
  /** Power spectra for a recipe, and a sky drawn from them if a map is asked for. */
  sky: ({ recipe, top, map }: { recipe: Recipe; top: number; map?: { width: number; seed: number } }) => {
    const { tt, te, ee, thermal } = sky(recipe, top);
    return { tt, te, ee, last: thermal.last, map: map ? skyMap(tt, top, map.width, map.seed) : null };
  },
  /** What the first minutes leave behind, for a list of baryon-to-photon ratios. */
  nuclei: ({ etas, families }: { etas: readonly number[]; families: number }) => etas.map((eta10) => cook({ ...STANDARD_NUCLEI, eta10, families }).final),
  /** One step towards the recipe that fits Planck's spectra. */
  improve: ({ recipe }: { recipe: Recipe }) => improve(recipe),
  /** Boxes of matter after so many steps. */
  grow: ({ plans, steps }: { plans: BoxPlan[]; steps: number }) => plans.map((p) => growBox(p, steps)),
  ripple: ({ recipe, width, frames }: { recipe: Recipe; width: number; frames: number }) => ripple(recipe, width, frames),
};
export type TaskName = keyof typeof TASKS;
export type Given<K extends TaskName> = Parameters<(typeof TASKS)[K]>[0];
export type Result<K extends TaskName> = ReturnType<(typeof TASKS)[K]>;
export function perform<K extends TaskName>(kind: K, given: Given<K>): Result<K> {
  return (TASKS[kind] as (g: Given<K>) => Result<K>)(given);
}
