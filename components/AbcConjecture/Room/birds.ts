import * as THREE from 'three';

/** A cormorant on a rock, seen from the side and against the light */
function perched(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 1024;
  const g = canvas.getContext('2d')!;
  g.scale(4, 4);
  const body = new Path2D('M150 34 C160 26 174 28 180 37 L207 44 L181 48 C176 58 168 62 164 74 C160 90 170 100 172 122 C175 152 158 184 134 198 L116 206 L74 244 L62 238 L88 196 C84 168 96 132 120 112 C138 98 142 82 142 64 C142 50 143 40 150 34 Z');
  const legs = new Path2D('M126 196 L128 246 L146 250 L112 250 L120 246 L116 200 Z M142 188 L146 244 L162 250 L134 250 L139 244 L134 192 Z');
  g.fillStyle = '#0a0b0f';
  g.fill(legs);
  g.fill(body);
  g.save();
  g.clip(body);
  // Morning on its breast and on the edge of the folded wing
  const light = g.createLinearGradient(90, 0, 185, 0);
  light.addColorStop(0.72, 'rgba(255,170,100,0)');
  light.addColorStop(1, 'rgba(255,180,110,.5)');
  g.fillStyle = light;
  g.fillRect(0, 0, 256, 256);
  g.strokeStyle = 'rgba(120,135,165,.28)';
  g.lineWidth = 2.5;
  for (const [a, b] of [[0, 0], [9, 8], [18, 17]]) g.stroke(new Path2D(`M${146 - a} ${112 + b} C${128 - a} ${134 + b} ${112 - a} ${168 + b} ${92 - a / 2} ${206 + b / 2}`));
  g.restore();
  g.fillStyle = '#e8c08a';
  g.fill(new Path2D('M182 39 L208 44 L183 46 Z'));
  const t = new THREE.CanvasTexture(canvas);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

const GULL_VERTEX = /* glsl */ `
  attribute vec4 aWay;   // radius, height, phase, speed
  uniform float uTime;
  uniform vec3 uCentre;
  varying float vLit;
  void main() {
    float a = aWay.z + uTime * aWay.w, flap = 0.5 + 0.5 * sin(uTime * 7.0 + aWay.z * 20.0), glide = smoothstep(-0.2, 0.5, sin(uTime * 0.6 + aWay.z * 9.0));
    vec3 at = uCentre + vec3(cos(a) * aWay.x, aWay.y + 0.12 * sin(a * 2.0 + aWay.z), sin(a) * aWay.x * 0.8);
    vec2 on = normalize(vec2(-sin(a), cos(a) * 0.8)) * sign(aWay.w);
    float span = abs(position.x), lift = span * mix(mix(-0.35, 0.75, flap), 0.22, glide) - span * span * 0.25;
    vec3 p = vec3(on.x * position.z - on.y * position.x, lift, on.y * position.z + on.x * position.x) * 0.085;
    vLit = 0.35 + 0.65 * span;
    gl_Position = projectionMatrix * viewMatrix * vec4(at + p, 1.0);
  }
`;
const GULL_FRAGMENT = /* glsl */ `
  uniform float uDay;
  varying float vLit;
  void main() { gl_FragColor = vec4(mix(vec3(0.03, 0.04, 0.07), vec3(0.50, 0.38, 0.33), uDay) * vLit, 1.0); }
`;

/** One bird on the tallest rock, and a few gulls in the air round it */
export function createBirds(scene: THREE.Scene, shared: Record<string, THREE.IUniform>, at: THREE.Vector3) {
  const map = perched();
  const sitter = new THREE.Mesh(new THREE.PlaneGeometry(0.085, 0.085).translate(0, 0.0405, 0), new THREE.MeshBasicMaterial({ map, transparent: true, side: THREE.DoubleSide }));
  sitter.position.copy(at);
  sitter.renderOrder = 4;
  const g = new THREE.InstancedBufferGeometry();
  // A body and two wings, each in two parts
  const flat = [0, 0, 0.42, 0, 0, -0.36, 0.5, 0, 0.16, 0.5, 0, 0.16, 0, 0, -0.36, 0.5, 0, -0.10, 0.5, 0, 0.16, 0.5, 0, -0.10, 1, 0, -0.22];
  g.setAttribute('position', new THREE.Float32BufferAttribute([...flat, ...flat.map((v, i) => (i % 3 ? v : -v))], 3));
  const many = 13;
  g.setAttribute('aWay', new THREE.InstancedBufferAttribute(new Float32Array(Array.from({ length: many }, (_, i) => [
    0.9 + 2.6 * ((i * 0.618) % 1), -1.2 + 1.7 * ((i * 0.755) % 1), i * 2.4, (0.10 + 0.10 * ((i * 0.57) % 1)) * (i % 3 ? 1 : -1),
  ]).flat()), 4));
  g.instanceCount = many;
  const gulls = new THREE.Mesh(g, new THREE.ShaderMaterial({ vertexShader: GULL_VERTEX, fragmentShader: GULL_FRAGMENT, uniforms: { ...shared, uCentre: { value: at.clone() } }, side: THREE.DoubleSide }));
  gulls.frustumCulled = false;
  scene.add(sitter, gulls);
  return {
    step(eye: THREE.Vector3, sea: number, under: boolean) {
      sitter.visible = !under && sea < at.y;
      gulls.visible = !under && sea < at.y - 0.8;
      sitter.rotation.y = Math.atan2(eye.x - at.x, eye.z - at.z);
    },
    dispose() { map.dispose(); },
  };
}
