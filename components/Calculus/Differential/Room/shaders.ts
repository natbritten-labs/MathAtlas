/**
 * Colours are linear light. One unit is a metre, the wet sand and the sea are
 * the plane y = 0, and the graph lies in the plane z = 0. The same scene is
 * drawn twice, the second time upside down (uFlip = −1), for the reflection.
 */

/** Readings of the curve across the track: height, slope, bend */
export const READINGS = 1024;

const CURVE = /* glsl */ `
  uniform sampler2D uCurve;
  uniform float uLong;         // the track runs from x = 0 to here
  vec3 curve(float x) {
    float s = clamp(x / uLong, 0.0, 1.0) * ${(READINGS - 1).toFixed(1)};
    int i = int(min(s, ${(READINGS - 2).toFixed(1)}));
    return mix(texelFetch(uCurve, ivec2(i, 0), 0).xyz, texelFetch(uCurve, ivec2(i + 1, 0), 0).xyz, s - float(i));
  }
  // Heights at which the lamps for slope and bend hang: the level wire, and metres for one unit
  uniform vec3 uHang;
  float slopeY(vec3 c) { return uHang.x + uHang.y * c.y; }
  float bendY(vec3 c) { return uHang.x + uHang.z * c.z; }
`;

const COLOURS = /* glsl */ `
  const vec3 BLUE = vec3(0.030, 0.400, 0.940);
  const vec3 PINK = vec3(0.930, 0.120, 0.420);
  const vec3 AMBER = vec3(0.980, 0.460, 0.020);
  const vec3 WARM = vec3(1.000, 0.560, 0.240);
  const vec3 HEAD = vec3(1.000, 0.930, 0.780);
  float hash(vec2 p) { vec3 q = fract(vec3(p.xyx) * 0.1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
  float noise(vec2 p) {
    vec2 i = floor(p), f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y);
  }
`;

/** The sky after sunset, looking away from where the sun went: the earth’s own shadow low down, a rose band over it, violet above */
const SKY = /* glsl */ `
  uniform float uRide;         // 1 when the eye rides with the car. The rose band then lies nearer the horizon.
  vec3 skyAt(vec3 d, bool clouds) {
    float e = max(d.y, 0.0) * (1.0 + 0.9 * uRide);
    vec3 c = mix(vec3(0.030, 0.118, 0.132), vec3(0.105, 0.165, 0.185), smoothstep(0.0, 0.055, e));
    c = mix(c, vec3(0.440, 0.142, 0.190), smoothstep(0.030, 0.150, e));
    c = mix(c, vec3(0.150, 0.078, 0.195), smoothstep(0.125, 0.260, e));
    c = mix(c, vec3(0.040, 0.046, 0.108), smoothstep(0.230, 0.430, e));
    c = mix(c, vec3(0.008, 0.012, 0.036), smoothstep(0.400, 0.900, e));
    // The other side of the sky still holds the last of the light
    float west = smoothstep(-0.35, 0.95, d.z / max(length(d.xz), 1e-3));
    c += west * (vec3(0.80, 0.22, 0.10) * exp(-e * 9.0) + vec3(0.20, 0.10, 0.13) * exp(-e * 3.0));
    if (clouds) {
      vec2 p = vec2(atan(d.x, -d.z) * 4.2, e * 24.0);
      float n = noise(p * vec2(1.3, 1.0) + 3.0) * 0.55 + noise(p * vec2(3.4, 2.6) + 9.0) * 0.30 + noise(p * vec2(9.0, 6.0)) * 0.15;
      float band = smoothstep(0.52, 0.80, n) * smoothstep(0.05, 0.11, e) * (1.0 - smoothstep(0.30, 0.44, e));
      float under = noise(p * vec2(3.4, 2.6) + vec2(9.0, 8.4));
      c = mix(c, mix(vec3(0.095, 0.055, 0.125), vec3(0.720, 0.225, 0.215), smoothstep(0.35, 0.75, under)), band * 0.55);
    }
    return c;
  }
`;

const LIGHT = /* glsl */ `
  uniform vec3 uEye;
  uniform vec3 uLamp;          // the headlamp, and the way it points
  uniform vec3 uWay;
  uniform float uBeam;
  uniform vec2 uLit;           // pink lamps shine from x = 0 to uLit.x, amber ones to uLit.y
  // How much of the beam reaches p: a narrow bright core, and a faint wide spill
  float beamOn(vec3 p) {
    vec3 q = p - uLamp;
    float s = dot(q, uWay);
    if (s < 0.0) return 0.0;
    float r = length(q - s * uWay);
    float core = exp(-pow(r / (0.34 + 0.022 * s), 2.0)) / (1.0 + 0.05 * s);
    float spill = exp(-pow(r / (0.9 + 0.20 * s), 2.0)) / (1.0 + 0.010 * s * s);
    return uBeam * (1.7 * core * (1.0 - 0.75 * exp(-s * 0.35)) + 0.5 * spill * (1.0 - 0.7 * exp(-s * 0.35)));
  }
  vec3 shade(vec3 p, vec3 n, vec3 paint) {
    vec3 light = vec3(0.060, 0.072, 0.125) * (0.55 + 0.45 * n.y);
    light += vec3(0.300, 0.168, 0.165) * pow(0.5 + 0.5 * dot(n, normalize(vec3(-0.35, 0.30, 1.0))), 2.0);
    if (p.x > -1.0 && p.x < uLong + 1.0 && p.z > -4.0) {
      vec3 c = curve(p.x);
      // The lamps along the edge light what is under them
      light += BLUE * (p.y < c.x + 0.05 && p.z < -0.04 ? 0.95 : 0.16) * exp(-abs(c.x - p.y) * 0.55);
      float d = slopeY(c) - p.y;
      light += PINK * 0.60 * exp(-d * d * 0.30) * smoothstep(0.0, 1.0, uLit.x - p.x);
      d = bendY(c) - p.y;
      light += AMBER * 0.25 * exp(-d * d * 0.30) * smoothstep(0.0, 1.0, uLit.y - p.x);
    }
    light += HEAD * beamOn(p);
    return paint * light;
  }
  vec3 air(vec3 c, vec3 p) {
    float far = distance(p, uEye);
    return mix(c, vec3(0.070, 0.108, 0.132), 1.0 - exp(-max(0.0, far - 172.0) * 0.0042));
  }
`;

const PLACE = /* glsl */ `
  uniform float uFlip;
  vec4 place(vec3 p) { return projectionMatrix * viewMatrix * vec4(p.x, p.y * uFlip, p.z, 1.0); }
`;

/** Sky, sea and wet sand, ray by ray */
export const WORLD_VERTEX = /* glsl */ `
  varying vec3 vWay;
  varying vec2 vUv;
  uniform mat4 uBack;          // from the screen to the world
  uniform vec3 uEye;
  void main() {
    vec4 far = uBack * vec4(position.xy, 0.5, 1.0);
    vWay = far.xyz / far.w - uEye;
    vUv = position.xy * 0.5 + 0.5;
    gl_Position = vec4(position.xy, 0.9999999, 1.0);
  }
`;
export const WORLD_FRAGMENT = /* glsl */ `
  varying vec3 vWay;
  varying vec2 vUv;
  uniform sampler2D uMirror;
  uniform float uTall;         // height of the picture, one metre from the eye
  uniform float uAcross;       // and its width
  uniform float uTime;
  uniform float uSoft;         // size of a pixel one metre from the eye
  uniform float uNear;         // 1 in the close look
  ${CURVE}
  ${COLOURS}
  ${SKY}
  ${LIGHT}
  float wave(vec2 p) { return noise(p) + 0.5 * noise(p * 2.17 + 7.3) + 0.25 * noise(p * 4.6 - 3.1); }
  void main() {
    vec3 d = normalize(vWay);
    if (d.y >= 0.0) {
      vec3 c = skyAt(d, true);
      // A few stars, high up
      vec2 g = vec2(atan(d.x, -d.z), d.y) * 95.0;
      vec2 id = floor(g);
      float s = hash(id);
      vec2 at = fract(g) - 0.5 - 0.6 * (vec2(hash(id + 3.0), hash(id + 7.0)) - 0.5);
      float size = max(0.030, uSoft * 95.0 * 0.75);
      c += vec3(0.75, 0.82, 1.0) * step(0.965, s) * exp(-dot(at, at) / (size * size)) * smoothstep(0.26, 0.50, d.y) * (0.25 + 0.75 * hash(id + 1.0)) * (1.0 - uNear);
      // Low land across the bay
      float a = atan(d.x, -d.z);
      float land = 0.0125 * smoothstep(-0.30, -0.75, a) * (0.7 + 0.5 * noise(vec2(a * 14.0, 1.0)) + 0.15 * noise(vec2(a * 90.0, 2.0)));
      land += 0.0090 * smoothstep(0.42, 0.85, a) * (0.6 + 0.6 * noise(vec2(a * 11.0, 5.0)));
      land *= smoothstep(0.45, -0.25, d.z);
      c = mix(c, mix(vec3(0.022, 0.048, 0.062), c, 0.25), smoothstep(-uSoft, uSoft, land - d.y) * smoothstep(0.0002, 0.0015, land));
      gl_FragColor = vec4(c, 1.0);
      return;
    }
    float t = uEye.y / max(-d.y, 1e-5);
    vec3 p = uEye + d * t;
    // Where the sea begins. Past the far end of the track the coast turns away, and there is only water.
    float bay = max(0.0, p.x - 118.0);
    float shore = -13.0 + 0.016 * bay * bay + 2.2 * sin(p.x * 0.045 + 0.6) + 1.2 * sin(p.x * 0.11 + 2.0) - 0.004 * pow(max(0.0, -8.0 - p.x), 2.0);
    float out_ = shore - p.z;              // metres out to sea
    float sea = smoothstep(-0.4, 1.6, out_);
    // Far away one pixel covers many ripples, which then blur the image instead of bending it
    float cover = t * t * uSoft / max(uEye.y, 0.5);
    float grain = 1.0 / (1.0 + cover * 2.2);

    // The slope of the water at this place
    vec2 q = p.xz;
    vec2 small = vec2(wave(q * vec2(0.42, 1.5) + uTime * vec2(0.05, 0.16)) - wave(q * vec2(0.42, 1.5) + 0.7 + uTime * vec2(0.05, 0.16)),
                      wave(q * vec2(0.9, 2.3) - uTime * vec2(0.07, 0.13)) - wave(q * vec2(0.9, 2.3) + 0.6 - uTime * vec2(0.07, 0.13)));
    vec2 swell = vec2(sin(q.y * 0.9 + 0.7 * sin(q.x * 0.09) + uTime * 0.8), sin(q.y * 0.37 + q.x * 0.05 + uTime * 0.5));
    float rough = mix(0.0048, 0.030, sea) * mix(1.0, 0.45, smoothstep(200.0, 900.0, t));
    vec2 slow = vec2(0.0, noise(q * vec2(0.035, 0.22) + uTime * vec2(0.02, 0.10)) - 0.5) * 0.0032 / (1.0 + cover * 0.25);
    vec2 tip = slow + small * rough * grain + sea * swell.yx * vec2(0.004, 0.011) * grain;

    vec3 n = normalize(vec3(-tip.x, 1.0, -tip.y));
    float face = clamp(-dot(d, n), 0.0, 1.0);
    float mirror = 0.02 + 0.98 * pow(1.0 - face, 5.0);
    vec3 r = reflect(d, n);
    r.y = abs(r.y);
    if (uRide > 0.0) {
      // From high up the ripples catch different parts of the sky, which is drawn a little lower here than it stands
      float lively = mix(9.0, 2.4, sea);
      vec3 m = reflect(d, normalize(vec3(-tip.x * lively, 1.0, -tip.y * lively)));
      m.y = abs(m.y) * 0.24 + 0.015;
      r = normalize(mix(r, m, uRide));
    }
    vec3 up = skyAt(r, uRide > 0.5);
    if (uRide > 0.0) {
      // Ribs left in the sand by the tide, half under water: each turns a light and a dark side to the sky
      float bend = 2.6 * noise(q * vec2(0.10, 0.16)) + 0.8 * noise(q * 0.55);
      float rib = sin(q.y * 1.9 + q.x * 0.75 + bend * 2.2) * 0.65 + sin(q.y * 4.3 - q.x * 0.5 + bend * 4.0) * 0.35;
      float broad = noise(q * vec2(0.045, 0.11) + 11.0);
      up *= mix(1.0, 0.86 + 0.24 * rib * exp(-cover * 1.3) + 0.55 * (broad - 0.45), uRide * (1.0 - sea));
      up = mix(up, up.bgr * vec3(0.95, 0.72, 1.10), uRide * (1.0 - sea) * 0.45 * smoothstep(0.62, 0.30, broad));
    }

    // What stands on the beach, upside down. The further below its foot we look, the more a ripple moves it.
    float gap = clamp(t / 170.0, 0.0, 1.0);
    float stray = mix(1.0 - 0.80 * gap, 0.55, smoothstep(8.0, 20.0, uEye.y));
    vec2 push = vec2(tip.x * 2.0 * max(-d.y, 0.05) / uAcross, tip.y * 2.0 / uTall) * stray;
    float smear = ((mix(0.0026, 0.022, sea) + rough * 0.35 * (1.0 - grain)) * 2.0 / uTall) * stray;
    vec4 seen = vec4(0.0);
    float start = hash(gl_FragCoord.xy) - 0.5;
    float total = 0.0;
    for (int i = 0; i < 7; i++) {
      float k = (float(i) - 3.0 + start) / 3.0;
      float w = exp(-k * k * 1.6);
      seen += w * textureLod(uMirror, vUv + push + vec2(0.0, k * smear), 0.3 + 0.7 * abs(k) + 0.8 * sea);
      total += w;
    }
    seen /= total;
    vec3 image = up * (1.0 - clamp(seen.a, 0.0, 1.0)) + seen.rgb;

    // Sand, where the film of water is thin
    float film = wave(q * vec2(0.040, 0.13) + 4.0) / 1.75;
    film = smoothstep(0.34, 0.62, film + 0.10 * (wave(q * vec2(0.5, 1.4)) / 1.75 - 0.5));
    float ribs = sin(q.y * 7.0 + 2.5 * wave(q * 0.5) + q.x * 0.5) * exp(-t * 0.045);
    vec3 light = vec3(0.135, 0.108, 0.140) + vec3(0.05, 0.06, 0.10);
    vec3 sand = vec3(0.300, 0.235, 0.215) * light * (0.75 + 0.5 * noise(q * vec2(0.10, 0.16))) * (0.72 + 0.10 * ribs + 0.20 * (noise(q * 9.0) - 0.5) * exp(-t * 0.03));
    vec3 glow = vec3(0.0);
    if (p.x > -4.0 && p.x < uLong + 4.0) {
      vec3 c = curve(p.x);
      float z = p.z * p.z;
      float high = max(slopeY(c), 0.7);
      glow += PINK * 0.55 * smoothstep(0.0, 1.0, uLit.x - p.x) * high / pow(high * high + z, 1.2);
      glow += BLUE * 0.9 / (c.x + z * 0.10);
    }
    if (uWay.y < -0.02) {
      // The beam’s own bright patch, where it meets the ground
      float reach = uLamp.y / -uWay.y;
      vec3 hit = uLamp + uWay * reach;
      float wide = 0.34 + 0.022 * reach;
      vec2 off = (p.xz - hit.xz) * vec2(-uWay.y, 1.0) / wide;
      glow += HEAD * uBeam * (2.6 * exp(-dot(off, off)) + 0.16 * exp(-dot(off, off) * 0.05)) / (1.0 + 0.03 * reach);
    }
    sand += vec3(0.34, 0.27, 0.25) * glow;
    float shine = mix(mirror, 1.0, mix(0.16, 0.74, uRide)) * mix(mix(0.50, 0.66, uRide), 1.0, film);
    vec3 ground = mix(sand, image, clamp(shine, 0.0, 1.0));
    ground = mix(ground, ground * 0.86, (1.0 - film) * 0.3);

    vec3 deep = vec3(0.007, 0.030, 0.036) + vec3(0.02, 0.05, 0.05) * glow * 0.3;
    vec3 water = mix(deep, image, clamp(mix(mirror, 1.0, mix(0.07, 0.42, uRide)), 0.0, 1.0));
    // Two or three slow thin waves running in
    float run = out_ - 1.6 * sin(uTime * 0.25);
    float lace = noise(q * vec2(0.7, 1.6) + uTime * 0.1) * 0.6 + noise(q * vec2(2.6, 5.0)) * 0.4;
    float edge = exp(-pow((run - 0.4) * 1.3, 2.0)) * smoothstep(0.34, 0.62, lace);
    float roll = mod(out_ + uTime * 0.9, 11.0) - 5.5;
    edge += exp(-pow(roll * 1.6, 2.0)) * smoothstep(0.50, 0.72, lace) * smoothstep(2.0, 6.0, out_) * (1.0 - smoothstep(16.0, 34.0, out_)) * 0.8;
    vec3 c = mix(ground, water, sea);
    c += vec3(0.24, 0.20, 0.23) * edge * 0.85;
    // Haze on the far water
    c = mix(c, vec3(0.042, 0.098, 0.112), (1.0 - exp(-t * 0.0011)) * 0.85);
    gl_FragColor = vec4(c, 1.0);
  }
`;

const SOLID_IN = /* glsl */ `
  varying vec3 vAt;
  varying vec3 vNormal;
  varying vec3 vPaint;
  varying float vGlow;
  varying float vKind;
`;

/** What wood and iron look like from close by */
const WOOD = /* glsl */ `
  // Long fibres, a few darker rings, and how strongly they show. q is along and across, in metres.
  float grainOf(vec2 q, float strong) {
    float fibre = noise(vec2(q.x * 3.0, q.y * 260.0)) * 0.55 + noise(vec2(q.x * 11.0, q.y * 620.0)) * 0.45;
    float bow = q.y * 46.0 + 1.6 * noise(vec2(q.x * 0.9, q.y * 7.0));
    float ring = smoothstep(0.55, 1.0, abs(sin(bow)));
    return 1.0 + strong * (0.55 * (fibre - 0.5) - 0.24 * ring);
  }
  // A round bolt head: how it tilts the surface, and where it is
  vec4 boltAt(vec2 p, float r) {
    float d = length(p) / r;
    float in_ = 1.0 - smoothstep(0.92, 1.0, d);
    return vec4(vec3(p / r * 0.45 * in_, 0.0), in_);
  }
`;

/** Rails, sleepers, the car, the stalls. aPaint is the colour, and aGlow light of its own. */
export const SOLID_VERTEX = /* glsl */ `
  attribute vec3 aPaint;
  attribute float aGlow;
  attribute float aKind;       // 0 plain, 1 the blue edge, 2 timber, 3 enamel, 4 brass
  ${SOLID_IN}
  ${PLACE}
  void main() {
    vec4 p = modelMatrix * vec4(position, 1.0);
    vAt = p.xyz;
    vNormal = mat3(modelMatrix) * normal;
    vPaint = aPaint;
    vGlow = aGlow;
    vKind = aKind;
    gl_Position = place(p.xyz);
  }
`;
export const SOLID_FRAGMENT = /* glsl */ `
  ${SOLID_IN}
  ${CURVE}
  ${COLOURS}
  ${SKY}
  ${LIGHT}
  ${WOOD}
  void main() {
    vec3 n = normalize(vNormal);
    vec3 eye = normalize(uEye - vAt);
    if (dot(n, eye) < 0.0) n = -n;
    vec3 paint = vPaint;
    float pixel = fwidth(vAt.x) + fwidth(vAt.y);
    float fine = 1.0 - smoothstep(0.006, 0.030, pixel);
    if (fine > 0.0 && vKind > 0.5 && vKind < 2.5) {
      vec3 at = curve(vAt.x);
      // Along the board and across it, in metres
      float steep = inversesqrt(1.0 + at.y * at.y);
      float over = (vAt.y - at.x) * steep;
      vec2 q = vec2((vAt.x + at.y * (vAt.y - at.x) * steep * steep) / steep, over);
      paint *= mix(1.0, grainOf(q, vKind < 1.5 ? 0.35 : 1.0), fine);
      if (vKind < 1.5 && n.z > 0.6) {
        // The paint is worn pale along both edges, and two bolts hold the board at every sleeper
        float edge = min(0.02 - over, over + 0.32);
        float chip = 0.007 + 0.010 * noise(vec2(q.x * 21.0, over * 9.0));
        paint = mix(paint, vec3(0.40, 0.52, 0.62), fine * 0.75 * (1.0 - smoothstep(chip * 0.5, chip, edge)));
        float foot = vAt.x + at.y * (vAt.y - at.x) * steep * steep;
        vec2 near = vec2((fract((foot - 0.4) / 0.8 + 0.5) - 0.5) * 0.8 / steep, over + 0.19 - 0.065 * sign(over + 0.19));
        vec4 b = boltAt(near, 0.017);
        paint *= 1.0 - 0.45 * fine * (1.0 - smoothstep(0.017, 0.028, length(near - vec2(0.003, -0.004))));
        paint = mix(paint, vec3(0.20, 0.17, 0.16) * (1.0 + 1.3 * b.y), fine * b.w);
        n = normalize(n + fine * b.xyz);
      }
    }
    vec3 c = shade(vAt, n, paint) + paint * vGlow;
    float rim = pow(1.0 - max(dot(n, eye), 0.0), 4.0);
    if (vKind > 2.5) {
      // Lacquer and brass show the sky
      vec3 r = reflect(-eye, n);
      vec3 sky = r.y > 0.0 ? skyAt(r, true) : vec3(0.110, 0.070, 0.090) * (1.0 + r.y * 0.6);
      bool brass = vKind > 3.5;
      float shine = brass ? 0.75 : 0.07 + 0.85 * rim;
      c = c * (brass ? 0.45 : 1.0 - 0.5 * shine) + sky * shine * (brass ? vPaint * 2.6 : vec3(1.15));
      // The last light in the west, as one soft streak
      c += vec3(1.0, 0.50, 0.30) * pow(max(dot(r, normalize(vec3(-0.25, 0.22, 1.0))), 0.0), brass ? 24.0 : 70.0) * (brass ? 0.55 : 0.60);
    } else c += vec3(0.20, 0.12, 0.13) * rim * 0.5 * (1.0 - min(vGlow, 1.0));
    gl_FragColor = vec4(air(c, vAt), 1.0);
  }
`;

/** Timbers and posts: a straight beam from iA to iB. iB.w says where it ends: 0 as given, 1 under the track, 2 at a pink lamp, 3 between the level wire and a pink lamp. */
export const STICK_VERTEX = /* glsl */ `
  attribute vec4 iA;           // one end, and how thick
  attribute vec4 iB;
  attribute float iShade;
  varying vec3 vAt;
  varying vec3 vNormal;
  varying float vKind;
  varying float vShade;
  varying vec2 vGrain;         // along the timber, and across it, in metres
  ${PLACE}
  void main() {
    vec3 along = normalize(iB.xyz - iA.xyz);
    vec3 side = normalize(abs(along.z) > 0.9 ? cross(along, vec3(0.0, 1.0, 0.0)) : cross(along, vec3(0.0, 0.0, 1.0)));
    vec3 front = cross(side, along);
    vec3 p = mix(iA.xyz, iB.xyz, position.y + 0.5) + (side * position.x + front * position.z) * iA.w;
    vAt = p;
    vNormal = side * normal.x + along * normal.y + front * normal.z;
    vKind = iB.w;
    vShade = iShade;
    vGrain = vec2((position.y + 0.5) * distance(iA.xyz, iB.xyz) + iA.x * 7.3 + iA.y * 3.1, (position.x + position.z) * iA.w + iA.x);
    gl_Position = place(p);
  }
`;
export const STICK_FRAGMENT = /* glsl */ `
  varying vec3 vAt;
  varying vec3 vNormal;
  varying float vKind;
  varying float vShade;
  varying vec2 vGrain;
  ${CURVE}
  ${COLOURS}
  ${LIGHT}
  ${WOOD}
  void main() {
    vec3 paint = vec3(0.235, 0.215, 0.250) * vShade;
    if (vKind > 0.5) {
      vec3 c = curve(vAt.x);
      if (vKind < 1.5) { if (vAt.y > c.x - 0.30) discard; }
      else if (vKind < 2.5) { if (vAt.y > max(slopeY(c), uHang.x)) discard; }
      else {
        float y = slopeY(c);
        if (vAt.y > max(y, uHang.x) || vAt.y < min(y, uHang.x) || vAt.x > uLit.x) discard;
        gl_FragColor = vec4(PINK * 0.16, 1.0);
        return;
      }
    }
    vec3 n = normalize(vNormal);
    if (dot(n, uEye - vAt) < 0.0) n = -n;
    float fine = 1.0 - smoothstep(0.006, 0.030, fwidth(vAt.x) + fwidth(vAt.y));
    float wood = mix(0.90 + 0.18 * (hash(floor(vAt.xy * vec2(3.1, 0.4))) - 0.5), 0.95 * grainOf(vGrain, 1.0), fine);
    if (fine > 0.0 && vKind > 0.5 && vKind < 1.5 && vAt.z > -0.215) {
      // Two bolts through every joint of a post
      float up_ = vAt.y - 4.0 * floor(vAt.y / 4.0 + 0.5);
      vec2 near = vec2(vAt.x - 3.2 * floor(vAt.x / 3.2 + 0.5), up_ - 0.055 * sign(up_));
      vec4 b = boltAt(near, 0.024);
      paint *= 1.0 - 0.45 * fine * (1.0 - smoothstep(0.024, 0.040, length(near - vec2(0.004, -0.006))));
      paint = mix(paint, vec3(0.12, 0.11, 0.13) * (1.0 + 1.3 * b.y), fine * b.w);
      n = normalize(n + fine * b.xyz);
    }
    gl_FragColor = vec4(air(shade(vAt, n, paint * wood), vAt), 1.0);
  }
`;

/** A wire, never thinner on the screen than a pixel. uWhich: 1 through the pink lamps, 2 through the amber ones, 3 the level wire, 4 a straight rail through two points. */
export const WIRE_VERTEX = /* glsl */ `
  varying float vX;
  varying float vSide;
  uniform float uWhich;
  uniform float uSoft;
  uniform vec3 uEye;
  uniform vec4 uRail;          // two points of the straight rail
  ${CURVE}
  ${PLACE}
  void main() {
    float x = position.x * uLong;
    vec3 c = curve(x), e = curve(x + 0.05);
    vec2 p = vec2(x, uHang.x), q = vec2(x + 0.05, uHang.x);
    float wide = 0.035;
    if (uWhich < 1.5) { p.y = slopeY(c); q.y = slopeY(e); }
    else if (uWhich < 2.5) { p.y = bendY(c); q.y = bendY(e); }
    else if (uWhich > 3.5) { p = mix(uRail.xy, uRail.zw, position.x); q = p + uRail.zw - uRail.xy; wide = 0.085; }
    vec2 on = normalize(q - p);
    if (position.x > 0.9995 && uWhich < 3.5) on = vec2(1.0, 0.0);
    float far = distance(vec3(p, 0.0), uEye);
    wide = max(wide, far * uSoft * (uWhich > 3.5 ? 1.5 : 0.75));
    p += vec2(-on.y, on.x) * position.y * wide;
    vX = x;
    vSide = position.y;
    gl_Position = place(vec3(p, uWhich > 3.5 ? 0.16 : 0.02));
  }
`;
export const WIRE_FRAGMENT = /* glsl */ `
  varying float vX;
  varying float vSide;
  uniform float uWhich;
  uniform vec2 uLit;
  uniform float uSeen;
  ${COLOURS}
  void main() {
    vec3 c = vec3(0.16, 0.20, 0.24);
    float a = 0.75;
    if (uWhich < 1.5) { c = PINK * 0.55; a = smoothstep(0.0, 0.4, uLit.x - vX); }
    else if (uWhich < 2.5) { c = AMBER * 0.45; a = smoothstep(0.0, 0.4, uLit.y - vX); }
    else if (uWhich > 3.5) c = vec3(0.90, 0.88, 1.0) * (1.05 - 0.35 * vSide * vSide);
    a *= uSeen;
    gl_FragColor = vec4(c * a, a);
  }
`;

/** Round lamps. iLamp: place and kind (0 along the track, 1 slope, 2 bend, 3 where it is put, warm, 4 where it is put, white). iSize: radius, and a number of its own. */
export const LAMP_VERTEX = /* glsl */ `
  attribute vec4 iLamp;
  attribute vec2 iSize;
  varying vec2 vUv;
  varying vec3 vColour;
  varying float vRound;
  varying float vClose;        // 1 when a bulb is large enough to look into
  varying float vFar;
  uniform vec2 uLit;
  uniform vec3 uEye;
  uniform float uSoft;
  uniform float uTime;
  uniform float uNear;
  uniform float uGlare;
  ${CURVE}
  ${COLOURS}
  ${PLACE}
  void main() {
    vec3 p = iLamp.xyz;
    float kind = iLamp.w, on = 1.0, r = iSize.x;
    vec3 c = curve(p.x);
    vColour = WARM;
    if (kind < 0.5) { p.y = c.x; vColour = BLUE; on = 0.92; }
    else if (kind < 1.5) {
      p.y = slopeY(c);
      vColour = PINK;
      on = smoothstep(0.0, 0.5, uLit.x - p.x);
      on *= 1.0 + 1.4 * exp(-pow((uLit.x - p.x) * 0.7, 2.0)) * step(uLit.x, uLong);
    }
    else if (kind < 2.5) { p.y = bendY(c); vColour = AMBER; on = smoothstep(0.0, 0.5, uLit.y - p.x); }
    else if (kind > 4.5) { vColour = mix(WARM, BLUE, step(0.6, iSize.y)) * (0.16 + 0.24 * fract(iSize.y * 7.0)); on = uNear; }
    else if (kind > 3.5) vColour = vec3(0.62, 0.72, 0.80) * 0.55;
    else on = 0.86 + 0.14 * sin(uTime * (1.3 + iSize.y) + iSize.y * 40.0);
    if (kind > 0.5 && kind < 1.5 && on < 0.02) r = 0.0;
    if (kind > 1.5 && kind < 2.5 && on < 0.02) r = 0.0;
    float far = distance(p, uEye);
    vFar = step(4.5, kind);
    vClose = kind < 0.5 ? smoothstep(9.0, 30.0, r / (far * uSoft)) : 0.0;
    r *= 1.0 - 0.52 * vClose;
    float least = far * uSoft * (kind > 3.5 ? 0.7 : 1.35);
    float real = max(r, least);
    if (r == 0.0) real = 0.0;
    // A lamp too small to be seen at its size is drawn larger and dimmer
    vColour *= on * mix(1.0, clamp(r / max(least, 1e-4), 0.25, 1.0), 0.6);
    vRound = 1.0 / uGlare;
    vUv = position.xy * uGlare;
    vec3 look = normalize(uEye - p);
    vec3 side = normalize(cross(vec3(0.0, 1.0, 0.0), look)), up = cross(look, side);
    p += (side * position.x + up * position.y) * real * uGlare + look * 0.14;
    gl_Position = place(p);
  }
`;
export const LAMP_FRAGMENT = /* glsl */ `
  varying vec2 vUv;
  varying vec3 vColour;
  varying float vRound;
  varying float vClose;
  varying float vFar;
  ${COLOURS}
  void main() {
    float r = length(vUv);
    float soft = fwidth(r) + 1e-4;
    float glass = 1.0 - smoothstep(1.0 - soft, 1.0 + soft, r);
    float heart = exp(-r * r * 2.6);
    vec3 c = vColour * (1.15 + 1.5 * heart) + vec3(0.55) * max(max(vColour.r, vColour.g), vColour.b) * pow(heart, 4.0);
    if (vFar > 0.5) {
      // A light far out of focus: an even disc with a soft edge
      float disc = 1.0 - smoothstep(0.62, 1.0, r);
      gl_FragColor = vec4(vColour * disc * 0.72, 0.0);
      return;
    }
    float halo = exp(-r * 1.15) * max(0.0, 1.0 - r * vRound);
    vec3 light = mix(vColour * 0.42 * halo, c, glass);
    vec4 whole = vec4(light, glass * 0.9);
    if (vClose > 0.0) {
      // A small bulb of blue glass in a brass cap, with its wire glowing inside
      vec2 p = vUv;
      float globe = length(p - vec2(0.0, 0.12)) - 0.80;
      float neck = max(abs(p.x) - 0.40, abs(p.y + 0.72) - 0.34);
      float cap = max(abs(p.x) - 0.46, abs(p.y + 1.02) - 0.20);
      float body = min(globe, neck);
      float in_ = 1.0 - smoothstep(-soft, soft, body), brass = 1.0 - smoothstep(-soft, soft, cap);
      float rim = smoothstep(-0.26, 0.0, globe) * in_;
      vec2 w = vec2(p.x, p.y - 0.10 - 0.075 * sin(p.x * 30.0));
      float wire = (1.0 - smoothstep(0.022, 0.022 + soft * 1.5, abs(w.y))) * step(abs(p.x), 0.34);
      float legs = (1.0 - smoothstep(0.014, 0.014 + soft * 1.5, abs(abs(p.x) - 0.34 + 0.16 * (0.10 - p.y)))) * step(p.y, 0.10) * step(-0.72, p.y);
      float warmth = exp(-dot(p - vec2(0.0, 0.1), p - vec2(0.0, 0.1)) * 5.0);
      vec3 b = vColour * (0.16 + 0.95 * rim * rim + 1.25 * warmth) * in_;
      b += vec3(0.62, 0.86, 1.0) * (1.9 * wire + 0.55 * exp(-abs(w.y) * 11.0) * smoothstep(0.50, 0.25, abs(p.x))) * in_ + vec3(0.10, 0.13, 0.16) * legs * in_;
      // A window of pale sky on the glass
      b += vec3(0.75, 0.50, 0.55) * 0.55 * exp(-pow(length((p - vec2(-0.34, 0.50)) * vec2(1.0, 1.7)) * 6.0, 2.0)) * in_;
      vec3 metal = vec3(0.34, 0.20, 0.08) * (0.35 + 0.9 * exp(-pow((p.x + 0.16) * 5.0, 2.0))) * (0.75 + 0.25 * sin(p.y * 62.0));
      float a = max(in_ * (0.42 + 0.35 * rim), brass);
      vec3 near = mix(b, metal + vColour * 0.10, brass) + vColour * 0.34 * exp(-r * 1.25) * max(0.0, 1.0 - r * vRound) * (1.0 - max(in_, brass));
      whole = mix(whole, vec4(near, a), vClose);
    }
    gl_FragColor = whole;
  }
`;

/** The headlamp’s beam in slightly misty air: a ribbon about the line from uLamp along uWay, turned to face the eye */
export const BEAM_VERTEX = /* glsl */ `
  varying vec2 vOff;           // along, and across, in metres
  varying float vFine;
  varying vec3 vAt;
  uniform vec3 uLamp;
  uniform vec3 uWay;
  uniform vec3 uEye;
  uniform float uSoft;
  uniform float uReach;
  ${PLACE}
  void main() {
    float s = uReach * position.x * position.x;
    vec3 p = uLamp + uWay * s;
    vec3 look = p - uEye;
    vec3 side = cross(look, uWay);
    side /= max(length(side), 1e-4);
    vFine = length(look) * uSoft;
    float wide = 7.0 * (0.10 + 0.012 * s) + 5.0 * vFine;
    vOff = vec2(s, position.y * wide);
    p += side * position.y * wide;
    gl_Position = place(p);
    vAt = p;
  }
`;
export const BEAM_FRAGMENT = /* glsl */ `
  varying vec2 vOff;
  varying float vFine;
  varying vec3 vAt;
  uniform float uBeam;
  uniform float uTime;
  uniform vec3 uWay;
  uniform vec3 uEye;
  uniform float uReach;
  uniform float uRide;
  uniform float uNear;
  ${COLOURS}
  void main() {
    if (vAt.y < 0.0) discard;
    float s = vOff.x, r = abs(vOff.y);
    // Seen along its length, more lit air lies in the line of sight, but from the car the beam should not hide the track
    float slant = length(cross(normalize(vAt - uEye), uWay));
    float real = (0.040 + 0.0088 * s) * mix(0.38, 1.0, smoothstep(0.02, 0.45, slant));
    real *= 1.0 - 0.72 * uNear;
    float wide = max(real, vFine * 0.95);
    float thin = real / wide;
    float core = exp(-pow(r / wide, 2.0)) * (0.35 + 0.65 * thin);
    float veil = exp(-pow(r / (wide * 2.9), 2.0)) * (0.13 + 0.10 * uRide);
    float mist = 0.80 + 0.40 * noise(vec2(s * 0.16 - uTime * 0.25, vAt.y * 0.22 + uTime * 0.04));
    if (uRide > 0.0) {
      // Beside the beam one sees the mist drift through it, and single drops flash
      float drift = noise(vec2(s * 0.9 - uTime * 2.2, vOff.y * 3.0 + s * 0.1)) * 0.6 + noise(vec2(s * 3.1 - uTime * 4.0, vOff.y * 9.0)) * 0.4;
      vec2 cell = vec2(s * 5.0 - uTime * 9.0, vOff.y / wide * 2.0 + 40.0);
      vec2 in_ = fract(cell) - 0.5;
      float drop = step(0.90, hash(floor(cell))) * exp(-dot(in_, in_) * 22.0) * exp(-s * 0.05);
      mist = mix(mist, 0.35 + 1.05 * drift + 1.6 * drop, uRide);
      core *= 1.0 - 0.35 * uRide;
    }
    float fade = exp(-s / 62.0) / (1.0 + s * 0.011) * (1.0 - smoothstep(0.72, 1.0, s / uReach));
    float deep = min(1.0 / max(slant, 0.05), 1.25);
    vec3 c = HEAD * (core * 1.45 + veil) * fade * mist * deep * uBeam * (1.0 - 0.35 * uNear) * mix(0.62, 1.0, smoothstep(0.05, 0.5, slant)) * (1.0 - 0.50 * exp(-s * 0.6));
    gl_FragColor = vec4(c, 0.0);
  }
`;

/** A few people on the sand, as dark shapes. iWho: place and a number of its own; iHow: height, lean, kind */
export const PEOPLE_VERTEX = /* glsl */ `
  attribute vec4 iWho;
  attribute vec3 iHow;
  varying vec2 vUv;
  varying vec3 vHow;
  varying float vSeed;
  ${PLACE}
  void main() {
    vUv = vec2(position.x * 0.5, position.y * 0.5 + 0.5);
    vHow = iHow;
    vSeed = iWho.w;
    vec3 p = iWho.xyz + vec3(position.x * 0.5 * iHow.x, (position.y * 0.5 + 0.5) * iHow.x, 0.0);
    gl_Position = place(p);
  }
`;
export const PEOPLE_FRAGMENT = /* glsl */ `
  varying vec2 vUv;
  varying vec3 vHow;
  varying float vSeed;
  uniform float uTime;
  float limb(vec2 p, vec2 a, vec2 b, float r, float s) { vec2 u = p - a, v = b - a; float h = clamp(dot(u, v) / dot(v, v), 0.0, 1.0); return length(u - v * h) - mix(r, s, h); }
  void main() {
    vec2 p = vUv;
    p.x -= 0.03 * vHow.y * p.y;
    float d = length((p - vec2(0.012 * vHow.y, 0.925)) * vec2(1.15, 1.0)) - 0.062;
    d = min(d, limb(p, vec2(0.0, 0.79), vec2(0.0, 0.52), 0.088, 0.072));
    d = min(d, limb(p, vec2(-0.085, 0.80), vec2(-0.105 - 0.03 * vHow.y, 0.50), 0.030, 0.021));
    d = min(d, limb(p, vec2(0.085, 0.80), vec2(0.115, 0.52 + 0.1 * step(0.6, vSeed)), 0.030, 0.021));
    float stride = 0.05 + 0.05 * vSeed;
    if (vHow.z > 0.5) { float skirt = abs(p.x) - mix(0.135, 0.06, smoothstep(0.24, 0.58, p.y)); d = min(d, max(max(skirt, 0.24 - p.y), p.y - 0.6)); }
    d = min(d, limb(p, vec2(-0.03, 0.50), vec2(-stride, 0.02), 0.044, 0.024));
    d = min(d, limb(p, vec2(0.03, 0.50), vec2(stride, 0.02), 0.044, 0.024));
    float a = 1.0 - smoothstep(-fwidth(d), fwidth(d), d);
    if (a < 0.02) discard;
    vec3 c = mix(vec3(0.010, 0.013, 0.022), vec3(0.030, 0.014, 0.020), fract(vSeed * 7.0)) * (0.55 + 0.7 * p.y);
    gl_FragColor = vec4(c * a, a);
  }
`;
