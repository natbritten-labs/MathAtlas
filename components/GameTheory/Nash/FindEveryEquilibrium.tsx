'use client';

import React, { useMemo, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, OptionGroup } from '@/components/shared/DemoControls';
import { makeRng } from '@/lib/codes/random';
import { allEquilibria, lemkeHowson } from '@/lib/game-theory/bimatrix';
import { eq, isZero, showShort, type Q } from '@/lib/game-theory/exact';
import { Board, Caption, Key, PayoffTable, TINT, list, plural, useTypedGame } from '../shared/Kit';
import { INK } from '../shared/palette';

const ROWS = ['A', 'B', 'C', 'D'];
const COLS = ['P', 'Q', 'R', 'S'];
const GAMES = {
  seven: { name: 'Seven at once', a: [[3, 0, 0], [0, 2, 0], [0, 0, 1]], b: [[1, 0, 0], [0, 2, 0], [0, 0, 3]] },
  none: { name: 'Only by mixing', a: [[0, -1, 1], [1, 0, -1], [-1, 1, 0]], b: [[0, 1, -1], [-1, 0, 1], [1, -1, 0]] },
  line: { name: 'A whole line', a: [[2, 1, 0], [2, 0, 1], [0, 3, 1]], b: [[2, 1, 0], [2, 0, 1], [0, 1, 3]] },
  four: { name: 'Four by four', a: [[1, 7, 3, 9], [4, 2, 8, 1], [6, 5, 2, 3], [0, 9, 4, 4]], b: [[5, 1, 3, 2], [4, 6, 0, 9], [2, 3, 8, 1], [7, 0, 2, 3]] },
} as const;
type Name = keyof typeof GAMES;

const mixText = (p: readonly Q[], names: readonly string[]) => list(p.flatMap((v, i) => (isZero(v) ? [] : [p.filter((w) => !isZero(w)).length === 1 ? names[i] : `${showShort(v)} ${names[i]}`])), '+').replace(' + ', ' + ').replaceAll(', ', ' + ');

/** Every equilibrium of a typed table, in exact fractions, with a second method as a check. */
export function FindEveryEquilibrium() {
  const [name, setName] = useState<Name>('seven');
  const typed = useTypedGame(GAMES.seven.a, GAMES.seven.b);
  const [seed, setSeed] = useState(1);
  const key = JSON.stringify([...typed.a, ...typed.b].map((r) => r.map((e) => `${e.value.num}/${e.value.den}`)));
  const { sets, paths } = useMemo(() => {
    void key;
    const all = allEquilibria(typed.game);
    const starts = typed.game.a.length + typed.game.a[0].length;
    const same = (x: readonly Q[], y: readonly Q[]) => x.every((v, i) => eq(v, y[i]));
    const hits = all.map(() => 0);
    for (let k = 0; k < starts; k++) {
      const e = lemkeHowson(typed.game, k);
      const at = all.findIndex((s) => s.corners.some((c) => same(c.x, e.x) && same(c.y, e.y)));
      if (at >= 0) hits[at]++;
    }
    return { sets: all, paths: hits };
    // The key is the typed game written out.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);
  const families = sets.filter((s) => s.continuum).length;
  const singles = sets.length - families;
  const missed = paths.filter((h) => h === 0).length;
  const pure = (i: number, j: number) => sets.some((s) => s.corners.some((e) => e.x.every((v, k) => (k === i) !== isZero(v)) && e.y.every((v, k) => (k === j) !== isZero(v))));
  const shuffle = () => {
    const rng = makeRng(seed);
    const roll = () => typed.a.map((r) => r.map(() => Math.floor(rng() * 10)));
    typed.load(roll(), roll());
    setSeed(seed + 1);
  };

  return (
    <DemoFrame>
      <Board>
        <PayoffTable typed={typed} rows={typed.a.map((_, i) => ROWS[i])} cols={typed.a[0].map((_, j) => COLS[j])} look={(i, j) => ({ fill: pure(i, j) ? TINT.solved : undefined })} />
        <Key items={[[INK.solved, 'an equilibrium with no mixing']]} />
        <Caption>The solver’s complete list</Caption>
        <ol className="space-y-1 text-xs">
          {sets.map((s, k) => (
            <li key={k} className="rounded px-2 py-1.5" style={{ background: INK.panel }}>
              {s.continuum && <span className="font-semibold" style={{ color: INK.solved }}>A family of equilibria between these corners: </span>}
              {s.corners.slice(0, 6).map((e, i) => (
                <span key={i} className="mr-3 inline-block">
                  <span style={{ color: INK.you }}>{mixText(e.x, ROWS)}</span><span style={{ color: INK.dim }}> against </span><span style={{ color: INK.other }}>{mixText(e.y, COLS)}</span>
                  <span style={{ color: INK.dim }}> pays {showShort(e.rowGets)}, {showShort(e.columnGets)}</span>
                </span>
              ))}
              {s.corners.length > 6 && <span style={{ color: INK.dim }}>and {plural(s.corners.length - 6, 'more corner')}</span>}
            </li>
          ))}
        </ol>
      </Board>
      <DemoControls>
        <div className="flex flex-wrap items-center gap-2">
          <OptionGroup aria-label="Table" value={name} onValueChange={(n) => { setName(n); typed.load(GAMES[n].a, GAMES[n].b); }} options={(Object.keys(GAMES) as Name[]).map((k) => ({ value: k, label: GAMES[k].name }))} />
          <ActionButton onClick={shuffle}>Random payoffs</ActionButton>
        </div>
        <DemoCallout tone="amber">
          {families > 0
            ? `Some payoffs tie in a way that lets equilibria slide: there ${families === 1 ? 'is a connected family' : `are ${families} connected families`} of them${singles ? ` and ${plural(singles, 'separate one')}` : ''}. Between joined corners every point is an equilibrium too, so counting them makes no sense.`
            : `${singles === 1 ? 'Exactly one equilibrium' : `Exactly ${singles} equilibria`}. ${sets.some((s) => [s.corners[0].x, s.corners[0].y].some((mix) => mix.filter((v) => !isZero(v)).length > 1)) ? 'In a mixed one every strategy in use pays the same against the other player’s mix, which is where the fractions come from.' : 'It needs no mixing.'}`}
        </DemoCallout>
        <DemoNote>
          Two methods in exact fractions. The list comes from checking every corner of the two sets of best replies. As a check, the path-following method of Lemke and Howson (1964) was run from all {typed.a.length + typed.a[0].length} of its starting points:{' '}
          {sets.length === 1 ? 'every path ended in the one set above.' : `its paths reached ${sets.length - missed} of the ${sets.length} sets above and missed ${missed}, as it may.`}
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
