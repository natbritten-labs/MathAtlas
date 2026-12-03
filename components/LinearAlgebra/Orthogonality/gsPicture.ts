/**
 * What the Gram–Schmidt pictures show after the first k stages (shared by the 3D scene and the 2D
 * board), and the sentence that explains each stage. The numbers come from `gramSchmidtStages`.
 */
import { norm, vAdd, type Vec } from '@/lib/linear-algebra/dense';
import type { GramSchmidtStage } from '@/lib/linear-algebra/orthogonality';
import { show } from '../Rank/space3d';

const SUB = '₀₁₂₃₄₅₆₇₈₉';
/** 1-based subscript: sub(0) = "₁". */
export const sub = (i: number) => SUB[i + 1];

export interface GsPicture {
  /** The orthonormal vectors found so far, in order (q₁, q₂, …). */
  qs: Vec[];
  /** The input being worked on, if any. */
  active: number | null;
  /** Its shadows on the q's found so far (those already shown). */
  shadows: { onto: number; vector: Vec; coefficient: number }[];
  /** The sum of those shadows. */
  shadowSum: Vec | null;
  /** The remainder, once it has been formed. */
  remainder: Vec | null;
  /** The stage just completed (null before the first). */
  current: GramSchmidtStage | null;
  done: boolean;
}

export function picture(stages: readonly GramSchmidtStage[], k: number, dim: number): GsPicture {
  const qs: Vec[] = [];
  let active: number | null = null;
  let shadows: GsPicture['shadows'] = [];
  let remainder: Vec | null = null;
  let done = false;
  const upto = Math.min(k, stages.length);
  for (let s = 0; s < upto; s++) {
    const st = stages[s];
    if (st.kind === 'shadow') {
      if (active !== st.input) {
        active = st.input;
        shadows = [];
        remainder = null;
      }
      shadows.push({ onto: st.onto, vector: st.vector, coefficient: st.coefficient });
    } else if (st.kind === 'remainder') {
      active = st.input;
      remainder = st.remainder;
    } else if (st.kind === 'normalise') {
      if (active !== st.input) {
        shadows = [];
        remainder = null;
      }
      active = st.input;
      qs.push(st.unit);
    } else if (st.kind === 'dependent') {
      if (active !== st.input) {
        shadows = [];
        remainder = null;
      }
      active = st.input;
    } else {
      done = true;
      active = null;
      shadows = [];
      remainder = null;
    }
  }
  const current = upto > 0 ? stages[upto - 1] : null;
  const shadowSum = shadows.length > 0 ? shadows.reduce((acc, s) => vAdd(acc, s.vector), new Array<number>(dim).fill(0)) : null;
  return { qs, active, shadows, shadowSum, remainder, current, done };
}

const hasRemainder = (input: number, stages: readonly GramSchmidtStage[]) => stages.some((s) => s.kind === 'remainder' && s.input === input);

/** One line per stage, for the running list of numbers beside the picture. */
export function stageLine(stage: GramSchmidtStage, stages: readonly GramSchmidtStage[]): string {
  switch (stage.kind) {
    case 'shadow':
      return `q${sub(stage.onto)}·a${sub(stage.input)} = ${show(stage.coefficient)}`;
    case 'remainder': {
      const terms = stages
        .filter((s): s is Extract<GramSchmidtStage, { kind: 'shadow' }> => s.kind === 'shadow' && s.input === stage.input)
        .map((s) => `${s.coefficient < 0 ? '+' : '−'} ${show(Math.abs(s.coefficient))} q${sub(s.onto)}`)
        .join(' ');
      return `r${sub(stage.input)} = a${sub(stage.input)} ${terms},  |r${sub(stage.input)}| = ${show(stage.length)}`;
    }
    case 'normalise':
      return hasRemainder(stage.input, stages)
        ? `q${sub(stage.q)} = r${sub(stage.input)} / ${show(stage.length)}`
        : `q${sub(stage.q)} = a${sub(stage.input)} / |a${sub(stage.input)}| = a${sub(stage.input)} / ${show(stage.length)}`;
    case 'dependent':
      return `|r${sub(stage.input)}| = 0: a${sub(stage.input)} adds nothing new`;
    case 'done':
      return `done: ${stage.basis.length} orthonormal vector${stage.basis.length === 1 ? '' : 's'}`;
  }
}

/** The sentence explaining the stage just completed. */
export function stageStory(stage: GramSchmidtStage | null, stages: readonly GramSchmidtStage[], vectors: readonly Vec[]): string {
  if (!stage) return 'Press Play or Step. Gram–Schmidt takes the vectors one at a time and keeps only the part of each that points somewhere new.';
  const qsBefore = (input: number) => stages.filter((s) => s.kind === 'normalise' && s.input < input).length;
  switch (stage.kind) {
    case 'shadow':
      return `The shadow of a${sub(stage.input)} on q${sub(stage.onto)} is (q${sub(stage.onto)}·a${sub(stage.input)}) q${sub(stage.onto)}, with q${sub(stage.onto)}·a${sub(stage.input)} = ${show(stage.coefficient)}: the part of a${sub(stage.input)} that points along q${sub(stage.onto)}, which we already have.`;
    case 'remainder': {
      const n = qsBefore(stage.input);
      const span = n === 1 ? 'q₁' : n === 2 ? 'q₁ and q₂' : 'the earlier q’s';
      const sliver = stage.length > 1e-9 && stage.length < 0.15 * norm(vectors[stage.input]);
      return `Take the shadows away. What is left, r${sub(stage.input)}, has length ${show(stage.length)} and is perpendicular to ${span}.${
        sliver ? ` Only a sliver of a${sub(stage.input)} is new, so the next direction is decided by that sliver: a small change to a${sub(stage.input)} would swing it a lot.` : ''
      }`;
    }
    case 'normalise':
      return !hasRemainder(stage.input, stages)
        ? `q${sub(stage.q)} = a${sub(stage.input)} / |a${sub(stage.input)}|: the first direction, scaled to length 1 (|a${sub(stage.input)}| = ${show(stage.length)}).`
        : `Scale the remainder to length 1: q${sub(stage.q)} = r${sub(stage.input)} / ${show(stage.length)}. It is a unit vector at right angles to the earlier q’s.`;
    case 'dependent': {
      const n = qsBefore(stage.input);
      const a = `a${sub(stage.input)}`;
      if (n === 0) return `${a} is the zero vector: it has no direction, so there is nothing new to keep.`;
      if (n === 1) return `The remainder is zero: ${a} was already on the line of q₁: nothing new. It is skipped.`;
      return `The remainder is zero: ${a} was already in the plane of q₁ and q₂: nothing new. It is skipped.`;
    }
    case 'done': {
      const n = stage.basis.length;
      if (n === 0) return 'Done, with nothing kept: every vector was zero.';
      if (n < vectors.length)
        return `Done: ${n} orthonormal vector${n === 1 ? '' : 's'} instead of ${vectors.length}, because the inputs were dependent. They span the same space as the inputs.`;
      return `Done: the q’s are unit vectors at right angles to each other, and they span the same space as the a’s. So QᵀQ = I.`;
    }
  }
}
