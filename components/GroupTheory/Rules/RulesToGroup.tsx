'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import { describe } from '@/lib/group-theory/catalogue';
import { PRESETS, enumerate, parseRule, wordText, type Enumeration, type Step } from '@/lib/group-theory/enumerate';
import { fromTable } from '@/lib/group-theory/finite';
import { Springs, type Link } from '@/lib/group-theory/layout';
import { Replay } from '@/lib/group-theory/replay';
import { MathText } from '@/components/shared/MathText';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoStat, INK, LETTERS, LabeledSlider, OptionGroup, TextBox, alpha, count, several, useStill } from '../shared/kit';
import { Space } from '../shared/Space';
import { drawBall, drawGround, project, ring } from '../shared/perspective';

/** The most vertices drawn, and the most counted when that is not enough. */
const DRAWN = 260;
const COUNTED = 6000;
const QUICK = 4;

/** The group a finished enumeration has found. Element v is the vertex, and a product follows the arrows of a word for the second factor. */
export function groupFrom(E: Enumeration) {
  const n = E.size;
  const words: number[][] = Array.from({ length: n });
  words[0] = [];
  const queue = [0];
  for (const v of queue) E.table[v].forEach((t, x) => {
    if (words[t]) return;
    words[t] = [...words[v], x];
    queue.push(t);
  });
  const mul = new Uint16Array(n * n);
  for (let a = 0; a < n; a++) for (let b = 0; b < n; b++) mul[a * n + b] = words[b].reduce((v, x) => E.table[v][x], a);
  return fromTable(n, mul);
}

/** Generators and rules go in, and the Cayley diagram they force is drawn arrow by arrow. */
export function RulesToGroup() {
  const [gens, setGens] = useState('ab');
  const [text, setText] = useState('a^4, b^2, (ab)^3');
  const [at, setAt] = useState(0);
  const [playing, setPlaying] = useState(true);
  const still = useStill();

  const letters = useMemo(() => [...new Set(gens.toLowerCase().replace(/[^a-df-z]/g, ''))].slice(0, QUICK).join(''), [gens]);
  const rules = useMemo(() => text.split(/[,;\n]/).map((t) => t.trim()).filter(Boolean).slice(0, 8).map((t) => ({ text: t, read: parseRule(t, letters) })), [text, letters]);
  const wrong = letters.length === 0 ? 'Name at least one generator, such as a.' : rules.flatMap((r) => ('error' in r.read ? [r.read.error] : []))[0] ?? null;
  const words = useMemo(() => rules.flatMap((r) => ('word' in r.read && r.read.word.length ? [r.read.word] : [])), [rules]);
  const key = letters + words.join('|');
  const E = useMemo(() => enumerate(Math.max(1, letters.length), words, { cap: DRAWN }), [letters, words]);
  const order = useMemo(() => {
    if (E.complete) return E.size;
    const more = enumerate(Math.max(1, letters.length), words, { cap: COUNTED, record: false });
    return more.complete ? more.size : null;
  }, [E, letters, words]);
  const name = useMemo(() => (E.complete && E.size <= 63 ? describe(groupFrom(E)) : null), [E]);
  const total = E.steps.length;
  const done = Math.min(at, total);

  // The diagram as it stands, and where its dots are.
  const replay = useRef<{ key: string; r: Replay } | null>(null);
  const places = useRef(new Map<number, [number, number, number]>([[0, [0, 0, 0]]]));
  const springs = useRef<Springs | null>(null);
  const ids = useRef<number[]>([0]);
  const zoom = useRef(1.4);
  const last = useRef<Step | null>(null);
  const clock = useRef(0);
  const sync = (goal: number) => {
    let now = replay.current;
    if (!now || now.key !== key || now.r.done > goal) {
      now = { key, r: new Replay(E.steps) };
      if (replay.current?.key !== key) places.current = new Map([[0, [0, 0, 0]]]);
      last.current = null;
      replay.current = now;
      springs.current = null;
    }
    if (now.r.done === goal && springs.current) return;
    const P = places.current;
    while (now.r.done < goal) {
      const s = now.r.next();
      if (!s) break;
      last.current = s;
      if (s.kind === 'define') {
        const from = P.get(s.from) ?? [0, 0, 0];
        // Just beside where it hangs, in a direction that differs from one to the next.
        const [t, u] = [s.to * 2.39996, ((s.to * 0.618) % 1) * 2 - 1];
        const q = Math.sqrt(1 - u * u);
        P.set(s.to, [from[0] * 1.15 + 0.5 * q * Math.cos(t), from[1] * 1.15 + 0.5 * q * Math.sin(t), from[2] * 1.15 + 0.5 * u]);
      }
    }
    ids.current = [...now.r.alive];
    const slot = new Map(ids.current.map((v, i) => [v, i]));
    const links = [...now.r.arrows.values()].map((a): Link => [slot.get(a.from)!, slot.get(a.to)!, a.letter]);
    springs.current = new Springs(ids.current.length, links, Float64Array.from(ids.current.flatMap((v) => P.get(v) ?? [0, 0, 0])));
    springs.current.heat = 0.8;
  };
  useEffect(() => {
    setAt(still ? total : 0);
    setPlaying(!still);
    clock.current = 0;
  }, [key, still, total]);

  const speed = Math.max(4, total / 9);
  const choose = (p: (typeof PRESETS)[number]) => {
    setGens(p.gens);
    setText(p.rules.join(', '));
  };
  const step = done > 0 ? E.steps[done - 1] : null;
  const vertices = useMemo(() => {
    const r = new Replay(E.steps);
    while (r.done < done && r.next());
    return r.alive.size;
  }, [E, done]);
  const x = (l: number) => <em>{letters[l >> 1]}{l & 1 ? <sup>−1</sup> : null}</em>;
  const finished = done === total;
  const preset = PRESETS.find((p) => p.gens === letters && p.rules.join(', ') === text);

  return (
    <DemoFrame>
      <Space
        height={460}
        spin={0.2}
        label={`The diagram after ${done} of ${total} steps, with ${several(vertices, 'dot')}.${finished && E.complete ? ' It is complete.' : ''}`}
        frame={(dt) => {
          if (playing && at < total) {
            clock.current += dt * speed;
            const n = Math.floor(clock.current);
            if (n) {
              clock.current -= n;
              setAt((v) => Math.min(total, v + n));
            }
          }
          sync(done);
          const s = springs.current!;
          if (s.heat > 0.004) {
            for (let k = 0; k < (s.n < 90 ? 2 : 1); k++) s.step();
            ids.current.forEach((v, i) => places.current.set(v, [s.pos[3 * i], s.pos[3 * i + 1], s.pos[3 * i + 2]]));
            return true;
          }
          return (playing && at < total) || Math.abs(Math.max(1.4, s.radius) - zoom.current) > 0.02;
        }}
        draw={(ctx, view) => {
          drawGround(ctx, view);
          sync(done);
          const s = springs.current!;
          zoom.current += (Math.max(1.4, s.radius) - zoom.current) * 0.12;
          const k = 1 / zoom.current;
          const spots = ids.current.map((_, i) => project(view, [s.pos[3 * i] * k, s.pos[3 * i + 1] * k, s.pos[3 * i + 2] * k]));
          const fog = (z: number) => Math.max(0.18, Math.min(1, 0.62 + 0.4 * z));
          const now = finished ? null : last.current;
          for (const [a, b, l] of s.links) {
            const [p, q] = [spots[a], spots[b]];
            const fresh = now && now.kind !== 'merge' && ((ids.current[a] === now.from && ids.current[b] === now.to) || (ids.current[b] === now.from && ids.current[a] === now.to));
            const colour = fresh ? INK.home : LETTERS[l ?? 0];
            ctx.strokeStyle = alpha(colour, fresh ? 1 : 0.85 * fog((p.z + q.z) / 2));
            ctx.lineWidth = fresh ? 3.4 : 1.9;
            ctx.beginPath();
            if (a === b) {
              ctx.arc(p.x, p.y - 13, 10, 0, 2 * Math.PI);
              ctx.stroke();
              continue;
            }
            ctx.moveTo(p.x, p.y);
            ctx.lineTo(q.x, q.y);
            ctx.stroke();
            const d = Math.hypot(q.x - p.x, q.y - p.y);
            if (d < 16) continue;
            const [ux, uy] = [(q.x - p.x) / d, (q.y - p.y) / d];
            const [mx, my] = [p.x + ux * 0.6 * d, p.y + uy * 0.6 * d];
            ctx.fillStyle = ctx.strokeStyle;
            ctx.beginPath();
            ctx.moveTo(mx, my);
            ctx.lineTo(mx - 8 * ux - 4.5 * uy, my - 8 * uy + 4.5 * ux);
            ctx.lineTo(mx - 8 * ux + 4.5 * uy, my - 8 * uy - 4.5 * ux);
            ctx.fill();
          }
          const r = Math.max(3.4, Math.min(10, 56 / Math.sqrt(spots.length)));
          spots.map((p, i) => ({ p, v: ids.current[i] })).sort((a, b) => a.p.z - b.p.z).forEach(({ p, v }) => {
            drawBall(ctx, p.x, p.y, r * p.s * (v === 0 ? 1.35 : 1), v === 0 ? INK.home : INK.chosen, fog(p.z));
            if (now?.kind === 'merge' && now.kept === v) ring(ctx, p.x, p.y, r + 7, INK.bad, 3);
            if (now?.kind === 'define' && now.to === v) ring(ctx, p.x, p.y, r + 5, INK.home, 2);
          });
        }}
      />
      <DemoControls>
        <OptionGroup aria-label="Rules to try" options={PRESETS.map((p) => ({ value: p.name, label: p.name }))} value={preset?.name ?? ''} onValueChange={(v) => choose(PRESETS.find((p) => p.name === v)!)} />
        <div className="grid gap-3 sm:grid-cols-[8rem_1fr]">
          <TextBox label="Generators" value={gens} onChange={setGens} placeholder="ab" />
          <TextBox label="Rules, with commas between them" value={text} onChange={setText} error={wrong} placeholder="a^3, b^2, (ab)^3" />
        </div>
        {total > 0 && <LabeledSlider label="Step" value={done} min={0} max={total} displayValue={`${count(done)} of ${count(total)}`} onValueChange={(v) => {
          setPlaying(false);
          setAt(v);
        }} />}
        <div className="flex flex-wrap gap-2">
          <ActionButton primary onClick={() => {
            if (finished) setAt(0);
            clock.current = 0;
            setPlaying(finished || !playing);
          }}>{finished ? 'Watch again' : playing ? 'Pause' : 'Go on'}</ActionButton>
          <ActionButton disabled={finished} onClick={() => {
            setPlaying(false);
            setAt(done + 1);
          }}>One step</ActionButton>
          <ActionButton disabled={finished} onClick={() => setAt(total)}>To the end</ActionButton>
        </div>
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={count(vertices)} label={finished && E.complete ? 'elements' : 'dots so far'} />
          <DemoStat value={count(E.peak)} label="most dots at once" />
          <DemoStat value={order === null ? 'not found' : count(order)} label="order of the group" />
        </div>
        <DemoCallout>
          {wrong ? (
            letters ? <>{wrong} The picture leaves that rule out.</> : <>{wrong}</>
          ) : !finished && step ? (
            step.kind === 'define' ? <>Nothing says where {x(step.letter)} leads from the ringed dot’s neighbour, so a new dot is made for it.</>
              : step.kind === 'deduce' ? <>The rule <strong><MathText>{words[step.rule] ? wordText(words[step.rule], letters) : ''}</MathText></strong> must come back to where it began, and only one arrow was missing. So {x(step.letter)} has to join these two dots.</>
                : <>Following a rule led to one dot by two names. They are the same element, so the two dots become one.</>
          ) : !finished ? <>One dot stands for the identity. Every arrow a rule needs is drawn, and every rule must lead back to where it started.</>
            : E.complete ? (
              <>Every rule closes from every dot, so this is the whole group, and it has <strong>{several(E.size, 'element')}</strong>. {name && <>It is <strong><MathText>{name}</MathText></strong>. </>}{preset && `These rules describe ${preset.what}.`}</>
            ) : order !== null ? <>The group has {count(order)} elements. That is more than we draw here, so the picture stops at {DRAWN} dots.</>
              : preset ? <>The picture stopped growing at {DRAWN} dots, but the group does not stop: these rules describe {preset.what}.</>
                : <>We gave up after {count(COUNTED)} dots. That proves nothing: the group may be infinite, or only large. No method can settle this for every set of rules.</>}
        </DemoCallout>
      </DemoControls>
    </DemoFrame>
  );
}
