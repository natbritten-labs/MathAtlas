import * as THREE from 'three';
import { screenFiller } from '@/components/shared/room/stage';
import {
  AGAIN_FRAGMENT, BLOCK, CARRY_FRAGMENT, COARSEN_FRAGMENT, FLAT_VERTEX, LAUNCH_FRAGMENT, MEASURE_FRAGMENT, MEND_FRAGMENT, POUR_FRAGMENT, PUSH_FRAGMENT, REFINE_FRAGMENT, RELAX_FRAGMENT, SQUEEZE_FRAGMENT,
} from './waterShaders';

interface Level { cells: THREE.Vector3; columns: number; a: THREE.WebGLRenderTarget; b: THREE.WebGLRenderTarget }

/** How the slices are laid out: as near to square as the number of slices allows */
function layout(cells: THREE.Vector3): number {
  let best = cells.x;
  for (let c = 1; c <= cells.x; c++) {
    if (cells.x % c) continue;
    const longest = (n: number) => Math.max(n * cells.z, (cells.x / n) * cells.y);
    if (longest(c) < longest(best)) best = c;
  }
  return best;
}

export type Water = ReturnType<typeof createWater>;

/**
 * A box of water which moves by the Navier–Stokes equations. With `mirror`, two equal rings meet in the plane
 * x = 0, so that one side is enough and its cells can be half as wide.
 */
export function createWater(renderer: THREE.WebGLRenderer, size: readonly [number, number, number], cell: number, mirror: boolean) {
  // Full precision needs blending between cells, which a few phones cannot do
  const type = renderer.getContext().getExtension('OES_texture_float_linear') ? THREE.FloatType : THREE.HalfFloatType;
  const target = (cells: THREE.Vector3, columns: number, format: THREE.PixelFormat, kind: THREE.TextureDataType, filter: THREE.MagnificationTextureFilter) =>
    new THREE.WebGLRenderTarget(columns * cells.z, (cells.x / columns) * cells.y, {
      format, type: kind, depthBuffer: false, minFilter: filter, magFilter: filter,
    });
  const levels: Level[] = [];
  for (let cells = new THREE.Vector3(...size); cells.x >= 2 && cells.toArray().every(Number.isInteger); cells = cells.clone().multiplyScalar(0.5)) {
    const columns = layout(cells);
    const make = () => target(cells, columns, THREE.RGFormat, THREE.FloatType, THREE.NearestFilter);
    levels.push({ cells, columns, a: make(), b: make() });
  }
  const { cells, columns } = levels[0];
  const pool = () => target(cells, columns, THREE.RGBAFormat, type, THREE.LinearFilter);
  const flow = pool();
  const rough = pool(); // the same before the pressure has pushed
  const thing = pool();
  const carried = pool();
  let fresh = true; // nothing has pushed yet

  const where = { uCells: { value: cells }, uColumns: { value: columns }, uCell: { value: cell }, uMirror: { value: mirror } };
  const tex = () => ({ value: null as THREE.Texture | null });
  const shared = { uDt: { value: 0 }, uViscosity: { value: 0 } };
  const brush = (fragmentShader: string, uniforms: Record<string, { value: unknown }>, place: Record<string, { value: unknown }> = where) => new THREE.ShaderMaterial({
    glslVersion: THREE.GLSL3, vertexShader: FLAT_VERTEX, fragmentShader, depthTest: false, depthWrite: false, uniforms: { ...place, ...uniforms },
  });
  const here = () => ({ uCells: { value: cells }, uColumns: { value: columns }, uCell: { value: 1 }, uMirror: { value: mirror } });
  const again = brush(AGAIN_FRAGMENT, { uFlow: tex(), uPushed: tex(), ...shared });
  const carry = brush(CARRY_FRAGMENT, { uFlow: tex(), uThing: tex(), uDt: shared.uDt });
  const mend = brush(MEND_FRAGMENT, { uFlow: tex(), uThing: tex(), uCarried: tex(), uDt: shared.uDt });
  const launch = brush(LAUNCH_FRAGMENT, { uFlow: tex(), uCurve: tex(), uPiece: tex(), uPieces: { value: 0 } });
  const pour = brush(POUR_FRAGMENT, { uFlow: tex(), uFromCells: { value: cells }, uFromColumns: { value: 1 }, uFromCell: { value: 1 } });
  const squeeze = brush(SQUEEZE_FRAGMENT, { uFlow: tex(), uPressure: tex() });
  const push = brush(PUSH_FRAGMENT, { uFlow: tex(), uPressure: tex() });
  const relax = brush(RELAX_FRAGMENT, { uPressure: tex() }, here());
  const coarsen = brush(COARSEN_FRAGMENT, { uPressure: tex(), uFineCells: { value: cells }, uFineColumns: { value: 1 } }, here());
  const refine = brush(REFINE_FRAGMENT, { uPressure: tex(), uWide: tex(), uWideCells: { value: cells }, uWideColumns: { value: 1 } }, here());
  const measure = brush(MEASURE_FRAGMENT, { uFlow: tex(), uFirst: { value: true } });
  const sums: THREE.WebGLRenderTarget[] = [];
  for (let [w, h] = [flow.width, flow.height]; w > 1 || h > 1;) {
    [w, h] = [Math.ceil(w / BLOCK), Math.ceil(h / BLOCK)];
    sums.push(new THREE.WebGLRenderTarget(w, h, { type: THREE.FloatType, depthBuffer: false, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter }));
  }
  const brushes = [again, carry, mend, measure, launch, pour, squeeze, push, relax, coarsen, refine];

  const sheet = new THREE.Scene();
  const page = screenFiller(carry);
  sheet.add(page);
  const eye = new THREE.Camera();
  const paint = (material: THREE.ShaderMaterial, onto: THREE.WebGLRenderTarget | null) => {
    page.material = material;
    renderer.setRenderTarget(onto);
    renderer.render(sheet, eye);
  };
  const at = (material: THREE.ShaderMaterial, level: Level) => {
    material.uniforms.uCells.value = level.cells;
    material.uniforms.uColumns.value = level.columns;
  };
  const sweep = (level: Level, times: number) => {
    at(relax, level);
    for (let i = 0; i < times; i++) {
      relax.uniforms.uPressure.value = level.a.texture;
      paint(relax, level.b);
      [level.a, level.b] = [level.b, level.a];
    }
  };
  /** Find the pressure that keeps water from being squeezed, and let it push */
  const settle = (rounds: number) => {
    squeeze.uniforms.uFlow.value = rough.texture;
    squeeze.uniforms.uPressure.value = levels[0].a.texture;
    paint(squeeze, levels[0].b);
    [levels[0].a, levels[0].b] = [levels[0].b, levels[0].a];
    for (let round = 0; round < rounds; round++) {
      const last = levels.length - 1;
      for (let l = 0; l < last; l++) {
        sweep(levels[l], 2);
        at(coarsen, levels[l + 1]);
        coarsen.uniforms.uPressure.value = levels[l].a.texture;
        coarsen.uniforms.uFineCells.value = levels[l].cells;
        coarsen.uniforms.uFineColumns.value = levels[l].columns;
        paint(coarsen, levels[l + 1].a);
      }
      sweep(levels[last], 16);
      for (let l = last - 1; l >= 0; l--) {
        at(refine, levels[l]);
        refine.uniforms.uPressure.value = levels[l].a.texture;
        refine.uniforms.uWide.value = levels[l + 1].a.texture;
        refine.uniforms.uWideCells.value = levels[l + 1].cells;
        refine.uniforms.uWideColumns.value = levels[l + 1].columns;
        paint(refine, levels[l].b);
        [levels[l].a, levels[l].b] = [levels[l].b, levels[l].a];
        sweep(levels[l], 2);
      }
    }
    push.uniforms.uFlow.value = rough.texture;
    push.uniforms.uPressure.value = levels[0].a.texture;
    paint(push, flow);
  };

  return {
    where,
    get flow() { return flow.texture; },
    /** Carry the water along for a time `dt`. It only moves on when `settle` has followed. */
    carry(dt: number, viscosity: number) {
      shared.uDt.value = dt;
      shared.uViscosity.value = viscosity;
      again.uniforms.uFlow.value = flow.texture;
      again.uniforms.uPushed.value = fresh ? flow.texture : rough.texture;
      paint(again, thing);
      for (const b of [carry, mend]) { b.uniforms.uFlow.value = flow.texture; b.uniforms.uThing.value = thing.texture; }
      paint(carry, carried);
      mend.uniforms.uCarried.value = carried.texture;
      paint(mend, rough);
      fresh = false;
      renderer.setRenderTarget(null);
    },
    settle() {
      settle(1);
      renderer.setRenderTarget(null);
    },
    /** Go on from where the other box is */
    takeOver(other: { flow: THREE.Texture; where: { uCells: { value: THREE.Vector3 }; uColumns: { value: number }; uCell: { value: number } } }) {
      pour.uniforms.uFlow.value = other.flow;
      pour.uniforms.uFromCells.value = other.where.uCells.value;
      pour.uniforms.uFromColumns.value = other.where.uColumns.value;
      pour.uniforms.uFromCell.value = other.where.uCell.value;
      paint(pour, rough);
      settle(2);
      fresh = true;
      renderer.setRenderTarget(null);
    },
    /** Add the swirl round the curves made of these pieces */
    launch(curve: THREE.DataTexture, piece: THREE.DataTexture, pieces: number) {
      launch.uniforms.uFlow.value = flow.texture;
      launch.uniforms.uCurve.value = curve;
      launch.uniforms.uPiece.value = piece;
      launch.uniforms.uPieces.value = pieces;
      paint(launch, rough);
      settle(2);
      fresh = true;
      renderer.setRenderTarget(null);
    },
    /** The energy of the water and its fastest spin. The answer comes a few pictures later, so that nothing waits. */
    async measure(): Promise<{ energy: number; spin: number }> {
      sums.forEach((sum, i) => {
        measure.uniforms.uFlow.value = i ? sums[i - 1].texture : flow.texture;
        measure.uniforms.uFirst.value = i === 0;
        paint(measure, sum);
      });
      renderer.setRenderTarget(null);
      const found = new Float32Array(4);
      await renderer.readRenderTargetPixelsAsync(sums[sums.length - 1], 0, 0, 1, 1, found);
      return { energy: found[0] * cell ** 3 * (mirror ? 2 : 1), spin: found[2] };
    },
    /** Everything at rest */
    still() {
      renderer.setRenderTarget(flow);
      renderer.clear();
      fresh = true;
      for (const t of levels) { renderer.setRenderTarget(t.a); renderer.clear(); }
      renderer.setRenderTarget(null);
    },
    dispose() {
      [flow, rough, thing, carried, ...sums, ...levels.flatMap((l) => [l.a, l.b])].forEach((t) => t.dispose());
      brushes.forEach((b) => b.dispose());
      page.geometry.dispose();
    },
  };
}
