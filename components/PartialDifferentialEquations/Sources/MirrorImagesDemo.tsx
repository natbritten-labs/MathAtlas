'use client';

import { useMemo, useState } from 'react';
import { allowed, HALF, images, KEPT, potential, type Charge, type Room } from '@/lib/pdes/sources';
import { SWING } from '../shared/colours';
import { ActionButton, Callout, clamp, DemoControls, DemoFrame, DemoNote, disc, fmt, Grip, INK, Keep, Key, Legend, line, OptionGroup, paintGrid, Row, Scale, Stage, ToggleButton } from '../shared/kit';

const [NX, NY] = [200, 128];
const VIEW: Record<Room, { cx: number; cy: number; unit: number }> = {
  open: { cx: 0, cy: 0, unit: 2.4 },
  wall: { cx: 0, cy: 0.35, unit: 2.4 },
  corner: { cx: 0.7, cy: 0.35, unit: 2.4 },
  gap: { cx: 0, cy: 0, unit: 3.4 },
  disc: { cx: 0, cy: 0, unit: 2.6 },
};
const ROOMS: { value: Room; label: string }[] = [
  { value: 'open', label: 'No wall' },
  { value: 'wall', label: 'One wall' },
  { value: 'corner', label: 'A corner' },
  { value: 'gap', label: 'Two walls' },
  { value: 'disc', label: 'A round room' },
];
const START: Charge[] = [{ x: 0.35, y: 0.55, q: 1 }];
/** One source and its reflections: a wall can be replaced by sources behind it. */
export function MirrorImagesDemo() {
  const [room, setRoom] = useState<Room>('corner');
  const [flip, setFlip] = useState<-1 | 1>(-1);
  const [charges, setCharges] = useState(START);
  const [ghosts, setGhosts] = useState(true);
  const v = VIEW[room];
  const scale = (w: number) => w / (2 * v.unit);
  const field = useMemo(() => {
    const f = potential(room, charges, flip);
    const s = (2 * v.unit) / NX;
    return Float64Array.from({ length: NX * NY }, (_, i) => {
      const [x, y] = [v.cx + ((i % NX) + 0.5 - NX / 2) * s, v.cy - (Math.floor(i / NX) + 0.5 - NY / 2) * s];
      return ghosts || allowed(room, x, y) ? f(x, y) : NaN;
    });
  }, [room, charges, flip, v, ghosts]);
  const move = (k: number, x: number, y: number) => {
    // Stay a little away from the wall.
    if (!allowed(room, x, y) || (room === 'disc' && Math.hypot(x, y) > 0.96) || (room === 'gap' && Math.abs(y) > 0.96)) return;
    if (Math.abs(x - v.cx) > v.unit * 0.96 || Math.abs(y - v.cy) > v.unit * 0.6) return;
    setCharges((all) => all.map((c, i) => (i === k ? { ...c, x, y } : c)));
  };
  const mirror = charges.flatMap((c) => images(room, c, flip));
  return (
    <DemoFrame>
      <Stage
        label="Sources in a room, their mirror images and lines of equal height"
        height={(w) => w * (NY / NX)}
        draw={(ctx, w, h) => {
          const k = scale(w);
          const [X, Y] = [(x: number) => w / 2 + (x - v.cx) * k, (y: number) => h / 2 - (y - v.cy) * k];
          // Contour lines: dark where the height passes a multiple of 0.06.
          paintGrid(ctx, NX, NY, (i, x, y) => {
            const q = field[i];
            if (Number.isNaN(q)) return null;
            const r = x < NX - 1 ? field[i + 1] : q;
            const d = y < NY - 1 ? field[i + NX] : q;
            const band = Math.floor(q / 0.06);
            const edge = band !== Math.floor(r / 0.06) || band !== Math.floor(d / 0.06);
            const c = 0.5 + 0.47 * Math.tanh(1.7 * q);
            return edge ? 0.5 + (c - 0.5) * 1.5 + (c >= 0.5 ? 0.09 : -0.09) : c;
          }, SWING, { x: 0, y: 0, w, h });
          if (ghosts && room !== 'open') {
            // The world behind the mirror is dimmed.
            ctx.save();
            ctx.beginPath();
            ctx.rect(0, 0, w, h);
            if (room === 'wall') ctx.rect(0, 0, w, Y(0));
            else if (room === 'corner') ctx.rect(X(0), 0, w - X(0), Y(0));
            else if (room === 'gap') ctx.rect(0, Y(HALF), w, Y(-HALF) - Y(HALF));
            else ctx.arc(X(0), Y(0), HALF * k, 0, 2 * Math.PI);
            ctx.clip('evenodd');
            ctx.fillStyle = 'rgba(10, 10, 26, 0.55)';
            ctx.fillRect(0, 0, w, h);
            ctx.restore();
            for (const c of mirror) {
              disc(ctx, clamp(X(c.x), -50, w + 50), clamp(Y(c.y), -50, h + 50), 7, INK.background);
              disc(ctx, clamp(X(c.x), -50, w + 50), clamp(Y(c.y), -50, h + 50), 5, c.q > 0 ? '#fb923c' : '#38bdf8');
            }
          }
          if (room === 'wall') line(ctx, 0, Y(0), w, Y(0), INK.exact, 3);
          if (room === 'corner') {
            line(ctx, X(0), Y(0), w, Y(0), INK.exact, 3);
            line(ctx, X(0), Y(0), X(0), 0, INK.exact, 3);
          }
          if (room === 'gap') for (const y of [HALF, -HALF]) line(ctx, 0, Y(y), w, Y(y), INK.exact, 3);
          if (room === 'disc') {
            ctx.strokeStyle = INK.exact;
            ctx.lineWidth = 3;
            ctx.beginPath();
            ctx.arc(X(0), Y(0), HALF * k, 0, 2 * Math.PI);
            ctx.stroke();
          }
        }}
        overlay={(w, h) => {
          const k = scale(w);
          return charges.map((c, i) => <Grip key={i} x={w / 2 + (c.x - v.cx) * k} y={h / 2 - (c.y - v.cy) * k} colour={c.q > 0 ? '#fb923c' : '#38bdf8'} name={c.q > 0 ? 'Source' : 'Sink'} value={`${fmt(c.x, 2)}, ${fmt(c.y, 2)}`} onMove={(a, b) => move(i, v.cx + (a - w / 2) / k, v.cy - (b - h / 2) / k)} onNudge={(a, b) => move(i, c.x + 0.05 * a, c.y + 0.05 * b)} />);
        }}
      />
      <DemoControls>
        <Legend>
          <Key colour="#fb923c" dot>source</Key>
          <Key colour="#38bdf8" dot>sink</Key>
          <Key colour={INK.exact}>wall</Key>
          <Scale colours={SWING} from="low" to="high" />
        </Legend>
        <OptionGroup aria-label="Room" options={ROOMS} value={room} onValueChange={(r) => { setRoom(r); setCharges(START); }} />
        <OptionGroup aria-label="Kind of wall" options={[{ value: 'held', label: 'Walls held at zero' }, { value: 'closed', label: 'Walls that let nothing through' }]} value={flip < 0 ? 'held' : 'closed'} onValueChange={(q) => setFlip(q === 'held' ? -1 : 1)} />
        <Row>
          <ToggleButton aria-label="Look behind the mirror" pressed={ghosts} onPressedChange={setGhosts}>Look behind the mirror</ToggleButton>
          <ActionButton disabled={charges.length > 3} onClick={() => setCharges([...charges, { x: 0.62, y: 0.25 + 0.12 * charges.length, q: 1 }])}>Add a source</ActionButton>
          <ActionButton disabled={charges.length > 3} onClick={() => setCharges([...charges, { x: 0.62, y: 0.25 + 0.12 * charges.length, q: -1 }])}>Add a sink</ActionButton>
          <ActionButton disabled={!charges.length} onClick={() => setCharges(charges.slice(0, -1))}>Take one away</ActionButton>
        </Row>
        {charges[0] && <Keep name="source across" value={charges[0].x} min={-3} max={3} onRestore={(x) => setCharges((a) => a.map((c, i) => (i ? c : { ...c, x })))} />}
        {charges[0] && <Keep name="source up" value={charges[0].y} min={-3} max={3} onRestore={(y) => setCharges((a) => a.map((c, i) => (i ? c : { ...c, y })))} />}
        <Callout>
          {{
            open: 'Without walls a single source gives round contour lines: the height falls as the logarithm of the distance.',
            wall: flip < 0 ? 'Behind the wall sits a twin with the opposite sign. Halfway between them the two cancel, all along a straight line, and that line is the wall.' : 'Behind the wall sits a twin with the same sign. What one pushes across the line, the other pushes back, so nothing passes.',
            corner: `A corner needs three images: one behind each wall, and a third behind the corner to put right what the first two do to each other’s wall.`,
            gap: `Each wall mirrors the images behind the other wall, like two facing mirrors at the hairdresser’s. The row never ends. ${2 * (2 * KEPT) + 1} images for each source are added up here.`,
            disc: 'A round wall mirrors too. The image of a source at distance r sits at distance 1/r on the same ray, which is an inversion in the circle.',
          }[room]}
        </Callout>
        <DemoNote>Solved exactly: −Δu = 1 at each source and 0 elsewhere. With closed walls round a room, what pours in cannot leave, so in the round room a small steady loss is spread evenly over the floor and the picture shows the part that varies.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
