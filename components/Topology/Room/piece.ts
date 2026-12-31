/** One piece of porcelain: its skin at every moment, its painting, and what it is drawn with */
import * as THREE from 'three';
import type { Delivery } from './clay.worker';
import { Brush, dice, INNER, SHEET } from './brush';
import type { Piece } from './collection';
import { Painter } from './patterns';
import { DEPTH_FRAGMENT, DEPTH_VERTEX, GLAZE_FRAGMENT, GLAZE_VERTEX } from './shaders';

/** Which cameras see what: the table's reflection shows only what stands on it, and the window only what casts a shadow */
export const MIRROR = 1;
export const SHADE = 2;

const WIDTH = 2048;
function table(data: Float32Array | Uint16Array): THREE.DataTexture {
  const rows = Math.ceil(data.length / 4 / WIDTH);
  const long = WIDTH * rows * 4;
  const full = data instanceof Float32Array ? new Float32Array(long) : new Uint16Array(long);
  full.set(data);
  const t = new THREE.DataTexture(full, WIDTH, rows, THREE.RGBAFormat, data instanceof Float32Array ? THREE.FloatType : THREE.HalfFloatType);
  t.needsUpdate = true;
  return t;
}

/** Fires a piece: everything that stays the same however often it softens */
export function firePiece(renderer: THREE.WebGLRenderer, piece: Piece, skin: Delivery['skin'], across: number, seed: number) {
  const { vessel } = piece;
  const { r, y, crest } = skin.outline;
  const length = new Float64Array(r.length);
  for (let i = 1; i < r.length; i++) length[i] = length[i - 1] + Math.hypot(r[i] - r[i - 1], y[i] - y[i - 1]);
  // The painting starts where the side leaves the table, not in the middle of the foot
  let foot = 1;
  while (foot < crest && y[foot] < 0.012) foot++;
  const tall = length[crest] - length[foot];

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(Float32Array.from(skin.start), 3));
  geometry.setAttribute('aStart', geometry.getAttribute('position'));
  const arc = new Float32Array(2 * skin.count);
  for (let i = 0; i < skin.count; i++) {
    const u = skin.along[i];
    const k = Math.min(r.length - 2, Math.floor(u));
    arc[2 * i] = length[k] + (length[k + 1] - length[k]) * (u - k) - length[foot];
    arc[2 * i + 1] = skin.off[i];
  }
  geometry.setAttribute('aArc', new THREE.BufferAttribute(arc, 2));
  geometry.setIndex(new THREE.BufferAttribute(skin.triangles, 1));

  // ---- the painting
  let widest = 0.2;
  for (let i = foot; i <= crest; i++) widest = Math.max(widest, r[i]);
  const round = 2 * Math.PI * widest;
  const sheetTall = tall / SHEET.out;
  const wide = (h: number) => {
    let i = foot;
    while (i < crest && length[i] - length[foot] < h) i++;
    return r[i] / widest;
  };
  const brush = new Brush(round, dice(seed));
  const painter = new Painter(brush, { round, tall, wide });
  piece.paint(painter, tall);
  // Inside the rim: a line, and a thin border
  const inside = (d: number) => (SHEET.inner[1] - (d / INNER) * (SHEET.inner[1] - SHEET.inner[0])) * sheetTall;
  painter.ring(inside(0.012), 0.006);
  painter.ring(inside(0.035), 0.0026, 0.8);
  painter.net(inside(0.098), inside(0.045) - inside(0.098));
  painter.ring(inside(0.108), 0.0026, 0.8);
  painter.eye(SHEET.eye[0] * sheetTall, SHEET.eye[1] * sheetTall, 12);
  const tube = vessel.handles[0]?.tube ?? 0.05;
  const stripTall = (SHEET.strip[1] - SHEET.strip[0]) * sheetTall;
  const scale = stripTall / (2 * Math.PI * tube);
  const loops = vessel.handles.map((l) => Math.PI * (l.a + l.b) * 1.02);
  painter.strip(SHEET.strip[0] * sheetTall, stripTall, Math.max(0.1, ...loops) * scale);
  const sheet = brush.paint(renderer, across, across / 2, sheetTall);

  const places = table(skin.places);
  const normals = table(skin.normals);
  const values = {
    uPlaces: places, uNormals: normals, uSheet: sheet.texture, uCount: skin.count, uKeys: skin.keys,
    uLoops: [0, 1, 2].map((i) => { const l = vessel.handles[i]; return l ? new THREE.Vector4(l.x, l.y, l.a, l.b) : new THREE.Vector4(); }),
    uMore: [0, 1, 2].map((i) => { const l = vessel.handles[i]; return l ? new THREE.Vector4(l.tube, l.lean ?? 0, loops[i], 0) : new THREE.Vector4(); }),
    uHandles: vessel.handles.length, uBare: vessel.wall > 0 || !vessel.handles.length ? 0 : 1,
    uLong: new THREE.Vector3(tall, sheetTall, scale), uRound: round, uEnd: length[length.length - 1] - length[foot],
  };
  return {
    piece, vessel, geometry, values, keys: skin.keys, drop: skin.drop,
    dispose() { geometry.dispose(); places.dispose(); normals.dispose(); sheet.dispose(); },
  };
}
export type Pot = ReturnType<typeof firePiece>;

/** A place on the table, where one piece stands */
export function makeStand(pot: Pot, shared: Record<string, THREE.IUniform>) {
  const uniforms: Record<string, THREE.IUniform> = { ...shared, uShow: { value: 0 }, uAt: { value: 0 }, uPaint: { value: 1 } };
  const group = new THREE.Group();
  const glaze = new THREE.Mesh(pot.geometry, new THREE.ShaderMaterial({ vertexShader: GLAZE_VERTEX, fragmentShader: GLAZE_FRAGMENT, uniforms, side: THREE.DoubleSide }));
  const shade = new THREE.Mesh(pot.geometry, new THREE.ShaderMaterial({ vertexShader: DEPTH_VERTEX, fragmentShader: DEPTH_FRAGMENT, uniforms, side: THREE.DoubleSide }));
  glaze.frustumCulled = shade.frustumCulled = false;
  glaze.layers.enable(MIRROR);
  shade.layers.set(SHADE);
  group.add(glaze, shade);
  const stand = {
    group, uniforms, pot,
    /** Another piece takes this place, which nobody sees if both are plain and in the same simple form */
    put(next: Pot) {
      stand.pot = next;
      for (const [k, value] of Object.entries(next.values)) uniforms[k] = { value };
      glaze.geometry = shade.geometry = next.geometry;
    },
  };
  for (const [k, value] of Object.entries(pot.values)) uniforms[k] = { value };
  return stand;
}
export type Stand = ReturnType<typeof makeStand>;
