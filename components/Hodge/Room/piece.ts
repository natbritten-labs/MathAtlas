import * as THREE from 'three';
import { arrows, Storm, type Block } from '@/lib/hodge/grain';
import { holeCentres } from '@/lib/hodge/mesh';
import { inner1, integrate } from '@/lib/hodge/dec';
import { applyMatrix } from '@/lib/hodge/complex-structure';
import type { Delivery } from './grain.worker';
import { METAL_FRAGMENT, METAL_VERTEX } from './shaders';

/** The speed that counts as one in the picture */
const BRISK = 0.19;

/** One body of brushed bronze, its flow, and the flow as a picture */
export class Piece {
  readonly holes: number;
  readonly storm: Storm;
  /** How much goes through and round each hole */
  amounts: number[];
  readonly face: THREE.Mesh;
  readonly below: THREE.Mesh;
  /** Only for finding what a finger points at */
  readonly touch: THREE.Mesh;
  /** How far the body leans so that it stands on both its feet, and how high its middle then is */
  readonly lean: number;
  readonly high: number;
  /** The middle of the body along its length */
  readonly middle: number;
  private flowMap: THREE.Data3DTexture;
  private cells: Uint16Array;
  private vertexArrows: Float32Array;
  private own: Record<string, THREE.IUniform>;
  /** Whether there is anything on it that is not calm */
  wild = false;

  constructor(readonly made: Delivery, shared: Record<string, THREE.IUniform>, reach: number) {
    const { body: { mesh }, calm, skin, block, room, far } = made;
    this.holes = made.holes;
    this.storm = new Storm(mesh, calm.stars);
    this.amounts = calm.each.map(() => 0);
    this.vertexArrows = new Float32Array(3 * mesh.vertexCount);
    this.cells = new Uint16Array(4 * block.size[0] * block.size[1] * block.size[2]);
    const volume = (data: Uint16Array, { size }: Block, format: THREE.PixelFormat) => {
      const t = new THREE.Data3DTexture(data as Uint16Array<ArrayBuffer>, ...size);
      t.format = format;
      t.type = THREE.HalfFloatType;
      t.minFilter = t.magFilter = THREE.LinearFilter;
      t.needsUpdate = true;
      return t;
    };
    this.flowMap = volume(this.cells, block, THREE.RGBAFormat);
    const farMap = volume(Uint16Array.from(far, (d) => THREE.DataUtils.toHalfFloat(Math.max(-9, Math.min(9, d)))), room, THREE.RedFormat);
    // A cell's value belongs to its middle
    const box = ({ from, cell, size }: Block) => [new THREE.Vector3(...from).subScalar(cell / 2), new THREE.Vector3(...size).multiplyScalar(cell)];
    const [[uFrom, uSpan], [uRoomFrom, uRoomSpan]] = [box(block), box(room)];
    this.own = {
      uFlow: { value: this.flowMap }, uFar: { value: farMap }, uFrom: { value: uFrom }, uSpan: { value: uSpan }, uRoomFrom: { value: uRoomFrom }, uRoomSpan: { value: uRoomSpan },
      uBody: { value: new THREE.Matrix4() }, uEyeHere: { value: new THREE.Vector3() }, uInlay: { value: new THREE.Vector4(0, 0, 0, 0) },
      uOther: { value: farMap }, uOtherFrom: { value: uRoomFrom }, uOtherSpan: { value: uRoomSpan }, uOtherWay: { value: new THREE.Matrix4() }, uOtherSeen: { value: 0 },
    };
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.BufferAttribute(skin.places, 3));
    geometry.setAttribute('normal', new THREE.BufferAttribute(skin.outwards, 3));
    geometry.setAttribute('aPlain', new THREE.BufferAttribute(skin.plain, 3));
    geometry.setIndex(new THREE.BufferAttribute(skin.faces, 1));
    const metal = (steps: number, looks: number, side: THREE.Side, uMirror: number) => {
      const m = new THREE.Mesh(geometry, new THREE.ShaderMaterial({ vertexShader: METAL_VERTEX, fragmentShader: METAL_FRAGMENT(steps, looks), uniforms: { ...shared, ...this.own, uMirror: { value: uMirror } }, side }));
      m.frustumCulled = false;
      return m;
    };
    this.face = metal(reach, 9, THREE.FrontSide, 0);
    this.below = metal(0, 7, THREE.BackSide, 1);
    const coarse = new THREE.BufferGeometry();
    coarse.setAttribute('position', new THREE.BufferAttribute(Float32Array.from(mesh.positions), 3));
    coarse.setIndex(new THREE.BufferAttribute(Uint32Array.from(mesh.faces), 1));
    this.touch = new THREE.Mesh(coarse, new THREE.MeshBasicMaterial());
    this.touch.matrixAutoUpdate = false;

    const lowest = (turn: number, side: number) => {
      let low = 9;
      for (let v = 0; v < mesh.vertexCount; v++) {
        const [x, y] = [mesh.positions[3 * v], mesh.positions[3 * v + 1]];
        if (x * side >= 0) low = Math.min(low, x * Math.sin(turn) + y * Math.cos(turn));
      }
      return low;
    };
    let [left, right] = [9, -9];
    for (let v = 0; v < mesh.positions.length; v += 3) { left = Math.min(left, mesh.positions[v]); right = Math.max(right, mesh.positions[v]); }
    this.middle = (left + right) / 2;
    let [from, to] = [-0.4, 0.4];
    for (let i = 0; this.holes > 1 && i < 18; i++) { const mid = (from + to) / 2; if (lowest(mid, 1) < lowest(mid, -1)) from = mid; else to = mid; }
    this.lean = (from + to) / 2;
    this.high = -Math.min(lowest(this.lean, 1), lowest(this.lean, -1));
  }

  /** Stand the body on the floor at x, z, turned about the upright */
  stand(x: number, z: number, turn: number, size: number, eye: THREE.Vector3) {
    const m = this.own.uBody.value as THREE.Matrix4;
    m.makeTranslation(x, this.high * size, z).multiply(step.makeRotationY(turn)).multiply(step.makeRotationZ(this.lean)).multiply(step.makeScale(size, size, size)).multiply(step.makeTranslation(-this.middle, 0, 0));
    this.touch.matrix.copy(m);
    this.touch.matrixWorld.copy(m);
    (this.own.uEyeHere.value as THREE.Vector3).copy(eye).applyMatrix4(step.copy(m).invert());
  }
  /** Let this body, once it is a mirror, show another one, or none */
  reflect(other: Piece | null) {
    this.own.uOtherSeen.value = other ? 1 : 0;
    if (!other) return;
    for (const [mine, theirs] of [['uOther', 'uFar'], ['uOtherFrom', 'uRoomFrom'], ['uOtherSpan', 'uRoomSpan']]) this.own[mine].value = other.own[theirs].value;
    (this.own.uOtherWay.value as THREE.Matrix4).copy(other.own.uBody.value as THREE.Matrix4).invert();
  }
  /** Show one of the loops as a band of gold */
  inlay(loop: number, strength: number) { (this.own.uInlay.value as THREE.Vector4).set(loop % 2, holeCentres(this.holes)[loop >> 1] ?? 0, strength, 0); }

  /** The energy of the springs and drains and that of the whorls, and what is measured along each loop, whorls and all */
  measure(): { slope: number; swirl: number; loops: number[] } {
    const { calm: { stars }, body: { loops } } = this.made;
    if (!this.wild) return { slope: 0, swirl: 0, loops: this.amounts };
    const [a, b] = [this.storm.gradient(), this.storm.rotation()];
    return { slope: inner1(stars, a, a), swirl: inner1(stars, b, b), loops: loops.map((loop, i) => this.amounts[i] + integrate(a, loop) + integrate(b, loop)) };
  }
  /** What the calm flow becomes when every stroke is turned by this angle */
  turned(amounts: readonly number[], angle: number): number[] {
    const across = applyMatrix(this.made.calm.turn, amounts);
    return amounts.map((c, i) => c * Math.cos(angle) + across[i] * Math.sin(angle));
  }

  /** Work the flow out afresh and brush the metal with it */
  brush(storming: boolean) {
    const { body: { mesh }, calmArrows, band, outwards } = this.made, all = this.vertexArrows;
    if (storming) {
      const flow = this.storm.gradient(), whorls = this.storm.rotation();
      for (let e = 0; e < flow.length; e++) flow[e] += whorls[e];
      all.set(arrows(mesh, flow, outwards));
    } else all.fill(0);
    this.wild = storming;
    calmArrows.forEach((list, i) => { const c = this.amounts[i]; if (c) for (let k = 0; k < all.length; k++) all[k] += c * list[k]; });
    const { cells, corners, shares } = band, half = THREE.DataUtils.toHalfFloat;
    for (let n = 0; n < cells.length; n++) {
      const [a, b, c] = [3 * corners[3 * n], 3 * corners[3 * n + 1], 3 * corners[3 * n + 2]], [u, v, w] = [shares[3 * n] / BRISK, shares[3 * n + 1] / BRISK, shares[3 * n + 2] / BRISK], to = 4 * cells[n];
      for (let k = 0; k < 3; k++) this.cells[to + k] = half(u * all[a + k] + v * all[b + k] + w * all[c + k]);
    }
    this.flowMap.needsUpdate = true;
  }

  dispose() {
    for (const m of [this.face, this.below, this.touch]) { m.geometry.dispose(); (m.material as THREE.Material).dispose(); }
    for (const t of [this.flowMap, this.own.uFar.value as THREE.Texture]) t.dispose();
  }
}
const step = new THREE.Matrix4();
