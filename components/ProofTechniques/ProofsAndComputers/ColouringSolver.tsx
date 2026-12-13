'use client';

import React, { useMemo, useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { type ColouringProblem, type SolverState, DEMO_MAX_WORK, colouringFrom, createSolver, monochromaticTriple, pythagoreanProblem, runSolver, schurProblem } from '@/lib/proofs/sat';
import { INK, colourOf } from '../shared/palette';
import { useChunkedRun } from '../shared/useChunkedRun';

/**
 * A SAT solver run live on two colouring problems: Pythagorean triples with two colours, and
 * Schur's x + y = z with k colours. A colouring found is checked again, independently, triple
 * by triple; an impossibility is the search running out, and the size of that search is the
 * size of the proof. The work is capped, and the cap is reported when it is hit.
 */

type Kind = 'pythagorean' | 'schur';
const KINDS = [
  { value: 'pythagorean' as Kind, label: 'Pythagorean triples, 2 colours' },
  { value: 'schur' as Kind, label: 'x + y = z, k colours' },
];
const CHUNK = 400_000;
const MAX_WORK = DEMO_MAX_WORK;
const SCHUR_NUMBERS: Record<number, number> = { 1: 1, 2: 4, 3: 13, 4: 44, 5: 160 };
const PYTHAGOREAN_COLOURS = [INK.second, INK.step];

type Job = { problem: ColouringProblem; solver: SolverState; started: number; elapsed: number };
const advance = (job: Job): Job => {
  runSolver(job.solver, CHUNK);
  return { ...job, elapsed: Date.now() - job.started };
};
const running = (job: Job) => job.solver.status === 'running';

const fmtInt = (n: number) => n.toLocaleString('en-US');

/** The numbers 1 … n as a strip of cells, coloured once a colouring is found. Memoised: it can hold 7,825 cells. */
const Strip = React.memo(function Strip({ n, kind, colours, dim, label }: { n: number; kind: Kind; colours: string; dim: boolean; label: string }) {
  const colouring = colours ? colours.split(',').map(Number) : null;
  const cols = n <= 100 ? 20 : n <= 400 ? 40 : 100;
  const rows = Math.ceil(n / cols);
  const cell = 380 / cols;
  const height = rows * cell + 8;
  const gap = cols > 40 ? 0.4 : 1.5;
  const fill = (i: number) => (!colouring ? INK.panel : kind === 'pythagorean' ? PYTHAGOREAN_COLOURS[colouring[i]] : colourOf(colouring[i]));
  return (
    <svg viewBox={`0 0 400 ${height}`} width="100%" role="img" aria-label={label}>
      {Array.from({ length: n }, (_, j) => (
        <rect key={j} x={10 + (j % cols) * cell} y={4 + Math.floor(j / cols) * cell} width={cell - gap} height={cell - gap} fill={fill(j + 1)} opacity={dim ? 0.4 : 1} />
      ))}
      {n <= 100 &&
        Array.from({ length: n }, (_, j) => (
          <text key={`t${j}`} x={10 + (j % cols) * cell + (cell - gap) / 2} y={4 + Math.floor(j / cols) * cell + cell / 2 + 2.5} fontSize={8} textAnchor="middle" fill={colouring ? INK.background : INK.dim}>
            {j + 1}
          </text>
        ))}
    </svg>
  );
});

export function ColouringSolver() {
  const [kind, setKind] = useState<Kind>('pythagorean');
  const [pn, setPn] = useState(1000);
  const [sn, setSn] = useState(13);
  const [k, setK] = useState(3);
  const n = kind === 'pythagorean' ? pn : sn;

  const start = useMemo<Job>(() => {
    const problem = kind === 'pythagorean' ? pythagoreanProblem(pn) : schurProblem(sn, k);
    return { problem, solver: createSolver(problem.cnf, MAX_WORK, kind === 'schur'), started: Date.now(), elapsed: 0 };
  }, [kind, pn, sn, k]);
  const job = useChunkedRun(start, advance, running);
  const solver = job?.solver ?? null;
  const status = solver?.status ?? 'running';
  const problem = start.problem;
  const colouring = status === 'sat' && solver ? colouringFrom(problem, solver) : null;
  const bad = colouring ? monochromaticTriple(problem.triples, colouring) : null;
  const known = kind === 'schur' ? SCHUR_NUMBERS[k] : 7824;

  return (
    <DemoFrame>
      <div className="p-2" style={{ background: INK.background }}>
        <Strip n={n} kind={kind} colours={colouring ? colouring.join(',') : ''} dim={status === 'unsat'} label={`The numbers 1 to ${n}. ${status === 'sat' ? 'Coloured with no monochromatic triple.' : status === 'unsat' ? 'No valid colouring exists.' : 'Searching.'}`} />
      </div>
      <DemoControls>
        <OptionGroup aria-label="Problem" options={KINDS} value={kind} onValueChange={setKind} />
        {kind === 'pythagorean' ? (
          <LabeledSlider label="Colour 1 to n, with n =" aria-label="n for Pythagorean triples" value={pn} min={5} max={7825} onValueChange={setPn} />
        ) : (
          <div className="grid gap-3 sm:grid-cols-2">
            <LabeledSlider label="Colours k" value={k} min={1} max={5} onValueChange={setK} />
            <LabeledSlider label="Colour 1 to n, with n =" aria-label="n for Schur triples" value={sn} min={1} max={170} onValueChange={setSn} />
          </div>
        )}
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={fmtInt(problem.triples.length)} label={kind === 'pythagorean' ? 'Triples a² + b² = c² up to n' : 'Triples x + y = z up to n'} />
          <DemoStat value={fmtInt(problem.cnf.clauses.length)} label="Clauses for the solver" />
          <DemoStat value={solver ? fmtInt(solver.stats.decisions) : '0'} label="Choices tried" />
          <DemoStat
            value={status === 'sat' ? 'colourable' : status === 'unsat' ? 'impossible' : status === 'capped' ? 'gave up' : 'searching…'}
            label="Result"
            tone={status === 'sat' ? 'emerald' : undefined}
            alarming={status === 'unsat' || status === 'capped'}
          />
        </div>
        <DemoCallout tone={status === 'sat' && !bad ? 'emerald' : status === 'unsat' ? 'rose' : status === 'capped' ? 'amber' : undefined}>
          {status === 'running' ? (
            <>
              Searching: {fmtInt(solver?.stats.decisions ?? 0)} choices and {fmtInt(solver?.stats.conflicts ?? 0)} dead ends so far.
            </>
          ) : status === 'sat' ? (
            bad ? (
              <>The checker found a monochromatic triple {bad.join(', ')}: the solver’s answer is wrong.</>
            ) : (
              <>
                Colourable. The colouring above was checked again, separately from the solver, against all {fmtInt(problem.triples.length)} triples: none is a single colour. A “yes” comes
                with a certificate anyone can check quickly.{' '}
                {kind === 'pythagorean'
                  ? `Every n up to 7824 is colourable (Heule, Kullmann and Marek, 2016); this solver finds colourings up to about 4,000 within its cap.`
                  : n === known
                    ? `n = ${known} is the largest that works for ${k} colour${k === 1 ? '' : 's'}: S(${k}) = ${known}. Try n = ${known + 1}.`
                    : ''}
              </>
            )
          ) : status === 'unsat' ? (
            <>
              Impossible: the search tried every way of colouring and each ran into a single-coloured triple, after {fmtInt(solver!.stats.decisions)} choices and{' '}
              {fmtInt(solver!.stats.conflicts)} dead ends. There is no short certificate for “no”: the proof is the whole search, and checking it means redoing it or reading a record of it.{' '}
              {kind === 'schur' && n === known + 1 ? `This proves S(${k}) = ${known}${k === 4 ? ', first done by Baumert by computer in 1965' : ''}.` : ''}
            </>
          ) : (
            <>
              The solver gave up after {fmtInt(MAX_WORK)} steps of work without an answer. That is not evidence either way.{' '}
              {kind === 'pythagorean'
                ? n === 7825
                  ? 'At n = 7825 no colouring exists, but proving it took Heule, Kullmann and Marek about two days on some 800 processor cores and produced a 200-terabyte proof.'
                  : 'Colourings exist for every n up to 7824; finding them takes a better solver than this one.'
                : `For ${k} colours the answer is known: S(${k}) = ${known}${k === 5 ? ', proved by Heule in 2017 with a two-petabyte proof' : ''}.`}
            </>
          )}
        </DemoCallout>
        <DemoNote>
          The solver is plain DPLL (1962): choose, propagate forced values, back up on a dead end. It runs in chunks between frames and stops after {fmtInt(MAX_WORK)} steps. Swapping the
          colours turns one solution into another, so one number’s colour is fixed at the start.
          {job ? ` Last run: ${(job.elapsed / 1000).toFixed(1)} s.` : ''}
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
