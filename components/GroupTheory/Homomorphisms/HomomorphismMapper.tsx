'use client';

import React, { useMemo, useState } from 'react';
import { cyclic, group } from '@/lib/group-theory/catalogue';
import { elementOrder, extend, homomorphisms, image, kernel, times, type FiniteGroup } from '@/lib/group-theory/finite';
import { MathText } from '@/components/shared/MathText';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoStat, INK, LETTERS, OptionGroup, Panels, label, shade } from '../shared/kit';
import { GraphView, arrowsOf } from '../shared/GraphView';

const FROM = ['Z_12', 'S_3', 'D_4', 'Q_8', 'D_6', 'A_4', 'S_4'];
const TO = ['Z_2', 'Z_3', 'Z_4', 'Z_6', 'S_3', 'D_4', 'A_4'];
const made = new Map<string, FiniteGroup>();
const get = (name: string) => {
  const m = /^Z_(\d)$/.exec(name);
  if (!m) return group(name);
  if (!made.has(name)) made.set(name, cyclic(Number(m[1])));
  return made.get(name)!;
};

/** Send each generator somewhere. The rest of the map is then forced, and it either fits or breaks. */
export function HomomorphismMapper() {
  const [from, setFrom] = useState('S_4');
  const [to, setTo] = useState('S_3');
  const [G, H] = [get(from), get(to)];
  const all = useMemo(() => homomorphisms(G, H), [G, H]);
  const best = (list: typeof all) => list.reduce((a, b) => (image(b.map).length > image(a.map).length ? b : a)).images;
  const [images, setImages] = useState<readonly number[]>(() => best(homomorphisms(get('S_4'), get('S_3'))));
  const [active, setActive] = useState(0);
  const gen = Math.min(active, G.gens.length - 1);
  const result = useMemo(() => extend(G, H, images), [G, H, images]);
  const ok = 'map' in result;
  // What the walk managed to assign before it broke.
  const map = useMemo(() => {
    if ('map' in result) return result.map;
    const m = new Int32Array(G.n).fill(-1);
    m[0] = 0;
    const queue = [0];
    for (const a of queue) for (let i = 0; i < G.gens.length; i++) {
      if (a === result.clash.at && i === result.clash.gen) return m;
      const b = times(G, a, G.gens[i]);
      if (m[b] < 0) {
        m[b] = times(H, m[a], images[i]);
        queue.push(b);
      }
    }
    return m;
  }, [G, H, images, result]);
  const colour = (h: number) => (h < 0 ? '#1e293b' : h === 0 ? INK.home : shade(h - 1, Math.max(H.n - 1, 2)));
  const gl = useMemo(() => arrowsOf(G, G.gens), [G]);
  const hl = useMemo(() => arrowsOf(H, H.gens), [H]);
  const now = all.findIndex((h) => h.images.join() === images.join());
  const choose = (f: string, t: string) => {
    setFrom(f);
    setTo(t);
    setActive(0);
    setImages(best(homomorphisms(get(f), get(t))));
  };
  const say = (K: FiniteGroup, x: number) => <strong><MathText>{K.names[x]}</MathText></strong>;
  const im = ok ? image(result.map).length : 0;
  const ker = ok ? kernel(result.map).length : 0;

  return (
    <DemoFrame>
      <Panels>
        <GraphView
          id={from}
          n={G.n}
          links={gl}
          twoWay={G.gens.map((g) => times(G, g, g) === 0)}
          height={360}
          label={`The Cayley diagram of the first group. Each dot has the colour of the element it is sent to. ${ok ? 'The map fits everywhere.' : 'The map breaks at one arrow.'}`}
          colour={(i) => colour(map[i])}
          text={(i) => (i === 0 ? 'e' : G.gens.includes(i) ? 'abcd'[G.gens.indexOf(i)] : null)}
          chosen={(i) => (!ok && (i === result.clash.at || i === times(G, result.clash.at, G.gens[result.clash.gen])) ? INK.bad : null)}
          look={([a, , l]) => (!ok && a === result.clash.at && l === result.clash.gen ? { colour: INK.bad, width: 5 } : { opacity: 0.55 })}
          over={(ctx) => label(ctx, 'from here', 12, 16, INK.dim, 'left', '12px ui-sans-serif, system-ui, sans-serif')}
          onTap={(i) => {
            const k = G.gens.indexOf(i);
            if (k >= 0) setActive(k);
          }}
        />
        <GraphView
          id={`to ${to}`}
          n={H.n}
          links={hl}
          twoWay={H.gens.map((g) => times(H, g, g) === 0)}
          height={360}
          label="The Cayley diagram of the second group. Tap an element to send the chosen generator there."
          colour={colour}
          text={(i) => H.names[i]}
          chosen={(i) => (images[gen] === i ? LETTERS[gen] : null)}
          look={() => ({ opacity: 0.35, colour: '#94a3b8' })}
          over={(ctx) => label(ctx, 'to here', 12, 16, INK.dim, 'left', '12px ui-sans-serif, system-ui, sans-serif')}
          onTap={(i) => setImages(images.map((v, k) => (k === gen ? i : v)))}
        />
      </Panels>
      <DemoControls>
        <div className="grid gap-3 sm:grid-cols-2">
          <div>
            <p className="mb-1.5 text-xs text-muted-foreground">From</p>
            <OptionGroup aria-label="From" options={FROM.map((x) => ({ value: x, label: <MathText>{x}</MathText> }))} value={from} onValueChange={(v) => choose(v, to)} />
          </div>
          <div>
            <p className="mb-1.5 text-xs text-muted-foreground">To</p>
            <OptionGroup aria-label="To" options={TO.map((x) => ({ value: x, label: <MathText>{x}</MathText> }))} value={to} onValueChange={(v) => choose(from, v)} />
          </div>
        </div>
        {G.gens.map((g, i) => (
          <div key={g} className="flex flex-wrap items-center gap-1.5">
            <button type="button" aria-pressed={i === gen} onClick={() => setActive(i)} className={`rounded-md border px-2 py-1 text-sm ${i === gen ? 'border-primary bg-primary/10' : ''}`}>
              <span aria-hidden className="mr-1.5 inline-block h-2.5 w-2.5 rounded-full" style={{ background: LETTERS[i] }} />
              {'abcd'[i]} (order {elementOrder(G, g)}) goes to
            </button>
            {H.names.map((name, h) => (
              <button key={h} type="button" aria-pressed={images[i] === h} aria-label={`Send ${'abcd'[i]} to ${name}`} onClick={() => {
                setActive(i);
                setImages(images.map((v, k) => (k === i ? h : v)));
              }} className={`min-w-8 rounded-md px-1.5 py-1 text-xs font-semibold text-slate-950 ${images[i] === h ? 'ring-2 ring-foreground ring-offset-2 ring-offset-background' : 'opacity-60 hover:opacity-100'}`} style={{ background: colour(h) }}><MathText>{name}</MathText></button>
            ))}
          </div>
        ))}
        <div className="flex flex-wrap items-center gap-3">
          <ActionButton primary onClick={() => setImages(all[(now + 1) % all.length].images)}>Next one that works</ActionButton>
          <span className="text-sm text-muted-foreground">{ok ? `This is number ${now + 1} of ${all.length}.` : `${all.length} of the ${H.n ** G.gens.length} choices work.`}</span>
        </div>
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={all.length} label="homomorphisms in all" />
          <DemoStat value={ok ? ker : '–'} label="elements sent to e: the kernel" />
          <DemoStat value={ok ? im : '–'} label="elements reached: the image" />
        </div>
        <DemoCallout>
          {ok ? (
            im === 1 ? <>Everything goes to <em>e</em>. That always works, and says nothing.</> : <>It fits: every arrow in the first diagram matches a move in the second. The {G.n} elements fall into {im} colours with {ker} in each, and {G.n} = {ker} × {im}.</>
          ) : (
            <>
              It breaks at the red arrow. The dot it points to, {say(G, times(G, result.clash.at, G.gens[result.clash.gen]))}, was already sent to {say(H, result.clash.already)}, but going there along the red arrow gives {say(H, result.clash.wanted)}. {elementOrder(G, G.gens[gen]) % elementOrder(H, images[gen]) ? <>One reason: {'abcd'[gen]} has order {elementOrder(G, G.gens[gen])}, and it cannot be sent to an element of order {elementOrder(H, images[gen])}.</> : null}
            </>
          )}
        </DemoCallout>
      </DemoControls>
    </DemoFrame>
  );
}
