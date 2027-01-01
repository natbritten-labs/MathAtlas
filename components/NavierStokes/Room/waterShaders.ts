/**
 * The water: the Navier–Stokes equations on a box of cells, worked out on the graphics card. The box is
 * kept in a flat picture, one tile for each slice across x. Each step carries the velocity along with itself
 * (MacCormack), having let friction spread it, and takes away whatever would squeeze the water (multigrid).
 */
export const FLAT_VERTEX = /* glsl */ `
  void main() { gl_Position = vec4(position.xy, 0.0, 1.0); }
`;

export const BOX = /* glsl */ `
  precision highp float;
  precision highp int;
  precision highp sampler2D;
  uniform ivec3 uCells;
  uniform int uColumns;
  uniform float uCell; // the width of a cell
  uniform bool uMirror; // only one side is worked out, and the other is its reflection in the plane x = 0
  ivec2 put(ivec3 c) { return ivec2((c.x % uColumns) * uCells.z + c.z, (c.x / uColumns) * uCells.y + c.y); }
  ivec3 cellHere() {
    ivec2 p = ivec2(gl_FragCoord.xy);
    ivec2 tile = p / uCells.zy;
    return ivec3(tile.y * uColumns + tile.x, p.y - tile.y * uCells.y, p.x - tile.x * uCells.z);
  }
  vec3 middle() { return vec3(uMirror ? 0.0 : 0.5 * float(uCells.x), 0.5 * vec2(uCells.yz)); }
  vec3 toWorld(vec3 cell) { return (cell + 0.5 - middle()) * uCell; }
  vec3 toCell(vec3 p) { return p / uCell + middle() - 0.5; }
  vec4 near(sampler2D box, ivec3 c) { return texelFetch(box, put(clamp(c, ivec3(0), uCells - 1)), 0); }
  // A velocity, which the mirror turns round
  vec3 speed(sampler2D box, ivec3 c) { return near(box, c).xyz * vec3(uMirror && c.x < 0 ? -1.0 : 1.0, 1.0, 1.0); }
  // Between the cells. The picture blends along y and z, and two looks are blended along x.
  vec3 between(sampler2D box, vec3 at) {
    float turn = 1.0;
    if (uMirror) {
      float q = at.x + 0.5;
      turn = sign(q) * min(1.0, 2.0 * abs(q));
      at.x = abs(q) - 0.5;
    }
    at = clamp(at, vec3(0.0), vec3(uCells) - 1.0);
    float x = floor(min(at.x, float(uCells.x) - 1.001));
    int i = int(x);
    vec2 size = vec2(textureSize(box, 0));
    vec2 inTile = at.zy + 0.5;
    vec2 a = vec2(float(i % uColumns) * float(uCells.z), float(i / uColumns) * float(uCells.y)) + inTile;
    int j = min(i + 1, uCells.x - 1);
    vec2 b = vec2(float(j % uColumns) * float(uCells.z), float(j / uColumns) * float(uCells.y)) + inTile;
    return mix(textureLod(box, a / size, 0.0), textureLod(box, b / size, 0.0), at.x - x).xyz * vec3(turn, 1.0, 1.0);
  }
`;

const HEAD = /* glsl */ `${BOX}
  out vec4 outColor;
`;

/**
 * Half of the pressure's push belongs before the water is carried, and half after it. The half after was last
 * taken off `uPushed`, so taking it off once more gives the half before. Without this a whirl loses its speed.
 * Friction comes here too, before the carrying. Added afterwards, it would belong to another place, and in
 * thick water the two together would make the smallest motions grow.
 */
export const AGAIN_FRAGMENT = /* glsl */ `${HEAD}
  uniform sampler2D uFlow;
  uniform sampler2D uPushed;
  uniform float uDt;
  uniform float uViscosity;
  vec3 again(ivec3 c) { return 2.0 * speed(uFlow, c) - speed(uPushed, c); }
  void main() {
    ivec3 c = cellHere();
    vec3 own = again(c);
    vec3 around = again(c + ivec3(1, 0, 0)) + again(c - ivec3(1, 0, 0)) + again(c + ivec3(0, 1, 0)) + again(c - ivec3(0, 1, 0))
      + again(c + ivec3(0, 0, 1)) + again(c - ivec3(0, 0, 1));
    outColor = vec4(own + uViscosity * uDt / (uCell * uCell) * (around - 6.0 * own), 0.0);
  }
`;

/** Where the water here was one step ago, and what it carried */
export const CARRY_FRAGMENT = /* glsl */ `${HEAD}
  uniform sampler2D uFlow;
  uniform sampler2D uThing;
  uniform float uDt;
  void main() {
    ivec3 c = cellHere();
    vec3 at = vec3(c);
    float k = uDt / uCell;
    vec3 half_ = at - 0.5 * k * near(uFlow, c).xyz;
    outColor = vec4(between(uThing, at - k * between(uFlow, half_)), 0.0);
  }
`;

/** Carry it back again: the difference shows the error, half of which is put right. */
export const MEND_FRAGMENT = /* glsl */ `${HEAD}
  uniform sampler2D uFlow;
  uniform sampler2D uThing;
  uniform sampler2D uCarried;
  uniform float uDt;
  void main() {
    ivec3 c = cellHere();
    vec3 at = vec3(c);
    float k = uDt / uCell;
    vec3 u = near(uFlow, c).xyz;
    vec3 mid = between(uFlow, at - 0.5 * k * u);
    vec3 from = clamp(at - k * mid, vec3(uMirror ? -float(uCells.x) : 0.0, 0.0, 0.0), vec3(uCells) - 1.0);
    vec3 carried = near(uCarried, c).xyz;
    vec3 ahead = between(uFlow, at + 0.5 * k * u);
    vec3 back = between(uCarried, at + k * ahead);
    vec3 own = near(uThing, c).xyz;
    vec3 v = carried + 0.5 * (own - back);
    // Never beyond the values it came from
    ivec3 o = ivec3(floor(from));
    vec3 low = vec3(1e9), high = vec3(-1e9);
    for (int i = 0; i < 8; i++) {
      vec3 s = speed(uThing, o + ivec3(i & 1, (i >> 1) & 1, i >> 2));
      low = min(low, s);
      high = max(high, s);
    }
    v = clamp(v, low, high);
    // The walls are padded, so that nothing comes back from them
    vec3 wall = min(at, vec3(uCells) - 1.0 - at);
    if (uMirror) wall.x = float(uCells.x) - 1.0 - at.x;
    float pad = smoothstep(6.0, 0.0, min(wall.x, min(wall.y, wall.z)));
    outColor = vec4(v * (1.0 - 0.25 * pad), 0.0);
  }
`;

/** The swirl round a closed curve, by the law of Biot and Savart, added to the water */
export const LAUNCH_FRAGMENT = /* glsl */ `${HEAD}
  uniform sampler2D uFlow;
  uniform sampler2D uCurve; // the middle of each short piece, and how wide the core is
  uniform sampler2D uPiece; // its length and direction, times the circulation over 4 pi
  uniform int uPieces;
  void main() {
    ivec3 c = cellHere();
    vec3 p = toWorld(vec3(c));
    vec3 v = vec3(0.0);
    for (int i = 0; i < uPieces; i++) {
      vec4 m = texelFetch(uCurve, ivec2(i, 0), 0);
      vec3 r = p - m.xyz;
      float d = dot(r, r) + m.w * m.w;
      v += cross(texelFetch(uPiece, ivec2(i, 0), 0).xyz, r) / (d * sqrt(d));
    }
    outColor = near(uFlow, c) + vec4(v, 0.0);
  }
`;

/** Take over the flow from another box, whose cells lie elsewhere */
export const POUR_FRAGMENT = /* glsl */ `${HEAD}
  uniform sampler2D uFlow; // of the other box, a half with its reflection
  uniform ivec3 uFromCells;
  uniform int uFromColumns;
  uniform float uFromCell;
  vec3 from(ivec3 c) {
    vec3 turn = vec3(c.x < 0 ? -1.0 : 1.0, 1.0, 1.0);
    if (c.x < 0) c.x = -1 - c.x;
    if (any(lessThan(c, ivec3(0))) || any(greaterThanEqual(c, uFromCells))) return vec3(0.0);
    return turn * texelFetch(uFlow, ivec2((c.x % uFromColumns) * uFromCells.z + c.z, (c.x / uFromColumns) * uFromCells.y + c.y), 0).xyz;
  }
  void main() {
    vec3 at = toWorld(vec3(cellHere())) / uFromCell + vec3(0.0, 0.5 * vec2(uFromCells.yz)) - 0.5;
    ivec3 o = ivec3(floor(at));
    vec3 f = at - vec3(o);
    vec3 sum = vec3(0.0);
    for (int i = 0; i < 8; i++) {
      ivec3 s = ivec3(i & 1, (i >> 1) & 1, i >> 2);
      vec3 w = mix(1.0 - f, f, vec3(s));
      sum += w.x * w.y * w.z * from(o + s);
    }
    outColor = vec4(sum, 0.0);
  }
`;

/** How much more water leaves each cell than comes in. The pressure of the last step is the first guess. */
export const SQUEEZE_FRAGMENT = /* glsl */ `${HEAD}
  uniform sampler2D uFlow;
  uniform sampler2D uPressure;
  void main() {
    ivec3 c = cellHere();
    vec3 more = vec3(near(uFlow, c + ivec3(1, 0, 0)).x, near(uFlow, c + ivec3(0, 1, 0)).y, near(uFlow, c + ivec3(0, 0, 1)).z);
    vec3 less = vec3(near(uFlow, c - ivec3(1, 0, 0)).x, near(uFlow, c - ivec3(0, 1, 0)).y, near(uFlow, c - ivec3(0, 0, 1)).z);
    // Nothing goes through the walls
    vec3 here = near(uFlow, c).xyz;
    more = mix(more, -here, equal(c, uCells - 1));
    less = mix(less, -here, equal(c, ivec3(0)));
    outColor = vec4(near(uPressure, c).x, 0.5 * uCell * dot(more - less, vec3(1.0)), 0.0, 0.0);
  }
`;

/** One sweep towards the pressure that stops the squeezing */
export const RELAX_FRAGMENT = /* glsl */ `${HEAD}
  uniform sampler2D uPressure;
  void main() {
    ivec3 c = cellHere();
    vec2 here = near(uPressure, c).xy;
    float around = near(uPressure, c + ivec3(1, 0, 0)).x + near(uPressure, c - ivec3(1, 0, 0)).x
      + near(uPressure, c + ivec3(0, 1, 0)).x + near(uPressure, c - ivec3(0, 1, 0)).x
      + near(uPressure, c + ivec3(0, 0, 1)).x + near(uPressure, c - ivec3(0, 0, 1)).x;
    outColor = vec4(mix(here.x, (around - here.y) / 6.0, 0.86), here.y, 0.0, 0.0);
  }
`;

/** What the sweeps have left over, on a box with cells twice as wide */
export const COARSEN_FRAGMENT = /* glsl */ `${HEAD}
  uniform sampler2D uPressure; // of the finer box
  uniform ivec3 uFineCells;
  uniform int uFineColumns;
  vec2 fine(ivec3 c) {
    c = clamp(c, ivec3(0), uFineCells - 1);
    return texelFetch(uPressure, ivec2((c.x % uFineColumns) * uFineCells.z + c.z, (c.x / uFineColumns) * uFineCells.y + c.y), 0).xy;
  }
  void main() {
    ivec3 o = cellHere() * 2;
    float left = 0.0;
    for (int i = 0; i < 8; i++) {
      ivec3 c = o + ivec3(i & 1, (i >> 1) & 1, i >> 2);
      vec2 here = fine(c);
      left += here.y + 6.0 * here.x - fine(c + ivec3(1, 0, 0)).x - fine(c - ivec3(1, 0, 0)).x
        - fine(c + ivec3(0, 1, 0)).x - fine(c - ivec3(0, 1, 0)).x - fine(c + ivec3(0, 0, 1)).x - fine(c - ivec3(0, 0, 1)).x;
    }
    // The mean of eight, times four for cells twice as wide
    outColor = vec4(0.0, 0.5 * left, 0.0, 0.0);
  }
`;

/** Put the wide box's answer back into the finer one */
export const REFINE_FRAGMENT = /* glsl */ `${HEAD}
  uniform sampler2D uPressure;
  uniform sampler2D uWide; // the box with wider cells
  uniform ivec3 uWideCells;
  uniform int uWideColumns;
  float wide(ivec3 c) {
    c = clamp(c, ivec3(0), uWideCells - 1);
    return texelFetch(uWide, ivec2((c.x % uWideColumns) * uWideCells.z + c.z, (c.x / uWideColumns) * uWideCells.y + c.y), 0).x;
  }
  void main() {
    ivec3 c = cellHere();
    ivec3 o = c / 2;
    ivec3 s = (c & 1) * 2 - 1;
    float add = 27.0 * wide(o) + 9.0 * (wide(o + ivec3(s.x, 0, 0)) + wide(o + ivec3(0, s.y, 0)) + wide(o + ivec3(0, 0, s.z)))
      + 3.0 * (wide(o + ivec3(s.xy, 0)) + wide(o + ivec3(s.x, 0, s.z)) + wide(o + ivec3(0, s.yz))) + wide(o + s);
    vec2 here = near(uPressure, c).xy;
    outColor = vec4(here.x + add / 64.0, here.y, 0.0, 0.0);
  }
`;

/** Let the pressure push */
export const PUSH_FRAGMENT = /* glsl */ `${HEAD}
  uniform sampler2D uFlow;
  uniform sampler2D uPressure;
  void main() {
    ivec3 c = cellHere();
    vec3 more = vec3(near(uPressure, c + ivec3(1, 0, 0)).x, near(uPressure, c + ivec3(0, 1, 0)).x, near(uPressure, c + ivec3(0, 0, 1)).x);
    vec3 less = vec3(near(uPressure, c - ivec3(1, 0, 0)).x, near(uPressure, c - ivec3(0, 1, 0)).x, near(uPressure, c - ivec3(0, 0, 1)).x);
    outColor = vec4(near(uFlow, c).xyz - 0.5 * (more - less) / uCell, 0.0);
  }
`;

/** Energy, spin squared and the fastest spin, added up over blocks of the picture, again and again until one is left */
export const BLOCK = 16;
export const MEASURE_FRAGMENT = /* glsl */ `${HEAD}
  uniform sampler2D uFlow;
  uniform bool uFirst;
  void main() {
    ivec2 size = textureSize(uFlow, 0);
    ivec2 o = ivec2(gl_FragCoord.xy) * ${BLOCK};
    vec3 sum = vec3(0.0);
    for (int j = 0; j < ${BLOCK}; j++) for (int i = 0; i < ${BLOCK}; i++) {
      ivec2 p = o + ivec2(i, j);
      if (p.x >= size.x || p.y >= size.y) continue;
      vec3 v = texelFetch(uFlow, p, 0).xyz;
      if (uFirst) {
        ivec2 tile = p / uCells.zy;
        ivec3 c = ivec3(tile.y * uColumns + tile.x, p.y - tile.y * uCells.y, p.x - tile.x * uCells.z);
        vec3 x = speed(uFlow, c + ivec3(1, 0, 0)) - speed(uFlow, c - ivec3(1, 0, 0));
        vec3 y = speed(uFlow, c + ivec3(0, 1, 0)) - speed(uFlow, c - ivec3(0, 1, 0));
        vec3 z = speed(uFlow, c + ivec3(0, 0, 1)) - speed(uFlow, c - ivec3(0, 0, 1));
        vec3 spin = vec3(y.z - z.y, z.x - x.z, x.y - y.x) / (2.0 * uCell);
        float s2 = dot(spin, spin);
        v = vec3(0.5 * dot(v, v), s2, sqrt(s2));
      }
      sum = vec3(sum.xy + v.xy, max(sum.z, v.z));
    }
    outColor = vec4(sum, 1.0);
  }
`;
