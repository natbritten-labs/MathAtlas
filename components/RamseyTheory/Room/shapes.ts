import * as THREE from 'three';

const spun = (points: [number, number][], round: number) => new THREE.LatheGeometry(points.map(([r, h]) => new THREE.Vector2(r, h)), round);

/** A turned brass peg, standing along z from its foot at 0 */
export function pegShape(round: number): THREE.BufferGeometry {
  const foot: [number, number][] = [[0, 0], [0.036, 0], [0.038, 0.006], [0.036, 0.014], [0.026, 0.018], [0.025, 0.026], [0.029, 0.032], [0.024, 0.038], [0.019, 0.044]];
  const knob: [number, number][] = [[0.019, 0.372], [0.025, 0.377], [0.027, 0.383], [0.024, 0.389], [0.018, 0.393], [0.019, 0.400], [0.028, 0.410], [0.0325, 0.423], [0.031, 0.436], [0.023, 0.447], [0.012, 0.452], [0, 0.454]];
  return spun([...foot, ...knob], round).rotateX(Math.PI / 2);
}

/** The needle that leads a cord, pointing along z */
export const needleShape = () => spun([[0, -0.03], [0.021, -0.025], [0.024, 0.0], [0.018, 0.05], [0.009, 0.11], [0.0, 0.16]], 12).rotateX(Math.PI / 2);

/** The ring, with rounded edges, lying in the plane of z from -0.19 to -0.03 */
export function ringShape(): THREE.BufferGeometry {
  const [near, far, back, front, soft] = [0.935, 1.185, -0.19, -0.03, 0.026];
  const section: [number, number][] = [];
  for (const [x, z, from] of [[far - soft, back + soft, -90], [far - soft, front - soft, 0], [near + soft, front - soft, 90], [near + soft, back + soft, 180]]) {
    for (let k = 0; k <= 5; k++) { const a = ((from + k * 18) * Math.PI) / 180; section.push([x + soft * Math.cos(a), z + soft * Math.sin(a)]); }
  }
  section.push(section[0]);
  return spun(section, 200).rotateX(Math.PI / 2);
}

/** A curved piece under the ring, from one angle to another */
export function saddleShape(): THREE.BufferGeometry {
  const s = new THREE.Shape(), [from, to] = [-Math.PI / 2 - 0.40, -Math.PI / 2 + 0.40];
  s.absarc(0, 0, 1.19, from, to, false);
  s.lineTo(0.34, -1.315);
  s.lineTo(-0.34, -1.315);
  s.closePath();
  return new THREE.ExtrudeGeometry(s, { depth: 0.20, bevelEnabled: true, bevelSize: 0.008, bevelThickness: 0.008, bevelSegments: 2, curveSegments: 40 }).translate(0, 0, -0.21);
}

/** A hank of yarn, twisted on itself, hanging from its top at 0 */
export function hankShape(long: number, turns: number): THREE.BufferGeometry {
  const points: THREE.Vector3[] = [], COUNT = 120;
  for (let i = 0; i < COUNT; i++) {
    const s = (i / COUNT) * 2 * Math.PI, down = (1 - Math.cos(s)) / 2;
    const out = Math.sign(Math.sin(s)) * Math.min(1, Math.abs(Math.sin(s)) * 2.0) * 0.040, turn = turns * 2 * Math.PI * Math.min(1, Math.max(0, (down - 0.08) / 0.84));
    points.push(new THREE.Vector3(out * Math.cos(turn), -down * long, out * Math.sin(turn)));
  }
  return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points, true), 260, 0.043, 16, true);
}

export const potShape = () => spun([[0, 0], [0.11, 0], [0.13, 0.02], [0.17, 0.11], [0.18, 0.19], [0.188, 0.20], [0.172, 0.20], [0.160, 0.165], [0.15, 0.162], [0, 0.162]], 48);
export const basketShape = () => spun([[0, 0], [0.24, 0], [0.30, 0.10], [0.33, 0.24], [0.345, 0.25], [0.335, 0.262], [0.315, 0.25], [0.28, 0.12], [0, 0.1]], 60);
export const spoolEnd = () => spun([[0, 0], [0.072, 0], [0.078, 0.008], [0.072, 0.02], [0.05, 0.03], [0, 0.03]], 30);
export const reelShape = () => spun([[0.03, 0], [0.060, 0.012], [0.064, 0.09], [0.060, 0.168], [0.03, 0.18]], 30);

/** Spring shears, hanging by the bow with their points down */
export function shearsShape(): THREE.BufferGeometry {
  const s = new THREE.Shape();
  s.moveTo(0.010, -0.52);
  s.lineTo(0.052, -0.25);
  s.quadraticCurveTo(0.056, -0.16, 0.030, -0.12);
  s.quadraticCurveTo(0.075, -0.02, 0.040, 0.03);
  s.quadraticCurveTo(0, 0.068, -0.040, 0.03);
  s.quadraticCurveTo(-0.075, -0.02, -0.030, -0.12);
  s.quadraticCurveTo(-0.056, -0.16, -0.052, -0.25);
  s.lineTo(-0.010, -0.52);
  s.lineTo(-0.002, -0.24);
  s.quadraticCurveTo(-0.014, -0.16, -0.012, -0.115);
  s.quadraticCurveTo(-0.055, -0.02, -0.024, 0.016);
  s.quadraticCurveTo(0, 0.040, 0.024, 0.016);
  s.quadraticCurveTo(0.055, -0.02, 0.012, -0.115);
  s.quadraticCurveTo(0.014, -0.16, 0.002, -0.24);
  s.closePath();
  return new THREE.ExtrudeGeometry(s, { depth: 0.014, bevelEnabled: true, bevelSize: 0.003, bevelThickness: 0.003, bevelSegments: 1, curveSegments: 10 });
}
