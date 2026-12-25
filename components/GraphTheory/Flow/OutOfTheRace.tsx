'use client';

import React, { useMemo, useState } from 'react';
import { ActionButton, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { RACES } from '@/lib/graph-theory/data/baseball';
import { tableOn, verdict, type Table } from '@/lib/graph-theory/elimination';
import { BOLD, DemoCallout, INK, cssPoint, label, line, list, piece, several, useCanvas } from '../shared/kit';

const MONTH: Record<string, string> = { 8: 'August', 9: 'September', 10: 'October' };
const nice = (d: string) => `${MONTH[d.split('/')[0]]} ${d.split('/')[1]}`;
const TINTS = [0, 2, 4, 6, 7, 5, 3].map(piece);

/** How the games between the other teams go: entry i, j is how many of those between them i wins. The best try to keep team x alive. */
export function shareOut(t: Table, x: number): number[][] {
  const v = verdict(t, x);
  const out = t.teams.map(() => t.teams.map(() => 0));
  const others = t.teams.map((_, i) => i).filter((i) => i !== x);
  let k = 0;
  others.forEach((i, a) => {
    for (const j of others.slice(a + 1)) {
      const games = t.against[i][j];
      if (!games) continue;
      out[i][j] = v.flow[3 * k + 1];
      out[j][i] = games - out[i][j];
      k++;
    }
  });
  return out;
}

/** The first evenings on which a team was out, −1 for before the first day and null for never: by comparing totals, and by looking at who still plays whom. */
export function outSince(race: number, x: number) {
  const days = tableOn(RACES[race], 0).days;
  let plain: number | null = null;
  let flow: number | null = null;
  for (let d = -1; d < days && (plain === null || flow === null); d++) {
    const { table } = tableOn(RACES[race], d);
    if (plain === null && table.wins.some((w) => w > table.wins[x] + table.left[x])) plain = d;
    if (flow === null && verdict(table, x).out) flow = d;
  }
  return { plain, flow };
}

export function OutOfTheRace() {
  const [race, setRace] = useState(0);
  const [day, setDay] = useState(7);
  const [team, setTeam] = useState(4);
  const [won, setWon] = useState<number[][]>(() => {
    // To begin with, the other teams split their games evenly.
    const { table } = tableOn(RACES[0], 7);
    return table.against.map((r, i) => r.map((g, j) => (i < j ? Math.ceil(g / 2) : Math.floor(g / 2))));
  });
  const [cursor, setCursor] = useState<[number, number] | null>(null);
  const { table, date, days } = useMemo(() => tableOn(RACES[race], day), [race, day]);
  const v = useMemo(() => verdict(table, team), [table, team]);
  const since = useMemo(() => outSince(race, team), [race, team]);
  const even = (t: Table) => t.against.map((r, i) => r.map((g, j) => (i < j ? Math.ceil(g / 2) : Math.floor(g / 2))));
  const go = (r: number, d: number, x: number) => {
    setRace(r);
    setDay(d);
    setTeam(x);
    setWon(even(tableOn(RACES[r], d).table));
    setCursor(null);
  };
  const n = table.teams.length;
  const others = table.teams.map((_, i) => i).filter((i) => i !== team);
  const total = (i: number) => (i === team ? v.best : table.wins[i] + others.reduce((s, j) => s + (j === i ? 0 : won[i][j]), 0));
  const above = others.filter((i) => total(i) > v.best);
  const low = Math.min(...table.wins) - 3;
  const high = Math.max(v.best, ...others.map((i) => table.wins[i] + others.reduce((s, j) => s + table.against[i][j], 0))) + 1;

  const columns = (w: number, h: number) => {
    const step = (w - 52) / n;
    const y = (g: number) => 54 + ((h - 54 - 44) * (high - g)) / (high - low);
    const blocks = others.flatMap((i) => {
      let at = table.wins[i];
      return others.flatMap((j) => {
        if (j === i || !won[i][j]) return [];
        const b = { i, j, x: 44 + i * step + step * 0.14, wide: step * 0.72, top: y(at + won[i][j]), bottom: y(at) };
        at += won[i][j];
        return [b];
      });
    });
    return { step, y, blocks };
  };
  const canvas = useCanvas((ctx, w, h) => {
    const { step, y, blocks } = columns(w, h);
    label(ctx, 'games won, and still to be won', 10, 14, INK.dim);
    for (let g = Math.ceil(low / 5) * 5; g <= high; g += 5) {
      line(ctx, 40, y(g), w, y(g), INK.grid);
      if (Math.abs(y(g) - y(v.best)) > 13) label(ctx, String(g), 34, y(g), INK.dim, 'right');
    }
    table.teams.forEach((name, i) => {
      const [x, wide] = [44 + i * step + step * 0.14, step * 0.72];
      ctx.fillStyle = i === team ? 'rgba(251, 191, 36, 0.85)' : v.because.includes(i) ? 'rgba(251, 113, 133, 0.55)' : 'rgba(100, 116, 139, 0.75)';
      ctx.fillRect(x, y(table.wins[i]), wide, y(low) - y(table.wins[i]));
      if (i === team && table.left[i]) {
        ctx.strokeStyle = INK.pick;
        ctx.setLineDash([4, 4]);
        ctx.lineWidth = 1.5;
        ctx.strokeRect(x, y(v.best), wide, y(table.wins[i]) - y(v.best));
        ctx.setLineDash([]);
      }
      const short = step < 74 ? name.split(' ').map((p) => p.slice(0, name.includes(' ') ? 1 : 3)).join('') : name;
      label(ctx, short, x + wide / 2, h - 28, i === team ? INK.pick : INK.text, 'center', BOLD);
      label(ctx, String(total(i)), x + wide / 2, h - 11, total(i) > v.best ? INK.warn : INK.dim, 'center');
    });
    // The line runs over the blocks and under their names.
    for (const b of blocks) {
      ctx.fillStyle = TINTS[b.j % TINTS.length];
      ctx.globalAlpha = 0.85;
      ctx.fillRect(b.x + 1, b.top + 1, b.wide - 2, Math.max(1, b.bottom - b.top - 2));
      ctx.globalAlpha = 1;
    }
    line(ctx, 40, y(v.best), w, y(v.best), INK.pick, 2.5);
    for (const b of blocks) {
      if (b.bottom - b.top > 13) label(ctx, `${won[b.i][b.j]} v ${table.teams[b.j].split(' ').map((p) => p.slice(0, table.teams[b.j].includes(' ') ? 1 : 3)).join('')}`, b.x + b.wide / 2, (b.top + b.bottom) / 2, '#ffffff', 'center', '600 11px ui-sans-serif, system-ui, sans-serif');
      if (cursor && cursor[0] === b.i && cursor[1] === b.j) {
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 2.5;
        ctx.strokeRect(b.x, b.top, b.wide, b.bottom - b.top);
      }
    }
    label(ctx, String(v.best), 34, y(v.best), INK.pick, 'right', BOLD);
    // Named above the columns, so that nothing is covered.
    line(ctx, 10, 34, 28, 34, INK.pick, 2.5);
    label(ctx, `the most ${table.teams[team]} can win: ${v.best}`, 36, 34, INK.pick, 'left', BOLD);
  }, [table, team, won, v, cursor]);
  const give = (i: number, j: number) => {
    if (!won[i][j]) return;
    setWon(won.map((r, a) => r.map((g, b) => (a === i && b === j ? g - 1 : a === j && b === i ? g + 1 : g))));
  };
  const all = others.flatMap((i) => others.flatMap((j) => (i !== j && won[i][j] ? [[i, j] as [number, number]] : [])));
  const said = (d: number | null) => (d === null ? 'never' : d < 0 ? 'from the start' : nice(tableOn(RACES[race], d).date));
  return (
    <DemoFrame>
      <canvas
        ref={canvas}
        tabIndex={0}
        data-keyboard-scope
        role="application"
        aria-label={`${table.teams.map((t, i) => `${t} ${total(i)}`).join(', ')}. The most ${table.teams[team]} can win is ${v.best}. Left and right choose a block of games, Enter gives one of them to the other team.`}
        onClick={(e) => {
          const [px, py] = cssPoint(e);
          const { blocks } = columns(e.currentTarget.clientWidth, e.currentTarget.clientHeight);
          setCursor(null);
          const b = blocks.find((q) => px >= q.x && px <= q.x + q.wide && py >= q.top - 2 && py <= q.bottom + 2);
          if (b) give(b.i, b.j);
        }}
        onKeyDown={(e) => {
          const k = cursor ? all.findIndex(([i, j]) => i === cursor[0] && j === cursor[1]) : -1;
          if ((e.key === 'ArrowLeft' || e.key === 'ArrowRight') && all.length) setCursor(all[(k + (e.key === 'ArrowRight' ? 1 : all.length - (k < 0 ? 0 : 1))) % all.length]);
          else if ((e.key === 'Enter' || e.key === ' ') && cursor) give(...cursor);
          else return;
          e.preventDefault();
        }}
        className="block h-[380px] w-full cursor-pointer outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-white/70 sm:h-[460px]"
        style={{ background: INK.background }}
      />
      <DemoControls>
        <OptionGroup aria-label="Season" value={race} onValueChange={(r) => go(r, [7, 10, 9][r], [4, 6, 3][r])} options={RACES.map((r, i) => ({ value: i, label: `${r.year}, ${r.group}` }))} />
        <LabeledSlider label="Evening of" value={day} displayValue={day < 0 ? 'the start' : nice(date)} min={-1} max={days - 1} onValueChange={(d) => go(race, d, team)} />
        <OptionGroup aria-label="Team" value={team} onValueChange={(x) => go(race, day, x)} options={table.teams.map((t, i) => ({ value: i, label: t }))} />
        <div className="flex flex-wrap gap-2">
          <ActionButton primary onClick={() => setWon(shareOut(table, team))}>Let the flow share out the games</ActionButton>
          <ActionButton onClick={() => setWon(even(table))}>Even split</ActionButton>
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={v.out ? 'out' : 'alive'} label={`${table.teams[team]} tonight`} alarming={v.out} />
          <DemoStat value={above.length} label={above.length === 1 ? 'team above the amber line' : 'teams above the amber line'} alarming={above.length > 0} />
          <DemoStat value={said(since.flow)} label="out, by who still plays whom" />
          <DemoStat value={said(since.plain)} label="out, by comparing totals only" />
        </div>
        <DemoCallout tone={v.out ? 'rose' : undefined}>
          {v.out
            ? v.because.length === 1
              ? `${table.teams[v.because[0]]} already has ${v.won} wins, more than ${table.teams[team]} can reach.`
              : `${table.teams[team]} cannot finish first, however the games go. ${list(v.because.map((i) => table.teams[i]))} have ${v.won} wins between them and play ${several(v.among, 'more game')} among themselves. Somebody has to win those. That makes ${v.won + v.among} wins for ${v.because.length} teams, an average of ${v.average.toFixed(2)}, so one of them passes ${v.best}.`
            : above.length
              ? `Suppose ${table.teams[team]} wins every game left, and the others lose theirs outside the group. Tap a block to hand one game to the opponent, and bring every team down to the amber line. It can be done.`
              : `With these results nobody finishes above ${table.teams[team]}. The team is still alive.`}
          {v.out && v.because.length > 1 && ' Tap the blocks and try to disprove it.'}
        </DemoCallout>
        <DemoNote>
          “First” includes a tie for first, and only the race within the group counts, not other ways into the playoffs. Tied games are left out. The information used here was obtained free of charge from and is copyrighted by Retrosheet. Interested parties may contact Retrosheet at{' '}
          <a className="text-module hover:underline" href="https://www.retrosheet.org">www.retrosheet.org</a>.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
