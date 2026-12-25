import { apply, cross, dot, mean, sub, unit, type Mat3, type Solid, type Vec } from '@/lib/group-theory/solids';
import { INK, alpha, blend } from './kit';

/** Drawing in three dimensions on a flat canvas, with perspective, light and depth. x is to the right, y up and z towards the reader. */
export interface View {
  width: number;
  height: number;
  cx: number;
  cy: number;
  /** Pixels per unit at the middle of the scene. */
  scale: number;
  /** How the scene is turned. */
  turn: Mat3;
}
export interface Spot {
  x: number;
  y: number;
  /** Depth, positive towards the reader. */
  z: number;
  /** Size factor from the perspective. */
  s: number;
}
const EYE = 5;
/** Project a point of the scene; scenes are about one unit in radius. */
export function project(view: View, p: Vec, turned = false): Spot {
  const [x, y, z] = turned ? p : apply(view.turn, p);
  const s = EYE / Math.max(0.6, EYE - z);
  return { x: view.cx + x * view.scale * s, y: view.cy - y * view.scale * s, z, s };
}

const LIGHT = unit([-0.45, 0.75, 0.85]);
/** Shade a colour for a surface with this normal, already turned. */
export function lit(colour: string, normal: Vec, strength = 1): string {
  const d = Math.max(0, dot(normal, LIGHT));
  const shine = Math.max(0, 2 * dot(normal, LIGHT) * normal[2] - LIGHT[2]) ** 14;
  const base = blend('#0a0a1a', colour, Math.min(1, 0.36 + 0.68 * d * strength));
  return blend(base, '#ffffff', 0.42 * shine);
}

const trace = (ctx: CanvasRenderingContext2D, pts: readonly Spot[]) => {
  ctx.beginPath();
  pts.forEach((p, i) => (i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y)));
  ctx.closePath();
};

export interface FaceLook {
  colour: string;
  /** 1 is solid; less lets the far side show through. */
  opacity?: number;
  text?: string;
}
/** Pull a polygon in towards its middle. */
export const inset = (pts: readonly Vec[], t: number): Vec[] => {
  const m = mean(pts);
  return pts.map((p) => [p[0] + (m[0] - p[0]) * t, p[1] + (m[1] - p[1]) * t, p[2] + (m[2] - p[2]) * t]);
};

/** Paint a convex solid: far faces first if the near ones are see-through. Returns the outlines of the near faces, for finding what was tapped. */
export function drawSolid(ctx: CanvasRenderingContext2D, view: View, s: Pick<Solid, 'corners' | 'faces'>, look: (face: number) => FaceLook, { size = 1, edge = 'rgba(248, 250, 252, 0.75)', panel = 0, at = [0, 0, 0] as Vec }: { size?: number; edge?: string; panel?: number; at?: Vec } = {}): { face: number; outline: Spot[] }[] {
  const pts = s.corners.map((c): Vec => {
    const q = apply(view.turn, [c[0] * size + at[0], c[1] * size + at[1], c[2] * size + at[2]]);
    return q;
  });
  const near: { face: number; outline: Spot[] }[] = [];
  const faces = s.faces.map((f, face) => {
    const ring = f.map((i) => pts[i]);
    const normal = unit(cross(sub(ring[1], ring[0]), sub(ring[2], ring[1])));
    // Seen from the eye, not from infinitely far away.
    const front = dot(normal, sub([0, 0, EYE], ring[0])) > 0;
    return { face, ring, normal, front };
  });
  for (const pass of [false, true]) for (const { face, ring, normal, front } of faces) {
    if (front !== pass) continue;
    const { colour, opacity = 1, text } = look(face);
    if (!front && opacity >= 1) continue;
    const outline = ring.map((p) => project(view, p, true));
    const n: Vec = front ? normal : [-normal[0], -normal[1], -normal[2]];
    const fill = lit(colour, n);
    trace(ctx, outline);
    ctx.globalAlpha = front ? opacity : 0.35 * opacity;
    ctx.fillStyle = panel ? blend(fill, '#0a0a1a', 0.55) : fill;
    ctx.fill();
    if (panel) {
      trace(ctx, inset(ring, panel).map((p) => project(view, p, true)));
      ctx.fillStyle = fill;
      ctx.fill();
    }
    ctx.globalAlpha = front ? 1 : 0.35;
    ctx.lineJoin = 'round';
    ctx.lineWidth = front ? 1.6 : 1;
    ctx.strokeStyle = edge;
    trace(ctx, outline);
    ctx.stroke();
    ctx.globalAlpha = 1;
    if (!front) continue;
    near.push({ face, outline });
    if (text) {
      const m = mean(ring);
      const p = project(view, m, true);
      const px = Math.max(10, view.scale * size * 0.26 * Math.max(0.55, normal[2]));
      ctx.fillStyle = 'rgba(2, 6, 23, 0.85)';
      ctx.font = `600 ${px.toFixed(1)}px ui-sans-serif, system-ui, sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(text, p.x, p.y);
    }
  }
  return near;
}

/** Only the edges of a solid, for a ghost of where it started. */
export function drawWire(ctx: CanvasRenderingContext2D, view: View, s: Pick<Solid, 'corners' | 'edges'>, colour: string, { size = 1, width = 1.2, dash = [] as number[] } = {}) {
  const pts = s.corners.map((c) => project(view, [c[0] * size, c[1] * size, c[2] * size]));
  ctx.save();
  ctx.strokeStyle = colour;
  ctx.lineWidth = width;
  ctx.setLineDash(dash);
  ctx.beginPath();
  for (const [a, b] of s.edges) {
    ctx.moveTo(pts[a].x, pts[a].y);
    ctx.lineTo(pts[b].x, pts[b].y);
  }
  ctx.stroke();
  ctx.restore();
}

/** An axis through the middle, with a head at the end the turn is measured from. */
export function drawAxis(ctx: CanvasRenderingContext2D, view: View, axis: Vec, colour: string, reach = 1.35, turned = false) {
  const t = turned ? axis : apply(view.turn, axis);
  const a = project(view, [t[0] * reach, t[1] * reach, t[2] * reach], true);
  const b = project(view, [-t[0] * reach, -t[1] * reach, -t[2] * reach], true);
  ctx.save();
  ctx.strokeStyle = colour;
  ctx.lineWidth = 2;
  ctx.setLineDash([5, 4]);
  ctx.beginPath();
  ctx.moveTo(b.x, b.y);
  ctx.lineTo(a.x, a.y);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.fillStyle = colour;
  ctx.beginPath();
  ctx.arc(a.x, a.y, 5 * a.s, 0, 2 * Math.PI);
  ctx.fill();
  ctx.restore();
}

export const inOutline = (x: number, y: number, o: readonly Spot[]): boolean => {
  let inside = false;
  for (let i = 0, j = o.length - 1; i < o.length; j = i++) {
    if (o[i].y > y !== o[j].y > y && x < ((o[j].x - o[i].x) * (y - o[i].y)) / (o[j].y - o[i].y) + o[i].x) inside = !inside;
  }
  return inside;
};

const balls = new Map<string, HTMLCanvasElement>();
/** A shaded ball, painted once per colour and stamped wherever it is needed. */
export function drawBall(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, colour: string, opacity = 1) {
  if (r < 0.3) return;
  let ball = balls.get(colour);
  if (!ball) {
    ball = document.createElement('canvas');
    ball.width = ball.height = 96;
    const c = ball.getContext('2d');
    if (c) {
      const g = c.createRadialGradient(36, 32, 3, 48, 48, 46);
      g.addColorStop(0, blend(colour, '#ffffff', 0.78));
      g.addColorStop(0.28, blend(colour, '#ffffff', 0.12));
      g.addColorStop(0.72, blend(colour, '#0a0a1a', 0.3));
      g.addColorStop(1, blend(colour, '#0a0a1a', 0.68));
      c.fillStyle = g;
      c.beginPath();
      c.arc(48, 48, 46, 0, 2 * Math.PI);
      c.fill();
    }
    if (balls.size > 400) balls.clear();
    balls.set(colour, ball);
  }
  ctx.globalAlpha = opacity;
  ctx.drawImage(ball, x - r, y - r, 2 * r, 2 * r);
  ctx.globalAlpha = 1;
}

export function ring(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, colour: string, width = 2) {
  ctx.strokeStyle = colour;
  ctx.lineWidth = width;
  ctx.beginPath();
  ctx.arc(x, y, Math.max(0, r), 0, 2 * Math.PI);
  ctx.stroke();
}

/** A soft glow behind the scene, so that it does not float in a flat black box. */
export function drawGround(ctx: CanvasRenderingContext2D, view: View, colour: string = INK.chosen, strength = 0.13) {
  const r = Math.max(view.width, view.height) * 0.62;
  const g = ctx.createRadialGradient(view.cx, view.cy, 0, view.cx, view.cy, r);
  g.addColorStop(0, alpha(colour, strength));
  g.addColorStop(1, alpha(colour, 0));
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, view.width, view.height);
}
