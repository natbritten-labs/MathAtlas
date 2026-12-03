'use client';

import { useEffect, useRef } from 'react';
import { makeView, type PlotView } from '@/components/Calculus/shared/plot';
import { ECON } from '@/components/Economics/shared/palette';
import type { RuleId } from '@/lib/economics/social-choice/rules';
import { gaussianOffsets, makeYeeEvaluator, type Point } from '@/lib/economics/social-choice/spatial';
import { CANDIDATE_RGB, drawCandidate } from '../shared/palette';

/**
 * Yee diagrams (after Ka-Ping Yee, 2005). Every point of the issue square
 * [−1, 1]² stands for an electorate: a Gaussian blob of voters centred
 * there. Colour the point by the candidate who wins that election, and
 * the square becomes a map of the voting rule. Maps are computed
 * progressively, coarse to fine, a few rows per frame, so dragging stays
 * smooth and the picture sharpens when you let go. A second "difference"
 * image dims every point where a rule agrees with the Condorcet winner, so
 * the places where the rule goes its own way stand out.
 */

/** voters in each simulated electorate */
export const OFFSETS = gaussianOffsets(120);
const BUDGET_MS = 10;

export interface YeeJob {
  /** finished map for each rule at the last completed resolution, and its difference image */
  done: (HTMLCanvasElement | null)[];
  doneDiff: (HTMLCanvasElement | null)[];
  /** maps being refined, valid for rows [0, row) */
  work: HTMLCanvasElement[];
  workDiff: HTMLCanvasElement[];
  row: number;
  level: number;
  levels: number[];
  finished: boolean;
}

/** The fill colour of a winning region: the candidate's colour, a little darkened. */
function regionColour(c: number, k = 0.72): [number, number, number] {
  const [r, g, b] = CANDIDATE_RGB[c];
  return [Math.round(r * k + 10 * (1 - k)), Math.round(g * k + 10 * (1 - k)), Math.round(b * k + 26 * (1 - k))];
}

function makeCanvas(size: number): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  return c;
}

/**
 * Keep a progressive Yee job running for the given candidates, rules and
 * spread; `onFrame` is called whenever new rows are ready.
 */
export function useYeeMaps(candidates: readonly Point[], rules: readonly RuleId[], sigma: number, maxRes: number, onFrame: () => void) {
  const job = useRef<YeeJob | null>(null);
  const frame = useRef(onFrame);
  frame.current = onFrame;
  const key = `${candidates.map((p) => p.map((v) => v.toFixed(4)).join(',')).join(';')}|${rules.join(',')}|${sigma}|${maxRes}`;

  useEffect(() => {
    const levels = [12, 24, 48, 96, 144, 200].filter((r) => r <= maxRes);
    const ev = makeYeeEvaluator(candidates, OFFSETS, sigma);
    const colours = candidates.map((_, i) => regionColour(i));
    const bright = candidates.map((_, i) => regionColour(i, 1));
    const faint = candidates.map((_, i) => regionColour(i, 0.22));
    const keep = (list: (HTMLCanvasElement | null)[] | undefined) => (list && list.length === rules.length ? list : rules.map(() => null));
    const j: YeeJob = { done: keep(job.current?.done), doneDiff: keep(job.current?.doneDiff), work: [], workDiff: [], row: 0, level: 0, levels, finished: false };
    let images: ImageData[] = [];
    let diffs: ImageData[] = [];
    const startLevel = () => {
      const res = levels[j.level];
      j.work = rules.map(() => makeCanvas(res));
      j.workDiff = rules.map(() => makeCanvas(res));
      images = j.work.map((c) => c.getContext('2d')!.createImageData(res, res));
      diffs = j.workDiff.map((c) => c.getContext('2d')!.createImageData(res, res));
      j.row = 0;
    };
    startLevel();
    job.current = j;
    let id = 0;
    const tick = () => {
      const t0 = performance.now();
      const res = levels[j.level];
      while (j.row < res && performance.now() - t0 < BUDGET_MS) {
        const y = 1 - ((j.row + 0.5) * 2) / res;
        for (let col = 0; col < res; col++) {
          ev.tally(-1 + ((col + 0.5) * 2) / res, y);
          const o = (j.row * res + col) * 4;
          const ref = ev.winner('condorcet');
          rules.forEach((rule, k) => {
            const w = rule === 'condorcet' ? ref : ev.winner(rule);
            const [r, g, b] = colours[w];
            const d = images[k].data;
            d[o] = r;
            d[o + 1] = g;
            d[o + 2] = b;
            d[o + 3] = 255;
            const [dr, dg, db] = w === ref ? faint[w] : bright[w];
            const e = diffs[k].data;
            e[o] = dr;
            e[o + 1] = dg;
            e[o + 2] = db;
            e[o + 3] = 255;
          });
        }
        j.row++;
      }
      j.work.forEach((c, k) => c.getContext('2d')!.putImageData(images[k], 0, 0));
      j.workDiff.forEach((c, k) => c.getContext('2d')!.putImageData(diffs[k], 0, 0));
      if (j.row >= res) {
        j.done = [...j.work];
        j.doneDiff = [...j.workDiff];
        if (j.level + 1 < levels.length) {
          j.level++;
          startLevel();
        } else j.finished = true;
      }
      frame.current();
      if (!j.finished) id = requestAnimationFrame(tick);
    };
    id = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(id);
    // the key captures candidates, rules, sigma and resolution
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);

  return job;
}

/** An equal-aspect view of the issue square with a small margin. */
export function squareView(width: number, height: number): PlotView {
  return makeView({ xMin: -1.04, xMax: 1.04, yMin: -1.04, yMax: 1.04 }, width, height, { equal: true });
}

/**
 * Paint one rule's map into the view: the last finished resolution, then
 * the rows already refined at the next one on top.
 */
export function drawYee(ctx: CanvasRenderingContext2D, view: PlotView, job: YeeJob | null, k: number, diff = false) {
  const x0 = view.sx(-1);
  const y0 = view.sy(1);
  const size = view.sx(1) - x0;
  ctx.fillStyle = '#11112a';
  ctx.fillRect(x0, y0, size, size);
  if (!job) return;
  const done = (diff ? job.doneDiff : job.done)[k];
  ctx.imageSmoothingEnabled = (done?.width ?? 0) >= 96;
  if (done) ctx.drawImage(done, x0, y0, size, size);
  const work = (diff ? job.workDiff : job.work)[k];
  if (work && job.row > 0 && !job.finished) {
    const res = work.width;
    ctx.imageSmoothingEnabled = res >= 96;
    ctx.drawImage(work, 0, 0, res, job.row, x0, y0, size, (size * job.row) / res);
  }
  ctx.imageSmoothingEnabled = true;
  ctx.strokeStyle = 'rgba(203, 213, 225, 0.25)';
  ctx.lineWidth = 1;
  ctx.strokeRect(x0 + 0.5, y0 + 0.5, size - 1, size - 1);
}

/** Candidates on top of a map, with a dark halo so they read on any colour. */
export function drawCandidates(ctx: CanvasRenderingContext2D, view: PlotView, candidates: readonly Point[], selected = -1, r = 11) {
  candidates.forEach(([x, y], i) => drawCandidate(ctx, view.sx(x), view.sy(y), i, { r, selected: i === selected }));
}

/** Dark page background behind a map. */
export function clearMap(ctx: CanvasRenderingContext2D, width: number, height: number) {
  ctx.fillStyle = ECON.background;
  ctx.fillRect(0, 0, width, height);
}

/** Starting layouts that show off particular failures. */
export const LAYOUTS: { id: string; name: string; candidates: Point[] }[] = [
  { id: 'triangle', name: 'Three apart', candidates: [[-0.5, -0.35], [0.5, -0.35], [0, 0.5]] },
  { id: 'clones', name: 'Spoiler', candidates: [[-0.4, 0], [0.25, 0.05], [0.25, -0.05]] },
  { id: 'squeeze', name: 'Centre squeeze', candidates: [[-0.3, 0], [0, 0.04], [0.3, 0]] },
  { id: 'five', name: 'Five candidates', candidates: [[-0.55, 0.4], [0.5, 0.45], [0.05, -0.05], [-0.45, -0.55], [0.55, -0.5]] },
];
