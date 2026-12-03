import { describe, it, expect } from 'vitest';
import {
  DARK_ROOM_CANDLE,
  DARK_ROOM_DARK_POINT,
  DARK_ROOM_TILES,
  cornerEighths,
  firstLatticePoint,
  latticeClass,
  penroseRegion,
  penroseRoom,
  tileBoundary,
  tileRoomTable,
} from '@/lib/billiards/illumination';
import { advance, firstHit, reflect } from '@/lib/billiards/table';
import { mulberry32 } from '@/lib/frontier-geometry/rupert';

describe('Penrose’s unilluminable room', () => {
  const room = penroseRoom();

  const reached = (from: { x: number; y: number }) => {
    const seen = new Set<string>();
    const rand = mulberry32(11);
    for (let k = 0; k < 400; k++) {
      const th = rand() * 2 * Math.PI;
      let ball = { pos: from, dir: { x: Math.cos(th), y: Math.sin(th) } };
      for (let s = 0; s < 300; s++) {
        ball = advance(room.table, ball, 0.05).ball;
        seen.add(penroseRegion(room, ball.pos));
      }
    }
    return seen;
  };

  it('keeps the pockets dark from the corridor', () => {
    const seen = reached({ x: 0.1, y: 0.05 });
    expect(seen.has('upper')).toBe(true);
    expect(seen.has('lower')).toBe(true);
    expect(seen.has('pocket')).toBe(false);
    expect(seen.has('outside')).toBe(false);
  });

  it('keeps the far half’s pockets dark from the upper half', () => {
    const rand = mulberry32(3);
    let lowerPocket = false;
    for (let k = 0; k < 300; k++) {
      const th = rand() * 2 * Math.PI;
      let ball = { pos: { x: 0.2, y: room.h + 0.8 }, dir: { x: Math.cos(th), y: Math.sin(th) } };
      for (let s = 0; s < 300; s++) {
        ball = advance(room.table, ball, 0.05).ball;
        if (penroseRegion(room, ball.pos) === 'pocket' && ball.pos.y < 0) lowerPocket = true;
      }
    }
    expect(lowerPocket).toBe(false);
  });

  it('keeps the corridor and the far half dark from a pocket', () => {
    const p = { x: -(room.a + room.c) / 2, y: room.h - room.pocket / 2 };
    expect(penroseRegion(room, p)).toBe('pocket');
    const seen = reached(p);
    expect(seen.has('upper')).toBe(true);
    expect(seen.has('corridor')).toBe(false);
    expect(seen.has('lower')).toBe(false);
  });
});

describe('Tokarsky’s lattice argument', () => {
  it('classifies lattice points', () => {
    expect(latticeClass(1, 0)).toBe('A');
    expect(latticeClass(0, 1)).toBe('B');
    expect(latticeClass(0, 0)).toBe('C');
    expect(latticeClass(1, 1)).toBe('C');
    expect(latticeClass(-3, 4)).toBe('A');
  });

  it('never meets another A point first on the way from one A point to another', () => {
    for (let a = -12; a <= 12; a += 2)
      for (let b = -12; b <= 12; b += 2) {
        if (!a && !b) continue;
        const [x, y] = firstLatticePoint([1, 0], [1 + a, b]);
        expect(latticeClass(x, y)).not.toBe('A');
      }
  });

  it('builds a room whose B and C points are all corners', () => {
    const loop = tileBoundary(DARK_ROOM_TILES);
    const eighths = cornerEighths(loop);
    loop.forEach(([x, y], i) => {
      if (latticeClass(x, y) !== 'A') expect(eighths[i]).not.toBe(4);
    });
    // Lattice points inside the room (not on the wall) are all A points.
    const onWall = new Set(loop.map(([x, y]) => `${x},${y}`));
    const inside = new Set<string>();
    for (const t of DARK_ROOM_TILES) for (const [x, y] of t) if (!onWall.has(`${x},${y}`)) inside.add(`${x},${y}`);
    expect([...inside].sort()).toEqual(['1,0', '5,0']);
    expect(DARK_ROOM_CANDLE).toEqual({ x: 1, y: 0 });
    expect(DARK_ROOM_DARK_POINT).toEqual({ x: 5, y: 0 });
  });

  it('sends a laser from P along every lattice direction into a corner', () => {
    const { table, corners } = tileRoomTable(DARK_ROOM_TILES);
    for (let a = -6; a <= 6; a++)
      for (let b = -6; b <= 6; b++) {
        if (!a && !b) continue;
        const l = Math.hypot(a, b);
        let pos = DARK_ROOM_CANDLE;
        let dir = { x: a / l, y: b / l };
        let cornered = false;
        for (let k = 0; k < 50 && !cornered; k++) {
          const h = firstHit(table, pos, dir)!;
          // the segment pos → hit never passes through Q
          const q = DARK_ROOM_DARK_POINT;
          const t = Math.max(0, Math.min(h.t, (q.x - pos.x) * dir.x + (q.y - pos.y) * dir.y));
          expect(Math.hypot(pos.x + t * dir.x - q.x, pos.y + t * dir.y - q.y)).toBeGreaterThan(1e-6);
          cornered = corners.some((c) => Math.hypot(c.x - h.point.x, c.y - h.point.y) < 1e-7);
          pos = h.point;
          const r = reflect(dir, h.normal);
          const n = Math.hypot(r.x, r.y);
          dir = { x: r.x / n, y: r.y / n };
        }
        expect(cornered).toBe(true);
      }
  });

  it('is a single simple polygon with 24 walls and area 27/2', () => {
    const { corners } = tileRoomTable(DARK_ROOM_TILES);
    expect(corners).toHaveLength(24);
    let area = 0;
    corners.forEach((p, i) => {
      const q = corners[(i + 1) % corners.length];
      area += p.x * q.y - q.x * p.y;
    });
    expect(area / 2).toBeCloseTo(13.5, 12);
  });
});
