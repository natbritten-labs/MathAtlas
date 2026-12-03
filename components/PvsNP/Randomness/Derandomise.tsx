'use client';

import React, { useMemo, useRef, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoNote, DemoStat, OptionGroup } from '@/components/shared/DemoControls';
import {
  CURVE_DEGREE,
  DERANDOMISATION_INPUTS,
  SAMPLE_SIZE,
  SEED_COUNT,
  TEST_STREAM_LENGTH,
  TEST_THRESHOLD,
  advanceCurveSolver,
  coinRowOutcomes,
  createCurveSolver,
  curveCoefficients,
  curveExpr,
  curveInput,
  generatorBytes,
  generatorPoint,
  generatorReport,
  majorityIsWrong,
  schwartzZippelBound,
  seedOutcomes,
  type CurveSolver,
  type GeneratorId,
  type IdentityInput,
} from '@/lib/pnp/randomized';
import { INK, disc, label, useCanvas, useChunkedLoop } from '../shared/canvas';
import { grouped, probability } from './shared';

/**
 * Derandomisation by enumeration. The identity test reads two random bytes
 * x and y. Trying all 65,536 pairs and taking the majority is deterministic
 * but slow; trying only the 256 outputs of a generator is fast, and is right
 * exactly when the generator's outputs do not all land where the test is
 * fooled. One input is built to fool each of the two toy generators.
 */

const COINS = SAMPLE_SIZE * SAMPLE_SIZE;
const CELL = 9;
const GRID = 16 * CELL;
const STRIP = 48;

const GENERATORS: ReadonlyArray<{ id: GeneratorId; name: string; detail: string }> = [
  { id: 'lcg-low', name: 'Weak generator', detail: 'low byte of a 16-bit linear congruential generator' },
  { id: 'xorshift', name: 'Better generator', detail: 'high byte of a 16-bit xorshift' },
];

interface Enumeration {
  input: IdentityInput;
  /** Rows of the 256 × 256 square finished so far. */
  rows: number;
  grid: Uint8Array;
  fooled: number;
}

const newEnumeration = (input: IdentityInput): Enumeration => ({ input, rows: 0, grid: new Uint8Array(COINS), fooled: 0 });

export function Derandomise() {
  const [inputs, setInputs] = useState<readonly IdentityInput[]>(DERANDOMISATION_INPUTS);
  const [inputId, setInputId] = useState('against-lcg');
  const [shown, setShown] = useState<GeneratorId | 'none'>('lcg-low');
  const [building, setBuilding] = useState<number | null>(null);
  const input = inputs.find((candidate) => candidate.id === inputId) ?? inputs[0];

  const enumRef = useRef<Enumeration | null>(null);
  if (enumRef.current === null) enumRef.current = newEnumeration(input);
  const solverRef = useRef<CurveSolver | null>(null);
  const imageRef = useRef<HTMLCanvasElement | null>(null);
  const [progress, setProgress] = useState({ rows: 0, fooled: 0, grid: enumRef.current.grid });
  const [running, setRunning] = useState(true);

  const enumerate = (next: IdentityInput) => {
    const job = newEnumeration(next);
    enumRef.current = job;
    setProgress({ rows: 0, fooled: 0, grid: job.grid });
    setRunning(true);
  };

  useChunkedLoop(
    (budgetMs) => {
      const start = performance.now();
      const within = () => performance.now() - start < budgetMs;
      const solver = solverRef.current;
      if (solver) {
        let more = true;
        while (more && within()) more = advanceCurveSolver(solver, 2);
        setBuilding(solver.done);
        if (more) return true;
        const built = curveInput(curveExpr(solver, curveCoefficients(solver)));
        solverRef.current = null;
        setBuilding(null);
        setInputs((old) => [...old.filter((candidate) => candidate.id !== built.id), built]);
        setInputId(built.id);
        const job = newEnumeration(built);
        enumRef.current = job;
        setProgress({ rows: 0, fooled: 0, grid: job.grid });
        return true;
      }
      const job = enumRef.current;
      if (!job) return false;
      while (job.rows < SAMPLE_SIZE && within()) {
        const row = coinRowOutcomes(job.input, job.rows);
        job.grid.set(row, job.rows * SAMPLE_SIZE);
        for (const outcome of row) job.fooled += outcome;
        job.rows++;
      }
      setProgress({ rows: job.rows, fooled: job.fooled, grid: job.grid });
      return job.rows < SAMPLE_SIZE;
    },
    running,
    { budgetMs: 8, onDone: () => setRunning(false) },
  );

  const build = () => {
    solverRef.current = createCurveSolver(Array.from({ length: SEED_COUNT }, (_, seed) => generatorPoint('xorshift', seed)));
    setBuilding(0);
    setRunning(true);
  };

  const outcomes = useMemo(
    () => GENERATORS.map(({ id }) => seedOutcomes(input, id)),
    [input],
  );
  const wrongSeeds = outcomes.map((list) => list.reduce((total, outcome) => total + outcome, 0));
  const wrongMajority = outcomes.map(majorityIsWrong);
  const reports = useMemo(() => GENERATORS.map(({ id }) => generatorReport(id)), []);
  const strips = useMemo(() => GENERATORS.map(({ id }) => generatorBytes(id, 1, STRIP).map((byte) => byte & 1)), []);
  const points = useMemo(
    () => (shown === 'none' ? [] : Array.from({ length: SEED_COUNT }, (_, seed) => generatorPoint(shown, seed))),
    [shown],
  );
  const complete = progress.rows >= SAMPLE_SIZE;
  const bound = schwartzZippelBound(input.degree, SAMPLE_SIZE);
  const hasCurve = inputs.some((candidate) => candidate.id === 'against-xorshift');

  const canvasRef = useCanvas(
    (ctx, width, height) => {
      const wide = height < 450;
      const size = wide ? Math.max(120, Math.min(288, height - 62, width - 2 * GRID - 100)) : Math.min(288, width - 32);
      const sx = wide ? 20 : (width - size) / 2;
      const sy = 30;

      // The square of all coin sequences: x across, y up.
      if (!imageRef.current) {
        imageRef.current = document.createElement('canvas');
        imageRef.current.width = SAMPLE_SIZE;
        imageRef.current.height = SAMPLE_SIZE;
      }
      const offscreen = imageRef.current.getContext('2d');
      if (offscreen) {
        const image = offscreen.createImageData(SAMPLE_SIZE, SAMPLE_SIZE);
        for (let y = 0; y < SAMPLE_SIZE; y++) {
          for (let x = 0; x < SAMPLE_SIZE; x++) {
            const at = 4 * ((SAMPLE_SIZE - 1 - y) * SAMPLE_SIZE + x);
            const fooled = progress.grid[y * SAMPLE_SIZE + x] === 1;
            const pending = y >= progress.rows;
            image.data[at] = fooled ? 251 : pending ? 10 : 24;
            image.data[at + 1] = fooled ? 113 : pending ? 10 : 30;
            image.data[at + 2] = fooled ? 133 : pending ? 26 : 62;
            image.data[at + 3] = 255;
          }
        }
        offscreen.putImageData(image, 0, 0);
        ctx.imageSmoothingEnabled = false;
        ctx.drawImage(imageRef.current, sx, sy, size, size);
      }
      ctx.strokeStyle = INK.axis;
      ctx.lineWidth = 1;
      ctx.strokeRect(sx - 0.5, sy - 0.5, size + 1, size + 1);
      for (const [x, y] of points) disc(ctx, sx + ((x + 0.5) / SAMPLE_SIZE) * size, sy + size - ((y + 0.5) / SAMPLE_SIZE) * size, 1.8, INK.coin);
      label(ctx, `Every coin sequence: ${grouped(COINS)} points (x, y)`, sx, 14, INK.text);
      label(
        ctx,
        complete ? `${grouped(progress.fooled)} fool the test (${probability(progress.fooled / COINS)})` : `trying row ${progress.rows} of ${SAMPLE_SIZE}…`,
        sx,
        sy + size + 14,
        INK.hard,
      );

      // One cell per seed for each generator.
      const gy = wide ? sy + 24 : sy + size + 58;
      const gx = wide ? sx + size + 44 : (width - 2 * GRID - 20) / 2;
      const gap = wide ? 32 : 20;
      GENERATORS.forEach((generator, g) => {
        const x0 = gx + g * (GRID + gap);
        label(ctx, generator.name, x0, gy - 24, INK.text);
        label(ctx, `${SEED_COUNT} seeds`, x0, gy - 9, INK.dim);
        for (let seed = 0; seed < SEED_COUNT; seed++) {
          ctx.fillStyle = outcomes[g][seed] ? INK.hard : INK.yesSoft;
          ctx.fillRect(x0 + (seed % 16) * CELL, gy + Math.floor(seed / 16) * CELL, CELL - 1, CELL - 1);
        }
        label(ctx, `${wrongSeeds[g]} of ${SEED_COUNT} wrong`, x0, gy + GRID + 12, wrongSeeds[g] > 0 ? INK.hard : INK.yes);
        label(ctx, wrongMajority[g] ? 'majority: wrong' : 'majority: right', x0, gy + GRID + 28, wrongMajority[g] ? INK.hard : INK.yes);
      });
    },
    [progress, points, outcomes, complete],
  );

  return (
    <>
      <div className="border-t px-4 pb-1 pt-4">
        <h3 className="text-sm font-semibold text-foreground">Doing without the coins</h3>
        <p className="mt-1 text-xs text-muted-foreground">
          The identity test draws two random bytes, x and y. Try every possibility and take the majority, and no coins
          are needed. Choose an input, then build one against the better generator.
        </p>
      </div>
      <div style={{ background: INK.background }}>
        <canvas
          ref={canvasRef}
          className="block h-[560px] w-full lg:h-[350px]"
          role="img"
          aria-label={`For the input ${input.name}: ${
            complete ? `${grouped(progress.fooled)} of ${grouped(COINS)} coin sequences fool the identity test` : 'the coin sequences are still being tried'
          }. The weak generator is wrong on ${wrongSeeds[0]} of ${SEED_COUNT} seeds and the better generator on ${wrongSeeds[1]}.`}
        />
      </div>
      <DemoControls>
        <div className="space-y-2">
          <div className="text-xs text-muted-foreground">Input: are these two sides the same polynomial?</div>
          <OptionGroup
            options={inputs.map((candidate) => ({ value: candidate.id, label: candidate.name }))}
            value={input.id}
            onValueChange={(id) => {
              setInputId(id);
              enumerate(inputs.find((candidate) => candidate.id === id) ?? inputs[0]);
            }}
            aria-label="Input to the identity test"
          />
          <div className="rounded-md border px-2 py-1.5 font-mono text-xs" style={{ background: INK.background, color: INK.text }}>
            <div className="break-words">{input.leftLabel}</div>
            <div className="break-words" style={{ color: INK.dim }}>
              against
            </div>
            <div className="break-words">{input.rightLabel}</div>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-x-4 gap-y-3">
          <ActionButton primary onClick={build} disabled={hasCurve || building !== null}>
            {hasCurve ? 'Input against the better generator: built' : 'Build an input against the better generator'}
          </ActionButton>
          {building !== null && (
            <span className="text-xs text-muted-foreground" aria-live="polite">
              Fitting a curve through its outputs: {building} of {SEED_COUNT} points…
            </span>
          )}
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs text-muted-foreground">Mark on the square the outputs of</span>
          <OptionGroup
            options={[
              { value: 'lcg-low', label: 'the weak generator' },
              { value: 'xorshift', label: 'the better generator' },
              { value: 'none', label: 'neither' },
            ]}
            value={shown}
            onValueChange={setShown}
            aria-label="Generator whose outputs are marked"
          />
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat
            value={complete ? probability(progress.fooled / COINS) : '…'}
            label={`of all coin sequences fool the test (the lemma allows ${input.identical ? '0' : probability(bound)})`}
            tone="rose"
          />
          <DemoStat value={`${wrongSeeds[0]} / ${SEED_COUNT}`} label="seeds of the weak generator give the wrong answer" tone="rose" alarming={wrongMajority[0]} />
          <DemoStat value={`${wrongSeeds[1]} / ${SEED_COUNT}`} label="seeds of the better generator give the wrong answer" tone="emerald" alarming={wrongMajority[1]} />
          <DemoStat value={`${grouped(COINS)} → ${SEED_COUNT}`} label="runs of the test: every coin sequence, or every seed" tone="cyan" />
        </div>
        <DemoCallout tone={wrongMajority[0] || wrongMajority[1] ? 'rose' : 'emerald'}>
          {input.identical ? (
            <>
              The two sides are identical, and the test never errs on identical sides, whatever its coins. Every run says
              “identical”, with real coins or fake ones.
            </>
          ) : wrongMajority[0] && !wrongMajority[1] ? (
            <>
              With real coins the test is fooled only on the four rose lines. But consecutive outputs of the weak
              generator always satisfy x + 3y = 75 modulo 256, which puts all {SEED_COUNT} of its points on those lines.
              The deterministic algorithm built from it answers “identical”, and is <strong>wrong</strong>. The better
              generator’s points miss the lines, and its majority is right.
            </>
          ) : wrongMajority[1] ? (
            <>
              The better generator falls too. A curve of degree {CURVE_DEGREE} has more coefficients than the generator
              has seeds, so some such curve passes through every one of its {SEED_COUNT} outputs, and this input adds
              that curve to one side. Real coins are still fooled rarely. With only {SEED_COUNT} seeds, any generator at
              all can be beaten this way.
            </>
          ) : (
            <>
              The two sides differ, and all three majorities say so: over every coin sequence, and over the{' '}
              {SEED_COUNT} seeds of either generator. For this input, {SEED_COUNT} runs do the work of {grouped(COINS)}.
            </>
          )}
        </DemoCallout>

        <div className="overflow-x-auto rounded-md border">
          <table className="w-full min-w-[560px] text-left text-xs">
            <caption className="sr-only">Three statistical tests on {grouped(TEST_STREAM_LENGTH)} bytes from each generator</caption>
            <thead className="text-muted-foreground">
              <tr className="border-b">
                <th className="px-2 py-1.5 font-medium">Generator</th>
                <th className="px-2 py-1.5 font-medium">Lowest bit of its first {STRIP} bytes</th>
                <th className="px-2 py-1.5 font-medium">Frequency</th>
                <th className="px-2 py-1.5 font-medium">Runs</th>
                <th className="px-2 py-1.5 font-medium">Pairs</th>
                <th className="px-2 py-1.5 font-medium">Verdict</th>
              </tr>
            </thead>
            <tbody>
              {GENERATORS.map((generator, g) => {
                const report = reports[g];
                const cell = (z: number) => (
                  <td className="px-2 py-1.5 font-mono tabular-nums" style={{ color: Math.abs(z) > TEST_THRESHOLD ? INK.hard : INK.yes }}>
                    {Math.abs(z) < 0.05 ? '' : z > 0 ? '+' : '−'}
                    {Math.abs(z) > 999 ? '> 999' : Math.abs(z).toFixed(1)}
                  </td>
                );
                return (
                  <tr key={generator.id} className="border-b last:border-b-0">
                    <th className="px-2 py-1.5 font-medium text-foreground">
                      {generator.name}
                      <div className="font-normal text-muted-foreground">{generator.detail}</div>
                    </th>
                    <td className="px-2 py-1.5">
                      <div className="flex" role="img" aria-label={`Lowest bits: ${strips[g].join('')}`}>
                        {strips[g].map((bit, i) => (
                          <span key={i} className="h-4 w-[5px]" style={{ background: bit ? INK.coin : 'rgba(163, 230, 53, 0.15)' }} />
                        ))}
                      </div>
                    </td>
                    {cell(report.frequency)}
                    {cell(report.runs)}
                    {cell(report.serial)}
                    <td className="px-2 py-1.5 font-medium" style={{ color: report.fails ? INK.hard : INK.yes }}>
                      {report.fails ? 'fails' : 'passes'}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        <DemoNote>
          The square has one pixel for each pair of bytes (x across, y up): rose where the test wrongly says
          “identical”. Lime dots are the {SEED_COUNT} points a generator can produce, one per 8-bit seed. In the seed
          grids, emerald is a right answer and rose a wrong one. The table tests the share of 1 bits, the number of runs in the lowest
          bit, and how evenly pairs of successive bytes fill a 16 × 16 table, each in standard deviations from what
          true coins would give, on {grouped(TEST_STREAM_LENGTH)} bytes; beyond {TEST_THRESHOLD} counts as a
          failure. “Better” means only better against these three tests and these inputs. Both generators are toys with
          8-bit seeds, and neither is proved to fool every efficient algorithm; no generator is, without an unproved
          hardness assumption. The test’s arithmetic is modulo 1,000,003.
        </DemoNote>
      </DemoControls>
    </>
  );
}
