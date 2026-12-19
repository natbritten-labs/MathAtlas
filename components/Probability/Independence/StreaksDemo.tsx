'use client';

import React, { useMemo, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat } from '@/components/shared/DemoControls';
import { flips, longestRun, longestRunDistribution, parseFlips, switchCount } from '@/lib/probability/independence';
import { mulberry32 } from '@/lib/probability/random';
import { BarChart, ChartPanel, Legend } from '../shared/charts';
import { INK } from '../shared/palette';
import { pct } from '../shared/format';

/**
 * Made-up coin sequences give themselves away: people avoid long runs and switch between heads
 * and tails too often. Type your own sequence and compare its longest run and its number of
 * switches with a real random one and with the exact distribution for that many flips.
 */

/** A sequence written the way people tend to write "random" ones: short runs, lots of switching. */
const MADE_UP =
  'HTHHTHTTHTHHTTHTHTHHTHTTHHTHTHTTHTHHTHTTHTHHTTHTHTHTTHHTHTHTHHTTHTHTHHTHTTHTHTHHTTHTHTTHTHHTHTHTTH';

const show = (seq: readonly boolean[]) => seq.map((h) => (h ? 'H' : 'T')).join('');

export function StreaksDemo() {
  const [text, setText] = useState(MADE_UP);
  const [seed, setSeed] = useState(1);
  const parsed = parseFlips(text);
  const yours = 'flips' in parsed ? parsed.flips : null;
  const n = yours?.length ?? 100;
  const random = useMemo(() => flips(mulberry32(seed * 977), n), [seed, n]);
  const dist = useMemo(() => longestRunDistribution(n, 16), [n]);

  const yourRun = yours ? longestRun(yours) : 0;
  const randomRun = longestRun(random);
  const yourSwitches = yours ? switchCount(yours) : 0;
  const randomSwitches = switchCount(random);
  const atMost = (L: number) => dist.slice(0, Math.max(0, L)).reduce((a, b) => a + b, 0);
  const expectedSwitches = (n - 1) / 2;
  const sdSwitches = Math.sqrt(n - 1) / 2;

  let callout: string;
  if (!yours) callout = 'Type a sequence of H and T to test it.';
  else if (n < 20) callout = 'With so few flips almost anything is plausible. Type at least twenty.';
  else {
    const z = (yourSwitches - expectedSwitches) / sdSwitches;
    callout = `Your ${n} flips have a longest run of ${yourRun} and switch ${yourSwitches} times. A fair coin has a longest run of ${yourRun} or less with probability ${pct(atMost(yourRun))}, and switches about ${expectedSwitches.toFixed(1)} ± ${sdSwitches.toFixed(1)} times. `;
    if (atMost(yourRun) < 0.05 || Math.abs(z) > 2.5)
      callout += `${Math.abs(z) > 2.5 ? `That many switches is ${Math.abs(z).toFixed(1)} standard deviations ${z > 0 ? 'above' : 'below'} what a coin does. ` : ''}This looks made up: real randomness is streakier than people expect.`;
    else callout += 'Nothing here gives it away. It could have come from a coin.';
  }

  return (
    <DemoFrame>
      <ChartPanel>
        <BarChart
          labels={dist.map((_, i) => (i === dist.length - 1 ? `${i + 1}+` : String(i + 1)))}
          exact={dist}
          highlight={(i) => i + 1 === yourRun || (i === dist.length - 1 && yourRun >= dist.length)}
          highlightColour={INK.pick}
          xLabel={`longest run in ${n} fair flips`}
          yLabel="probability"
          label={`Exact distribution of the longest run in ${n} fair coin flips, with your sequence's longest run highlighted.`}
        />
        <Legend
          items={[
            { colour: INK.exact, label: 'exact distribution' },
            { colour: INK.pick, label: `your longest run (${yourRun})` },
          ]}
        />
        <p className="mt-2 break-all font-mono text-xs" style={{ color: INK.sim }}>
          random: {show(random)}
        </p>
      </ChartPanel>
      <DemoControls>
        <label className="block text-xs text-muted-foreground">
          Your sequence (H and T, up to 400)
          <textarea
            className="mt-1 block h-20 w-full rounded-md border bg-background px-2 py-1 font-mono text-base sm:text-sm text-foreground"
            value={text}
            spellCheck={false}
            onChange={(e) => setText(e.target.value)}
            aria-invalid={'error' in parsed ? true : undefined}
          />
          {'error' in parsed && (
            <span className="mt-1 block text-xs" style={{ color: INK.fail }}>
              {parsed.error[0].toUpperCase() + parsed.error.slice(1)}.
            </span>
          )}
        </label>
        <div className="flex flex-wrap gap-2">
          <ActionButton onClick={() => setText(MADE_UP)}>A made-up sequence</ActionButton>
          <ActionButton onClick={() => setText(show(random))}>Use the random one</ActionButton>
          <ActionButton onClick={() => setSeed((s) => s + 1)}>New random flips</ActionButton>
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={yourRun} label="your longest run" tone="orange" />
          <DemoStat value={yourSwitches} label="your switches" tone="orange" />
          <DemoStat value={randomRun} label="random longest run" />
          <DemoStat value={randomSwitches} label="random switches" />
        </div>
        <DemoCallout>{callout}</DemoCallout>
        <DemoNote>
          The distribution is exact: a run of length L among n flips is a run of L − 1 “same as before” among the n − 1 comparisons, counted by dynamic programming. The
          last bar collects runs of 16 or more.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
