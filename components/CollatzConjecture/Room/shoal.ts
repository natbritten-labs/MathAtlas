import * as THREE from 'three';
import { smooth } from '@/components/shared/room/stage';
import { fishShape } from './shapes';

/** A small shoal that goes round the reef together, and scatters when it is startled */
export function createShoal(count: number, material: THREE.Material) {
  const shape = fishShape();
  const spot = new THREE.InstancedBufferAttribute(new Float32Array(4 * count), 4).setUsage(THREE.DynamicDrawUsage);
  const way = new THREE.InstancedBufferAttribute(new Float32Array(4 * count), 4).setUsage(THREE.DynamicDrawUsage);
  shape.setAttribute('aSpot', spot);
  const bend = new THREE.InstancedBufferAttribute(new Float32Array(count), 1).setUsage(THREE.DynamicDrawUsage);
  shape.setAttribute('aWay', way);
  shape.setAttribute('aBend', bend);
  shape.instanceCount = count;
  const mesh = new THREE.Mesh(shape, material);
  mesh.frustumCulled = false;

  const chance = (i: number) => { const s = Math.sin(i * 91.7 + 3.1) * 24634.6345; return s - Math.floor(s); };
  /** Where the middle of the shoal is: round behind the coral, and past it on the left */
  const course = (t: number, to: THREE.Vector3) => {
    const a = t * 0.075 + 2.55;
    // with turns of its own on the way, which run through the shoal from front to back
    return to.set(1 + 15 * Math.cos(a) + 1.3 * Math.sin(t * 0.61), 1.3 + 6.4 * smooth((t - 21) / 12) + 1.4 * Math.sin(a * 2 + 0.6) + 0.4 * Math.sin(t * 0.7), -3.5 + 8.5 * Math.sin(a) + 1.9 * Math.sin(t * 0.47 + 1));
  };
  const fish = Array.from({ length: count }, (_, i) => {
    // Loose groups, close in the middle and trailing off
    const group = Math.floor(chance(i + 60) * 5);
    const [a, r] = [chance(i) * 6.283, chance(i + 400) ** 0.75];
    const own = new THREE.Vector3(3.6 * Math.cos(group * 2.4) + Math.cos(a) * r * 3.3, 1.3 * Math.sin(group * 1.9 + 0.5) + (chance(i + 200) - 0.5) * 3.2, 1.4 * Math.sin(group * 2.4) + Math.sin(a) * r * 2.4);
    return {
      own, late: -0.35 * chance(i + 33) - 0.09 * Math.abs(own.x), bend: 0,
      at: new THREE.Vector3(), speed: new THREE.Vector3(), beat: chance(i + 7) * 6, long: 0.55 + 0.95 * chance(i + 90) ** 1.8,
    };
  });
  const [goal, next, pull, before] = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()];
  let begun = false;
  let fright = 0;
  const place = (f: (typeof fish)[number], t: number, to: THREE.Vector3) => {
    course(t + f.late, to);
    // Everyone keeps shifting a little within the shoal
    return to.add(f.own).add(pull.set(0.5 * Math.sin(t * 0.31 + f.beat), 0.35 * Math.sin(t * 0.43 + f.beat * 2), 0.4 * Math.cos(t * 0.27 + f.beat)));
  };
  return {
    mesh,
    update(dt: number, clock: number) {
      const t = clock > 900 ? 45 : clock; // the still picture, whose clock starts near 1,000
      fright = Math.max(0, fright - dt * 0.6);
      fish.forEach((f, i) => {
        before.copy(f.speed);
        place(f, t, goal);
        place(f, t + 0.25, next);
        if (!begun) { f.at.copy(goal); f.speed.copy(next).sub(goal).multiplyScalar(4); }
        else {
          // Swim with the shoal, and back towards your place in it
          next.sub(goal).multiplyScalar(4);
          pull.copy(goal).sub(f.at).multiplyScalar(0.8 * (1 - fright * 0.85));
          const l = pull.length();
          if (l > 3.2) pull.multiplyScalar(3.2 / l);
          next.add(pull);
          f.speed.lerp(next, 1 - Math.exp(-dt * (1.6 - 1.2 * fright)));
          f.at.addScaledVector(f.speed, dt);
        }
        const quick = f.speed.length();
        if (dt > 0) {
          // Radians a second to the left
          const turn = Math.atan2(before.z * f.speed.x - before.x * f.speed.z, before.x * f.speed.x + before.z * f.speed.z) / dt;
          f.bend += (Math.min(0.9, Math.max(-0.9, turn * 1.1)) - f.bend) * (1 - Math.exp(-dt * 6));
        } else f.bend = 0.7 * Math.sin(f.beat);
        bend.setX(i, f.bend);
        f.beat += dt * (5 + 3.6 * quick);
        spot.setXYZW(i, f.at.x, f.at.y, f.at.z, f.long);
        // Fish hardly pitch, even when they climb
        way.setXYZW(i, f.speed.x, f.speed.y * 0.45, f.speed.z, f.beat);
      });
      begun = true;
      spot.needsUpdate = bend.needsUpdate = way.needsUpdate = true;
    },
    /** Something has touched the water along this line of sight */
    scare(from: THREE.Vector3, along: THREE.Vector3) {
      fright = 1;
      for (const f of fish) {
        const away = pull.copy(f.at).sub(from);
        away.addScaledVector(along, -away.dot(along));
        const l = Math.max(0.6, away.length());
        f.speed.addScaledVector(away, (9 / l) * (0.4 + 0.6 * Math.exp(-l * 0.16)));
      }
    },
  };
}
