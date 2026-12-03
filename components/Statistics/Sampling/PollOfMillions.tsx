'use client';

import React, { useMemo, useRef, useState } from 'react';
import {
  ActionButton,
  DemoCallout,
  DemoControls,
  DemoFrame,
  DemoNote,
  LabeledSlider,
  OptionGroup,
  ToggleButton,
} from '@/components/shared/DemoControls';
import { mulberry32, type Rng } from '@/lib/statistics/random';
import {
  mailInExpected,
  mailInPoll,
  makeElectorate,
  randomPoll,
  type Electorate,
  type MailInDesign,
  type PollResult,
} from '@/lib/statistics/sampling';
import { GROUP, INK, disc, label, useAnimationLoop, useCanvas } from '../shared/canvas';
import { approxCount, clamp, count, percent, signedPoints } from './shared';

/**
 * The reader is the pollster. One method asks a modest random sample; the
 * other mails ballots to a list that over-represents wealthier households and
 * counts whatever comes back. The truth stays hidden until it is revealed.
 */

type Method = 'random' | 'mail';

const VOTERS = 40_000_000;
const COLS = 400;
const ROWS = 250;
const MAP_HEIGHT = 206;
const STRIP_HEIGHT = 306;
const PAD = 16;
const MAP = { top: 30, bottom: 172 };
const BAND: Record<Method, { top: number; bottom: number }> = {
  random: { top: 30, bottom: 128 },
  mail: { top: 170, bottom: 268 },
};
const ROWS_SHOWN = 30;
const MAX_POLLS = 400;
const MAX_DOTS = 1500;
const PLAY_INTERVAL = 0.09;

interface Series {
  rng: Rng;
  polls: PollResult[];
}

function startSeries(seed: number, first: (rng: Rng) => PollResult): Series {
  const rng = mulberry32(seed);
  return { rng, polls: [first(rng)] };
}

/** 100,000 specks: grey while the truth is hidden, in the candidates' colours once revealed. */
function makeTexture(e: Electorate, revealed: boolean): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = COLS;
  canvas.height = ROWS;
  const ctx = canvas.getContext('2d');
  if (!ctx) return canvas;
  const image = ctx.createImageData(COLS, ROWS);
  const rng = mulberry32(40);
  const boundary = COLS * (1 - e.wealthyShare);
  for (let i = 0; i < COLS * ROWS; i++) {
    const wealthy = i % COLS >= boundary;
    const forA = rng() < (wealthy ? e.supportWealthy : e.supportOthers);
    const shade = rng() < 0.5 ? 30 : 44;
    const rgb = revealed ? (forA ? [22, 76, 102] : [108, 62, 24]) : [shade, shade + 4, shade + 16];
    image.data[4 * i] = rgb[0];
    image.data[4 * i + 1] = rgb[1];
    image.data[4 * i + 2] = rgb[2];
    image.data[4 * i + 3] = 255;
  }
  ctx.putImageData(image, 0, 0);
  return canvas;
}

function roundTo2(v: number): number {
  const scale = 10 ** (Math.floor(Math.log10(v)) - 1);
  return Math.round(v / scale) * scale;
}

function covers(poll: PollResult, truth: number): boolean {
  return Math.abs(poll.estimate - truth) <= poll.margin;
}

export function PollOfMillions() {
  const [support, setSupport] = useState(0.61);
  const [revealed, setRevealed] = useState(false);
  const [n, setN] = useState(1000);
  const [mailedExp, setMailedExp] = useState(7);
  const [listTilt, setListTilt] = useState(4);
  const [replyA, setReplyA] = useState(0.22);
  const [replyB, setReplyB] = useState(0.26);
  const [focus, setFocus] = useState<Method>('mail');
  const [playing, setPlaying] = useState(false);
  const [epoch, setEpoch] = useState(0);
  const [, setTick] = useState(0);

  const electorate = useMemo(() => makeElectorate(support), [support]);
  const design = useMemo<MailInDesign>(
    () => ({ mailed: roundTo2(10 ** mailedExp), listTilt, replyRateA: replyA, replyRateB: replyB }),
    [mailedExp, listTilt, replyA, replyB],
  );

  // each method keeps its own run of polls, restarted when its own settings change
  const random = useMemo(
    () => startSeries(1936 + epoch, (rng) => randomPoll(rng, electorate, n)),
    [electorate, n, epoch],
  );
  const mail = useMemo(
    () => startSeries(2400 + epoch, (rng) => mailInPoll(rng, electorate, design)),
    [electorate, design, epoch],
  );

  const pollOnce = (method: Method) => {
    const series = method === 'random' ? random : mail;
    if (series.polls.length >= MAX_POLLS) return;
    series.polls.push(method === 'random' ? randomPoll(series.rng, electorate, n) : mailInPoll(series.rng, electorate, design));
  };

  const clock = useRef(0);
  useAnimationLoop((dt) => {
    clock.current += dt;
    if (clock.current < PLAY_INTERVAL) return;
    clock.current = 0;
    pollOnce('random');
    pollOnce('mail');
    if (random.polls.length >= MAX_POLLS && mail.polls.length >= MAX_POLLS) setPlaying(false);
    setTick((t) => t + 1);
  }, playing);

  const expected = mailInExpected(electorate, design);
  const lastRandom = random.polls[random.polls.length - 1];
  const lastMail = mail.polls[mail.polls.length - 1];
  const shownPoll = focus === 'random' ? lastRandom : lastMail;
  const shownIndex = (focus === 'random' ? random : mail).polls.length;

  // ---- the electorate ---------------------------------------------------------
  const texture = useRef<{ key: string; canvas: HTMLCanvasElement } | null>(null);
  const mapRef = useCanvas(
    (ctx, width) => {
      const w = width - 2 * PAD;
      const key = `${support}|${revealed}`;
      if (!texture.current || texture.current.key !== key) {
        texture.current = { key, canvas: makeTexture(electorate, revealed) };
      }
      ctx.drawImage(texture.current.canvas, PAD, MAP.top, w, MAP.bottom - MAP.top);
      const boundary = PAD + w * (1 - electorate.wealthyShare);
      ctx.save();
      ctx.strokeStyle = INK.truth;
      ctx.setLineDash([5, 4]);
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(boundary, MAP.top - 4);
      ctx.lineTo(boundary, MAP.bottom);
      ctx.stroke();
      ctx.restore();
      ctx.strokeStyle = INK.axis;
      ctx.lineWidth = 1;
      ctx.strokeRect(PAD + 0.5, MAP.top + 0.5, w - 1, MAP.bottom - MAP.top - 1);
      label(ctx, `everyone else: ${percent(1 - electorate.wealthyShare, 0)}`, PAD, 14, INK.text);
      label(ctx, `wealthier: ${percent(electorate.wealthyShare, 0)}`, width - PAD, 14, INK.text, 'right');

      // the answers that came back, at most MAX_DOTS dots
      const poll = shownPoll;
      const dots = Math.min(poll.n, MAX_DOTS);
      const perDot = poll.n / Math.max(1, dots);
      const rng = mulberry32(7000 + shownIndex + (focus === 'mail' ? 500 : 0));
      const scatter = (x0: number, x1: number, stratum: { polled: number; forA: number }) => {
        const m = Math.round(stratum.polled / perDot);
        const forA = stratum.polled > 0 ? Math.round((m * stratum.forA) / stratum.polled) : 0;
        for (let i = 0; i < m; i++) {
          const x = x0 + 3 + rng() * (x1 - x0 - 6);
          const y = MAP.top + 3 + rng() * (MAP.bottom - MAP.top - 6);
          disc(ctx, x, y, dots > 600 ? 1.7 : 2.4, i < forA ? GROUP.a : GROUP.b);
        }
      };
      scatter(PAD, boundary, poll.others);
      scatter(boundary, PAD + w, poll.wealthy);
      const what = focus === 'random' ? 'Random sample' : 'Mail-in poll';
      const each = perDot <= 1.0001 ? 'one dot each' : `one dot ≈ ${count(roundTo2(perDot))} replies`;
      label(ctx, `${what}: ${count(poll.n)} answers, ${each}`, PAD, MAP.bottom + 18, INK.data);
    },
    [electorate, support, revealed, shownPoll, shownIndex, focus],
  );

  // ---- the polls, one row each ----------------------------------------------
  const visible = (series: Series) => series.polls.slice(-ROWS_SHOWN);
  const range = useMemo<[number, number]>(() => {
    let lo = 0.5;
    let hi = 0.5;
    for (const poll of [...visible(random), ...visible(mail)]) {
      lo = Math.min(lo, poll.estimate - poll.margin);
      hi = Math.max(hi, poll.estimate + poll.margin);
    }
    if (revealed) {
      lo = Math.min(lo, support);
      hi = Math.max(hi, support);
    }
    return [clamp(Math.floor((lo - 0.02) * 20) / 20, 0, 1), clamp(Math.ceil((hi + 0.02) * 20) / 20, 0, 1)];
    // the poll counts stand in for the contents of the two series
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [random, mail, random.polls.length, mail.polls.length, revealed, support]);

  const stripRef = useCanvas(
    (ctx, width) => {
      const w = width - 2 * PAD;
      const [lo, hi] = range;
      const x = (v: number) => PAD + ((v - lo) / (hi - lo)) * w;
      const bottom = BAND.mail.bottom;

      // shared axis: support for A, in percent
      const step = hi - lo > 0.45 ? 0.1 : 0.05;
      ctx.lineWidth = 1;
      for (let v = Math.ceil(lo / step - 1e-9) * step; v <= hi + 1e-9; v += step) {
        ctx.strokeStyle = INK.grid;
        ctx.beginPath();
        ctx.moveTo(x(v), BAND.random.top);
        ctx.lineTo(x(v), bottom);
        ctx.stroke();
        label(ctx, `${Math.round(v * 100)}%`, x(v), bottom + 14, INK.dim, 'center');
      }
      // the winning post
      ctx.strokeStyle = INK.axis;
      ctx.beginPath();
      ctx.moveTo(x(0.5), BAND.random.top);
      ctx.lineTo(x(0.5), bottom);
      ctx.stroke();
      label(ctx, 'B ahead ← 50% → A ahead', clamp(x(0.5), PAD + 80, width - PAD - 80), bottom + 30, INK.dim, 'center');

      const band = (method: Method, series: Series, title: string) => {
        const { top, bottom: base } = BAND[method];
        ctx.fillStyle = INK.panel;
        ctx.fillRect(PAD, top, w, base - top);
        label(ctx, title, PAD, top - 14, INK.text);
        const rows = visible(series);
        const gap = (base - top - 8) / ROWS_SHOWN;
        rows.forEach((poll, i) => {
          const y = top + 6 + i * gap;
          const newest = i === rows.length - 1;
          const colour = !revealed ? INK.estimate : covers(poll, support) ? INK.good : INK.bad;
          ctx.strokeStyle = colour;
          ctx.globalAlpha = newest ? 1 : 0.6;
          ctx.lineWidth = newest ? 2 : 1.2;
          ctx.beginPath();
          ctx.moveTo(x(poll.estimate - poll.margin), y);
          ctx.lineTo(x(poll.estimate + poll.margin), y);
          ctx.stroke();
          disc(ctx, x(poll.estimate), y, newest ? 3.6 : 2, colour);
          ctx.globalAlpha = 1;
          if (newest) {
            const right = x(poll.estimate) > width - 130;
            const offset = x(poll.estimate + (right ? -poll.margin : poll.margin)) + (right ? -8 : 8);
            label(ctx, percent(poll.estimate), offset, y - 1, colour, right ? 'right' : 'left');
          }
        });
      };
      band('random', random, `Random samples of ${count(n)}: estimated support for A`);
      band('mail', mail, `Mail-in polls: about ${approxCount(roundTo2(design.mailed * expected.replyRate))} replies each`);

      if (revealed) {
        ctx.save();
        ctx.strokeStyle = INK.truth;
        ctx.lineWidth = 1.6;
        ctx.setLineDash([6, 5]);
        ctx.beginPath();
        ctx.moveTo(x(support), BAND.random.top - 4);
        ctx.lineTo(x(support), bottom);
        ctx.stroke();
        ctx.restore();
        const right = x(support) > width - 120;
        label(
          ctx,
          `the truth: ${percent(support)}`,
          x(support) + (right ? -6 : 6),
          BAND.mail.top - 28,
          INK.truth,
          right ? 'right' : 'left',
        );
      }
    },
    [range, random, mail, random.polls.length, mail.polls.length, revealed, support, n, design, expected.replyRate],
  );

  const act = (method: Method) => {
    pollOnce(method);
    setFocus(method);
    setTick((t) => t + 1);
  };

  const coverage = (series: Series) => series.polls.filter((p) => covers(p, support)).length;
  const fair = Math.abs(expected.bias) < 0.0005;
  const winner = (estimate: number) => (estimate > 0.5 ? 'A' : estimate < 0.5 ? 'B' : 'a tie');
  const points = (margin: number) => (100 * margin).toFixed(margin < 0.00095 ? 2 : 1);

  const rows: { method: Method; name: string; last: PollResult; bias: number; series: Series }[] = [
    { method: 'random', name: 'Random sample', last: lastRandom, bias: 0, series: random },
    { method: 'mail', name: 'Mail-in poll', last: lastMail, bias: expected.bias, series: mail },
  ];

  return (
    <DemoFrame>
      <canvas
        ref={mapRef}
        className="block w-full"
        style={{ height: MAP_HEIGHT }}
        aria-label="The simulated electorate as a field of specks, with the wealthier households on the right, and one dot for each answer the latest poll received"
      />
      <canvas
        ref={stripRef}
        className="block w-full border-t"
        style={{ height: STRIP_HEIGHT }}
        aria-label="Two strips of repeated polls, random samples above and mail-in polls below, each poll drawn as an estimate with its margin of error"
      />
      <DemoControls>
        <div className="flex flex-wrap items-center gap-2">
          <ActionButton primary onClick={() => act('random')} disabled={random.polls.length >= MAX_POLLS}>
            Take a random sample
          </ActionButton>
          <ActionButton primary onClick={() => act('mail')} disabled={mail.polls.length >= MAX_POLLS}>
            Run the mail-in poll
          </ActionButton>
          <ActionButton onClick={() => setPlaying(!playing)}>{playing ? 'Pause' : 'Play: repeat both'}</ActionButton>
          <ActionButton
            onClick={() => {
              setPlaying(false);
              setRevealed(false);
              setEpoch((e) => e + 1);
            }}
          >
            Reset
          </ActionButton>
          <ToggleButton pressed={revealed} onPressedChange={setRevealed} tone="emerald">
            {revealed ? 'Truth revealed' : 'Reveal the truth'}
          </ToggleButton>
        </div>
        <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
          <span className="text-xs text-muted-foreground">Show on the map</span>
          <OptionGroup<Method>
            aria-label="Which poll’s answers to show on the map"
            value={focus}
            onValueChange={setFocus}
            options={[
              { value: 'random', label: 'Latest random sample' },
              { value: 'mail', label: 'Latest mail-in poll' },
            ]}
          />
        </div>
        <div className="grid gap-x-6 gap-y-4 sm:grid-cols-2">
          <div className="space-y-3">
            <div className="text-xs font-semibold text-foreground">Random sample</div>
            <LabeledSlider
              label="Voters asked, n"
              value={n}
              displayValue={count(n)}
              min={100}
              max={5000}
              step={100}
              onValueChange={setN}
            />
            {revealed ? (
              <LabeledSlider
                label="True support for A (you set the truth)"
                value={Math.round(support * 100)}
                displayValue={percent(support, 0)}
                min={30}
                max={70}
                onValueChange={(v) => setSupport(v / 100)}
              />
            ) : (
              <p className="text-xs text-muted-foreground">
                True support for A: hidden. Reveal it to see who was right, and to change it.
              </p>
            )}
          </div>
          <div className="space-y-3">
            <div className="text-xs font-semibold text-foreground">Mail-in poll</div>
            <LabeledSlider
              label="Ballots mailed"
              value={mailedExp}
              displayValue={count(design.mailed)}
              min={3}
              max={7}
              step={0.25}
              onValueChange={setMailedExp}
            />
            <LabeledSlider
              label="Wealthier households over-represented on the list"
              value={listTilt}
              displayValue={listTilt === 1 ? 'not at all' : `× ${listTilt}`}
              min={1}
              max={8}
              step={0.5}
              onValueChange={setListTilt}
            />
            <div className="grid grid-cols-2 gap-3">
              <LabeledSlider
                label="Reply rate, A voters"
                value={Math.round(replyA * 100)}
                displayValue={percent(replyA, 0)}
                min={5}
                max={60}
                tone="cyan"
                onValueChange={(v) => setReplyA(v / 100)}
              />
              <LabeledSlider
                label="Reply rate, B voters"
                value={Math.round(replyB * 100)}
                displayValue={percent(replyB, 0)}
                min={5}
                max={60}
                tone="orange"
                onValueChange={(v) => setReplyB(v / 100)}
              />
            </div>
          </div>
        </div>
        <div className="overflow-x-auto rounded-lg border">
          <table className="w-full whitespace-nowrap text-right font-mono text-xs tabular-nums">
            <thead className="font-sans text-muted-foreground">
              <tr className="border-b">
                <th className="px-3 py-1.5 text-left font-medium">Method</th>
                <th className="px-3 py-1.5 font-medium">answers</th>
                <th className="px-3 py-1.5 font-medium">latest estimate for A</th>
                <th className="px-3 py-1.5 font-medium">stated margin of error</th>
                <th className="px-3 py-1.5 font-medium">bias of the method</th>
                <th className="px-3 py-1.5 font-medium">intervals containing the truth</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((row) => (
                <tr key={row.method} className="border-b last:border-b-0">
                  <td className="px-3 py-1 text-left font-sans font-semibold">{row.name}</td>
                  <td className="px-3 py-1">{count(row.last.n)}</td>
                  <td className="px-3 py-1 text-amber-400">{percent(row.last.estimate)}</td>
                  <td className="px-3 py-1">± {points(row.last.margin)} points</td>
                  <td className={`px-3 py-1 ${revealed && Math.abs(row.bias) >= 0.0005 ? 'text-rose-400' : ''}`}>
                    {!revealed ? 'hidden' : Math.abs(row.bias) < 0.0005 ? 'none' : `${signedPoints(row.bias)} points`}
                  </td>
                  <td className="px-3 py-1">
                    {revealed ? `${coverage(row.series)} of ${row.series.polls.length}` : 'hidden'}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <DemoCallout tone={revealed ? (fair ? 'emerald' : 'rose') : 'amber'}>
          {!revealed ? (
            <>
              The random sample of {count(lastRandom.n)} puts A on{' '}
              <span className="font-mono">{percent(lastRandom.estimate)}</span>, give or take{' '}
              {points(lastRandom.margin)} points, and calls the election for {winner(lastRandom.estimate)}. The mail-in
              poll, with {approxCount(roundTo2(lastMail.n))} replies, puts A on{' '}
              <span className="font-mono">{percent(lastMail.estimate)}</span>, give or take {points(lastMail.margin)},
              and calls it for {winner(lastMail.estimate)}.{' '}
              {Math.abs(lastRandom.estimate - lastMail.estimate) > lastRandom.margin + lastMail.margin
                ? 'The two intervals do not overlap, so at least one method is broken. Repeat both a few times, then reveal the truth.'
                : 'Repeat both a few times, then reveal the truth.'}
            </>
          ) : fair ? (
            <>
              True support for A is <span className="font-mono">{percent(support)}</span>. With a fair list and equal
              reply rates the mail-in poll is simply a very large random sample: no bias, and a tiny margin of error
              that it has earned. Tilt the list or let one side reply more often to break it.
            </>
          ) : (
            <>
              True support for A is <span className="font-mono">{percent(support)}</span>. The random samples scatter
              round it: {coverage(random)} of {random.polls.length} intervals contain it. The mail-in poll aims at{' '}
              <span className="font-mono">{percent(expected.estimate)}</span>, which is{' '}
              <span className="font-mono">{signedPoints(expected.bias)}</span> points of bias, and its margin of error
              of ± {points(lastMail.margin)} measures only how tightly it clusters round that wrong number. Mailing
              more ballots shrinks the margin and leaves the bias exactly where it was.
            </>
          )}
        </DemoCallout>
        <DemoNote>
          A simulated electorate of {approxCount(VOTERS)} voters, drawn as {count(COLS * ROWS)} specks; its numbers are
          chosen to echo 1936, not to reconstruct it. Sky blue: an answer for candidate A. Orange: an answer for
          candidate B. In the strips each row is one whole poll: its estimate with the pollster’s 95% margin of
          error, 1.96 √(p̂(1 − p̂)/n), in amber until the truth is revealed, then green if the interval contains the
          truth and rose if it misses. The bias of the mail-in poll is computed from the list and the reply rates,
          not measured from the simulated polls. Mail-in polls are simulated with binomial counts, not ballot by
          ballot.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
