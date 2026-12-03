'use client';

import React, { useMemo, useState } from 'react';
import {
  ActionButton,
  DemoCallout,
  DemoControls,
  DemoFrame,
  DemoNote,
  DemoStat,
  LabeledSlider,
  ToggleButton,
} from '@/components/shared/DemoControls';
import { Stepper } from '@/components/SetTheory/Equivalence/Stepper';
import {
  forwardRoom,
  newcomerRoom,
  occupantTrail,
  pair,
  type Guest,
  type HotelEvent,
  type Seat,
} from '@/lib/set-theory/countable';
import { INK, MONO, disc, label, pointerPos, useAnimationLoop, useCanvas } from '../shared/canvas';
import { Key, Legend } from '../shared/ui';

/**
 * Demo 1, "Hilbert's Hotel". A row of rooms 0, 1, 2, … (the first 32 drawn, fading into "…"), every
 * one taken. Each arrival or departure is a rule from lib/set-theory/countable.ts: everyone moves at
 * once (animated), the newcomers file in from the arrival area above the row, and the hotel is full
 * again. The state is the list of events; who is in a room is found by running the events backwards,
 * so tapping a room (or choosing it with the stepper) traces its guest's moves.
 */

const ROOMS = 32;
const H = 300;
const ROW_Y = 222;
const LEFT = 52;
const MIN_W = 760;
const SECONDS = 1.6;
const MAX_EVENTS = 30;
const BUSES = 5;
const BUS_SEATS = 10;

/** Colours for newcomers: the opening-night guests are sky (set A); arrivals cycle through these. */
const NEW = [INK.b, INK.c, '#a3e635', INK.ordinal, INK.missed, '#f472b6', INK.order];

function colourOf(g: Guest): string {
  if (g.arrival === 0) return INK.a;
  return NEW[(g.arrival - 1 + Math.max(0, g.bus - 1)) % NEW.length];
}

/** Every newcomer seat an event fills (only the seats drawn in the arrival area). */
function seatsOf(e: HotelEvent): Seat[] {
  switch (e.kind) {
    case 'one':
      return [{ bus: 0, seat: 0 }];
    case 'k':
      return Array.from({ length: e.k }, (_, seat) => ({ bus: 0, seat }));
    case 'bus':
      return Array.from({ length: ROOMS / 2 }, (_, seat) => ({ bus: 1, seat }));
    case 'buses': {
      const out: Seat[] = [];
      for (let bus = 1; bus <= BUSES; bus++) for (let seat = 0; seat < BUS_SEATS; seat++) out.push({ bus, seat });
      return out;
    }
    case 'oddLeave':
      return [];
  }
}

/**
 * Rooms among the first ROOMS that nothing lands in, worked out forwards: every old guest's new room
 * and every newcomer's room are marked, and the unmarked rooms counted. Always zero, which is the point.
 */
function emptyRooms(e: HotelEvent | undefined): number {
  if (!e) return 0;
  const hit = new Uint8Array(ROOMS);
  for (let r = 0; r < 2 * ROOMS + 2; r++) {
    const to = forwardRoom(e, r);
    if (to !== null && to < ROOMS) hit[to] = 1;
  }
  for (let bus = 0; bus <= ROOMS; bus++)
    for (let seat = 0; seat <= ROOMS; seat++) {
      const to = newcomerRoom(e, { bus, seat });
      if (to !== null && to < ROOMS) hit[to] = 1;
    }
  return hit.reduce((n, v) => n + (v ? 0 : 1), 0);
}

function ruleText(e: HotelEvent | undefined): string {
  if (!e) return 'Opening night: every room is taken, guest n in room n. There is no vacancy sign.';
  switch (e.kind) {
    case 'one':
      return 'Every guest moves from room n to room n + 1 at the same moment. Room 0 is now free, and the newcomer takes it.';
    case 'k':
      if (e.k === 1) return ruleText({ kind: 'one' });
      return `Every guest moves from room n to room n + ${e.k}. Rooms 0 to ${e.k - 1} are free, and the ${e.k} newcomers take them in order.`;
    case 'bus':
      return 'Every guest moves from room n to room 2n, which frees every odd room. Seat s of the bus goes to room 2s + 1: seat 0 to room 1, seat 1 to room 3, and so on for ever.';
    case 'buses':
      return `Call the people already inside “bus 0”. Seat s of bus b goes to room π(b, s) = (b + s)(b + s + 1)/2 + s, Cantor’s pairing, so a guest in room n moves to room π(0, n) = n(n + 3)/2 and seat 2 of bus 1 goes to room ${pair(1, 2)}. Pairing is one to one and onto, so every seat gets its own room and no room is left empty.`;
    case 'oddLeave':
      return 'Everyone in an odd room checks out: infinitely many guests leave. The rest move from room n to room n/2, and the hotel is exactly as full as before.';
  }
}

function guestName(g: Guest): string {
  if (g.arrival === 0) return `the opening-night guest of room ${g.seat}`;
  if (g.bus === 0) return `newcomer ${g.seat + 1} of event ${g.arrival}`;
  return `seat ${g.seat} of bus ${g.bus} (event ${g.arrival})`;
}

export function HilbertsHotel() {
  const [events, setEvents] = useState<HotelEvent[]>([]);
  const [t, setT] = useState(1);
  const [k, setK] = useState(3);
  const [room, setRoom] = useState(5);
  const [slow, setSlow] = useState(false);

  const animating = t < 1;
  const last = events[events.length - 1];
  const before = useMemo(() => events.slice(0, -1), [events]);

  useAnimationLoop((dt) => setT((v) => Math.min(1, v + dt / (SECONDS * (slow ? 4 : 1)))), animating);

  const push = (e: HotelEvent) => {
    if (animating || events.length >= MAX_EVENTS) return;
    setEvents((list) => [...list, e]);
    setT(0);
  };

  const trail = useMemo(() => occupantTrail(events, room), [events, room]);
  const empty = useMemo(() => emptyRooms(last), [last]);

  const canvasRef = useCanvas(
    (ctx, width) => {
      const roomW = (width - LEFT - 46) / ROOMS;
      const rx = (r: number) => LEFT + (r + 0.5) * roomW;
      const end = LEFT + ROOMS * roomW;
      const rad = Math.min(9, roomW * 0.36);
      const fade = (x: number) => (x <= end ? 1 : Math.max(0, 1 - (x - end) / 40));

      // Rooms.
      for (let r = 0; r < ROOMS; r++) {
        const x = LEFT + r * roomW;
        ctx.fillStyle = INK.universeSoft;
        ctx.fillRect(x + 1.5, ROW_Y - 18, roomW - 3, 36);
        ctx.strokeStyle = r === room ? INK.result : INK.universe;
        ctx.lineWidth = r === room ? 2 : 1;
        ctx.strokeRect(x + 1.5, ROW_Y - 18, roomW - 3, 36);
        ctx.font = MONO;
        ctx.fillStyle = r === room ? INK.result : INK.muted;
        ctx.textAlign = 'center';
        ctx.fillText(String(r), rx(r), ROW_Y + 34);
      }
      const grad = ctx.createLinearGradient(end, 0, end + 40, 0);
      grad.addColorStop(0, INK.universe);
      grad.addColorStop(1, 'rgba(100, 116, 139, 0)');
      ctx.fillStyle = grad;
      ctx.fillRect(end, ROW_Y - 1, 40, 2);
      label(ctx, '…', end + 22, ROW_Y + 34, INK.muted, 'center');
      label(ctx, 'rooms', 8, ROW_Y + 34, INK.muted);

      const guestDisc = (x: number, y: number, colour: string, alpha: number) => {
        if (alpha <= 0) return;
        ctx.save();
        ctx.globalAlpha = alpha;
        disc(ctx, x, y, rad, colour);
        ctx.restore();
      };

      if (!animating || !last) {
        // The trail of the selected room's guest, as arcs over the rooms it passed through.
        const rooms = trail.rooms;
        ctx.strokeStyle = INK.result;
        ctx.lineWidth = 1.5;
        for (let i = 0; i + 1 < rooms.length; i++) {
          const a = rooms[i];
          const b = rooms[i + 1];
          if (a === b || (a >= ROOMS && b >= ROOMS)) continue;
          const xa = rx(Math.min(a, ROOMS + 0.6));
          const xb = rx(Math.min(b, ROOMS + 0.6));
          const lift = Math.min(70, 14 + Math.abs(xb - xa) * 0.25);
          ctx.beginPath();
          ctx.moveTo(xa, ROW_Y - 20);
          ctx.quadraticCurveTo((xa + xb) / 2, ROW_Y - 20 - lift, xb, ROW_Y - 20);
          ctx.stroke();
          disc(ctx, xb, ROW_Y - 20, 2.5, INK.result);
        }
        for (let r = 0; r < ROOMS; r++) guestDisc(rx(r), ROW_Y, colourOf(occupantTrail(events, r).guest), 1);
        label(ctx, events.length ? 'Full again. Choose another arrival or departure below.' : 'Every room is taken. Choose an arrival below.', LEFT, 26, INK.muted);
        return;
      }

      // Mid-move: old guests travel from their old rooms to their new ones, newcomers file in.
      const s = t * t * (3 - 2 * t);
      const scan = last.kind === 'oddLeave' ? 2 * ROOMS + 2 : ROOMS;
      for (let r = 0; r < scan; r++) {
        const colour = colourOf(occupantTrail(before, r).guest);
        const to = forwardRoom(last, r);
        if (to === null) {
          const x = rx(r);
          guestDisc(x, ROW_Y - 90 * s, colour, (1 - s) * fade(x));
          if (r < ROOMS && s < 0.6) {
            ctx.strokeStyle = INK.bad;
            ctx.lineWidth = 1.5;
            ctx.beginPath();
            ctx.arc(x, ROW_Y - 90 * s, rad + 2, 0, 2 * Math.PI);
            ctx.stroke();
          }
          continue;
        }
        if (r >= ROOMS && to >= ROOMS) continue;
        const x0 = rx(Math.min(r, ROOMS + 2));
        const x1 = rx(Math.min(to, ROOMS + 2));
        const x = x0 + (x1 - x0) * s;
        guestDisc(x, ROW_Y - Math.sin(Math.PI * s) * Math.min(26, 6 + Math.abs(x1 - x0) * 0.08), colour, fade(x));
      }

      // The arrivals: a queue, one bus, or a grid of buses above the row.
      const seats = seatsOf(last);
      const seatPos = ({ bus, seat }: Seat): [number, number] => {
        if (last.kind === 'buses') return [rx(seat), 26 + (bus - 1) * 24];
        if (last.kind === 'bus') return [rx(seat), 70];
        return [rx(seat), 80];
      };
      if (last.kind === 'buses')
        for (let bus = 1; bus <= BUSES; bus++)
          label(ctx, `bus ${bus}`, 6, 30 + (bus - 1) * 24, colourOf({ arrival: events.length, bus, seat: 0 }));
      else if (last.kind === 'bus') label(ctx, 'bus', 6, 74, colourOf({ arrival: events.length, bus: 1, seat: 0 }));
      else if (last.kind !== 'oddLeave') label(ctx, 'arriving', 6, 84, INK.muted);
      if (last.kind === 'buses' || last.kind === 'bus') label(ctx, '… for ever', rx(Math.min(ROOMS - 2, last.kind === 'bus' ? ROOMS / 2 : BUS_SEATS)), last.kind === 'bus' ? 74 : 30, INK.muted);
      for (const seat of seats) {
        const to = newcomerRoom(last, seat);
        if (to === null) continue;
        const [x0, y0] = seatPos(seat);
        const x1 = rx(Math.min(to, ROOMS + 2));
        const x = x0 + (x1 - x0) * s;
        const y = y0 + (ROW_Y - y0) * s;
        guestDisc(x, y, colourOf({ arrival: events.length, ...seat }), fade(x));
      }
    },
    [events, t, room, trail],
  );

  const onTap = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const [x, y] = pointerPos(e);
    const width = e.currentTarget.getBoundingClientRect().width;
    const roomW = (width - LEFT - 46) / ROOMS;
    const r = Math.floor((x - LEFT) / roomW);
    if (r >= 0 && r < ROOMS && y > ROW_Y - 40 && y < ROW_Y + 44) setRoom(r);
  };

  const g = trail.guest;
  // The rooms its guest has been in, without the steps where it stayed put (room 0 can map to itself).
  const path = trail.rooms.filter((r, i) => i === 0 || r !== trail.rooms[i - 1]);
  const moves = path.length - 1;
  const full = events.length >= MAX_EVENTS;

  return (
    <DemoFrame>
      <div className="overflow-x-auto" style={{ background: INK.background }}>
        <canvas
          ref={canvasRef}
          className="block w-full"
          style={{ height: H, minWidth: MIN_W }}
          onPointerDown={onTap}
          role="img"
          aria-label={`Hilbert’s Hotel: rooms 0 to ${ROOMS - 1} of infinitely many, every one occupied. ${ruleText(last)}`}
        />
      </div>
      <DemoControls>
        <div className="flex flex-wrap items-end gap-2">
          <ActionButton primary onClick={() => push({ kind: 'one' })} disabled={animating || full}>
            One new guest
          </ActionButton>
          <ActionButton onClick={() => push({ kind: 'k', k })} disabled={animating || full}>
            {k} new {k === 1 ? 'guest' : 'guests'}
          </ActionButton>
          <ActionButton onClick={() => push({ kind: 'bus' })} disabled={animating || full}>
            A bus of infinitely many
          </ActionButton>
          <ActionButton onClick={() => push({ kind: 'buses' })} disabled={animating || full}>
            Infinitely many buses
          </ActionButton>
          <ActionButton onClick={() => push({ kind: 'oddLeave' })} disabled={animating || full}>
            Odd rooms check out
          </ActionButton>
          <ActionButton
            onClick={() => {
              setEvents([]);
              setT(1);
            }}
            disabled={animating || events.length === 0}
          >
            Reset
          </ActionButton>
          <ToggleButton pressed={slow} onPressedChange={setSlow}>
            Slow motion ¼×
          </ToggleButton>
        </div>
        <LabeledSlider label="Group size k" value={k} min={1} max={10} onValueChange={setK} className="max-w-xs" />
        <DemoCallout>{ruleText(last)}</DemoCallout>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={events.length} label="arrivals and departures so far" />
          <DemoStat value={empty} label={`empty rooms among 0 to ${ROOMS - 1}, checked from the move rule`} tone="emerald" />
          <DemoStat value={`room ${room}`} label="selected (tap a room)" />
          <DemoStat value={moves} label="times its guest has moved" />
        </div>
        <div className="flex flex-wrap items-center gap-3 text-sm">
          <Stepper label="Selected room" value={room} onChange={setRoom} min={0} max={ROOMS - 1} format={String} colour={INK.result} />
          <span aria-live="polite" className="break-words">
            Room {room} holds {guestName(g)}
            {moves > 0 ? <>, who has been in rooms {path.length > 10 ? `${path.slice(0, 2).join(' → ')} → … → ${path.slice(-6).join(' → ')}` : path.join(' → ')}.</> : <>, who has not moved.</>}
          </span>
        </div>
        {full && <DemoNote>That is {MAX_EVENTS} events: press Reset to start a fresh night.</DemoNote>}
        <Legend>
          <Key colour={INK.a}>opening-night guests</Key>
          <Key colour={NEW[0]}>newcomers (each arrival, and each bus, gets its own colour)</Key>
          <Key colour={INK.bad}>leaving</Key>
          <Key colour={INK.result}>the selected room and its guest’s moves</Key>
        </Legend>
        <DemoNote>
          Rooms are numbered from 0, and only the first {ROOMS} are drawn; the row carries on for ever. Every move happens at once, so nobody is ever without a room.
          The empty-room count is worked out forwards, by marking where every guest and newcomer lands.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
