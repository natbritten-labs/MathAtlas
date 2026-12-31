import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

/** It stands behind the row, on four small rollers, and reaches forward over the lamps */
const WHEEL = 0.07;
const BACK = -0.67;
/** The middle of the drum that carries the rules, how long it is, and the height of one side */
const DRUM_Y = 1.02;
const LONG = 1.0;
const FACE = 0.235;
/** Where the glass eye hangs, over the lamp */
const EYE = new THREE.Vector3(0, 0.80, 0.0);
/** The jointed arm: its shoulder, where its tip waits, where it touches the lamp, and the length of each half */
const SHOULDER = new THREE.Vector3(0.47, 0.40, -0.40);
const WAITS = new THREE.Vector3(0.36, 0.60, -0.10);
const TOUCHES = new THREE.Vector3(0.13, 0.40, 0.04);
const BONE = 0.31;

type Place = [x: number, y: number, z: number, rx?: number, ry?: number, rz?: number];
const put = (g: THREE.BufferGeometry, [x, y, z, rx = 0, ry = 0, rz = 0]: Place) => {
  const plain = g.index ? g.toNonIndexed() : g;
  plain.applyMatrix4(new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), new THREE.Vector3(1, 1, 1)));
  if (plain !== g) g.dispose();
  return plain;
};
const join = (parts: THREE.BufferGeometry[]) => {
  const whole = mergeGeometries(parts);
  parts.forEach((p) => p.dispose());
  return whole;
};
const rod = (r: number, long: number, at: Place, sides = 20) => put(new THREE.CylinderGeometry(r, r, long, sides), at);
const ring = (r: number, thick: number, at: Place) => put(new THREE.TorusGeometry(r, thick, 12, 64), at);
const ball = (r: number, at: Place) => put(new THREE.SphereGeometry(r, 24, 16), at);

const tube = (points: number[][], thick: number) =>
  put(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points.map(([x, y, z]) => new THREE.Vector3(x, y, z))), 72, thick, 8), [0, 0, 0]);
/** Something turned on a lathe, from pairs of radius and height */
const turned = (profile: number[][], at: Place) => put(new THREE.LatheGeometry(profile.map(([r, y]) => new THREE.Vector2(r, y)), 28), at);

/** A toothed wheel lying in the x–y plane */
function gear(radius: number, teeth: number, thick: number, at: Place) {
  const shape = new THREE.Shape();
  for (let i = 0; i < teeth; i++) {
    const step = (2 * Math.PI) / teeth;
    [[0, 0.9], [0.22, 0.9], [0.32, 1.06], [0.62, 1.06], [0.72, 0.9]].forEach(([f, r], k) => {
      const [x, y] = [Math.cos((i + f) * step) * radius * r, Math.sin((i + f) * step) * radius * r];
      if (i || k) shape.lineTo(x, y); else shape.moveTo(x, y);
    });
  }
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * 2 * Math.PI, hole = new THREE.Path();
    hole.absarc(Math.cos(a) * radius * 0.52, Math.sin(a) * radius * 0.52, radius * 0.19, 0, 2 * Math.PI, true);
    shape.holes.push(hole);
  }
  return put(new THREE.ExtrudeGeometry(shape, { depth: thick, bevelEnabled: true, bevelSize: 0.004, bevelThickness: 0.004, bevelSegments: 1, curveSegments: 8 }), at);
}

function shapes() {
  const brass: THREE.BufferGeometry[] = [];
  const ruby: THREE.BufferGeometry[] = [];
  const across: [number, number, number] = [0, 0, Math.PI / 2];
  // A low open frame: two long rails, three ties, and the axles
  for (const z of [-0.40, -0.94]) brass.push(rod(0.013, 1.30, [0, 0.155, z, ...across]), ball(0.024, [-0.65, 0.155, z]), ball(0.024, [0.65, 0.155, z]));
  for (const x of [-0.56, 0, 0.56]) brass.push(rod(0.010, 0.54, [x, 0.155, BACK, Math.PI / 2]));
  for (const x of [-0.5, 0.5]) {
    brass.push(rod(0.009, 0.62, [x, WHEEL, BACK, Math.PI / 2]));
    for (const z of [-0.40, -0.94]) brass.push(rod(0.008, 0.09, [x, 0.11, z]));
  }
  // Turned pillars carry the drum
  for (const x of [-0.56, 0.56]) {
    brass.push(turned([[0, 0], [0.042, 0], [0.042, 0.018], [0.022, 0.034], [0.014, 0.07], [0.013, 0.34], [0.024, 0.375], [0.024, 0.39], [0.013, 0.425], [0.011, 0.77], [0.024, 0.81], [0.031, 0.86], [0.024, 0.91], [0.010, 0.94], [0.014, 0.965], [0, 0.995]], [x, 0.16, BACK]));
    ruby.push(ball(0.014, [x * 1.065, DRUM_Y, BACK]));
  }
  // Rings about the drum, the outer one with a scale cut in it
  brass.push(ring(0.70, 0.011, [0, DRUM_Y, BACK]), ring(0.655, 0.005, [0, DRUM_Y, BACK]));
  for (let i = 0; i < 120; i++) {
    const a = (i / 120) * 2 * Math.PI, long = i % 10 ? 0.018 : 0.042;
    brass.push(put(new THREE.BoxGeometry(0.0035, long, 0.006), [Math.sin(a) * (0.655 + long / 2), DRUM_Y + Math.cos(a) * (0.655 + long / 2), BACK, 0, 0, -a]));
  }
  // The train of wheels under the drum hangs on a slim bridge
  brass.push(rod(0.008, 1.10, [0, 0.60, BACK + 0.05, ...across]), rod(0.006, 1.10, [0, 0.45, BACK + 0.05, ...across]));
  for (const [x, y] of [[-0.33, 0.60], [-0.145, 0.545], [0.27, 0.565]]) ruby.push(ball(0.013, [x, y, BACK + 0.125]));
  // The spring of the balance
  const coil: number[][] = [];
  for (let i = 0; i <= 90; i++) { const a = i * 0.32; coil.push([Math.cos(a) * (0.018 + i * 0.0008), Math.sin(a) * (0.018 + i * 0.0008), 0.02]); }
  const balance = [ring(0.135, 0.009, [0, 0, 0]), rod(0.005, 0.27, [0, 0, 0]), rod(0.005, 0.27, [0, 0, 0, ...across]), tube(coil, 0.0022)];
  for (let i = 0; i < 12; i++) balance.push(ball(0.012, [Math.cos(i * 0.5236) * 0.148, Math.sin(i * 0.5236) * 0.148, 0]));
  // A curved neck brings the eye over the lamp
  brass.push(tube([[0, 0.16, -0.40], [0, 0.50, -0.43], [0, 0.80, -0.34], [0, 0.925, -0.17], [0, 0.90, -0.03], [0, EYE.y + 0.045, 0]], 0.0105));
  brass.push(turned([[0.012, 0.075], [0.020, 0.06], [0.034, 0.045], [0.085, 0.022], [0.094, 0.006], [0.094, -0.012], [0.082, -0.018]], [EYE.x, EYE.y, EYE.z]), ring(0.090, 0.009, [EYE.x, EYE.y - 0.012, EYE.z, Math.PI / 2]));
  // The arm stands on the front rail
  brass.push(rod(0.012, 0.25, [SHOULDER.x, 0.275, SHOULDER.z]), ball(0.023, [SHOULDER.x, SHOULDER.y, SHOULDER.z]));
  // A lantern no larger than a thimble at the very top
  brass.push(turned([[0, 0], [0.030, 0.004], [0.034, 0.014], [0.012, 0.022]], [0, 1.725, BACK]), turned([[0.036, 0], [0.030, 0.018], [0.008, 0.045], [0.004, 0.09], [0, 0.10]], [0, 1.845, BACK]));
  for (let i = 0; i < 4; i++) brass.push(rod(0.003, 0.115, [0.029 * Math.cos(i * 1.571 + 0.78), 1.79, BACK + 0.029 * Math.sin(i * 1.571 + 0.78)], 6));
  const wheel = [ring(WHEEL - 0.009, 0.009, [0, 0, 0]), rod(0.018, 0.03, [0, 0, 0, Math.PI / 2])];
  for (let i = 0; i < 5; i++) wheel.push(rod(0.0035, WHEEL - 0.01, [(Math.cos(i * 1.2566) * WHEEL) / 2, (Math.sin(i * 1.2566) * WHEEL) / 2, 0, 0, 0, i * 1.2566 - Math.PI / 2], 6));
  // A bone lies along y from its joint, and is thinner at the far end
  const bone = (from: number, to: number) => join([put(new THREE.CylinderGeometry(to, from, BONE, 12), [0, BONE / 2, 0]), ball(0.017, [0, BONE, 0])]);
  return {
    brass: join(brass), ruby: join(ruby), wheel: join(wheel), balance: join(balance),
    big: gear(0.135, 48, 0.010, [0, 0, 0]), middle: gear(0.062, 22, 0.010, [0, 0, 0]),
    sphere: join([ring(0.62, 0.006, [0, 0, 0, 0.41]), ring(0.60, 0.004, [0, 0, 0, 0, 1.2])]),
    upper: bone(0.011, 0.008), fore: bone(0.008, 0.004), tip: ball(0.016, [0, 0, 0]),
    lens: put(new THREE.SphereGeometry(0.083, 32, 20).scale(1, 0.42, 1) as THREE.BufferGeometry, [EYE.x, EYE.y - 0.012, EYE.z]),
    beam: put(new THREE.ConeGeometry(0.23, 0.42, 40, 1, true), [EYE.x, EYE.y - 0.22, EYE.z]),
    flame: put(new THREE.SphereGeometry(0.017, 16, 12).scale(1, 1.8, 1) as THREE.BufferGeometry, [0, 0, 0]),
  };
}

/** What stands around the machine, for its metal to mirror: night overhead, dusk on one side, and one soft pale light */
function surroundings(renderer: THREE.WebGLRenderer) {
  const scene = new THREE.Scene();
  const glow = (r: number, g: number, b: number, w: number, h: number, at: [number, number, number]) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(r, g, b), side: THREE.DoubleSide }));
    m.position.set(...at);
    m.lookAt(0, 0, 0);
    scene.add(m);
  };
  const dome = new THREE.Mesh(new THREE.SphereGeometry(20, 32, 24), new THREE.ShaderMaterial({
    side: THREE.BackSide,
    vertexShader: 'varying vec3 vAt; void main() { vAt = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `varying vec3 vAt; void main() { vec3 d = normalize(vAt); float w = 0.5 - 0.5 * d.x;
      vec3 c = mix(vec3(0.035, 0.075, 0.15), vec3(0.008, 0.016, 0.045), smoothstep(0.0, 0.7, abs(d.y)));
      c += vec3(1.5, 0.52, 0.17) * exp(-abs(d.y) * 9.0) * w * w; if (d.y < 0.0) c *= 0.45; gl_FragColor = vec4(c, 1.0); }`,
  }));
  scene.add(dome);
  glow(2.4, 3.3, 4.8, 7, 2.2, [-5, 9, 7]);
  glow(5.5, 3.4, 1.6, 1.2, 6, [9, 5, 5]);
  glow(1.4, 2.0, 3.2, 1.0, 9, [-11, 3, 4]);
  glow(0.9, 1.3, 2.2, 10, 1, [0, 4, -11]);
  const maker = new THREE.PMREMGenerator(renderer);
  const target = maker.fromScene(scene, 0.015, 0.1, 100);
  maker.dispose();
  scene.traverse((o) => { if (o instanceof THREE.Mesh) { o.geometry.dispose(); (o.material as THREE.Material).dispose(); } });
  return target;
}

const LETTERS = 'ABCDEF';
const INK = '#0d1a44';

/** The sides of the drum, one under another: each has the name of a rule, and what it says for a dark lamp and for a lit one */
function writeRules(code: string) {
  const rules = code.split('_');
  const [W, H] = [1536, 384];
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H * rules.length;
  const pen = canvas.getContext('2d')!;
  const lamp = (x: number, y: number, r: number, lit: boolean) => {
    pen.beginPath();
    pen.arc(x, y, r, 0, 7);
    pen.fillStyle = lit ? '#ff9a1c' : '#16224c';
    pen.fill();
    pen.lineWidth = 7;
    pen.strokeStyle = lit ? '#8a4a08' : '#0d1a44';
    pen.stroke();
    pen.beginPath();
    pen.arc(x - r * 0.3, y - r * 0.32, r * 0.24, 0, 7);
    pen.fillStyle = lit ? '#fff0c4' : '#5f74a8';
    pen.fill();
  };
  const arrow = (x: number, y: number, way: number, long: number, wide: number) => {
    pen.lineWidth = wide;
    pen.lineCap = pen.lineJoin = 'round';
    pen.strokeStyle = INK;
    pen.beginPath();
    pen.moveTo(x - (way * long) / 2, y);
    pen.lineTo(x + (way * long) / 2, y);
    pen.moveTo(x + way * (long / 2 - wide * 2.2), y - wide * 2.2);
    pen.lineTo(x + (way * long) / 2, y);
    pen.lineTo(x + way * (long / 2 - wide * 2.2), y + wide * 2.2);
    pen.stroke();
  };
  pen.textAlign = 'center';
  pen.textBaseline = 'middle';
  rules.forEach((rule, i) => {
    const y = i * H;
    pen.fillStyle = '#ccd0d4';
    pen.fillRect(0, y, W, H);
    pen.strokeStyle = INK;
    pen.lineWidth = 6;
    pen.strokeRect(34, y + 30, W - 68, H - 60);
    pen.lineWidth = 2;
    pen.strokeRect(48, y + 44, W - 96, H - 88);
    pen.lineWidth = 3;
    for (const x of [306, 882]) { pen.beginPath(); pen.moveTo(x, y + 62); pen.lineTo(x, y + H - 62); pen.stroke(); }
    pen.fillStyle = INK;
    pen.font = 'italic 240px Georgia, serif';
    pen.fillText(LETTERS[i], 178, y + H / 2 + 8);
    [0, 1].forEach((lit) => {
      const [write, way, next] = rule.slice(lit * 3, lit * 3 + 3), x = 316 + lit * 576, mid = y + H / 2;
      lamp(x + 74, mid, 44, lit === 1);
      if (write === '-') return;
      pen.fillStyle = INK;
      pen.beginPath();
      pen.moveTo(x + 144, mid - 24); pen.lineTo(x + 178, mid); pen.lineTo(x + 144, mid + 24); pen.fill();
      lamp(x + 246, mid, 44, write === '1');
      arrow(x + 372, mid, way === 'R' ? 1 : -1, 108, 14);
      pen.fillStyle = INK;
      pen.font = next === 'Z' ? 'italic 58px Georgia, serif' : 'italic 160px Georgia, serif';
      pen.fillText(next === 'Z' ? 'stop' : next, x + 488, mid + 6);
    });
  });
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 8;
  return texture;
}

/** A prism with one rule on each side. Two rules go round twice, and three also, since a prism of three is all edges. */
function drumShape(rules: number) {
  const sides = rules < 4 ? rules * 2 : rules;
  const wide = FACE, deep = FACE / 2 / Math.tan(Math.PI / sides);
  const [at, uv, normal]: number[][] = [[], [], []];
  for (let i = 0; i < sides; i++) {
    // Side 0 faces +z, and the next one comes from below as the drum turns up and back
    const a = (-2 * Math.PI * i) / sides, [c, s] = [Math.cos(a), Math.sin(a)];
    const corner = (x: number, v: number) => {
      const y = v * wide * 0.5 * 0.985;
      at.push(x * LONG * 0.485, y * c + deep * s, deep * c - y * s);
      normal.push(0, s, c);
      uv.push((x + 1) / 2, 1 - ((i % rules) + (1 - v) / 2) / rules);
    };
    for (const [x, v] of [[-1, -1], [1, -1], [1, 1], [-1, -1], [1, 1], [-1, 1]]) corner(x, v);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(at, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(normal, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  const cap = (x: number) => gear(deep / Math.cos(Math.PI / sides) + 0.012, 60, 0.008, [x, 0, 0, 0, Math.PI / 2]);
  return { sides, face: g, caps: join([cap(-LONG * 0.485), cap(LONG * 0.485), rod(0.014, LONG + 0.12, [0, 0, 0, 0, 0, Math.PI / 2])]) };
}

export interface CartPose {
  /** Where it stands, and its size */
  x: number; size: number;
  /** How far its wheels have rolled, in its own lengths */
  rolled: number;
  /** Which rule faces you: a fraction while the drum turns */
  drum: number;
  /** Whether the lamp under the eye is lit */
  lit: number;
  /** How hard the eye is looking, and how far the arm reaches to the lamp */
  look: number; reach: number;
  lantern: number;
  /** 0 beside it, 1 far off, where its light has to carry */
  far: number;
  /** Seconds, for the balance and the rings */
  beat: number;
}

/** A brass instrument with a drum of rules, an eye and an arm, and its mirror image in the water */
export function createCart(scene: THREE.Scene, renderer: THREE.WebGLRenderer) {
  const parts = shapes();
  const around = surroundings(renderer);
  const env = { envMap: around.texture };
  const material = (mirror: boolean, set: THREE.MeshStandardMaterialParameters) => {
    const m = new THREE.MeshStandardMaterial({ ...env, ...set, envMapIntensity: mirror ? 0.42 : 1.2 });
    // The image in the water is darker
    if (mirror) m.onBeforeCompile = (s) => {
      s.fragmentShader = s.fragmentShader.replace('#include <opaque_fragment>', '#include <opaque_fragment>\n gl_FragColor.rgb *= vec3(0.30, 0.34, 0.42);');
    };
    return m;
  };
  const lamp = new THREE.PointLight(0xffb060, 0, 6, 1.6);
  const under = new THREE.PointLight(0xffa040, 0, 3, 1.6);
  const dusk = new THREE.DirectionalLight(0xffb27a, 0.7);
  dusk.position.set(-6, 1.6, 1);
  const cool = new THREE.DirectionalLight(0xa8c8ff, 0.45);
  cool.position.set(-2, 6, 7);
  scene.add(lamp, under, dusk, cool);

  let rules = drumShape(5);
  let page: THREE.Texture | null = null;
  const copies = [false, true].map((mirror) => {
    const brass = material(mirror, { color: 0xe0ab52, metalness: 1, roughness: 0.22, emissive: 0xffa040, emissiveIntensity: 0 });
    const card = material(mirror, { color: 0xffffff, metalness: 0.25, roughness: 0.55, emissive: 0xffffff, emissiveIntensity: 0.16 });
    const ruby = material(mirror, { color: 0x8a0a1c, metalness: 0.1, roughness: 0.08, emissive: 0xff1030, emissiveIntensity: 0.5 });
    const glass = material(mirror, { color: 0x0a1c30, metalness: 0.4, roughness: 0.04, emissive: 0x9fd4ff, emissiveIntensity: 0 });
    const beam = new THREE.ShaderMaterial({
      uniforms: { uLook: { value: 0 } }, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending,
      vertexShader: 'varying float vDown; void main() { vDown = uv.y; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      fragmentShader: 'uniform float uLook; varying float vDown; void main() { gl_FragColor = vec4(vec3(0.09, 0.15, 0.19) * uLook * vDown * vDown, 1.0); }',
    });
    const fire = new THREE.MeshBasicMaterial({ color: 0xffffff });
    const group = new THREE.Group();
    const add = (g: THREE.BufferGeometry, m: THREE.Material, to: THREE.Object3D = group, at?: [number, number, number]) => {
      const mesh = new THREE.Mesh(g, m);
      if (at) mesh.position.set(...at);
      mesh.renderOrder = mirror ? 1 : 4;
      mesh.frustumCulled = false;
      to.add(mesh);
      return mesh;
    };
    add(parts.brass, brass);
    add(parts.ruby, ruby);
    add(parts.lens, glass);
    const flame = add(parts.flame, fire, group, [0, 1.785, BACK]);
    add(parts.beam, beam).renderOrder = mirror ? 2 : 5;
    const wheels = [[-0.5, -0.40], [0.5, -0.40], [-0.5, -0.94], [0.5, -0.94]].map(([x, z]) => add(parts.wheel, brass, group, [x, WHEEL, z]));
    const gears = [add(parts.big, brass, group, [-0.33, 0.60, BACK + 0.09]), add(parts.middle, brass, group, [-0.145, 0.545, BACK + 0.09])];
    const balance = add(parts.balance, brass, group, [0.27, 0.565, BACK + 0.09]);
    const sphere = add(parts.sphere, brass, group, [0, DRUM_Y, BACK]);
    const bones = [add(parts.upper, brass), add(parts.fore, brass)];
    const tip = add(parts.tip, ruby);
    const drum = new THREE.Group();
    drum.position.set(0, DRUM_Y, BACK);
    group.add(drum);
    const face = add(rules.face, card, drum), caps = add(rules.caps, brass, drum);
    scene.add(group);
    return { mirror, group, wheels, gears, balance, sphere, bones, tip, drum, face, caps, brass, card, glass, beam, flame, fire };
  });

  const [end, elbow, along, up] = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3(0, 1, 0)];
  /** Bend the arm so that its tip is at `end`: both halves are the same length, so the elbow is over the middle */
  const bend = (reach: number) => {
    end.lerpVectors(WAITS, TOUCHES, reach);
    end.y += 0.10 * Math.sin(Math.PI * reach);
    along.subVectors(end, SHOULDER);
    const half = along.length() / 2, rise = Math.sqrt(Math.max(0, BONE * BONE - half * half));
    along.normalize();
    // Square to the line from shoulder to tip, as nearly upward as can be
    elbow.copy(up).addScaledVector(along, -along.y).normalize().multiplyScalar(rise).addScaledVector(along, half).add(SHOULDER);
  };

  return {
    /** Put other rules on the drum */
    carry(code: string) {
      page?.dispose();
      rules.face.dispose();
      rules.caps.dispose();
      page = writeRules(code);
      rules = drumShape(code.split('_').length);
      for (const c of copies) {
        c.face.geometry = rules.face;
        c.caps.geometry = rules.caps;
        c.card.map = c.card.emissiveMap = page;
        c.card.needsUpdate = true;
      }
    },
    pose(p: CartPose) {
      bend(p.reach);
      const turn = -p.rolled / WHEEL;
      for (const c of copies) {
        c.group.position.x = p.x;
        c.group.scale.set(p.size, (c.mirror ? -1 : 1) * p.size, p.size);
        c.wheels.forEach((w) => { w.rotation.z = turn; });
        c.gears[0].rotation.z = turn * 0.3;
        c.gears[1].rotation.z = -turn * 0.3 * (48 / 22) + 0.1;
        c.balance.rotation.z = 1.5 * Math.sin(p.beat * 5);
        c.sphere.rotation.set(0.12, 0.35 + p.beat * 0.06, 0);
        c.bones[0].position.copy(SHOULDER);
        c.bones[0].quaternion.setFromUnitVectors(up, along.subVectors(elbow, SHOULDER).normalize());
        c.bones[1].position.copy(elbow);
        c.bones[1].quaternion.setFromUnitVectors(up, along.subVectors(end, elbow).normalize());
        c.tip.position.copy(end);
        c.drum.rotation.x = -0.2 - (2 * Math.PI * p.drum) / rules.sides;
        c.glass.emissiveIntensity = 0.1 + 0.45 * p.look;
        c.beam.uniforms.uLook.value = p.look * (c.mirror ? 0.3 : 1);
        c.fire.color.setRGB(3.4, 1.9, 0.75).multiplyScalar(p.lantern * (1 + 3 * p.far) * (c.mirror ? 0.4 : 1));
        // Far off its lantern is all that lights it, so the metal is let glow a little
        c.brass.emissiveIntensity = 0.42 * p.far;
        c.card.emissiveIntensity = 0.16 + 0.75 * p.far;
        c.flame.scale.setScalar(1 + 2.4 * p.far);
      }
      lamp.position.set(p.x, 1.62 * p.size, (BACK + 0.5) * p.size);
      lamp.intensity = 1.3 * p.lantern * p.size * p.size;
      under.position.set(p.x, 0.42 * p.size, 0.3);
      under.intensity = 0.07 * p.lit * p.size * p.size;
    },
    dispose() {
      page?.dispose();
      around.dispose();
      rules.face.dispose();
      rules.caps.dispose();
      Object.values(parts).forEach((g) => g.dispose());
    },
  };
}
