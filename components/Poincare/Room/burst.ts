import * as THREE from 'three';

/** Cuts whose sparks can be in the air at once, and sparks from each */
const TOGETHER = 3;
const SPARKS = 30;
/** Seconds until the last hair of glass breaks, and until it has drawn back */
const SNAP = 0.34;
const GONE = 0.6;

const SPARK_VERTEX = /* glsl */ `
  attribute vec4 aThrow;   // which way and how fast, and how long it lasts
  attribute vec2 aCorner;
  uniform vec3 uFrom;
  uniform float uAge;
  varying float vLight;
  varying float vSide;
  vec3 where(float t) {
    vec3 p = uFrom + aThrow.xyz * t - vec3(0.0, 2.6 * t * t, 0.0);
    // From the bench it hops once, lower
    p.y = p.y < 0.012 ? 0.012 + 0.3 * min(0.012 - p.y, 0.25) : p.y;
    return p;
  }
  void main() {
    float t = min(uAge, aThrow.w);
    vec4 a = viewMatrix * vec4(where(max(0.0, t - 0.035)), 1.0), b = viewMatrix * vec4(where(t), 1.0);
    vec2 along = b.xy - a.xy;
    along = length(along) > 1e-5 ? normalize(along) : vec2(1.0, 0.0);
    vec4 p = mix(a, b, aCorner.x);
    p.xy += 0.0055 * aCorner.y * vec2(-along.y, along.x);
    vLight = (1.0 - uAge / aThrow.w) * step(uAge, aThrow.w) * aCorner.x;
    vSide = aCorner.y;
    gl_Position = projectionMatrix * p;
  }
`;
const SPARK_FRAGMENT = /* glsl */ `
  varying float vLight;
  varying float vSide;
  void main() {
    if (vLight <= 0.01) discard;
    gl_FragColor = vec4(mix(vec3(1.6, 0.35, 0.03), vec3(5.0, 3.0, 1.2), vLight) * vLight * (1.0 - vSide * vSide), 1.0);
  }
`;
const HAIR_VERTEX = /* glsl */ `
  varying float vAlong;
  void main() { vAlong = abs(position.y); gl_Position = projectionMatrix * modelViewMatrix * vec4(position * vec3(0.35 + 2.6 * vAlong * vAlong, 1.0, 0.35 + 2.6 * vAlong * vAlong), 1.0); }
`;
const HAIR_FRAGMENT = /* glsl */ `
  varying float vAlong;
  uniform float uOpen, uLight;
  void main() {
    if (vAlong < uOpen) discard;
    gl_FragColor = vec4(mix(vec3(2.2, 0.75, 0.08), vec3(6.0, 4.6, 2.6), uLight), 1.0);
  }
`;

interface Parting { age: number; from: THREE.Vector3; to: THREE.Vector3 }

/** What is seen when glass is cut: a flare, a few sparks, and a last hair between the two ends */
export function createBursts() {
  const quad = [[0, -1], [1, -1], [1, 1], [0, -1], [1, 1], [0, 1]];
  const kept: { dispose(): void }[] = [];
  const hair = new THREE.CylinderGeometry(1, 1, 1, 8, 12, true);
  kept.push(hair);
  const sets = Array.from({ length: TOGETHER }, () => {
    const thrown: number[] = [];
    const corners: number[] = [];
    for (let i = 0; i < SPARKS; i++) {
      const [a, y, speed] = [2 * Math.PI * Math.random(), 1.5 * Math.random() - 0.45, 0.5 + 1.5 * Math.random() ** 2];
      const life = 0.3 + 0.65 * Math.random();
      for (const [x, s] of quad) { thrown.push(speed * Math.cos(a), speed * y, speed * Math.sin(a), life); corners.push(x, s); }
    }
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array(3 * 6 * SPARKS), 3));
    geometry.setAttribute('aThrow', new THREE.Float32BufferAttribute(thrown, 4));
    geometry.setAttribute('aCorner', new THREE.Float32BufferAttribute(corners, 2));
    const fly = { uFrom: { value: new THREE.Vector3() }, uAge: { value: 0 } };
    const sparks = new THREE.Mesh(geometry, new THREE.ShaderMaterial({ vertexShader: SPARK_VERTEX, fragmentShader: SPARK_FRAGMENT, uniforms: fly, side: THREE.DoubleSide, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
    const last = { uOpen: { value: 0 }, uLight: { value: 1 } };
    const line = new THREE.Mesh(hair, new THREE.ShaderMaterial({ vertexShader: HAIR_VERTEX, fragmentShader: HAIR_FRAGMENT, uniforms: last }));
    sparks.frustumCulled = line.frustumCulled = false;
    sparks.visible = line.visible = false;
    kept.push(geometry, sparks.material, line.material);
    return { sparks, fly, line, last };
  });
  const flare = new THREE.Vector4();
  const UP = new THREE.Vector3(0, 1, 0);
  return {
    meshes: sets.flatMap((s) => [s.sparks, s.line]),
    /** Sets out what belongs to this moment, and gives the brightest flare: where, and how strong */
    show(cuts: Parting[]): THREE.Vector4 {
      flare.set(0, 0, 0, 0);
      for (const s of sets) s.sparks.visible = s.line.visible = false;
      cuts.forEach(({ age, from, to }, i) => {
        const strength = age < 0 ? 0.55 * Math.max(0, 1 + age / 0.7) ** 2 : Math.exp(-age / 0.4);
        const middle = from.clone().add(to).multiplyScalar(0.5);
        if (strength > Math.max(0.004, flare.w)) flare.set(middle.x, middle.y, middle.z, strength);
        if (age < 0 || age > 1) return;
        const { sparks, fly, line, last } = sets[i % TOGETHER];
        sparks.visible = true;
        fly.uFrom.value.copy(middle);
        fly.uAge.value = age;
        const gap = to.clone().sub(from);
        const long = gap.length();
        line.visible = age < GONE && long > 1e-4;
        if (!line.visible) return;
        const thick = 0.011 * (1 - 0.8 * Math.min(1, age / SNAP));
        line.position.copy(middle);
        line.quaternion.setFromUnitVectors(UP, gap.divideScalar(long));
        line.scale.set(thick, long + 0.05, thick);
        last.uOpen.value = 0.5 * Math.min(1, Math.max(0, (age - SNAP) / (GONE - SNAP)));
        last.uLight.value = Math.exp(-age / 0.3);
      });
      return flare;
    },
    dispose() { for (const k of kept) k.dispose(); },
  };
}
