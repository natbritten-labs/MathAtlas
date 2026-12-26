'use client';

import { useRef, useState } from 'react';
import { newCavity, pebble, stepCavity, type Cavity } from '@/lib/pdes/waves';
import { WATER } from '../shared/colours';
import { ActionButton, Callout, chart, clamp, DemoControls, DemoFrame, DemoNote, disc, fmt, INK, Key, label, LabeledSlider, Legend, OptionGroup, paintGrid, Panel, Row, Scale, Stage, useRunning, useSimLoop } from '../shared/kit';

const N = 150;
const LONG = 620;
const POSTS: [number, number, number][] = [[60, 40, 4], [38, 66, 5], [92, 52, 6], [72, 92, 4], [104, 88, 4], [48, 104, 5], [84, 116, 3], [66, 66, 3], [112, 66, 3], [90, 74, 3]];
type Phase = 'ready' | 'recording' | 'recorded' | 'playing' | 'done';
/** A splash is recorded by microphones round the tank. Played backwards, the recording builds the splash again. */
export function TimeMirrorDemo() {
  const [mics, setMics] = useState(90);
  const [posts, setPosts] = useState<'posts' | 'clear'>('posts');
  const [phase, setPhase] = useState<Phase>('ready');
  const [splashes, setSplashes] = useState<[number, number][]>([[62, 82], [98, 102]]);
  const [running, setRunning] = useRunning();
  const tank = useRef<Cavity>(null as unknown as Cavity);
  const fresh = () => {
    tank.current = newCavity(N, posts === 'posts' ? POSTS : [], mics);
    splashes.forEach(([x, y]) => pebble(tank.current, x, y, 2.2));
  };
  const key = `${mics}|${posts}|${splashes.join(';')}`;
  const made = useRef('');
  if (made.current !== key) {
    made.current = key;
    fresh();
    if (phase !== 'ready') setPhase('ready');
  }
  const step = useRef(0);
  const [, redraw] = useState(0);
  const box = useRef<HTMLDivElement>(null);
  const goOn = (n: number) => {
    const c = tank.current;
    for (let k = 0; k < n; k++) {
      if (phase === 'recording') {
        if (c.tape.length >= LONG) return setPhase('recorded');
        stepCavity(c);
      } else if (phase === 'playing') {
        if (step.current >= LONG) return setPhase('done');
        stepCavity(c, LONG - 1 - step.current++);
      }
    }
  };
  useSimLoop(() => {
    goOn(3);
    redraw((q) => q + 1);
  }, running && (phase === 'recording' || phase === 'playing'), box);
  const record = () => {
    fresh();
    setPhase('recording');
    setRunning(true);
  };
  const play = () => {
    const c = tank.current;
    // The water is made perfectly calm first: only the microphones know what happened.
    c.now.fill(0);
    c.before.fill(0);
    step.current = 0;
    setPhase('playing');
    setRunning(true);
  };
  const c = tank.current;
  const said: Record<Phase, string> = {
    ready: 'Tap the water to choose where the drops will fall, up to three. Then let them fall.',
    recording: posts === 'posts' ? 'Recording. The ring of microphones hears the splashes and then hundreds of echoes from the posts.' : 'Recording. Each ring passes the microphones once and is gone.',
    recorded: 'The waves have left the tank and only the recording remains. Now smooth the water and play the recording backwards.',
    playing: step.current < LONG * 0.8 ? 'Each microphone now moves the water as it moved before, last moment first. It looks like a mess.' : 'Now watch the places where the drops fell.',
    done: 'The splashes stood up again where they had been, because the wave equation cannot tell forwards from backwards.',
  };
  return (
    <DemoFrame>
      <div ref={box}>
        <Panel title={said[phase].split('.')[0]}>
          <Stage
            label={`A tank with microphones: ${phase}`}
            height={(w) => Math.min(w, 460)}
            pointer={{
              start: (px, py, w, h) => {
                const s = Math.min(w, h);
                const [x, y] = [((px - (w - s) / 2) / s) * N, ((py - (h - s) / 2) / s) * N];
                if (x < 22 || y < 22 || x > N - 22 || y > N - 22) return null;
                setSplashes((old) => [...old.slice(phase === 'ready' ? -2 : 0, phase === 'ready' ? undefined : 0), [Math.round(x), Math.round(y)]]);
                return {};
              },
              move: () => {},
            }}
            draw={(ctx, w, h) => {
              const s = Math.min(w, h);
              const [ox, oy] = [(w - s) / 2, (h - s) / 2];
              const gain = phase === 'ready' ? 0.5 : 1.7;
              paintGrid(ctx, N, N, (i) => (c.open[i] ? 0.4 + gain * clamp(c.now[i], -0.5, 0.6) : null), WATER, { x: ox, y: oy, w: s, h: s });
              const at = (q: number) => (q + 0.5) * (s / N);
              if (posts === 'posts') for (const [x, y, r] of POSTS) disc(ctx, ox + at(x), oy + at(y), (r + 0.5) * (s / N), INK.wall);
              c.mics.forEach((m) => disc(ctx, ox + at(m % N), oy + at(Math.floor(m / N)), 2.2, phase === 'recording' ? INK.warn : phase === 'playing' ? INK.start : INK.dim));
              if (phase !== 'recording') for (const [x, y] of splashes) {
                ctx.strokeStyle = INK.exact;
                ctx.lineWidth = 1.5;
                ctx.setLineDash([3, 3]);
                ctx.beginPath();
                ctx.arc(ox + at(x), oy + at(y), 10, 0, 2 * Math.PI);
                ctx.stroke();
                ctx.setLineDash([]);
              }
            }}
          />
        </Panel>
        <Panel title="What one of the microphones hears">
          <Stage
            label="The recording of one microphone"
            height={() => 90}
            draw={(ctx, w, h) => {
              const g = chart(ctx, w, h, { x: [0, LONG], y: [-0.2, 0.2], left: 8, right: 8, top: 4, bottom: 8 });
              g.curve(c.tape.map((t, i) => [i, t[Math.floor(t.length * 0.62)] ?? 0] as const), INK.now, 1.6);
              if (phase === 'playing') g.upright(LONG - step.current, INK.start, [], 2);
              if (!c.tape.length) label(ctx, 'nothing recorded yet', w / 2, h / 2, INK.dim, 'center');
            }}
          />
        </Panel>
      </div>
      <DemoControls>
        <Legend>
          <Scale colours={WATER} from="low" to="high" />
          <Key colour={INK.wall} dot>posts</Key>
          <Key colour={INK.dim} dot>microphones</Key>
          <Key colour={INK.exact} dashed>where the drops fell</Key>
        </Legend>
        <Row>
          <ActionButton primary onClick={record}>1. Let the drops fall and record</ActionButton>
          <ActionButton primary onClick={play} disabled={phase === 'ready' || phase === 'recording'}>2. Calm the water, play it backwards</ActionButton>
          {(phase === 'recording' || phase === 'playing') && <ActionButton onClick={() => { for (let k = 0; k < 40; k++) goOn(3); redraw((q) => q + 1); }}>Skip ahead</ActionButton>}
        </Row>
        <OptionGroup aria-label="Posts" options={[{ value: 'posts', label: 'With posts' }, { value: 'clear', label: 'Clear water' }]} value={posts} onValueChange={setPosts} />
        <LabeledSlider label="Microphones" value={mics} min={4} max={200} step={2} onValueChange={setMics} />
        <Callout>{said[phase]}{phase === 'done' && mics < 30 ? ' With so few microphones, much of the wave slipped between them, and the splash is weak and surrounded by noise.' : ''}</Callout>
        <DemoNote>{N} × {N} cells, {LONG} steps each way, about {fmt((LONG * Math.sqrt(0.45)) / N, 1)} crossings of the tank. The rim lets waves out. What is still among the posts when the recording stops is lost, so the copy is never perfect.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
