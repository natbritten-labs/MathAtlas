import * as THREE from 'three';
import { screenFiller, SCREEN_VERTEX } from '@/components/shared/room/stage';
import { BLUR_FRAGMENT, TINT_SOLID } from './shaders';

const SUN = new THREE.Vector3(-0.72, 0.42, 0.56).normalize();
/** Half the width and height of what the sun sees */
const WIDE = 3.3, HIGH = 2.05;

/** The two pictures from the sun: how far its light gets, and what colour is left of it */
export function createSun(renderer: THREE.WebGLRenderer, small: boolean) {
  const [w, h] = small ? [2048, 1280] : [3328, 2068];
  const camera = new THREE.OrthographicCamera(-WIDE, WIDE, HIGH, -HIGH, 1, 18);
  const centre = new THREE.Vector3(0.05, -0.1, -0.35);
  camera.position.copy(centre).addScaledVector(SUN, 9);
  camera.lookAt(centre);
  camera.updateMatrixWorld();

  const depth = new THREE.DepthTexture(w, h, THREE.UnsignedIntType);
  depth.compareFunction = THREE.LessEqualCompare;
  depth.minFilter = depth.magFilter = THREE.LinearFilter;
  const far = new THREE.WebGLRenderTarget(w, h, { depthTexture: depth });
  const tints = [0, 1].map(() => new THREE.WebGLRenderTarget(w / 2, h / 2, { depthBuffer: false }));
  const shared = {
    uSun: { value: SUN },
    uSunView: { value: new THREE.Matrix4().multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse) },
    uDepth: { value: depth },
    uTint: { value: tints[0].texture },
    uTime: { value: 0 },
  };

  // The same shapes again, in plainer paint
  const solids = new THREE.Scene(), glass = new THREE.Scene();
  const plain = new THREE.MeshBasicMaterial({ colorWrite: false, side: THREE.DoubleSide });
  const multiply = { depthTest: false, depthWrite: false, side: THREE.DoubleSide, transparent: true, blending: THREE.CustomBlending, blendSrc: THREE.ZeroFactor, blendDst: THREE.SrcColorFactor } as const;
  const materials: THREE.Material[] = [plain];
  const pairs: [THREE.Object3D, THREE.Object3D[]][] = [];
  const copy = (mesh: THREE.Mesh, material: THREE.Material) => {
    const twin = mesh instanceof THREE.InstancedMesh ? new THREE.InstancedMesh(mesh.geometry, material, mesh.count) : new THREE.Mesh(mesh.geometry, material);
    if (twin instanceof THREE.InstancedMesh) twin.instanceMatrix = (mesh as THREE.InstancedMesh).instanceMatrix;
    twin.matrixAutoUpdate = false;
    twin.frustumCulled = false;
    return twin;
  };

  const blur = new THREE.ShaderMaterial({
    vertexShader: SCREEN_VERTEX, fragmentShader: BLUR_FRAGMENT, depthTest: false, depthWrite: false,
    uniforms: { uFrom: { value: null }, uStep: { value: new THREE.Vector2() }, uAspect: { value: 1 } },
  });
  const page = new THREE.Scene();
  page.add(screenFiller(blur));
  const flat = new THREE.Camera();
  const was = new THREE.Color();

  return {
    shared,
    /** Let this mesh stop the sun. `left` is the light it lets through; `paint` replaces the plain copy where the shape is worked out on the card. */
    stop(mesh: THREE.Mesh, left: THREE.Color, paint?: { vertexShader: string; fragmentShader: string; uniforms: Record<string, THREE.IUniform> }) {
      const tint = new THREE.ShaderMaterial(paint
        ? { ...paint, ...multiply }
        : { ...TINT_SOLID, ...multiply, uniforms: { uLeft: { value: left } } });
      const shadow = paint ? new THREE.ShaderMaterial({ ...paint, colorWrite: false, side: THREE.DoubleSide }) : plain;
      materials.push(tint);
      if (paint) materials.push(shadow);
      const twins = [copy(mesh, shadow), copy(mesh, tint)];
      solids.add(twins[0]);
      glass.add(twins[1]);
      pairs.push([mesh, twins]);
      return twins as THREE.Mesh[];
    },
    draw() {
      for (const [mesh, twins] of pairs) for (const twin of twins) {
        twin.visible = mesh.visible;
        twin.matrix.copy(mesh.matrixWorld);
        twin.matrixWorldNeedsUpdate = true;
      }
      const target = renderer.getRenderTarget(), alpha = renderer.getClearAlpha();
      renderer.getClearColor(was);
      renderer.setClearColor(0xffffff, 1);
      renderer.setRenderTarget(far);
      renderer.clear();
      renderer.render(solids, camera);
      renderer.setRenderTarget(tints[0]);
      renderer.clear();
      renderer.render(glass, camera);
      // Soft edges, as the sun is not a point
      for (const [from, to, x, y] of [[0, 1, 1.5 / (w / 2), 0], [1, 0, 0, 1.5 / (h / 2)]] as const) {
        const k = small ? 0.62 : 1;
        blur.uniforms.uFrom.value = tints[from].texture;
        blur.uniforms.uStep.value.set(x * k, y * k);
        renderer.setRenderTarget(tints[to]);
        renderer.render(page, flat);
      }
      renderer.setRenderTarget(target);
      renderer.setClearColor(was, alpha);
    },
    dispose() {
      for (const m of materials) m.dispose();
      blur.dispose();
      depth.dispose();
      far.dispose();
      for (const t of tints) t.dispose();
    },
  };
}
export type Sun = ReturnType<typeof createSun>;
