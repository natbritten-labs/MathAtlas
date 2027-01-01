/** Half the width and height of what a lamp’s picture of the shadow covers, in the same units as the drawings */
const CAST = 1.62;

/**
 * The hall, as seen from anywhere: two plaster walls that meet in an upright edge at x = 0, z = 0, a dark polished
 * floor at y = 0, and darkness with a few lamps behind the visitor.
 */
const HALL = /* glsl */ `
  uniform sampler2D uCastA, uCastB; // the shadow of the metal on the left and on the right wall, and the pencilled drawing
  uniform vec3 uCentre;             // the middle of the metal
  uniform vec2 uLamps, uWarmth;     // how bright each lamp is, and the lamps left over for the room
  uniform vec4 uPens;               // along the left wall, along the right wall, height, brightness
  uniform vec3 uWire;               // the same for the wire it hangs by, and where the wire begins
  uniform float uPencil, uRadius, uTime;
  const vec3 WARM = vec3(1.0, 0.70, 0.42), COOL = vec3(0.56, 0.75, 1.0);
  float hash(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
  float noise(vec2 p) { vec2 i = floor(p), f = fract(p); f *= f * (3.0 - 2.0 * f); return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + 1.0), f.x), f.y); }
  /** How bright the round pool of a lamp is, at q from its middle */
  float pool(vec2 q) { float r = length(q); return (1.0 - smoothstep(uRadius * 0.90, uRadius * 1.07, r)) * (1.0 - 0.34 * r * r / (uRadius * uRadius)); }
  /** Shadow and pencil at a place on a wall: q.x is along the drawing, q.y its height */
  vec2 shade(sampler2D map, vec2 q, float soft, vec2 turn) {
    vec2 uv = q / (2.0 * ${CAST.toFixed(2)}) + 0.5;
    if (uv.x < 0.0 || uv.x > 1.0 || uv.y < 0.0 || uv.y > 1.0) return vec2(0.0);
    float r = soft / (2.0 * ${CAST.toFixed(2)}), lod = max(0.0, log2(r * 1536.0) - 0.7);
    vec2 a = turn * r, b = vec2(-turn.y, turn.x) * r, sum = vec2(0.0);
    sum += textureLod(map, uv, lod).rg;
    sum += textureLod(map, uv + a, lod).rg + textureLod(map, uv - a, lod).rg + textureLod(map, uv + b, lod).rg + textureLod(map, uv - b, lod).rg;
    vec2 c = (a + b) * 0.36, d = (a - b) * 0.36;
    sum += textureLod(map, uv + c, lod).rg + textureLod(map, uv - c, lod).rg + textureLod(map, uv + d, lod).rg + textureLod(map, uv - d, lod).rg;
    return sum / 9.0;
  }
  /** Light that leaves the wall at p towards the eye. The left wall is the plane x = 0. */
  vec3 wall(vec3 p, bool left, float soft, float stain, vec2 turn) {
    vec2 q = left ? vec2(uCentre.z - p.z, p.y - uCentre.y) : vec2(p.x - uCentre.x, p.y - uCentre.y);
    float far = left ? p.z : p.x; // from the corner
    vec2 mark = left ? shade(uCastA, q, soft, turn) : shade(uCastB, q, soft, turn);
    float wire = abs(q.x - (left ? uWire.x : uWire.y));
    mark.x = max(mark.x, 0.42 * (1.0 - smoothstep(0.002, 0.008 + soft * 0.3, wire)) * step(uWire.z, q.y));
    vec3 lamp = left ? WARM * uLamps.x : COOL * uLamps.y, other = left ? COOL * uLamps.y : WARM * uLamps.x;
    // The lamp, and the light the other wall sends back
    vec3 d = vec3(uCentre.x, uCentre.y - p.y, -far);
    float dd = dot(d, d);
    vec3 light = lamp * pool(q) * (1.0 - 0.988 * mark.x);
    light += other * 0.85 * uRadius * uRadius * uCentre.x * far / (dd * dd + 0.5);
    light += lamp * 0.022 * exp(-dot(q, q) * 0.05) + vec3(0.0125, 0.0135, 0.019) * uWarmth.x * (0.35 + 0.65 * exp(-0.10 * far));
    light *= 1.0 - 0.45 * mark.x * min(1.0, 1.3 * (left ? uLamps.x : uLamps.y));
    light *= 0.55 + 0.45 * smoothstep(0.0, 1.1, far) * smoothstep(-0.1, 1.0, p.y);
    vec3 plaster = vec3(0.80, 0.765, 0.72) * stain;
    plaster *= 1.0 - 0.34 * uPencil * mark.y * (1.0 - mark.x);
    vec3 colour = light * plaster;
    // A point of light where the pen is, and a faint level mark at its height
    float pen = length(q - vec2(left ? uPens.x : uPens.y, uPens.z));
    vec3 ray = left ? vec3(1.0, 0.72, 0.42) : vec3(0.62, 0.80, 1.0);
    colour += uPens.w * ray * (5.0 * exp(-pen * pen / 0.0011) + 0.34 * exp(-pen / 0.13));
    colour += uPens.w * vec3(0.9, 0.9, 1.0) * 0.045 * exp(-pow((q.y - uPens.z) / 0.011, 2.0)) * exp(-far * 0.1);
    return colour;
  }
  /** What a polished thing at p sees in the direction d */
  vec3 hall(vec3 p, vec3 d, float blur) {
    float dim = 1.0;
    float toFloor = d.y < 0.0 ? -p.y / d.y : 1e3, toA = d.x < 0.0 ? -p.x / d.x : 1e3, toB = d.z < 0.0 ? -p.z / d.z : 1e3;
    if (toFloor < min(toA, toB)) { p += d * toFloor; d.y = -d.y; dim = 0.05 + 0.5 * pow(1.0 - d.y, 4.0); toA = d.x < 0.0 ? -p.x / d.x : 1e3; toB = d.z < 0.0 ? -p.z / d.z : 1e3; }
    vec3 seen;
    float t = min(toA, toB);
    if (t < 60.0) {
      vec3 q = p + d * t;
      seen = q.y > 12.0 ? vec3(0.0) : wall(q, toA < toB, 0.03 + blur * t, 1.0, vec2(0.7, 0.7)) * smoothstep(12.0, 5.0, q.y);
    } else seen = vec3(0.0);
    // The lamps themselves, with their glow, far off
    float disc = 24.0 / (1.0 + blur * 40.0);
    seen += WARM * uLamps.x * (disc * smoothstep(0.9930 - blur, 0.9975, d.x) + 0.60 * pow(max(0.0, d.x), 26.0));
    seen += COOL * uLamps.y * (disc * smoothstep(0.9930 - blur, 0.9975, d.z) + 0.60 * pow(max(0.0, d.z), 26.0));
    // Two tall windows with glazing bars and a little night in them, and a soft light high above
    vec2 w = normalize(d.xz + 1e-5);
    float soft = 0.012 + blur * 0.6, high = smoothstep(0.02 - soft, 0.02 + soft, d.y) * (1.0 - smoothstep(0.66 - soft, 0.66 + soft, d.y));
    high *= mix(0.25, 1.0, smoothstep(0.006, 0.010 + soft, abs(fract(d.y * 4.4 - 0.1) - 0.5) / 4.4));
    for (int i = 0; i < 2; i++) {
      vec2 middle = i == 0 ? vec2(0.45, 0.893) : vec2(0.893, 0.45);
      float across = abs(w.x * middle.y - w.y * middle.x);
      seen += uWarmth.y * (i == 0 ? 1.25 : 1.0) * vec3(0.84, 0.92, 1.10) * high * step(0.0, dot(w, middle)) * (1.0 - smoothstep(0.17 - soft, 0.17 + soft, across)) * mix(0.25, 1.0, smoothstep(0.005, 0.010 + soft, across));
    }
    seen += uWarmth.y * vec3(1.15, 1.0, 0.85) * 0.9 * smoothstep(0.80, 0.97, d.y);
    return seen * dim;
  }
`;

const PLACE = /* glsl */ `
  varying vec3 vWorld;
  void main() { vWorld = (modelMatrix * vec4(position, 1.0)).xyz; gl_Position = projectionMatrix * viewMatrix * vec4(vWorld, 1.0); }
`;

export const WALL = {
  vertexShader: PLACE,
  fragmentShader: /* glsl */ `
    precision highp float;
    varying vec3 vWorld;
    uniform float uSide;
    ${HALL}
    void main() {
      vec2 q = vec2(uSide > 0.5 ? vWorld.z : -vWorld.x - 7.3, vWorld.y);
      // Lime plaster: clouds, the strokes of the float, and grain
      float cloud = noise(q * 0.9) * 0.5 + noise(q * 2.3 + 7.0) * 0.3 + noise(q * 5.1) * 0.2;
      vec2 bend = q + 0.35 * vec2(noise(q * 1.3), noise(q * 1.3 + 9.0));
      float strokes = noise(bend * vec2(3.0, 17.0)) * noise(bend * 1.7 + 3.0) + noise(vec2(bend.x * 15.0 + bend.y * 6.0, bend.y * 2.6)) * noise(bend * 1.9 + 11.0);
      float near = 1.0 - smoothstep(0.004, 0.022, fwidth(q.y));
      float stain = 0.88 + 0.20 * (cloud - 0.5) + 0.10 * (strokes - 0.5) + near * 0.05 * (noise(q * 90.0) - 0.5);
      float turn = hash(gl_FragCoord.xy) * 6.2832;
      vec3 colour = wall(vWorld, uSide > 0.5, 0.008 + 0.9 * length(fwidth(vWorld)), stain, vec2(cos(turn), sin(turn)));
      gl_FragColor = vec4(colour * smoothstep(11.0, 4.5, vWorld.y), 1.0);
    }
  `,
};

/** Dark polished stone. It shows the walls upside down, and the metal from a second picture taken from below the floor. */
export const FLOOR = {
  vertexShader: PLACE,
  fragmentShader: /* glsl */ `
    precision highp float;
    varying vec3 vWorld;
    uniform sampler2D uBelow;
    uniform vec2 uView;
    uniform vec3 uEye;
    ${HALL}
    void main() {
      vec3 v = normalize(vWorld - uEye), d = vec3(v.x, -v.y, v.z);
      float fresnel = 0.045 + 0.955 * pow(1.0 - d.y, 5.0), turn = hash(gl_FragCoord.xy) * 6.2832;
      float vein = noise(vWorld.xz * 1.1) * 0.6 + noise(vWorld.xz * 2.9) * 0.3 + noise(vWorld.xz * 8.0) * 0.1;
      vec2 slope = 0.012 * (vec2(noise(vWorld.xz * 2.1), noise(vWorld.xz * 2.1 + 5.0)) - 0.5);
      d = normalize(d + vec3(slope.x, 0.0, slope.y));
      float toA = d.x < 0.0 ? -vWorld.x / d.x : 1e3, toB = d.z < 0.0 ? -vWorld.z / d.z : 1e3, t = min(toA, toB);
      vec3 q = vWorld + d * t, seen = vec3(0.0), metal = vec3(0.0);
      if (t < 60.0) seen = wall(q, toA < toB, 0.02 + 0.035 * q.y, 0.9, vec2(cos(turn), sin(turn))) * smoothstep(11.0, 4.5, q.y);
      float cover = 0.0;
      for (int i = 0; i < 8; i++) {
        float r = sqrt((float(i) + 0.5) / 8.0), a = turn + float(i) * 2.39996;
        vec4 s = textureLod(uBelow, gl_FragCoord.xy / uView + vec2(cos(a), 1.6 * sin(a)) * r * 0.006, 1.0);
        metal += min(s.rgb, 2.0) / 8.0;
        cover += s.a / 8.0;
      }
      seen = seen * (1.0 - cover) + metal;
      // Light from both pools falls on the stone as well
      vec3 a = vec3(0.0, uCentre.y, uCentre.z) - vWorld, b = vec3(uCentre.x, uCentre.y, 0.0) - vWorld;
      vec3 stray = WARM * uLamps.x * vWorld.x / pow(dot(a, a) + 0.3, 1.5) + COOL * uLamps.y * vWorld.z / pow(dot(b, b) + 0.3, 1.5);
      gl_FragColor = vec4(vec3(0.026, 0.023, 0.022) * (0.5 + vein) * (stray * 1.3 + 0.03) + seen * (fresnel * 1.35 + 0.10), 1.0);
    }
  `,
};

/**
 * How far inside the metal that is shown a place on the ribbon is, below 0 where there is none. uGrown cuts it along its
 * tracing. uShow cuts both sides at once, by how far down from the top they are: from uShow.x to uShow.y.
 */
const CUT = /* glsl */ `
  uniform float uGrown;
  uniform vec2 uShow;
  float inside(float along) {
    float down = 1.0 - abs(2.0 * along - 1.0);
    return min(uGrown - along, 0.5 * min(down - uShow.x, uShow.y - down));
  }
`;

/** The metal. uMirror draws it upside down below the floor, for the floor to show. */
export const METAL = {
  vertexShader: /* glsl */ `
    attribute float aAlong;
    uniform float uMirror;
    varying vec3 vWorld, vOut;
    varying float vAlong;
    void main() {
      vec4 p = modelMatrix * vec4(position, 1.0);
      vWorld = p.xyz;
      vOut = normal;
      vAlong = aAlong;
      if (uMirror > 0.5) p.y = -p.y;
      gl_Position = projectionMatrix * viewMatrix * p;
    }
  `,
  fragmentShader: /* glsl */ `
    precision highp float;
    varying vec3 vWorld, vOut;
    varying float vAlong;
    uniform float uMirror, uSeen;
    ${CUT}
    uniform vec3 uEye, uBead, uTint;
    ${HALL}
    void main() {
      float left = inside(vAlong);
      if (left < 0.0) discard;
      // While it pours, the end is hot. The inside of the tube shows only there.
      float hot = uSeen * exp(-left * 190.0);
      bool back = uMirror < 0.5 && !gl_FrontFacing;
      if (back && left > 0.02) discard;
      vec3 n = normalize(vOut), v = normalize((uMirror > 0.5 ? vec3(uEye.x, -uEye.y, uEye.z) : uEye) - vWorld);
      float facing = max(0.0, dot(n, v));
      vec3 d = reflect(-v, n);
      // Where the metal curves within a pixel, its mirror image is blurred, so that thin edges do not sparkle
      float curved = min(0.45, 0.8 * length(fwidth(vOut)));
      vec3 light = hall(vWorld, d, 0.02 + curved);
      // Under the clear coat the metal is a little rougher
      vec3 soft = (hall(vWorld, normalize(d + 0.10 * vec3(0.5, 0.8, -0.3)), 0.12) + hall(vWorld, normalize(d - 0.10 * vec3(0.5, 0.8, -0.3)), 0.12)) * 0.5;
      float edge = 0.6 * pow(1.0 - max(facing, 0.12), 5.0);
      vec3 colour = mix(soft, light, 0.6) * mix(uTint, vec3(1.0), edge) + light * (0.05 + 0.5 * edge) * 0.6;
      vec3 b = uBead - vWorld;
      colour += uPens.w * vec3(1.0, 0.92, 0.80) * (uTint + 0.1) * 0.05 * max(0.0, 0.4 + 0.6 * dot(n, normalize(b))) / (dot(b, b) + 0.012);
      float peak = max(colour.r, max(colour.g, colour.b));
      colour *= min(1.0, 2.6 / max(peak, 1e-3));
      colour = mix(colour, vec3(peak), 0.55 * smoothstep(1.2, 3.2, peak));
      colour = mix(back ? vec3(0.02, 0.002, 0.002) : colour, vec3(1.5, 0.24, 0.03) + vec3(1.3, 0.75, 0.22) * hot * hot * hot, hot);
      gl_FragColor = vec4(colour, 1.0);
    }
  `,
};

/** What the lamps see: red where metal stops their light, green for the whole drawing */
export const SHADE = {
  vertexShader: /* glsl */ `
    attribute float aAlong;
    uniform float uSide;
    varying float vAlong;
    void main() {
      vAlong = aAlong;
      vec2 q = uSide > 0.5 ? vec2(-position.z, position.y) : position.xy;
      gl_Position = vec4(q / ${CAST.toFixed(2)}, 0.0, 1.0);
    }
  `,
  fragmentShader: /* glsl */ `
    varying float vAlong;
    uniform float uSketch;
    ${CUT}
    void main() { gl_FragColor = vec4(step(0.0, inside(vAlong)), uSketch, 0.0, 1.0); }
  `,
};

/** A beam from a pen straight out into the room, seen in the dust */
export const BEAM = {
  vertexShader: /* glsl */ `
    uniform vec3 uFrom, uTo, uEye;
    varying vec2 vUv;
    varying vec3 vWorld;
    void main() {
      vec3 way = uTo - uFrom, p = uFrom + way * uv.y, side = normalize(cross(way, uEye - p));
      vUv = vec2(position.x * 2.0, uv.y);
      vWorld = p;
      gl_Position = projectionMatrix * viewMatrix * vec4(p + side * position.x * 0.085, 1.0);
    }
  `,
  fragmentShader: /* glsl */ `
    varying vec2 vUv;
    varying vec3 vWorld;
    uniform vec3 uColour;
    uniform float uBright, uTime;
    float hash(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
    float noise(vec2 p) { vec2 i = floor(p), f = fract(p); f *= f * (3.0 - 2.0 * f); return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + 1.0), f.x), f.y); }
    void main() {
      float x = vUv.x, core = exp(-x * x * 26.0) + 0.22 * exp(-x * x * 5.0);
      float dust = 0.62 + 0.55 * noise(vec2((vWorld.x + vWorld.z) * 5.0 - uTime * 0.25, vWorld.y * 9.0 + uTime * 0.1));
      gl_FragColor = vec4(uColour * core * dust * uBright * (1.0 - x * x), 1.0);
    }
  `,
};

export const BEAD = {
  vertexShader: /* glsl */ `
    varying vec3 vOut;
    void main() { vOut = normalMatrix * normal; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }
  `,
  fragmentShader: /* glsl */ `
    varying vec3 vOut;
    uniform float uBright;
    void main() { float f = max(0.0, normalize(vOut).z); gl_FragColor = vec4(vec3(1.0, 0.93, 0.82) * (0.9 + 2.0 * f) , uBright); }
  `,
};
/** The one thin steel wire it hangs by */
export const WIRE = {
  vertexShader: PLACE,
  fragmentShader: /* glsl */ `
    varying vec3 vWorld;
    uniform float uBright;
    void main() { gl_FragColor = vec4(vec3(0.16, 0.17, 0.20) * uBright, 1.0); }
  `,
};
