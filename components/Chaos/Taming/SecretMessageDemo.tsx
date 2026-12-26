'use client';

import { useDeferredValue, useMemo, useState } from 'react';
import { ActionButton, DemoControls, DemoFrame, DemoNote, DemoStat, ToggleButton } from '@/components/shared/DemoControls';
import { cleanMessage, fromBits, KEYS, MESSAGE_LIMIT, PER_BIT, receive, send, tap, toBits } from '@/lib/chaos/taming';
import { Callout, chart, clamp, fmt, INK, Key, LabeledSlider, Legend, Pair, Panel, Stage, TextField } from '../shared/kit';

const SHOWN = 12;
/** A message hidden in a chaotic signal, read with the right numbers, and then read without them. */
export function SecretMessageDemo() {
  const [text, setText] = useState('MEET ME AT NOON');
  const [r, setR] = useState(KEYS.r);
  const [sigma, setSigma] = useState(KEYS.sigma);
  const [spy, setSpy] = useState(false);
  const [bit, setBit] = useState(10);
  const message = cleanMessage(text) || 'HELLO';
  const late = useDeferredValue(message);
  const bits = useMemo(() => toBits(late), [late]);
  const wire = useMemo(() => send(bits), [bits]);
  const heard = useMemo(() => receive(wire, { ...KEYS, r, sigma }), [wire, r, sigma]);
  const stolen = useMemo(() => (spy ? tap(wire) : null), [spy, wire]);
  const wrong = bits.filter((b, i) => b !== heard.bits[i]).length;
  const first = clamp(bit, 0, Math.max(0, bits.length - SHOWN));
  const part = (v: ArrayLike<number>) => Array.from({ length: SHOWN * 50 + 1 }, (_, i): [number, number] => [first + i / 50, v[Math.min(v.length - 1, Math.round((first + i / 50) * PER_BIT))]]);
  const odd = cleanMessage(text).length < text.trim().length;
  const right = Math.abs(r - KEYS.r) < 0.05 && Math.abs(sigma - KEYS.sigma) < 0.05;
  const readings = stolen ? [fromBits(stolen.bits), fromBits(stolen.bits.map((b) => 1 - b))] : [];
  const best = readings.length ? Math.max(...readings.map((s) => [...s].filter((c, i) => c === late[i]).length)) : 0;
  return (
    <DemoFrame>
      <Panel title="What goes down the wire">
        <Stage
          label="The chaotic signal that carries the message"
          height={(w) => clamp(w * 0.24, 150, 200)}
          draw={(ctx, w, h) => {
            const c = chart(ctx, w, h, { x: [first, first + SHOWN], y: [-40, 40], yTicks: [-30, 0, 30], left: 30, bottom: 12, top: 12 });
            c.curve(part(wire), INK.crowd, 1.4);
          }}
        />
      </Panel>
      <Panel title="What the receiver’s own circuit makes of it: gap between the wire and its copy">
        <Stage
          label="Gap between the wire and the receiver's copy, with the bits that were sent"
          height={(w) => clamp(w * 0.28, 170, 230)}
          draw={(ctx, w, h) => {
            const c = chart(ctx, w, h, { x: [first, first + SHOWN], y: [-4, 5.4], yTicks: [-3, 0, 3], xTicks: Array.from({ length: SHOWN / 2 + 1 }, (_, i) => first + 2 * i), xText: (v) => String(v + 1), xName: 'bit', left: 30 });
            c.inside(() => {
              for (let i = 0; i < SHOWN; i++) {
                const k = first + i;
                if (k >= bits.length) break;
                if (bits[k]) {
                  ctx.fillStyle = INK.calmSoft;
                  ctx.fillRect(c.X(k), c.top, c.X(k + 1) - c.X(k), c.bottom - c.top);
                }
                ctx.fillStyle = heard.bits[k] === bits[k] ? INK.text : INK.limit;
                ctx.font = '600 13px ui-monospace, monospace';
                ctx.textAlign = 'center';
                ctx.fillText(String(heard.bits[k]), c.X(k + 0.5), c.top + 14);
              }
            });
            c.curve(part(heard.gap), INK.one, 1.4);
          }}
        />
      </Panel>
      <DemoControls>
        <Legend>
          <Key colour={INK.crowd}>signal</Key>
          <Key colour={INK.one}>gap</Key>
          <Key colour={INK.calm}>a 1 was sent here</Key>
          <Key colour={INK.limit} dot>digit read wrongly</Key>
        </Legend>
        <TextField label={`Your message, up to ${MESSAGE_LIMIT} letters`} value={text} onChange={setText} max={MESSAGE_LIMIT} problem={odd ? 'Only letters, spaces and . ! ? - , are sent.' : null} mono />
        <LabeledSlider label="Look at bit" value={first + 1} min={1} max={Math.max(2, bits.length - SHOWN + 1)} onValueChange={(v) => setBit(v - 1)} />
        <LabeledSlider label={`Receiver’s first number (the sender has ${KEYS.r})`} value={r} min={40} max={51} step={0.1} displayValue={fmt(r, 1)} onValueChange={setR} />
        <LabeledSlider label={`Receiver’s second number (the sender has ${KEYS.sigma})`} value={sigma} min={10} max={22} step={0.1} displayValue={fmt(sigma, 1)} onValueChange={setSigma} />
        <div className="flex flex-wrap gap-2">
          <ActionButton onClick={() => { setR(KEYS.r); setSigma(KEYS.sigma); }} disabled={right}>Give the right numbers</ActionButton>
          <ToggleButton pressed={spy} onPressedChange={setSpy}>Let someone tap the wire</ToggleButton>
        </div>
        <p className="text-sm text-muted-foreground">
          The receiver reads{' '}
          <span className="break-all font-mono text-lg font-semibold text-module">{fromBits(heard.bits)}</span>
        </p>
        <DemoStat value={`${wrong} of ${bits.length}`} label="digits wrong" />
        <Callout>
          {right
            ? 'The receiver has the same circuit with the same numbers. Fed with the wire, it falls into step with the sender by itself, and the gap closes. For a 1, the sender changes a third number slightly. Then the two cannot quite agree, and the gap opens.'
            : wrong === 0
              ? 'The numbers are slightly off, and the message still gets through. That is handy for building circuits, and bad news for secrecy: a thief need not guess the key exactly.'
              : wrong <= bits.length / 5
                ? 'The numbers are a little off. The two circuits stay nearly in step, and only a few digits are read wrongly.'
                : 'With these numbers the receiver’s circuit never settles into step, and the message drowns.'}
        </Callout>
      </DemoControls>
      {stolen ? (
        <>
          <Pair>
            <Panel title="What the thief sees: each turning point against the next">
              <Stage
                label="Successive turning points of the signal, falling on two nearby curves"
                height={(w) => clamp(w * 0.75, 240, 320)}
                draw={(ctx, w, h) => {
                  const c = chart(ctx, w, h, { x: [5, 42], y: [5, 42], xTicks: [10, 20, 30, 40], yTicks: [10, 20, 30, 40], xName: 'height of one turning point', yName: 'height of the next', left: 30 });
                  for (const p of stolen.points) c.dot(p.a, p.b, stolen.bits[p.bit] ? INK.limit : INK.two, 2.4);
                }}
              />
            </Panel>
            <div className="space-y-3 p-4 text-sm" style={{ background: INK.background, color: INK.text }}>
              <p>The thief has only the wire, and no numbers. But the turning points fall on two curves, one for each kind of digit. Sort them into two piles, and there are two possible readings:</p>
              {readings.map((s, i) => <p key={i} className="break-all font-mono text-base" style={{ color: i ? INK.limit : INK.two }}>{s}</p>)}
              <p style={{ color: INK.dim }}>{best} of {late.length} letters are right in the better one.{best < 0.6 * late.length ? ' So short a message gives too few points to tell the two curves apart. Send a longer one.' : ' No key was needed.'}</p>
            </div>
          </Pair>
        </>
      ) : null}
      <DemoControls>
        <DemoNote>The circuit is Lorenz’s equations. The method follows Kevin Cuomo and Alan Oppenheim, who built it in 1993, and the attack follows Gabriel Pérez and Hilda Cerdeira (1995). Do not use chaos to keep secrets.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
