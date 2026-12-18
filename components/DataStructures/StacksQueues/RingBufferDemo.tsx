'use client';

import React, { useRef, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider } from '@/components/shared/DemoControls';
import { PixelSvg } from '@/components/CollatzConjecture/shared/chart';
import { RingBuffer } from '@/lib/data-structures/stacks-queues';
import { INK } from '../shared/palette';

type Last = { what: string; at: number | null; value?: number; failed?: boolean };

/**
 * A queue in a fixed array whose ends wrap round: add at the back, remove from the front, and
 * neither end ever shifts the items. With both ends open it is a deque.
 */
export function RingBufferDemo() {
  const [capacity, setCapacity] = useState(8);
  const buf = useRef(new RingBuffer<number>(8));
  const next = useRef(1);
  const [, setVersion] = useState(0);
  const [last, setLast] = useState<Last | null>(null);
  const [wraps, setWraps] = useState(0);
  const b = buf.current;
  const bump = () => setVersion((v) => v + 1);
  const resize = (c: number) => {
    setCapacity(c);
    buf.current = new RingBuffer<number>(c);
    next.current = 1;
    setLast(null);
    setWraps(0);
    bump();
  };
  const act = (what: 'pushBack' | 'popFront' | 'pushFront' | 'popBack') => {
    if (what === 'pushBack' || what === 'pushFront') {
      const v = next.current;
      const at = what === 'pushBack' ? b.pushBack(v) : b.pushFront(v);
      if (at === null) setLast({ what, at: null, failed: true });
      else {
        next.current++;
        // Slot 0 is a wrap unless the ring is simply starting there.
        if ((what === 'pushBack' && at === 0 && (b.size > 1 || (last?.what === 'popFront' && last.at === b.capacity - 1))) || (what === 'pushFront' && at === b.capacity - 1)) setWraps((w) => w + 1);
        setLast({ what, at, value: v });
      }
    } else {
      const r = what === 'popFront' ? b.popFront() : b.popBack();
      if (r && ((what === 'popFront' && r.at === b.capacity - 1) || (what === 'popBack' && r.at === 0 && b.size > 0))) setWraps((w) => w + 1);
      setLast(r ? { what, at: r.at, value: r.value } : { what, at: null, failed: true });
    }
    bump();
  };
  const items = b.toArray();
  let callout: string;
  if (!last) callout = 'An empty ring of slots. Add to the back of the queue; remove from the front. Keep going round and watch the ends wrap past the last slot to the first.';
  else if (last.failed) callout = last.what.startsWith('push') ? `The ring is full: all ${b.capacity} slots are in use. A fixed buffer must refuse (or overwrite the oldest, as audio and logging buffers do); a growable one would copy into a bigger ring.` : 'The ring is empty: nothing to remove.';
  else if (last.what === 'pushBack') callout = `Added ${last.value} at slot ${last.at}, the back. The back is (front + size) mod ${b.capacity}, so after the last slot it wraps to slot 0. Nothing moved.`;
  else if (last.what === 'popFront') callout = `Removed ${last.value} from slot ${last.at}, the front, and moved the front on by one. In an ordinary array, removing the first item would shift ${items.length === 0 ? 'every item behind it' : items.length === 1 ? 'the one behind it' : `all ${items.length} behind it`} left.`;
  else if (last.what === 'pushFront') callout = `Added ${last.value} before the front, at slot ${last.at}: a deque can grow at both ends.`;
  else callout = `Removed ${last.value} from the back, slot ${last.at}: used this way, the back end is a stack.`;
  return (
    <DemoFrame>
      <div style={{ background: INK.background }}>
        <PixelSvg height={260} label={`A ring buffer of ${b.capacity} slots holding ${items.join(', ') || 'nothing'}`}>
          {(w, h) => {
            const cx = w / 2;
            const cy = h / 2;
            // Leave room outside the ring for the “front” and “back” labels.
            const R = Math.min(h * 0.33, w * 0.3);
            const r = Math.max(12, Math.min(20, (Math.PI * R) / b.capacity * 0.8));
            return (
              <g>
                <circle cx={cx} cy={cy} r={R} fill="none" stroke={INK.grid} strokeWidth={2} />
                {b.slots.map((v, i) => {
                  const a = -Math.PI / 2 + (i / b.capacity) * 2 * Math.PI;
                  const x = cx + R * Math.cos(a);
                  const y = cy + R * Math.sin(a);
                  const isFront = b.size > 0 && i === b.head;
                  const isBack = b.size > 0 && i === b.tail;
                  const justNow = last && !last.failed && last.at === i;
                  const fill = v === undefined ? INK.empty : justNow ? INK.done : isFront ? INK.special : INK.item;
                  const lx = cx + (R + r + 14) * Math.cos(a);
                  const ly = cy + (R + r + 14) * Math.sin(a);
                  return (
                    <g key={i}>
                      <circle cx={x} cy={y} r={r} fill={fill} stroke={justNow && v === undefined ? INK.moving : INK.background} strokeWidth={2} />
                      <text x={x} y={y + 4} textAnchor="middle" fontSize={12} fontWeight={700} fill={v === undefined ? INK.faint : INK.background}>
                        {v ?? i}
                      </text>
                      {(isFront || isBack) && (
                        <text x={lx} y={ly + 4} textAnchor="middle" fontSize={11} fontWeight={700} fill={INK.pointer}>
                          {isFront && isBack ? 'both' : isFront ? 'front' : 'back'}
                        </text>
                      )}
                    </g>
                  );
                })}
                <text x={cx} y={cy + 4} textAnchor="middle" fontSize={12} fill={INK.dim}>
                  {b.size} / {b.capacity}
                </text>
              </g>
            );
          }}
        </PixelSvg>
      </div>
      <DemoControls>
        <div className="flex flex-wrap gap-2">
          <ActionButton primary onClick={() => act('pushBack')}>
            Add to back
          </ActionButton>
          <ActionButton onClick={() => act('popFront')}>Remove from front</ActionButton>
          <ActionButton onClick={() => act('pushFront')}>Add to front</ActionButton>
          <ActionButton onClick={() => act('popBack')}>Remove from back</ActionButton>
        </div>
        <LabeledSlider label="Slots (starts afresh)" value={capacity} min={4} max={12} onValueChange={resize} />
        <div className="grid grid-cols-2 gap-3">
          <DemoStat className="col-span-2" value={<span className="text-sm">{items.length ? items.join(' ') : '–'}</span>} label="queue, front to back" />
          <DemoStat value={b.size ? b.head : '–'} label="front slot" />
          <DemoStat value={wraps} label="times an end wrapped round" />
        </div>
        <DemoCallout>{callout}</DemoCallout>
        <DemoNote>Empty slots show their number. Violet: the front item. Green: the slot just written or emptied. Every operation is a constant number of steps.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
