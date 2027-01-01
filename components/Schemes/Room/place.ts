import * as THREE from 'three';
import { COLUMN, CROWDED, type Column } from './layout';
import { drawCountry, drawRose, type createAtlas, type createTitle } from './lettering';
import { MARK, ROLL, SEA, SHEET, TABLE } from './shaders';
import { BANK, FAR, NEAR, onChart, onSheet, SHEET_HALF, U0, U1 } from './way';

type Uniforms = Record<string, THREE.IUniform>;

/** Four kinds of mottling that repeat without a seam, for skin, pigment, leaf and wood */
export function createGrain() {
  const N = 512, data = new Uint8Array(N * N * 4);
  let seed = 7;
  const random = () => { seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0; return seed / 4294967296; };
  for (let ch = 0; ch < 4; ch++) {
    const sum = new Float32Array(N * N);
    for (let size = 4, loud = 0.5; size <= 256; size *= 2, loud *= 0.56) {
      const dots = Float32Array.from({ length: size * size }, random), cell = N / size;
      for (let y = 0; y < N; y++) {
        const fy = y / cell, y0 = Math.floor(fy), ty = fy - y0, sy = ty * ty * (3 - 2 * ty), r0 = y0 * size, r1 = ((y0 + 1) % size) * size;
        for (let x = 0; x < N; x++) {
          const fx = x / cell, x0 = Math.floor(fx), tx = fx - x0, sx = tx * tx * (3 - 2 * tx), x1 = (x0 + 1) % size;
          const a = dots[r0 + x0] + (dots[r0 + x1] - dots[r0 + x0]) * sx, b = dots[r1 + x0] + (dots[r1 + x1] - dots[r1 + x0]) * sx;
          sum[y * N + x] += (a + (b - a) * sy) * loud;
        }
      }
    }
    let low = Infinity, high = -Infinity;
    for (const v of sum) { low = Math.min(low, v); high = Math.max(high, v); }
    for (let i = 0; i < sum.length; i++) data[i * 4 + ch] = (255 * (sum[i] - low)) / (high - low);
  }
  const t = new THREE.DataTexture(data, N, N, THREE.RGBAFormat);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.magFilter = THREE.LinearFilter;
  t.minFilter = THREE.LinearMipmapLinearFilter;
  t.generateMipmaps = true;
  t.anisotropy = 4;
  t.needsUpdate = true;
  return t;
}

/** What the sheet's shader needs to know about the columns */
export function createTables() {
  const n = COLUMN.length, rows = new Float32Array(n * 2 * 4), find = new Float32Array(4096);
  for (const c of COLUMN) { rows.set([c.u, c.p, 0, c.gap], c.index * 4); rows.set([c.step, c.small, c.large, 0], (n + c.index) * 4); }
  for (let i = 0, k = 0; i < 4096; i++) { while (k + 1 < n && COLUMN[k + 1].u <= i / 10 - 7) k++; find[i] = k; }
  const columns = new THREE.DataTexture(rows, n, 2, THREE.RGBAFormat, THREE.FloatType), finder = new THREE.DataTexture(find, 4096, 1, THREE.RedFormat, THREE.FloatType);
  const large = new THREE.DataTexture(new Float32Array(n * 3 * 4), n, 3, THREE.RGBAFormat, THREE.FloatType);
  columns.needsUpdate = finder.needsUpdate = true;
  return { columns, finder, large };
}

interface Drawn { at: [number, number, number, number]; cell: [number, number, number, number]; ink: [number, number, number, number] }

/** A flat net of points, all of them worked out by `at`, going from 0 to 1 both ways */
function net(long: number, wide: number, at: (a: number, b: number) => [number, number, number]) {
  const points: number[] = [], faces: number[] = [];
  for (let i = 0; i <= long; i++) for (let j = 0; j <= wide; j++) {
    points.push(...at(i / long, j / wide));
    if (i < long && j < wide) { const o = i * (wide + 1) + j; faces.push(o, o + wide + 1, o + wide + 2, o, o + wide + 2, o + 1); }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(points, 3));
  g.setIndex(faces);
  return g;
}

/** Where the number of a column is written, on the side towards the reader: beside its last island at first, and later on the land */
function footOf(c: Column, size: number, face: number): { x: number; y: number } {
  const { turn } = onSheet(c.u, 0), bend = onSheet(c.u + 0.5, 0).turn - onSheet(c.u - 0.5, 0).turn;
  // In a bend, the outer bank has the room
  const lie = turn + face, side = Math.abs(bend) < 0.07 ? (Math.abs(Math.cos(lie)) > 0.35 ? -Math.sign(Math.cos(lie)) : 1) : -Math.sign(bend);
  const last = (side < 0 ? Math.floor((c.p - 1) / 2) : Math.floor(c.p / 2)) * c.step + c.small;
  const clear = size * (0.75 + 0.5 * Math.abs(Math.sin(lie)));
  return onSheet(c.u, side * (c.p <= CROWDED ? last + 0.10 + clear : BANK + 0.16 + clear));
}

const ROSES: [number, number, number][] = [[-19.5, 1.9, 1.3], [19.4, 16.0, 1.45]];

export function createPlace(scene: THREE.Scene, shared: Uniforms, tables: ReturnType<typeof createTables>, atlas: ReturnType<typeof createAtlas>, title: ReturnType<typeof createTitle>, small: boolean, face: number) {
  const add = <M extends THREE.Mesh>(mesh: M, order = 0) => { mesh.frustumCulled = false; mesh.renderOrder = order; scene.add(mesh); return mesh; };
  add(new THREE.Mesh(new THREE.PlaneGeometry(200, 120).rotateX(-Math.PI / 2).translate(0, -0.3, -20), new THREE.ShaderMaterial({ ...TABLE, uniforms: shared })));

  const q = small ? 0.6 : 1;
  const sheet = net(Math.round(190 * q), Math.round(130 * q), (a, b) => [(2 * a - 1) * SHEET_HALF, 0, -(NEAR + (FAR - NEAR) * b)]);
  add(new THREE.Mesh(sheet, new THREE.ShaderMaterial({ ...SHEET, uniforms: shared, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 150 })));
  const pick = { value: new THREE.Vector4() };
  const sea = net(Math.round(1500 * q), 20, (a, b) => [U0 + 0.01 + (U1 - U0 - 0.02) * a, (2 * b - 1) * (BANK + 0.72), 0]);
  add(new THREE.Mesh(sea, new THREE.ShaderMaterial({
    ...SEA, uniforms: { ...shared, uPick: pick, uColumns: { value: tables.columns }, uFind: { value: tables.finder }, uBig: { value: tables.large } },
    side: THREE.DoubleSide, transparent: true, depthWrite: false,
  })), 1);

  const roll = add(new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 2 * SHEET_HALF - 0.3, 72, 1).rotateZ(Math.PI / 2), new THREE.ShaderMaterial({ ...ROLL, uniforms: shared })));

  const draw = (picture: THREE.Texture, inked: 0 | 1, all: Drawn[], order: number) => {
    // Enough points for a drawing to follow the sheet
    const flat = net(4, 4, (a, b) => [2 * a - 1, 2 * b - 1, 0]), g = new THREE.InstancedBufferGeometry();
    g.setAttribute('position', flat.getAttribute('position'));
    g.setIndex(flat.getIndex());
    g.setAttribute('aPlace', new THREE.InstancedBufferAttribute(new Float32Array(all.flatMap((d) => d.at)), 4));
    g.setAttribute('aCell', new THREE.InstancedBufferAttribute(new Float32Array(all.flatMap((d) => d.cell)), 4));
    g.setAttribute('aInk', new THREE.InstancedBufferAttribute(new Float32Array(all.flatMap((d) => d.ink)), 4));
    add(new THREE.Mesh(g, new THREE.ShaderMaterial({ ...MARK, uniforms: { ...shared, uPicture: { value: picture }, uInk: { value: inked } }, transparent: true, depthWrite: false, side: THREE.DoubleSide })), order);
  };
  const whole: Drawn['cell'] = [0, 0, 1, 1], BROWN: Drawn['ink'] = [0.085, 0.04, 0.02, 1];
  const rose = drawRose(), country = drawCountry();
  draw(rose, 1, ROSES.map(([x, y, r]) => ({ at: [x, y, r, r], cell: whole, ink: [0, 0, 0, 0] })), 2);
  // Hills wherever the sheet is bare
  const land: Drawn[] = [], taken: [number, number, number][] = ROSES.map(([x, y, r]) => [x, y, r + 0.5]);
  taken.push([-18.9, 4.5, 2.0]);
  for (let i = 1; i < 2600; i++) {
    const x = ((i * 0.754878) % 1 * 2 - 1) * (SHEET_HALF - 2.3), y = NEAR + 2.3 + ((i * 0.569840) % 1) * (FAR - NEAR - 4.6), near = onChart(x, y);
    const r = (0.62 + 0.42 * ((i * 0.381966) % 1)) * (1.1 - 0.012 * y);
    if (Math.abs(near.v) * near.size < BANK * near.size + 0.42 + r * 0.5 || taken.some(([a, b, t]) => Math.hypot(a - x, (b - y) * 1.2) < t + r * 0.74)) continue;
    taken.push([x, y, r * 0.74]);
    land.push({ at: [x, y, r, r], cell: [(i % 4) / 4, 0, 0.25, 1], ink: BROWN });
  }
  draw(country, 0, land, 2);
  // The number of each column, in vermilion
  draw(atlas.texture, 0, COLUMN.map((c) => {
    const size = Math.min(0.30, 0.10 + c.gap * 0.13), { x, y } = footOf(c, size, face), k = onSheet(c.u, 0).size;
    return { at: [x, y, size * k, size * k], cell: atlas.frame(`p${c.p}`), ink: [0.86, 0.115, 0.03, 1] };
  }), 3);
  draw(title.texture, 0, [{ at: [-18.9, 4.5, 1.9, 0.475], cell: whole, ink: [0.045, 0.018, 0.008, 1] }], 3);

  return {
    pick: pick.value,
    /** Put the roll where the sheet stops. It grows thinner as the sheet leaves it. */
    roll(to: number) {
      const r = 0.25 + 0.95 * Math.sqrt(Math.max(0, 1 - to / FAR));
      roll.visible = to < FAR;
      roll.position.set(0, r + 0.1, -to);
      roll.scale.set(1, r, r);
    },
    dispose() { for (const t of [rose, country, tables.columns, tables.finder, tables.large, atlas.texture, title.texture]) t.dispose(); },
  };
}
