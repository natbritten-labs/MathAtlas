import * as THREE from 'three';
import { multiply } from '@/lib/fast-multiplication/scheme';
import { lot } from '@/lib/fast-multiplication/flowers';
import { LAMP_VERTEX, STAR_FRAGMENT } from './shaders';
import type { Shared } from './shells';

/** The sum that the opening writes in the sky */
const A = [1, 2, 3, 4];
const B = [5, 6, 7, 8];

/** Digits as strokes in a box 10 wide and 16 high, for lights to be set along */
const SIX = 'M7.4 0.3 C3.4 3.4 1 7.6 1 11.4 A4 4.5 0 1 0 9 11.4 A4 4.5 0 0 0 1.4 9.4';
const STROKES: Record<string, string> = {
  0: 'M5 0 A4.1 8 0 1 1 4.99 0', 1: 'M2 3.6 L6 0 L6 16', 2: 'M1.1 4.2 A4 4.1 0 1 1 8.1 6.9 L1 16 L9.2 16', 3: 'M1.3 2.4 A3.9 3.9 0 1 1 5 7.6 A4.1 4.2 0 1 1 1 13.2',
  4: 'M7 16 L7 0 L0.6 11 L9.6 11', 5: 'M8.4 0 L2.2 0 L1.5 7.2 A4.6 4.7 0 1 1 1 13.6', 6: SIX, 7: 'M1 0 L9 0 L3.8 16', 8: 'M5 0 A3.6 3.7 0 1 1 4.99 0 M5 7.4 A4.3 4.3 0 1 1 4.99 7.4', 9: SIX,
  '×': 'M1.6 4.6 L8.4 11.4 M8.4 4.6 L1.6 11.4', '=': 'M1 6 L9 6 M1 10.4 L9 10.4',
};
const UNIT = 0.0043;
const CELL = 0.134;

/** Where the lights hang: x, y, which part of the sum they belong to, and a number of their own */
function lights(): number[] {
  const out: number[] = [];
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'path');
  const along = (d: string, gap: number, put: (x: number, y: number) => void) => {
    for (const stroke of d.split(/(?=M)/)) {
      svg.setAttribute('d', stroke);
      const long = svg.getTotalLength(), many = Math.max(2, Math.round(long / gap));
      for (let i = 0; i <= many; i++) { const p = svg.getPointAtLength((i / many) * long); put(p.x, p.y); }
    }
  };
  const put = (x: number, y: number, part: number) => out.push(x, y, part, lot(out.length, 5));
  const write = (text: string, x: number, y: number, part: number) => [...text].forEach((ch, i) => {
    const left = x + (i - (text.length - 1) / 2) * 11.6 * UNIT;
    along(STROKES[ch], 1.18, (px, py) => {
      const [qx, qy] = ch === '9' ? [10 - px, 16 - py] : [px, py];
      put(left + (qx - 5) * UNIT, y + (8 - qy) * UNIT, part);
    });
  });
  const table = (values: number[], x: number, chosen: number[], parts: [number, number]) => {
    values.forEach((v, i) => write(`${v}`, x + ((i % 2) - 0.5) * CELL, (0.5 - Math.floor(i / 2)) * CELL, parts[chosen.includes(i) ? 1 : 0]));
    const half = CELL / UNIT;
    for (const d of [-1, 0, 1]) {
      along(`M${-half} ${d * half} L${half} ${d * half}`, 1.9, (px, py) => put(x + px * UNIT, py * UNIT, 5));
      along(`M${d * half} ${-half} L${d * half} ${half}`, 1.9, (px, py) => put(x + px * UNIT, py * UNIT, 5));
    }
  };
  table(A, -0.438, [0, 1], [0, 1]);
  write('×', -0.219, 0, 5);
  table(B, 0, [0, 2], [3, 4]);
  write('=', 0.219, 0, 5);
  table(multiply(2, 2, 2, A, B), 0.438, [0], [6, 7]);
  return out;
}

export function createTables(scene: THREE.Scene, shared: Shared) {
  const geometry = new THREE.BufferGeometry();
  const all = lights();
  geometry.setAttribute('aLamp', new THREE.Float32BufferAttribute(all, 4));
  geometry.setAttribute('position', new THREE.Uint8BufferAttribute(new Uint8Array(all.length), 4));
  const parts = new Array<number>(8).fill(0);
  const place = new THREE.Vector3(0, 0.25, 1);
  const dots = new THREE.Points(geometry, new THREE.ShaderMaterial({
    uniforms: { ...shared, uParts: { value: parts }, uPlace: { value: place } }, vertexShader: LAMP_VERTEX, fragmentShader: STAR_FRAGMENT,
    transparent: true, depthTest: false, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, blendEquation: THREE.AddEquation,
  }));
  dots.frustumCulled = false;
  scene.add(dots);
  return {
    place,
    /** `shown` for the two tables, `sum` for the answer and for the one sum that is picked out */
    light(shown: number, sum: number) {
      const rest = shown * (1 - 0.62 * sum);
      [parts[0], parts[1], parts[3], parts[4], parts[5], parts[6], parts[7]] = [rest, shown * (1 + 0.25 * sum), rest, shown * (1 + 0.25 * sum), shown * 0.6, 0.5 * sum * shown, 1.3 * sum * shown];
      dots.visible = shown > 0.003;
    },
  };
}
