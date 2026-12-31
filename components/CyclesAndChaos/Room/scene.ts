import * as THREE from 'three';
import { createStage, smooth, type Room, type RoomOptions } from '@/components/shared/room/stage';
import { multiplier } from '@/lib/cycles-and-chaos/phillips-machine';
import {
  ACCELERATORS, HIGHEST_INCOME, machineFlows, machineStep, opening, PHILLIPS_DEFAULTS, settled, SETTING, steadyIncome, turned,
  type MachineSettings, type Valve,
} from '@/lib/cycles-and-chaos/phillips-room';
import { createApparatus, LAYER, MARKS, OWN, TURN, WATERS, type Shared, type Water } from './apparatus';
import { GRAVITY, lampShade, TALL, WHEEL, WIDE, YEAR, type TankId } from './machine';
import { CAUSTICS, NOISE, PLACE_VERTEX, STUDIO, WALL_FRAGMENT } from './shaders';
import { CUT, HINT } from './words';

const NAMES: Record<Valve, string> = {
  taxes: 'taxes', saving: 'saving', imports: 'imports', investment: 'investment', government: 'government spending', exports: 'exports',
};
const VALVES = Object.keys(NAMES) as Valve[];
const vec = (a: readonly number[]) => new THREE.Vector3(a[0], a[1], a[2]);
const tell = (x: number) => (x < 10 && Math.abs(x - Math.round(x)) > 0.05 ? x.toFixed(1) : Math.round(x).toString());

export function createRoom(container: HTMLElement, { calm, say }: RoomOptions): Room | null {
  const stage = createStage(container, {
    calm, bloom: { strength: 0.24, radius: 0.45, threshold: 1.1 }, sharpness: { max: 1.5, min: 0.7 }, samples: 4, glow: 0.15,
  });
  if (!stage) return null;
  const { scene, camera, renderer } = stage;
  camera.fov = 26;
  camera.near = 1;
  camera.far = 60;
  camera.layers.enableAll();

  // ---- pictures of the scene that the clear things look through, and that the wet bench shows
  const half = { type: THREE.HalfFloatType, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter };
  const solids = new THREE.WebGLRenderTarget(4, 4, { ...half });
  const streamed = new THREE.WebGLRenderTarget(4, 4, { ...half, samples: 4 });
  const mirrored = new THREE.WebGLRenderTarget(4, 4, { ...half, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter });
  const nothing = new THREE.DataTexture(new Uint8Array([3, 3, 5, 255]), 1, 1);
  nothing.needsUpdate = true;
  const past = { value: nothing as THREE.Texture };
  const mirror = new THREE.PerspectiveCamera();
  mirror.layers.enableAll();
  const shared = {
    uEye: { value: new THREE.Vector3() }, uToClip: { value: new THREE.Matrix4() }, uBack: { value: solids.texture as THREE.Texture },
    uClock: { value: 0 }, uShow: { value: 0 }, uGravity: { value: GRAVITY },
    uThrow: { value: Array.from({ length: 4 }, () => new THREE.Vector4()) }, uThrowTint: { value: Array.from({ length: 4 }, () => new THREE.Vector3()) },
  } satisfies Shared;

  // ---- light
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.autoUpdate = false;
  const studio = new THREE.Scene();
  const dome = new THREE.Mesh(new THREE.SphereGeometry(5, 64, 48), new THREE.ShaderMaterial({
    side: THREE.BackSide,
    vertexShader: 'varying vec3 vWay; void main() { vWay = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `varying vec3 vWay; ${STUDIO} void main() { gl_FragColor = vec4(studio(normalize(vWay)), 1.0); }`,
  }));
  studio.add(dome);
  const pmrem = new THREE.PMREMGenerator(renderer);
  const room = pmrem.fromScene(studio, 0.006);
  pmrem.dispose();
  dome.geometry.dispose();
  dome.material.dispose();
  scene.environment = room.texture;
  scene.environmentIntensity = 0;
  const lights: { light: THREE.Light; full: number }[] = [];
  const shine = (light: THREE.Light, x: number, y: number, z: number) => {
    light.position.set(x, y, z);
    light.layers.enableAll();
    lights.push({ light, full: light.intensity });
    scene.add(light);
  };
  const key = new THREE.SpotLight(0xffc890, 420, 0, 0.42, 0.75, 2);
  shine(key, -6.2, 8.2, 6.4);
  key.target.position.set(0.1, 2.2, 0);
  scene.add(key.target);
  key.castShadow = true;
  key.shadow.mapSize.set(2048, 2048);
  key.shadow.camera.near = 5;
  key.shadow.camera.far = 18;
  key.shadow.bias = -0.0006;
  key.shadow.normalBias = 0.012;
  key.shadow.radius = 5;
  shine(new THREE.PointLight(0xffa050, 12, 9, 2), -4.6, 4.25, -0.9);
  shine(new THREE.DirectionalLight(0x7fa8ff, 0.22), 5, 4, 5);
  // The hanging lamp, on the bench under it
  const pool = new THREE.SpotLight(0xffa85a, 95, 11, 1.05, 0.8, 2);
  shine(pool, -4.6, 4.2, -0.6);
  pool.target.position.set(-3.7, 0, 0.9);
  scene.add(pool.target);

  // ---- the lamp, the wall and the bench
  const shade = lampShade();
  const enamel = new THREE.MeshStandardMaterial({ color: 0x0b2a20, roughness: 0.25, metalness: 0.1, side: THREE.DoubleSide });
  const hood = new THREE.Mesh(shade.metal, enamel);
  hood.position.set(-4.6, 4.35, -1.0);
  scene.add(hood);
  const bulb = new THREE.Mesh(shade.bulb, new THREE.MeshBasicMaterial({ color: new THREE.Color(0, 0, 0) }));
  bulb.position.set(-4.6, 4.3, -1.0);
  scene.add(bulb);

  const uWindow = { value: new THREE.Vector2() };
  const wall = new THREE.Mesh(new THREE.PlaneGeometry(46, 26), new THREE.ShaderMaterial({ vertexShader: PLACE_VERTEX, fragmentShader: WALL_FRAGMENT, uniforms: { ...shared, uWindow } }));
  wall.position.set(0, 8, -5);
  scene.add(wall);

  const bench = new THREE.MeshStandardMaterial({ color: 0x14100e, roughness: 0.55, metalness: 0 });
  bench.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, shared, { uMirror: { value: mirrored.texture } });
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vAt;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvAt = (modelMatrix * vec4(position, 1.0)).xyz;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
      varying vec3 vAt;
      uniform sampler2D uMirror;
      uniform mat4 uToClip;
      uniform vec3 uEye;
      ${NOISE}
      ${CAUSTICS}`)
      .replace('#include <roughnessmap_fragment>', /* glsl */ `#include <roughnessmap_fragment>
        float plank = floor((vAt.z + 40.0) / 0.62), groove = abs(fract((vAt.z + 40.0) / 0.62) - 0.5);
        float grainy = noise(vec2(vAt.x * 1.4 + plank * 9.0, vAt.z * 22.0)) * 0.6 + 0.4 * noise(vec2(vAt.x * 6.0, vAt.z * 70.0));
        // Where the bench is wet it is darker and shines
        float wet = 0.25 + 0.75 * smoothstep(0.10, 0.62, 0.65 * noise(vAt.xz * 0.75 + 3.0) + 0.35 * noise(vAt.xz * 2.3));
        diffuseColor.rgb *= (0.4 + 1.3 * grainy) * 0.30 * smoothstep(0.5, 0.485, groove);
        diffuseColor.rgb *= mix(1.0, 0.35, smoothstep(3.5, 8.0, length(vAt.xz)));
        roughnessFactor = mix(0.42, 0.14, wet);`)
      .replace('#include <opaque_fragment>', /* glsl */ `
        vec4 seen = uToClip * vec4(vAt, 1.0);
        vec2 at = seen.xy / seen.w * 0.5 + 0.5;
        at.y = 1.0 - at.y;
        vec2 rough = vec2(noise(vAt.xz * 9.0), noise(vAt.xz * 9.0 + 5.0)) - 0.5;
        at += rough * mix(0.010, 0.003, wet) + (grainy - 0.5) * 0.004 * (1.0 - wet);
        float level = mix(4.2, 0.8, wet);
        vec3 image = vec3(0.0);
        for (int i = -2; i <= 2; i++) image += textureLod(uMirror, at + vec2(0.0, float(i) * mix(0.012, 0.0015, wet)), level).rgb / 5.0;
        float low = clamp(normalize(uEye - vAt).y, 0.0, 1.0);
        outgoingLight += min(image, vec3(6.0)) * mix(0.2, 0.85, wet) * (0.35 + 0.65 * pow(1.0 - low, 5.0));
        outgoingLight += thrown(vAt.xz, 1.5) * (0.5 + 0.8 * grainy);
        #include <opaque_fragment>`);
  };
  const table = new THREE.Mesh(new THREE.PlaneGeometry(46, 17).rotateX(-Math.PI / 2).translate(0, 0, 3.45), bench);
  table.receiveShadow = true;
  scene.add(table);

  // The paper and its two lines of ink
  const ink = new THREE.DataTexture(new Float32Array(2 * MARKS).fill(-9), MARKS, 1, THREE.RGFormat, THREE.FloatType);
  ink.wrapS = THREE.RepeatWrapping;
  ink.magFilter = ink.minFilter = THREE.NearestFilter;
  const lamps = Object.fromEntries((Object.keys(WATERS) as Water[]).map((w) => [w, { value: vec(WATERS[w].lamp) }])) as Record<Water, { value: THREE.Vector3 }>;
  const rays = { value: 4 };
  let layout = stage.size.w >= stage.size.h * 1.15 ? WIDE : TALL;
  const make = () => createApparatus(layout, { shared, lamps, ink, past, rays, bubbles: stage.size.w < 700 ? 70 : 110 });
  let machine = make();
  scene.add(machine.group);

  // ---- words, numbers and buttons
  const dim = document.createElement('div');
  dim.setAttribute('aria-hidden', 'true');
  dim.style.cssText = 'position:absolute;inset:0;pointer-events:none;background:radial-gradient(min(34rem,96vw) 10rem at 50% max(7.2rem,calc(7.5svh + 3rem)),rgb(4 5 12/.86),rgb(4 5 12/.78) 45%,rgb(4 5 12/.42) 72%,transparent),linear-gradient(to top,rgb(4 5 12/.5),transparent 5rem)';
  container.appendChild(dim);
  const tags = VALVES.map((valve) => {
    const tag = document.createElement('div');
    tag.setAttribute('aria-hidden', 'true');
    tag.style.cssText = `position:absolute;left:0;top:0;pointer-events:none;white-space:nowrap;text-align:center;font:italic .95rem/1.15 Georgia,serif;color:${WATERS[OWN[valve]].tag};text-shadow:0 0 3px rgb(4 5 12),0 0 10px rgb(4 5 12);opacity:0;transition:opacity .9s;font-variant-numeric:lining-nums tabular-nums`;
    container.appendChild(tag);
    return { valve, tag, text: '', w: 0, h: 0, small: null as boolean | null };
  });
  const panel = document.createElement('div');
  panel.style.cssText = 'position:absolute;left:0;right:0;bottom:4.2rem;display:grid;justify-items:center;gap:.55rem;pointer-events:none;font:italic 1rem/1.4 Georgia,serif;color:rgb(255 255 255/.84);text-shadow:0 0 3px rgb(4 5 12),0 0 12px rgb(4 5 12);transition:opacity 1.2s;opacity:0';
  const readout = document.createElement('div');
  readout.setAttribute('aria-hidden', 'true');
  readout.style.cssText = 'min-height:1.4em;padding:0 1rem;text-align:center;font-variant-numeric:lining-nums tabular-nums';
  const row = document.createElement('div');
  row.style.cssText = 'display:flex;gap:.5rem';
  const MODES = {
    steady: { name: 'No swings', about: 'Firms now invest the same whatever happens. After a change, income glides to its new level without a swing.' },
    settling: { name: 'Fading swings', about: 'Firms invest more while income is rising and less while it is falling. Income swings past its new level, and then settles.' },
    lasting: { name: 'Lasting swings', about: 'Firms follow income so closely that every rise feeds itself, and so does every fall. The swings never die out.' },
  } as const;
  type Mode = keyof typeof MODES;
  const buttons = (Object.keys(MODES) as Mode[]).map((id) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.textContent = MODES[id].name;
    b.style.cssText = 'pointer-events:auto;cursor:pointer;white-space:nowrap;border-radius:99px;padding:.4rem .9rem;background:rgb(4 5 12/.55);border:1px solid rgb(255 255 255/.16);font:inherit;font-size:.95rem;color:rgb(255 255 255/.8);transition:border-color .4s,color .4s';
    // The room itself listens for presses and keys, and these are not meant for it
    for (const type of ['pointerdown', 'pointerup', 'keydown']) b.addEventListener(type, (e) => e.stopPropagation());
    b.addEventListener('click', () => { touch(); behave(id); words(MODES[id].about); });
    row.appendChild(b);
    return { id, b };
  });
  panel.append(readout, row);
  container.appendChild(panel);

  // ---- the economy
  let aim: MachineSettings = { ...PHILLIPS_DEFAULTS, accelerator: ACCELERATORS.settling };
  let settings = aim;      // the valves take a moment to turn
  let mode: Mode = 'settling';
  let state = settled(settings);
  let years = 0;
  let written = -1;
  let clock = 0;
  let opened = calm;
  let idle = 0;
  let hint = 0;
  let cut = false;
  let theirs = false;      // the visitor has set a valve
  let next = 0;            // when firms next change their minds by themselves
  const words = (line: string) => { say(line); hint = clock + 13; };

  /** Let years go by, and move the pens */
  function pass(dt: number) {
    const ease = Math.min(1, (dt / YEAR) * 5);
    settings = { ...aim };
    for (const v of VALVES) {
      const k = SETTING[v];
      eased[k] += (aim[k] - eased[k]) * ease;
      if (Math.abs(aim[k] - eased[k]) < 1e-3 * PHILLIPS_DEFAULTS[k]) eased[k] = aim[k];
      settings[k] = eased[k];
    }
    state = machineStep(state, settings, dt / YEAR);
    years += dt / YEAR;
    const marks = ink.image.data as Float32Array;
    const now = Math.floor((years / TURN) * MARKS);
    for (; written < now; written++) {
      const i = (written + 1) % MARKS;
      marks[2 * i] = state.income;
      marks[2 * i + 1] = state.invested;
      // Fresh paper just ahead of the pens
      for (let k = 1; k < 26; k++) marks[2 * ((i + k) % MARKS)] = marks[2 * ((i + k) % MARKS) + 1] = -9;
    }
    ink.needsUpdate = true;
  }
  const eased = { ...PHILLIPS_DEFAULTS };
  const light = () => buttons.forEach(({ id, b }) => {
    b.style.borderColor = id === mode ? 'rgb(255 214 160/.75)' : 'rgb(255 255 255/.16)';
    b.style.color = id === mode ? 'rgb(255 236 208)' : 'rgb(255 255 255/.8)';
    b.setAttribute('aria-pressed', String(id === mode));
  });
  function behave(id: Mode) {
    mode = id;
    aim = { ...aim, accelerator: ACCELERATORS[id] };
    light();
    // At perfect rest nothing would start the swings that last
    if (id === 'lasting') state = { ...state, invested: state.invested * 0.7 };
    if (calm) settle();
  }
  /** With nothing moving by itself, a change shows its outcome and leaves its path on the paper */
  function settle() { for (let i = 0; i < 520; i++) pass((YEAR * 15.6) / 520); }

  /** With investment shut off there is nothing to keep a swing going */
  const swinging = () => mode === 'lasting' && aim.investment > 0;

  function turnTo(valve: Valve, to: number, speak: boolean) {
    const before = aim;
    theirs = true;
    aim = turned(aim, valve, to);
    const [from, end] = [steadyIncome(before), steadyIncome(aim)];
    if (speak) {
      const short = Math.abs(opening(aim, valve) - to) > 0.02;
      const Name = NAMES[valve][0].toUpperCase() + NAMES[valve].slice(1);
      const plural = valve === 'taxes' || valve === 'imports' || valve === 'exports';
      const is = plural ? 'are' : 'is';
      const shut = opening(aim, valve) < 0.01;
      const where = Math.abs(end - from) < 0.5 ? `Income stays near ${tell(end)}.`
        : swinging() ? `Income will now swing around ${tell(end)}, where it was ${tell(from)} before.`
          : `Income will ${end > from ? 'rise' : 'fall'} from ${tell(from)} to ${tell(end)}`;
      const put = SETTING[valve];
      if (valve === 'investment' || valve === 'government' || valve === 'exports') {
        const by = Math.abs(aim[put] - before[put]);
        const what = shut ? `${Name} ${is} shut off, which takes out ${tell(by)} a year.` : `${Name} ${is} back on, which adds ${tell(by)} a year.`;
        words(`${what} ${where}${where.endsWith('.') ? '' : `, ${multiplier(aim).toFixed(1).replace('.0', '')} times as much.`}`);
      } else {
        const what = shut ? `${Name} ${is} shut off, so more money comes round again.` : short ? `${Name} can only be shut part of the way, since enough has to drain away.` : `${Name} ${is} back on, so less money comes round again.`;
        words(`${what} ${where}${where.endsWith('.') ? '' : '.'}`);
      }
    }
    if (calm && speak) settle();
  }
  const LENDS = 'The three lower tanks lend to each other through the brass pipe in front.';
  const ABOUT: Record<'income' | 'bank' | 'treasury' | 'foreign' | 'drum' | 'sheet', () => string> = {
    income: () => `Income is ${tell(state.income)} a year. That much water leaves this tank in a year, and as much has to pour in to keep it level.`,
    bank: () => `This is the bank. ${tell(machineFlows(state, settings).saving)} a year of saving falls in, and ${tell(state.invested)} is pumped out as investment. ${LENDS}`,
    treasury: () => `This is the treasury. ${tell(machineFlows(state, settings).taxes)} a year falls in as tax, and ${tell(settings.government)} is pumped out as government spending. ${LENDS}`,
    foreign: () => `This is the rest of the world. ${tell(machineFlows(state, settings).imports)} a year falls in for imports, and ${tell(settings.exports)} comes back for exports. ${LENDS}`,
    drum: () => 'The pens stand as high as the water. Blue is income and green is investment, and one turn of the paper takes 18 years.',
    sheet: () => `This sheet of water is what people spend at home: ${tell(machineFlows(state, settings).consumption)} a year. All of it is somebody’s income again.`,
  };

  // ---- looking
  const home = () => layout.shots[layout.shots.length - 1];
  const view = { yaw: 0, pitch: 0, spin: 0, back: 0 };
  const shot = [...home()];
  const frame = { away: 1, lift: 0 };
  function touch() {
    idle = 0;
    if (opened) return;
    opened = true;
    cut = true;
    next = clock + 60;
    say(HINT);
  }
  const place = (cam: THREE.PerspectiveCamera, flip: number) => {
    const [, x, y, z, yaw, pitch, away] = shot;
    const [a, b, r] = [yaw + view.yaw, Math.max(-0.24, pitch + view.pitch), away];
    const at = new THREE.Vector3(x, y, z);
    cam.position.set(x + r * Math.sin(a) * Math.cos(b), y + r * Math.sin(b), z + r * Math.cos(a) * Math.cos(b));
    cam.position.y *= flip;
    at.y *= flip;
    cam.lookAt(at);
    cam.updateMatrixWorld();
  };
  const onScreen = (p: THREE.Vector3) => {
    const q = p.clone().project(camera);
    return { x: (0.5 + 0.5 * q.x) * stage.size.w, y: (0.5 - 0.5 * q.y) * stage.size.h };
  };
  /** The lamps in the water come on first, and then the lamps in the room */
  const lit = (a: number, below: number) => {
    for (const w of Object.keys(lamps) as Water[]) lamps[w].value.fromArray(WATERS[w].lamp).multiplyScalar(below);
    shared.uShow.value = a;
    scene.environmentIntensity = 0.85 * a;
    lights.forEach(({ light: l, full }) => { l.intensity = full * a; });
    machine.inside.forEach((l) => { l.intensity = 1.5 * below; });
    (bulb.material as THREE.MeshBasicMaterial).color.setRGB(9 * a, 5.2 * a, 2.2 * a);
  };

  /** On a wide screen the numbers and buttons share the bottom line, clear of the machine */
  const arrangePanel = () => {
    const line = stage.size.w >= 1100;
    Object.assign(panel.style, line ? { display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '0 4rem', bottom: '1.5rem' }
      : { display: 'grid', justifyContent: 'center', alignItems: 'normal', padding: '0', bottom: '4.2rem' });
    buttons.forEach(({ b }) => { b.style.fontSize = stage.size.w < 480 ? '.84rem' : '.95rem'; });
  };
  const caption = () => {
    const f = machineFlows(state, settings);
    const show = opened || clock > home()[0] + 0.5;
    const small = stage.size.w < 700;
    // The more it matters, the earlier it gets its place. One with no room left stays away.
    const taken = VALVES.map((v) => {
      const at = layout.wheels[v];
      const p = onScreen(vec(at));
      return { x: p.x, y: p.y, w: 0, h: 0, r: Math.abs(onScreen(new THREE.Vector3(at[0], at[1] + WHEEL + 0.07, at[2])).y - p.y) };
    });
    for (const t of tags) {
      const text = `${t.valve}<br><span style="color:rgb(255 255 255/.86)">${tell(f[t.valve])}</span>`;
      if (t.small !== small) {
        t.small = small;
        t.tag.style.fontSize = small ? '.66rem' : '.92rem';
        t.tag.innerHTML = t.text = text;
        [t.w, t.h] = [t.tag.offsetWidth, t.tag.offsetHeight];
      } else if (t.text !== text) t.tag.innerHTML = t.text = text;
      const { at, ax, ay } = layout.labels[t.valve];
      const p = onScreen(vec(at));
      let [x, y] = [p.x - t.w * ax, p.y - t.h * ay];
      // Turning the machine brings a label nearer its wheel, so hold it off
      const own = taken[VALVES.indexOf(t.valve)];
      if (ax === 0.5) y = ay ? Math.min(y, own.y - own.r - t.h) : Math.max(y, own.y + own.r);
      else if (ay === 0.5) x = ax ? Math.min(x, own.x - own.r - t.w - 2) : Math.max(x, own.x + own.r + 2);
      t.tag.style.width = `${t.w}px`;
      t.tag.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px)`;
      const box = { x: x + t.w / 2, y: y + t.h / 2, w: t.w / 2, h: t.h / 2, r: 0 };
      const free = x > 2 && x + t.w < stage.size.w - 2 && taken.every((o) => Math.abs(o.x - box.x) > o.w + o.r + box.w || Math.abs(o.y - box.y) > o.h + o.r + box.h - 2);
      if (free) taken.push(box);
      t.tag.style.opacity = show && free ? '1' : '0';
    }
    const goal = steadyIncome(aim);
    const text = `Income ${tell(state.income)} a year. ${Math.abs(goal - state.income) < 0.6 && Math.abs(state.invested - aim.investment) < 0.4 ? 'In balance.' : `It balances at ${tell(goal)}.`}`;
    if (readout.textContent !== text) readout.textContent = text;
    panel.style.opacity = opened ? '1' : '0';
  };

  light();
  // The paper already carries the quiet years before you came
  if (calm) {
    pass(YEAR * 6);
    for (let i = 0; i < 200; i++) pass((YEAR * 6) / 200);
    aim = turned(aim, 'investment', 0.5);
    for (let i = 0; i < 400; i++) pass((YEAR * 5.2) / 400);
  } else for (let i = 0; i < 200; i++) pass((YEAR * 8) / 200);
  stage.run((dt, now) => {
    clock = now;
    idle += dt;
    shared.uClock.value = calm ? 31.7 : now;
    if (!calm) {
      if (!cut && now > CUT) { cut = true; aim = turned(aim, 'investment', 0.5); }
      if (!opened && now > 40) { opened = true; next = now + 45; }
      if (opened && now > next && idle > 30) {
        // Left alone, firms change their minds now and then
        next = now + 48;
        if (mode !== 'lasting' && !theirs) {
          const up = opening(aim, 'investment') < 0.8;
          aim = turned(aim, 'investment', up ? 1 : 0.5);
          words(up ? `Firms are investing again. Income will climb past ${tell(steadyIncome(aim))} before it settles there.` : `Firms halve their investment again. Income will settle at ${tell(steadyIncome(aim))}, after a few swings.`);
        }
      }
      pass(dt);
    }
    if (hint && now > hint) { hint = 0; say(HINT); }

    // The camera follows its shots, then waits for you
    if (!opened || now < 24) {
      let i = 0;
      while (i < layout.shots.length - 2 && now > layout.shots[i + 1][0]) i++;
      const s = calm ? 1 : smooth((now - layout.shots[i][0]) / (layout.shots[i + 1][0] - layout.shots[i][0]));
      const goal = layout.shots[i].map((a, k) => a + (layout.shots[i + 1][k] - a) * s);
      if (opened) goal.splice(0, 7, ...home());
      const pull = opened ? Math.min(1, dt * 2.2) : 1;
      for (let k = 1; k < 7; k++) shot[k] = shot[k] + ((k === 6 ? goal[k] * frame.away : k === 2 ? goal[k] + frame.lift * smooth((goal[6] - 8) / 8) : goal[k]) - shot[k]) * pull;
    } else {
      const pull = Math.min(1, dt * 2.2);
      for (let k = 1; k < 7; k++) shot[k] += ((k === 6 ? home()[k] * frame.away : k === 2 ? home()[k] + frame.lift : home()[k]) - shot[k]) * pull;
    }
    view.yaw += view.spin * dt;
    view.spin *= Math.exp(-dt * 3);
    if (idle > 9 && !calm) { view.yaw += ((opened ? 0.10 * Math.sin(now * 0.12) : 0) - view.yaw) * dt * 0.25; view.pitch += -view.pitch * dt * 0.3; }
    view.yaw = Math.max(-0.62, Math.min(0.62, view.yaw));

    lit(calm ? 1 : smooth((now - 0.5) / 2.4), calm ? 1 : smooth(now / 1.8));
    machine.arrange(state, settings, years, calm ? 0 : dt);
    place(camera, 1);
    mirror.projectionMatrix.copy(camera.projectionMatrix);
    mirror.projectionMatrixInverse.copy(camera.projectionMatrixInverse);
    place(mirror, -1);

    const draw = (to: THREE.WebGLRenderTarget, cam: THREE.PerspectiveCamera, back: THREE.Texture, layers: number[]) => {
      shared.uEye.value.copy(cam.position);
      shared.uToClip.value.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse);
      shared.uBack.value = back;
      past.value = back;
      cam.layers.set(LAYER.solid);
      layers.forEach((l) => cam.layers.enable(l));
      renderer.setRenderTarget(to);
      renderer.render(scene, cam);
    };
    machine.landing.uTall.value = camera.projectionMatrix.elements[5] * mirrored.height;
    renderer.shadowMap.needsUpdate = true; // once for all the pictures below
    table.visible = false;
    draw(mirrored, mirror, nothing, [LAYER.streams, LAYER.tanks]);
    table.visible = true;
    draw(solids, camera, nothing, []);
    draw(streamed, camera, solids.texture, [LAYER.streams]);
    renderer.setRenderTarget(null);
    // What is left is drawn by the stage, looking through what was drawn here
    past.value = streamed.texture;
    machine.landing.uTall.value = camera.projectionMatrix.elements[5] * stage.rows;
    camera.layers.enableAll();
    caption();
  }, () => {
    const aspect = stage.size.w / stage.size.h;
    const fits = aspect >= 1.15 ? WIDE : TALL;
    if (fits !== layout) {
      layout = fits;
      machine.dispose();
      machine = make();
      scene.add(machine.group);
      for (let k = 1; k < 7; k++) shot[k] = home()[k];
    }
    if (layout === WIDE) uWindow.value.set(6.3, 4.9); else uWindow.value.set(5, 5.6);
    // Stand farther back when the machine would not fit across the screen, or between the words and the buttons
    frame.away = layout === WIDE ? Math.max(1, 1.15 / aspect) : Math.max(1.42, 0.79 / Math.max(aspect, 0.3));
    frame.lift = aspect < 1 ? 0.35 : 0;
    arrangePanel();
    const scale = stage.rows / stage.size.h;
    const [w, h] = [Math.round(stage.size.w * scale), Math.round(stage.size.h * scale)];
    rays.value = scale > 1.2 ? 2 : 4;
    solids.setSize(w, h);
    streamed.setSize(w, h);
    mirrored.setSize(Math.round(w / 2), Math.round(h / 2));
    if (calm) for (let k = 1; k < 7; k++) shot[k] = k === 6 ? home()[k] * frame.away : k === 2 ? home()[k] + frame.lift : home()[k];
  });

  // ---- touching
  const valveAt = (x: number, y: number): Valve | null => {
    let [best, found] = [Infinity, null as Valve | null];
    for (const v of VALVES) {
      const [a, b, c] = layout.wheels[v];
      const p = onScreen(new THREE.Vector3(a, b, c));
      const r = Math.hypot(p.x - x, p.y - y) - Math.abs(onScreen(new THREE.Vector3(a, b + WHEEL, c)).y - p.y);
      if (r < 16 && r < best) [best, found] = [r, v];
    }
    return found;
  };
  let holding: Valve | null = null;
  let lastDrag = -9;
  return {
    drag(dx, dy, at) {
      touch();
      const t = performance.now() / 1000;
      if (t - lastDrag > 0.5) holding = at ? valveAt(at.x - dx, at.y - dy) : null;
      lastDrag = t;
      if (holding) {
        turnTo(holding, opening(aim, holding) + dx / 90, false);
        const [from, now] = [steadyIncome(aim), aim[SETTING[holding]]];
        const amount = now < 1 && ['taxes', 'saving', 'imports'].includes(holding) ? `${Math.round(100 * now)}%` : `${tell(now)} a year`;
        const what = holding === 'taxes' ? `Taxes take ${amount} of income.` : holding === 'saving' ? `People save ${amount} of what is left after tax.`
          : holding === 'imports' ? `People spend ${amount} of what is left after tax on imports.` : `${NAMES[holding][0].toUpperCase()}${NAMES[holding].slice(1)} ${holding === 'exports' ? 'are' : 'is'} set to ${amount}.`;
        words(`${what} Income will ${swinging() ? 'swing around' : 'settle at'} ${tell(from)}.${from > HIGHEST_INCOME - 0.5 ? ' Any more, and the tank would overflow.' : ''}`);
        if (calm) settle();
        return;
      }
      view.yaw -= dx * 0.0042;
      view.pitch = Math.max(-0.05, Math.min(0.42, view.pitch + dy * 0.003));
      if (!calm) view.spin = -dx * 0.02;
    },
    tap(x, y) {
      touch();
      const key_ = Math.abs(x - stage.size.w * 0.62) < 0.01 && Math.abs(y - stage.size.h * 0.6) < 0.01;
      const valve = key_ ? 'government' : valveAt(x, y);
      if (valve) { turnTo(valve, opening(aim, valve) > 0.05 ? 0 : 1, true); return; }
      const inBox = (a: THREE.Vector3, b: THREE.Vector3) => {
        const [p, q] = [onScreen(a), onScreen(b)];
        return x > Math.min(p.x, q.x) && x < Math.max(p.x, q.x) && y > Math.min(p.y, q.y) && y < Math.max(p.y, q.y);
      };
      const tankBox = (id: TankId) => { const { at, outer, height } = layout.tanks[id]; return inBox(new THREE.Vector3(at[0] - outer, at[1], 0), new THREE.Vector3(at[0] + outer, at[1] + height, 0)); };
      for (const id of ['income', 'bank', 'treasury', 'foreign'] as const) if (tankBox(id)) { words(ABOUT[id]()); return; }
      if (inBox(new THREE.Vector3(layout.drum.x - layout.drum.radius, layout.zero, 0), new THREE.Vector3(layout.rail[0], layout.zero + layout.drum.height, 0))) { words(ABOUT.drum()); return; }
      if (inBox(new THREE.Vector3(-0.5, 0.4, 0), new THREE.Vector3(0.5, layout.tanks.bowl.at[1] + 0.3, 0))) words(ABOUT.sheet());
    },
    dispose() {
      dim.remove();
      panel.remove();
      tags.forEach(({ tag }) => tag.remove());
      [solids, streamed, mirrored, room].forEach((t) => t.dispose());
      nothing.dispose();
      ink.dispose();
      stage.dispose();
    },
  };
}
