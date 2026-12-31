/** The sky, the water and the rays, shared by the lake and by whatever stands in it */
const SKY = /* glsl */ `
  uniform float uTime;
  uniform vec2 uDusk;    // where the last light is, as a direction along the ground
  uniform vec4 uMeteor;  // where a shooting star begins (two angles), its age, and its slope

  float hash(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
  float noise(vec2 p) {
    vec2 i = floor(p), f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y);
  }
  float cloud(vec2 p) { return 0.5 * noise(p) + 0.27 * noise(p * 2.1 + 7.0) + 0.15 * noise(p * 4.3 + 3.0) + 0.08 * noise(p * 8.9); }

  // One star at most in each cell of a grid laid on the sky. 'pixel' is its size there, and 'tall' how far water draws it out.
  float starry(vec2 a, float per, float rare, float pixel, float tall) {
    vec2 g = a * per, i = floor(g);
    float h = hash(i + per);
    if (h > rare) return 0.0;
    float big = h / rare, r = pixel * per * (0.62 + 0.35 * pow(big, 8.0));
    vec2 d = (fract(g) - vec2(hash(i + 3.7), hash(i + 9.1)) * 0.7 - 0.15) / vec2(r, r * tall);
    return exp(-dot(d, d)) * (0.10 + 1.1 * pow(big, 7.0)) / tall;
  }

  // The colour of the air alone, at a height above the horizon
  vec3 air(vec2 way, float up) {
    float west = 0.5 + 0.5 * dot(way, uDusk);
    vec3 c = mix(vec3(0.0065, 0.019, 0.048), vec3(0.0016, 0.0034, 0.0145), smoothstep(0.0, 0.42, up));
    c += vec3(0.008, 0.040, 0.062) * exp(-up * 11.0);
    c += vec3(0.62, 0.19, 0.045) * exp(-up * 30.0) * pow(west, 5.0) * 1.25;
    return c + vec3(0.060, 0.020, 0.030) * exp(-up * 11.0) * pow(west, 4.0);
  }

  vec3 sky(vec3 d, float pixel, float stars, float tall) {
    vec2 way = normalize(d.xz + 1e-5);
    float up = max(d.y, 0.0), west = 0.5 + 0.5 * dot(way, uDusk);
    vec3 c = air(way, up);
    float az = atan(d.x, -d.z), el = asin(clamp(d.y, -1.0, 1.0));
    // Thin bars of cloud, lit from under the horizon
    float bars = smoothstep(0.52, 0.8, cloud(vec2(az * 3.0, el * 46.0 + 3.0))) * exp(-abs(el - 0.075) * 26.0);
    c = mix(c, vec3(0.26, 0.085, 0.05) * pow(west, 4.0) + vec3(0.012, 0.018, 0.035), bars * 0.62);
    {
      vec2 a = vec2(az * cos(el), el);
      float lane = exp(-pow((a.y - 0.36 - 0.42 * a.x) * 4.2, 2.0));
      float dust = cloud(a * 7.0 + 11.0);
      c += lane * (0.25 + dust * dust * 1.7) * vec3(0.024, 0.026, 0.044);
      float s = 1.3 * starry(a, 24.0, 0.32, pixel, tall) + 0.7 * starry(a + 4.0, 61.0, 0.3 + 0.45 * lane, pixel, tall);
      c += s * mix(vec3(0.72, 0.84, 1.0), vec3(1.0, 0.86, 0.7), hash(floor(a * 24.0))) * stars * smoothstep(0.02, 0.16, up);
      vec2 m = a - uMeteor.xy;
      vec2 way = normalize(vec2(1.0, uMeteor.w));
      float along = dot(m, way), off = dot(m, vec2(-way.y, way.x)), reach = uMeteor.z * 0.7;
      c += exp(-off * off / (pixel * pixel * 1.6)) * smoothstep(reach - 0.2, reach, along) * step(along, reach) * (1.0 - smoothstep(0.3, 1.0, uMeteor.z)) * vec3(0.9, 0.95, 1.0) * stars;
    }
    // Low hills on the far shore
    float hills = 0.003 + 0.017 * noise(vec2(az * 5.0, 1.0)) + 0.009 * noise(vec2(az * 17.0, 4.0)) + 0.003 * noise(vec2(az * 60.0, 9.0));
    vec3 rock = vec3(0.0035, 0.0065, 0.016) + vec3(0.02, 0.012, 0.012) * pow(west, 6.0) * 0.6;
    return mix(rock, c, smoothstep(-pixel, pixel, el - hills));
  }
`;

/** How the pictures of the run are read. A sheet's row n is line n, exactly as it was at that moment. */
const LACE = /* glsl */ `
  uniform sampler2D uSheet0, uSheet1, uSheet2;
  uniform vec4 uSpan[3];  // first lamp, lamps to a texel, columns, and lines (0 if there is no such sheet)
  uniform sampler2D uRow; // the lamps now
  uniform vec3 uRowSpan;  // first lamp, lamps to a texel, columns
  uniform float uNow;     // the line we are at: between two lines, a fraction
  uniform float uLamp;    // from one lamp to the next
  uniform float uLine;    // from one line to the next
  uniform float uFocus;   // the lamp in the middle

  vec2 rowNow(float lamp, float lod) {
    float u = (lamp - uRowSpan.x + 0.5) / uRowSpan.y / uRowSpan.z;
    return u < 0.0 || u > 1.0 ? vec2(0.0) : textureLod(uRow, vec2(u, 0.5), lod).rg;
  }

  // The colours of age: nearly white, honey, rose, ember, and a violet almost lost in the water
  vec3 aged(float a) {
    vec3 c = mix(vec3(1.70, 1.24, 0.62), vec3(1.40, 0.66, 0.13), smoothstep(0.0, 0.12, a));
    c = mix(c, vec3(1.10, 0.27, 0.17), smoothstep(0.09, 0.34, a));
    c = mix(c, vec3(0.56, 0.082, 0.082), smoothstep(0.32, 0.56, a));
    return mix(c, vec3(0.20, 0.062, 0.33), smoothstep(0.54, 0.86, a));
  }
  // The light of the lamps in a pixel, from the share that is lit and their mean warmth: a low ember glow from all of them,
  // and where the machine has been lately a hotter and paler one
  vec3 burn(vec2 lamp, float age) {
    float fresh = smoothstep(0.10, 0.52, lamp.y / max(lamp.x, 0.01));
    return lamp.x * aged(0.42 + 0.58 * age) * 0.075 + lamp.y * aged(age + 0.17 * (1.0 - fresh) * (1.0 - age)) * mix(0.62, 1.5, fresh);
  }
`;

export const LAKE_VERTEX = /* glsl */ `
  varying vec3 vRay;
  uniform mat4 uUnview;
  uniform vec2 uLens;
  void main() {
    vRay = mat3(uUnview) * vec3(position.xy * uLens, -1.0);
    gl_Position = vec4(position.xy, 1.0, 1.0);
  }
`;

export const LAKE_FRAGMENT = /* glsl */ `
  precision highp float;
  varying vec3 vRay;
  uniform vec3 uEye;
  uniform float uPixel;    // the angle of a pixel
  uniform sampler2D uSalt; // slope across and along, the height of a ridge, and grain
  uniform float uWoven;    // how much of the history is drawn here and not as separate lamps
  uniform vec4 uCart;      // where the machine stands, how bright its lantern is, and its size
  uniform float uDeep;     // depth of history seen, for how lines age
  uniform float uScale;    // how large the pattern is: 1 when it reaches over the whole lake
  ${SKY}
  ${LACE}

  vec4 salt(vec2 lake) {
    float k = log2(uLamp), a = floor(k), f = k - a;
    vec2 p = lake * exp2(a) / 15.0;
    return mix(texture2D(uSalt, p), texture2D(uSalt, p * 2.0), f);
  }

  // The mean of the lamps and lines inside a pixel, whose sides are 'dx' and 'dy' on the lake
  vec2 cloth(int j, vec2 at, vec2 dx, vec2 dy) {
    vec2 per = 1.0 / vec2(uSpan[j].y * uSpan[j].z, uSpan[j].w);
    vec2 uv = (at - vec2(uSpan[j].x, 0.0) + 0.5) * per;
    if (uv.x < 0.0 || uv.x > 1.0 || uv.y < 0.0 || uv.y > 1.0) return vec2(0.0);
    if (j == 0) return textureGrad(uSheet0, uv, dx * per, dy * per).rg;
    if (j == 1) return textureGrad(uSheet1, uv, dx * per, dy * per).rg;
    return textureGrad(uSheet2, uv, dx * per, dy * per).rg;
  }
  // The same over a wide round patch, for light that has spread
  vec3 spread(vec2 at, float size, int all) {
    vec2 r = vec2(size / uLamp, size / uLine), per = 1.0 / vec2(uSpan[all].y * uSpan[all].z, uSpan[all].w);
    float lod = log2(max(1.0, 0.55 * max(r.x / uSpan[all].y, r.y)));
    vec3 c = vec3(0.0);
    for (int i = 0; i < 8; i++) {
      float turn = float(i) * 2.4;
      vec2 o = at + vec2(cos(turn), sin(turn)) * sqrt((float(i) + 0.5) / 8.0) * r;
      vec2 uv = (o - vec2(uSpan[all].x, 0.0) + 0.5) * per;
      vec2 v = all == 2 ? textureLod(uSheet2, uv, lod).rg : all == 1 ? textureLod(uSheet1, uv, lod).rg : textureLod(uSheet0, uv, lod).rg;
      vec2 in01 = smoothstep(vec2(-0.02), vec2(0.02), uv) * (1.0 - smoothstep(vec2(0.98), vec2(1.02), uv));
      c += burn(v * in01.x * smoothstep(-0.02, 0.0, uv.y) * smoothstep(-0.5 * r.y, 0.5 * r.y, uNow - o.y), clamp((uNow - o.y) / uDeep, 0.0, 1.0));
    }
    return c * 0.125;
  }

  void main() {
    vec3 d = normalize(vRay);
    if (d.y > -0.0004) { gl_FragColor = vec4(sky(d, uPixel, 1.0, 1.0), 1.0); return; }
    float t = uEye.y / -d.y;
    vec3 p = uEye + d * t;
    // Places on the lake are counted in lamps across and lines along
    vec2 at = vec2(p.x / uLamp + uFocus, uNow + p.z / uLine);
    vec2 lake = vec2(at.x, at.y * uLine / uLamp);
    vec4 s = salt(lake);
    float near = exp(-t * uPixel * 14.0);
    vec2 slope = (s.xy - 0.5) * near;
    float ridge = s.z * near;
    int all = uSpan[2].w > 0.0 ? 2 : uSpan[1].w > 0.0 ? 1 : 0;

    // ---- the cloth of lamps
    vec2 dx = dFdx(at), dy = dFdy(at);
    float steep = max(length(vec2(dx.y, dy.y)), 1e-5);          // lines to a pixel, straight across them
    float along = abs(dx.x * dy.y - dx.y * dy.x) / steep;       // lamps to a pixel, along a line
    float ago = uNow - at.y;
    vec3 glow = vec3(0.0);
    vec3 mist = vec3(0.0);
    if (uWoven > 0.0) {
      if (ago > -0.6 && at.y > -0.6) {
        int j = all;
        if (all == 2 && at.y < uSpan[1].w - 2.0 && along < 5.0) j = 1;
        if (all >= 1 && at.y < uSpan[0].w - 2.0 && along < 1.6) j = 0;
        vec2 v = ago > 0.0 ? cloth(j, at, dx, dy) : vec2(0.0);
        // Near by, lines come apart, and then the lamps in them
        float apart = 1.0 - smoothstep(0.16, 0.5, steep);
        if (apart > 0.0) {
          float line = floor(at.y + 0.5), off = (at.y - line) / steep;
          vec2 one = line <= uNow ? cloth(j, vec2(at.x, line), dx * vec2(1.0, 0.0), dy * vec2(1.0, 0.0)) : vec2(0.0);
          v = mix(v, one * exp(-off * off * 1.3) * min(0.62 / steep, 4.0), apart);
          float single = j == 0 ? 1.0 - smoothstep(0.1, 0.34, along) : 0.0;
          float side = (at.x - floor(at.x + 0.5)) / along;
          v *= mix(1.0, exp(-side * side * 0.9) * min(0.52 / along, 3.0), single);
        }
        glow = burn(v, clamp(ago / uDeep, 0.0, 1.0)) * (0.9 + 0.2 * s.w) * (0.93 + 0.14 * noise(p.xz * vec2(1.3, 4.0) / uScale + uTime * vec2(0.1, 0.23)));
      }
      // The row itself, dark lamps and all, to both horizons
      float off = abs(ago) / steep, lod = max(0.0, log2(along / uRowSpan.y));
      vec2 row = rowNow(at.x, lod), wide = rowNow(at.x, lod + 5.0);
      glow += (vec3(1.7, 1.28, 0.74) * (row.x * 0.55 + row.y * 1.3) + vec3(0.016, 0.028, 0.044)) * exp(-off * off * 0.8)
        + vec3(1.0, 0.62, 0.24) * (0.4 * wide.x + wide.y) * 0.16 * exp(-off * 0.12);
      // Mist lies low on the water, and the light under it shows in it
      for (int i = 0; i < 4; i++) {
        float high = (0.35 + 1.25 * float(i * i) * 0.45 + 0.5 * float(i)) * uScale;
        vec3 q = uEye + d * (uEye.y - high) / -d.y;
        float drift = 0.55 + 0.9 * noise(q.xz * vec2(0.055, 0.03) / uScale + vec2(uTime * 0.018, float(i) * 3.7));
        mist += spread(vec2(q.x / uLamp + uFocus, uNow + q.z / uLine), (2.5 + 2.6 * float(i)) * uScale, all) * drift * exp(-high * 0.42 / uScale);
      }
      mist *= 0.036 / max(-d.y, 0.10) * uWoven;
    }

    // ---- the skin of water: a mirror, better the lower you look at it, with the least movement in it
    vec2 q = p.xz * 0.9 + uTime * vec2(0.05, 0.03);
    vec2 stir = vec2(noise(q) - noise(q + 5.2), noise(q + 9.7) - noise(q + 2.3)) * 0.0055 * near;
    vec3 r = reflect(d, normalize(vec3(stir.x + slope.x * 0.005, 1.0, stir.y + slope.y * 0.005)));
    r.y = abs(r.y) + 0.002;
    float grazing = pow(1.0 - clamp(-d.y, 0.0, 1.0), 4.0);
    float mirror = (0.16 + 0.80 * grazing) * (1.0 - 0.72 * smoothstep(0.25, 0.8, ridge));
    float light = dot(glow * uWoven + mist * 3.0, vec3(0.4, 0.5, 0.1));
    vec3 c = sky(normalize(r), uPixel, 0.0, 1.0) * mirror;
    // Stars lie still in it, drawn out a little, and only where it is dark
    vec3 still = vec3(d.x, -d.y, d.z);
    vec2 a = vec2(atan(d.x, -d.z) * sqrt(max(0.0, 1.0 - d.y * d.y)), asin(-d.y));
    c += vec3(0.62, 0.76, 1.0) * starry(a, 24.0, 0.10, uPixel, 2.2) * 0.35 * exp(-light * 60.0) * smoothstep(0.03, 0.12, still.y) * (1.0 - smoothstep(0.16, 0.30, still.y)) * (1.0 - smoothstep(0.1, 0.4, ridge));
    // The salt under it
    c += mix(vec3(0.0014, 0.0034, 0.0100), vec3(0.008, 0.016, 0.034), ridge) * (0.7 + 0.6 * s.w) * (1.0 + 0.5 * dot(slope, uDusk));
    c += glow * uWoven;
    if (uWoven > 0.0) c += spread(at, 3.2 * uScale, all) * (0.012 + 0.10 * ridge) * uWoven;

    // The machine's lantern on the water
    vec2 w = (p.xz - uCart.xy) / uCart.w;
    float pool = 1.0 / (1.0 + 1.3 * dot(w, w));
    c += uCart.z * pool * pool * vec3(0.52, 0.27, 0.095) * (0.05 + 0.42 * ridge + 0.05 * s.w) * (1.0 + 1.6 * dot(slope, -normalize(w + 1e-4)));
    // Distance takes the lake into the dusk
    c = mix(c, air(normalize(d.xz), 0.07) * 0.6, 1.0 - exp(-t * 0.0013 / max(1.0, uScale * 2.8)));
    gl_FragColor = vec4(c + mist, 1.0);
  }
`;

/** A lamp, near enough to be seen as one: a square that faces you. Its mirror image is drawn the same way. */
export const LAMP_VERTEX = /* glsl */ `
  precision highp float;
  ${LACE}
  attribute vec2 aPlace;   // lamps from the middle one, and lines back
  uniform float uMirror;
  uniform float uShow;
  uniform vec2 uReach;     // lamps to a side, and lines back, before the strip
  uniform float uAge;
  varying vec2 vAt;
  varying vec3 vLit;       // lit, warm, age
  varying float vRow;
  varying float vFade;
  vec2 line0(vec2 at) {
    vec2 uv = (at - vec2(uSpan[0].x, 0.0) + 0.5) / vec2(uSpan[0].y * uSpan[0].z, uSpan[0].w);
    return uv.x < 0.0 || uv.x > 1.0 || uv.y > 1.0 ? vec2(0.0) : textureLod(uSheet0, uv, 0.0).rg;
  }
  void main() {
    float lamp = floor(uFocus + 0.5) + aPlace.x;
    bool row = aPlace.y < 0.5;
    float line = row ? uNow : ceil(uNow) - aPlace.y;
    float back = uNow - line;
    vec2 v = row ? rowNow(lamp, 0.0) : (line < 0.0 ? vec2(0.0) : line0(vec2(lamp, line)));
    vLit = vec3(v, clamp(back / uAge, 0.0, 1.0));
    vRow = row ? 1.0 : 0.0;
    vAt = position.xy;
    float x = abs(aPlace.x);
    vFade = uShow * (row ? 1.0 - smoothstep(0.7, 1.0, x / (2.0 * uReach.x)) : (x < 20.5 ? 1.0 : (1.0 - smoothstep(0.75, 1.0, x / uReach.x)) * (1.0 - smoothstep(0.75, 1.0, aPlace.y / uReach.y))) * smoothstep(0.02, 0.3, back));
    float size = uLamp;
    float height = mix(0.05, 0.36, exp(-back * uLine * 2.2)) * size;
    vec4 eye = viewMatrix * vec4((lamp - uFocus) * uLamp, height * uMirror, -back * uLine, 1.0);
    if (!row && (v.x < 0.02 || line < 0.0)) vFade = 0.0;
    eye.xy += position.xy * size * 0.62;
    eye.z += 0.02 * size;
    gl_Position = vFade <= 0.0 ? vec4(0.0, 0.0, 2.0, 1.0) : projectionMatrix * eye;
  }
`;

export const LAMP_FRAGMENT = /* glsl */ `
  precision highp float;
  ${LACE}
  varying vec2 vAt;
  varying vec3 vLit;
  varying float vRow;
  varying float vFade;
  uniform float uMirror;
  uniform float uTime;
  void main() {
    float r = length(vAt) / 0.23;                   // 1 at the glass
    float edge = fwidth(r) * 1.2;
    float lit = vLit.x, warm = mix(0.42, 1.0, vLit.y) * mix(1.0, 0.45, vLit.z);
    vec3 gold = aged(clamp(0.62 * vLit.z + 0.30 * (1.0 - vLit.y), 0.0, 1.0));
    gold /= max(gold.r, 0.4);
    float inside = smoothstep(1.0 + edge, 1.0 - edge, r);
    float bulb = sqrt(max(0.0, 1.0 - r * r));
    vec3 c = vec3(0.0);
    float cover = 0.0;
    if (vRow > 0.5) {
      // Blown glass: a bright rim, a window of sky, and a wire that glows when lit
      float rim = pow(1.0 - bulb, 2.6) * inside;
      vec2 h = (vAt / 0.23 - vec2(-0.36, 0.42)) * vec2(1.0, 1.5);
      float shine = exp(-dot(h, h) * 26.0) * inside;
      c += vec3(0.10, 0.17, 0.27) * rim * (0.6 + 0.4 * vAt.y / 0.23) + vec3(0.42, 0.55, 0.75) * shine * 0.8;
      c += vec3(0.010, 0.018, 0.034) * inside;
      cover = inside * mix(0.42, 0.15, lit);
      vec2 w = vAt / 0.23;
      float wire = exp(-pow((abs(w.x) - 0.17) * 16.0, 2.0)) * smoothstep(0.42, 0.3, abs(w.y + 0.12)) + exp(-pow((w.y - 0.2 - 0.12 * cos(w.x * 26.0)) * 15.0, 2.0)) * smoothstep(0.26, 0.16, abs(w.x));
      c += wire * inside * mix(vec3(0.10, 0.075, 0.05), gold * 2.6 * warm, lit);
      c += lit * inside * gold * warm * (0.30 + 0.75 * exp(-r * r * 3.2) + 0.9 * rim);
      // The stem and its collar, down to the water
      float stem = smoothstep(0.016, 0.010, abs(vAt.x)) * step(vAt.y * uMirror * uMirror, -0.21) * smoothstep(-0.60, -0.58, vAt.y);
      float collar = smoothstep(0.078, 0.07, abs(vAt.x)) * smoothstep(0.036, 0.03, abs(vAt.y + 0.235));
      float metal = max(stem, collar);
      c = mix(c, vec3(0.20, 0.115, 0.045) * (0.25 + 0.9 * smoothstep(-0.05, 0.05, vAt.x + 0.02)) * (0.35 + 1.6 * lit * warm * exp(-(abs(vAt.y) - 0.2) * 6.0)), metal);
      cover = max(cover, metal);
    } else {
      // A lamp of an earlier moment: only its light is left
      c += lit * gold * warm * (1.5 * exp(-r * r * 9.0) + 0.22 * inside * (0.35 + pow(1.0 - bulb, 2.0) * 1.6));
    }
    float halo = max(0.0, 1.0 - length(vAt));
    c += lit * gold * warm * pow(halo, 3.0) * (vRow > 0.5 ? 0.34 : 0.15);
    float dim = uMirror < 0.0 ? 0.34 : 1.0;
    gl_FragColor = vec4(c * dim, cover * (uMirror < 0.0 ? 0.5 : 1.0)) * vFade;
  }
`;
