import * as THREE from 'three';
import { screenFiller } from '@/components/shared/room/stage';
import { mulberry32 } from '@/lib/rl/random';
import { GROUND_FRAGMENT, GROUND_VERTEX, GULLY_BAKE, LAND, LAND_BAKE, MIST_FRAGMENT, PAGE_VERTEX, SCENE_FRAGMENT, SHADE_BAKE } from './shaders';

/** Where the sun stands: a little to the right, just over the mountains */
const SUN = new THREE.Vector3(Math.sin(0.33), 0.165, -Math.cos(0.33)).normalize();

/** Smooth noise that repeats, in a cube */
function noiseCube(): THREE.Data3DTexture {
  const n = 64;
  const rng = mulberry32(5);
  const sum = new Float32Array(n * n * n);
  let size = 0.5;
  for (const cells of [4, 8, 16, 32]) {
    const grid = Float32Array.from({ length: cells ** 3 }, rng);
    const at = Array.from({ length: n }, (_, i) => {
      const x = (i / n) * cells, f = x - Math.floor(x);
      return { a: Math.floor(x), b: (Math.floor(x) + 1) % cells, f: f * f * (3 - 2 * f) };
    });
    let k = 0;
    for (const z of at) for (const y of at) {
      const [aa, ba, ab, bb] = [z.a * cells + y.a, z.a * cells + y.b, z.b * cells + y.a, z.b * cells + y.b].map((row) => row * cells);
      for (const x of at) {
        const row = (r: number) => grid[r + x.a] + (grid[r + x.b] - grid[r + x.a]) * x.f;
        const low = row(aa) + (row(ba) - row(aa)) * y.f;
        const high = row(ab) + (row(bb) - row(ab)) * y.f;
        sum[k++] += size * (low + (high - low) * z.f);
      }
    }
    size *= 0.5;
  }
  const data = Uint8Array.from(sum, (v) => Math.max(0, Math.min(255, ((v / 0.9375 - 0.5) * 1.7 + 0.5) * 255)));
  const t = new THREE.Data3DTexture(data, n, n, n);
  t.format = THREE.RedFormat;
  t.wrapS = t.wrapT = t.wrapR = THREE.RepeatWrapping;
  t.minFilter = t.magFilter = THREE.LinearFilter;
  t.unpackAlignment = 1;
  t.needsUpdate = true;
  return t;
}

/** A fan of ground spread out before the eye, finer where it is nearer, in slices that can be left out when they are out of sight */
function fan(small: boolean): THREE.BufferGeometry[] {
  const [slices, across, out] = small ? [12, 44, 300] : [14, 84, 380];
  const wide = 1.32;
  return Array.from({ length: slices }, (_, s) => {
    const place = new Float32Array((across + 1) * (out + 1) * 3);
    const index = new Uint32Array(across * out * 6);
    let [k, m] = [0, 0];
    for (let j = 0; j <= out; j++) for (let i = 0; i <= across; i++) {
      const round = wide * (((s + i / across) / slices) * 2 - 1);
      const far = 1.5 * (250 / 1.5) ** (j / out);
      place[k++] = Math.sin(round) * far;
      k++;
      place[k++] = 30 - Math.cos(round) * far;
      if (i < across && j < out) {
        const a = j * (across + 1) + i, b = a + across + 1;
        index.set([a, a + 1, b, a + 1, b + 1, b], m);
        m += 6;
      }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(place, 3));
    g.setIndex(new THREE.BufferAttribute(index, 1));
    g.computeBoundingBox();
    g.boundingBox!.min.y = -3;
    g.boundingBox!.max.y = 40;
    g.boundingSphere = g.boundingBox!.getBoundingSphere(new THREE.Sphere());
    return g;
  });
}

/** The valley: its land, its mist and the sky over it, drawn behind everything that flies */
export function createLand(renderer: THREE.WebGLRenderer, camera: THREE.PerspectiveCamera, small: boolean) {
  const target = (w: number, h: number, options: THREE.RenderTargetOptions = {}) => new THREE.WebGLRenderTarget(w, h, { type: THREE.HalfFloatType, depthBuffer: false, ...options });
  const paint = (material: THREE.ShaderMaterial, onto: THREE.WebGLRenderTarget) => {
    page.material = material;
    renderer.setRenderTarget(onto);
    renderer.render(desk, camera);
    renderer.setRenderTarget(null);
  };
  const side = small ? 1024 : 2048;
  const land = target(side, side);
  const shade = target(small ? 512 : 1024, small ? 512 : 1024);
  // The land is worked out in full precision, and kept in half
  const [shape, worn] = [0, 1].map(() => target(side, side, { type: THREE.FloatType, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter }));
  const flat = { vertexShader: PAGE_VERTEX, depthTest: false, depthWrite: false };
  const uTexel = { value: LAND.side / side };
  const bakes = [
    new THREE.ShaderMaterial({ ...flat, fragmentShader: LAND_BAKE }),
    new THREE.ShaderMaterial({ ...flat, fragmentShader: GULLY_BAKE, uniforms: { uRaw: { value: shape.texture }, uLast: { value: 0 }, uTexel } }),
    new THREE.ShaderMaterial({ ...flat, fragmentShader: GULLY_BAKE, uniforms: { uRaw: { value: worn.texture }, uLast: { value: 1 }, uTexel } }),
    new THREE.ShaderMaterial({ ...flat, fragmentShader: SHADE_BAKE, uniforms: { uLand: { value: land.texture }, uSun: { value: SUN } } }),
  ];
  const page = screenFiller(bakes[0]);
  const desk = new THREE.Scene();
  desk.add(page);
  [shape, worn, land, shade].forEach((onto, i) => paint(bakes[i], onto));
  [...bakes, shape, worn].forEach((x) => x.dispose());

  const noise = noiseCube();
  /** What everything in the air needs to be lit by the same dawn */
  const dawn = { uShade: { value: shade.texture }, uSun: { value: SUN }, uNoise: { value: noise }, uClock: { value: 0 } };
  const ground = target(4, 4, { depthBuffer: true, samples: 4 });
  const mist = target(4, 4);
  const earth = new THREE.ShaderMaterial({ vertexShader: GROUND_VERTEX, fragmentShader: GROUND_FRAGMENT, uniforms: { ...dawn, uLand: { value: land.texture } }, side: THREE.DoubleSide });
  const world = new THREE.Scene();
  const pieces = fan(small);
  world.add(...pieces.map((g) => new THREE.Mesh(g, earth)));
  const look = { uEye: { value: camera.position }, uRight: { value: new THREE.Vector3() }, uUp: { value: new THREE.Vector3() }, uAhead: { value: new THREE.Vector3() } };
  const gather = new THREE.ShaderMaterial({
    vertexShader: PAGE_VERTEX, fragmentShader: MIST_FRAGMENT, depthTest: false, depthWrite: false,
    uniforms: { ...dawn, ...look, uGround: { value: ground.texture }, uSteps: { value: small ? 42 : 60 }, uThick: { value: 0.75 } },
  });
  const backdrop = screenFiller(new THREE.ShaderMaterial({
    vertexShader: PAGE_VERTEX, fragmentShader: SCENE_FRAGMENT, depthTest: false, depthWrite: false,
    uniforms: { ...dawn, ...look, uGround: { value: ground.texture }, uMist: { value: mist.texture }, uMistSize: { value: new THREE.Vector2() } },
  }));
  backdrop.renderOrder = -10;
  const clearColour = new THREE.Color();

  return {
    backdrop, dawn, ground: { uGround: { value: ground.texture }, uScreen: { value: new THREE.Vector2() } },
    draw(clock: number, width: number, height: number) {
      const [w, h] = [Math.max(4, Math.round(width)), Math.max(4, Math.round(height))];
      if (ground.width !== w || ground.height !== h) {
        ground.setSize(w, h);
        mist.setSize(Math.ceil(w / 2), Math.ceil(h / 2));
        (backdrop.material as THREE.ShaderMaterial).uniforms.uMistSize.value.set(mist.width, mist.height);
        this.ground.uScreen.value.set(w, h);
      }
      dawn.uClock.value = clock;
      camera.updateMatrixWorld();
      const up = Math.tan((camera.fov * Math.PI) / 360);
      look.uRight.value.setFromMatrixColumn(camera.matrixWorld, 0).multiplyScalar(up * camera.aspect);
      look.uUp.value.setFromMatrixColumn(camera.matrixWorld, 1).multiplyScalar(up);
      look.uAhead.value.setFromMatrixColumn(camera.matrixWorld, 2).negate();
      renderer.getClearColor(clearColour);
      const alpha = renderer.getClearAlpha();
      renderer.setClearColor(0, 0);
      renderer.setRenderTarget(ground);
      renderer.clear();
      renderer.render(world, camera);
      renderer.setRenderTarget(null);
      renderer.setClearColor(clearColour, alpha);
      paint(gather, mist);
    },
    dispose() {
      [land, shade, ground, mist, noise, earth, gather, page.geometry, ...pieces].forEach((x) => x.dispose());
    },
  };
}
