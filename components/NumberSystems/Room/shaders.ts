/** At most this many arrows on the sheet: one for each digit of the longest row, and a few to spare */
export const ARROWS = 40;
const PANELS = 6;

export const PLAIN_VERTEX = /* glsl */ `
  varying vec2 vUv;
  void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }
`;

/** Crumpled foil that repeats: the slope of its wrinkles, its height, and fine grain. Made once. */
export const FOIL_BAKE = /* glsl */ `
  varying vec2 vUv;
  float hash(vec2 p) {
    uvec2 q = uvec2(ivec2(p)) * uvec2(1597334673u, 3812015801u);
    uint n = (q.x ^ q.y) * 1597334673u;
    n ^= n >> 15;
    return float(n * 2798796415u >> 8) / 16777216.0;
  }
  float noise(vec2 p, float turn) {
    vec2 i = floor(p), f = fract(p);
    f = f * f * f * (f * (f * 6.0 - 15.0) + 10.0);
    vec2 a = mod(i, turn), b = mod(i + 1.0, turn);
    return mix(mix(hash(a), hash(vec2(b.x, a.y)), f.x), mix(hash(vec2(a.x, b.y)), hash(b), f.x), f.y);
  }
  float crumple(vec2 uv) {
    vec2 warp = vec2(noise(uv * 5.0 + 7.0, 5.0), noise(uv * 5.0 + 31.0, 5.0)) * 0.16;
    float h = 0.0, size = 1.0, turn = 6.0;
    for (int k = 0; k < 5; k++) {
      // Creases where the noise crosses the middle
      h += size * abs(noise((uv + warp) * turn + float(k) * 17.0, turn) * 2.0 - 1.0);
      size *= 0.52; turn *= 2.0;
    }
    return h;
  }
  void main() {
    float e = 1.0 / 1024.0;
    float h = crumple(vUv);
    vec2 slope = vec2(crumple(vUv + vec2(e, 0.0)) - h, crumple(vUv + vec2(0.0, e)) - h) / e;
    gl_FragColor = vec4(slope * 0.06, h, noise(vUv * 256.0, 256.0) * 0.6 + noise(vUv * 128.0 + 5.0, 128.0) * 0.4);
  }
`;

/** The two lights of the room, shared by the screen and the things beside it */
const LIGHT = /* glsl */ `
  uniform vec3 uLamp, uFlame; // the light that is carried past, and the candle
  uniform vec2 uGlow; // how bright they are
  const vec3 WARM = vec3(1.0, 0.72, 0.42);
  const vec3 CANDLE = vec3(1.0, 0.58, 0.24);
  float spread(float nh, float a) { float a2 = a * a, d = nh * nh * (a2 - 1.0) + 1.0; return a2 / (3.1416 * d * d); }
  vec3 shine(vec3 p, vec3 n, vec3 v, vec3 f0, float a, vec3 to, vec3 paint) {
    vec3 l = to - p;
    float far = dot(l, l);
    l /= sqrt(far);
    float nl = max(dot(n, l), 0.0), nv = max(dot(n, v), 0.05);
    vec3 h = normalize(l + v);
    vec3 f = f0 + (1.0 - f0) * pow(1.0 - max(dot(v, h), 0.0), 5.0);
    float bend = 0.25 / mix(nl + nv, 2.0 * nl * nv + 0.02, 0.5);
    return paint * nl * f * min(spread(max(dot(n, h), 0.0), a) * bend * 2.0, 5.5) / (0.4 + far);
  }
  vec3 wash(vec3 p, vec3 n, vec3 to, vec3 paint) {
    vec3 l = to - p;
    float far = dot(l, l);
    return paint * max(dot(n, l) / sqrt(far), 0.0) / (0.4 + far);
  }
`;

export const SCENE_VERTEX = /* glsl */ `
  varying vec3 vRay;
  varying float vHigh;
  uniform mat4 uUnproject;
  void main() {
    vec4 far = uUnproject * vec4(position.xy, 1.0, 1.0);
    vRay = far.xyz / far.w;
    vHigh = position.y;
    gl_Position = vec4(position.xy, 0.0, 1.0);
  }
`;

export const SCENE_FRAGMENT = /* glsl */ `
  precision highp float;
  precision highp int;
  varying vec3 vRay;
  varying float vHigh;
  uniform float uHush; // quiet behind the title when the whole view is full of leaves
  uniform vec3 uEye;
  uniform float uPixel; // size of a pixel at distance 1
  uniform float uTime;
  uniform vec4 uScreen; // panels, half the height, cosine and sine of the fold
  uniform vec2 uRoom; // heights and depths: the floor, the wall
  uniform sampler2D uFoil;
  uniform highp sampler2D uSheet; // at each place: its number, its digits, the colour of its dragon, and when that arrives
  uniform vec4 uWindow; // lower left place, and columns and rows
  uniform vec3 uCentre; // the place in the middle of the sheet, and the size of one leaf
  uniform vec4 uLaid; // numbers below x are laid, one dragon holds y, dragons that arrive before z lie round it, w is how dark they are
  uniform float uHome; // digits that are laid in yellow gold
  uniform vec4 uFly; // the numbers from x up to y are in the air, z above the sheet. Dragons of arrival w fly if w ≥ 0.
  uniform vec4 uDrift; // how far from their places, how far turned, and how much they shimmer
  uniform vec2 uPivot;
  uniform vec4 uArrow[${ARROWS}];
  uniform float uInk[${ARROWS}]; // how much of each arrow is drawn
  uniform int uArrows;
  uniform vec4 uRing; // the chosen place, how clearly, and its size in pixels
  uniform vec3 uVase; // where it stands on the floor, and how wide
  ${LIGHT}

  float hash(float n) { return fract(sin(mod(n, 6173.0) * 12.9898 + 4.1) * 43758.5453); }
  vec2 hash2(float n) { return vec2(hash(n), hash(n + 57.3)); }

  /** Foil at a fixed sharpness: 'span' is how much of it one pixel covers */
  vec4 foilAt(vec2 uv, float span) { return textureLod(uFoil, uv, log2(max(span * 1024.0, 1.0))); }

  struct Leaf { vec3 f0; float cover; vec2 tilt; float rough; float dim; };

  const vec3 LEAVES[4] = vec3[4](vec3(1.00, 0.69, 0.25), vec3(1.00, 0.56, 0.22), vec3(0.96, 0.78, 0.33), vec3(1.00, 0.80, 0.45));
  const vec3 ROUND[5] = vec3[5](vec3(0.52, 0.34, 0.20), vec3(0.70, 0.74, 0.78), vec3(0.80, 0.27, 0.12), vec3(0.20, 0.44, 0.33), vec3(0.24, 0.32, 0.58));

  bool lies(vec4 c) { return c.x >= 0.0 && (c.x < uLaid.x || (c.x >= uLaid.y && c.w < uLaid.z)); }
  bool flies(vec4 c) { return uFly.w < 0.0 ? c.x >= uFly.x && c.x < uFly.y : c.x >= uLaid.y && c.w == uFly.w; }

  /** What lies on the sheet at q, measured in leaves. 'px' is how many leaves one pixel spans. */
  Leaf leafAt(vec2 q, float px, bool air) {
    vec2 low = floor(q);
    Leaf made = Leaf(vec3(0.0), 0.0, vec2(0.0), 0.3, 1.0);
    float near = smoothstep(0.16, 0.05, px); // are single leaves seen?
    float close = smoothstep(0.045, 0.012, px); // are their wrinkles?
    vec4 cells[4];
    vec2 at[4];
    for (int k = 0; k < 4; k++) {
      at[k] = low + vec2(k & 1, k >> 1);
      vec2 w = at[k] - uWindow.xy;
      bool inside = all(greaterThanEqual(w, vec2(0.0))) && all(lessThan(w, uWindow.zw));
      cells[k] = inside ? texelFetch(uSheet, ivec2(w), 0) : vec4(-1.0);
    }
    // Later leaves lie on earlier ones
    for (int a = 0; a < 3; a++) for (int b = 0; b < 3 - a; b++) if (cells[b].x > cells[b + 1].x) {
      vec4 c = cells[b]; cells[b] = cells[b + 1]; cells[b + 1] = c;
      vec2 p = at[b]; at[b] = at[b + 1]; at[b + 1] = p;
    }
    for (int k = 0; k < 4; k++) {
      vec4 c = cells[k];
      if (air ? !flies(c) : !lies(c)) continue;
      vec2 d = q - at[k];
      vec2 seed = hash2(c.x);
      vec4 foil = vec4(0.0);
      float torn = 0.0;
      if (close > 0.0) {
        vec2 turned = seed.x > 0.5 ? d.yx * vec2(1.0, -1.0) : d;
        foil = foilAt(turned * 0.42 + seed * 7.0, px * 0.42);
        float rag = foilAt((q + seed.yx * 3.0) * 0.23, px * 0.23).z + foil.w * 0.25;
        torn = close * (rag - 1.05) * 0.055;
      }
      vec2 off = d - (seed - 0.5) * 0.03 * close;
      float in_ = 0.5 + 0.035 * close + 0.36 * px - max(abs(off.x), abs(off.y)) - torn;
      float cover = clamp(in_ / px + 0.5, 0.0, 1.0);
      if (close > 0.0) cover *= 1.0 - close * smoothstep(0.935, 0.965, foil.w) * smoothstep(0.17, 0.02, in_);
      if (cover <= 0.0) continue;

      float age = c.y;
      bool other = c.x >= uLaid.y && uLaid.y > 1.5;
      int shade = age < 2.5 ? int(age) - 1 : int(mod(uHome - age, 4.0));
      vec3 f0 = other ? ROUND[int(c.z)] : LEAVES[shade];
      // Groups of 2⁴, 2⁷ and 2¹⁰ numbers are themselves small dragons. Each was laid at a breath of its own.
      vec2 tilt = (hash2(floor(c.x / 16.0) + 11.0) - 0.5) * 0.08 + (hash2(floor(c.x / 128.0) + 23.0) - 0.5) * 0.17 + (hash2(floor(c.x / 1024.0) + 37.0) - 0.5) * 0.16;
      // Most leaves lie flat. One in ten or so does not, and flashes at its own moment.
      tilt += (seed - 0.5) * mix(0.05, 0.085, near) + (hash2(c.x + 91.0) - 0.5) * 0.42 * step(0.90, hash(c.x + 5.0)) * (1.0 - close);
      f0 *= 0.90 + 0.20 * hash(floor(c.x / 128.0) + 3.0) - 0.22 * seed.y * seed.y;
      float rough = 0.24;
      float dim = 1.0;
      if (close > 0.0) {
        tilt += close * (foil.xy * 0.085 + foilAt(d * 1.3 + seed.yx * 5.0, px * 1.3).xy * 0.05);
        // The edge lifts a little, and the leaf beneath is in its shade
        vec2 side = abs(off.x) > abs(off.y) ? vec2(sign(off.x), 0.0) : vec2(0.0, sign(off.y));
        tilt += side * close * 0.30 * smoothstep(0.075, 0.0, in_);
        rough = mix(rough, 0.22 + 0.10 * foil.w, close);
      }
      // A hair's breadth of shade along each seam
      float seam = smoothstep(0.02 + px * 0.9, 0.0, in_ - 0.3 * px);
      dim *= 1.0 - seam * mix(0.27, 0.34, near) * smoothstep(0.55, 0.22, px);
      if (other) { dim *= 0.66 * (1.0 - 0.86 * uLaid.w); cover *= 1.0 - 0.66 * uLaid.w; }
      made.cover = 1.0 - (1.0 - made.cover) * (1.0 - cover);
      float part = cover / made.cover; // how much of what is seen here is this leaf
      made.f0 = mix(made.f0, f0, part);
      made.tilt = mix(made.tilt, tilt, part);
      made.rough = mix(made.rough, rough, part);
      made.dim = mix(made.dim, dim, part);
    }
    return made;
  }

  float coverAt(vec2 q) {
    vec2 w = floor(q + 0.5) - uWindow.xy;
    if (any(lessThan(w, vec2(0.0))) || any(greaterThanEqual(w, uWindow.zw))) return 0.0;
    return flies(texelFetch(uSheet, ivec2(w), 0)) ? 1.0 : 0.0;
  }

  /** Where a ray meets the folded screen: distance, along the sheet, up it, and which way the panel faces */
  vec4 fold(vec3 from, vec3 ray) {
    vec4 best = vec4(1e9, 0.0, 0.0, 0.0);
    float n = uScreen.x, c = uScreen.z, s = uScreen.w;
    for (int i = 0; i < ${PANELS}; i++) {
      float k = float(i);
      if (k >= n) break;
      float way = mod(k, 2.0) < 0.5 ? 1.0 : -1.0;
      vec3 face = vec3(-s * way, 0.0, c);
      vec3 foot = vec3((k - 0.5 * n) * c, 0.0, way > 0.0 ? -0.5 * s : 0.5 * s);
      float t = dot(foot - from, face) / dot(ray, face);
      if (t <= 0.0 || t >= best.x) continue;
      vec3 p = from + ray * t;
      float along = (p.x - foot.x) / c;
      float slackL = k < 0.5 ? 0.03 : 0.0001, slackR = k > n - 1.5 ? 0.03 : 0.0001;
      if (along < -slackL || along > 1.0 + slackR) continue;
      best = vec4(t, along + k - 0.5 * n, p.y, way);
    }
    return best;
  }

  /** The dark room as a polished thing sees it */
  vec3 surroundings(vec3 r, float rough) {
    vec3 to = normalize(uLamp);
    float lobe = mix(26.0, 5.0, smoothstep(0.05, 0.4, rough));
    vec3 c = vec3(0.016, 0.011, 0.009) + vec3(0.03, 0.017, 0.009) * smoothstep(0.1, -0.9, r.y);
    c += WARM * uGlow.x * 0.018 * exp(-lobe * (1.0 - dot(r, to)));
    c += vec3(0.120, 0.088, 0.058) * exp(-3.0 * (1.0 - dot(r, normalize(vec3(0.8, 0.25, 0.6)))));
    return c;
  }
  /** The candle as a small mirror image */
  vec3 glint(vec3 p, vec3 r, vec3 flame, vec3 paint, float blur) {
    vec3 to = flame - p;
    float along = max(dot(to, r), 0.0);
    vec3 miss = to - r * along;
    miss.y = miss.y > 0.0 ? miss.y * 0.34 : miss.y * 0.75;
    float d2 = dot(miss, miss) / (blur * blur);
    return paint * exp(-d2);
  }

  float segment(vec2 p, vec2 a, vec2 b) { vec2 v = b - a; return length(p - a - v * clamp(dot(p - a, v) / max(dot(v, v), 1e-6), 0.0, 1.0)); }

  /** The screen itself, seen along 'ray' from far off or close to */
  vec4 screen(vec3 from, vec3 ray, bool rough_) {
    vec4 hit = fold(from, ray);
    if (hit.x > 1e8) return vec4(0.0);
    float pw = hit.x * uPixel * (rough_ ? 2.2 : 1.05);
    vec2 s = hit.yz;
    vec2 half_ = vec2(uScreen.x * 0.5, uScreen.y);
    vec2 border = half_ - abs(s);
    float body = clamp(border.x / pw + 0.5, 0.0, 1.0) * clamp(border.y / pw + 0.5, 0.0, 1.0);
    if (body <= 0.0) return vec4(0.0);
    vec3 p = from + ray * hit.x;
    vec3 face = vec3(-uScreen.w * hit.w, 0.0, uScreen.z), side = vec3(uScreen.z, 0.0, uScreen.w * hit.w);
    vec3 v = -ray;
    float cell = uCentre.z, px = pw / cell;
    vec2 q = s / cell + uCentre.xy;

    // Lacquer: many thin coats, rubbed till they mirror
    vec4 swell = foilAt(s * 0.11, pw * 0.11);
    vec3 n = normalize(face + side * (swell.x * 0.006) + vec3(0.0, 1.0, 0.0) * swell.y * 0.006);
    vec3 r = reflect(ray, n);
    float fresnel = 0.045 + 0.955 * pow(1.0 - max(dot(n, v), 0.0), 5.0);
    vec3 deep = vec3(0.0036, 0.0008, 0.0007) * (0.7 + 0.5 * swell.z);
    vec3 under = wash(p, n, uLamp, WARM * uGlow.x) * deep * 1.3 + wash(p, n, uFlame, CANDLE * uGlow.y) * deep;
    under += fresnel * (surroundings(r, 0.1) * 1.2 + glint(p, r, uFlame, CANDLE * 2.6 * uGlow.y, 0.019) + glint(p, r, uFlame, CANDLE * 0.07 * uGlow.y, 0.5) + glint(p, r, uLamp, WARM * 0.05 * uGlow.x, 0.34));

    // Shade of what is in the air
    float shade = 0.0;
    if (uFly.z > 0.0005 && !rough_) {
      vec3 l = normalize(uLamp - p);
      vec2 slip = vec2(dot(l, side), l.y) / max(dot(l, face), 0.25) * uFly.z / cell;
      vec2 c = q + slip * 0.55 - uDrift.xy - uPivot;
      float co = cos(uDrift.z), si = sin(uDrift.z);
      c = vec2(co * c.x + si * c.y, co * c.y - si * c.x) + uPivot;
      float soft = uFly.z / cell * 0.14 + 0.06;
      for (int k = 0; k < 8; k++) { float a = float(k) * 2.4; shade += coverAt(c + soft * sqrt((float(k) + 0.5) / 8.0) * vec2(cos(a), sin(a))); }
      shade = shade / 8.0 * 0.62;
    }
    vec3 colour = under * (1.0 - shade);

    Leaf leaf = leafAt(q, px, false);
    vec2 hem = border - 0.028; // the leaf stops at the frame
    leaf.cover *= clamp(min(hem.x, hem.y) / pw + 0.5, 0.0, 1.0);
    if (leaf.cover > 0.0) {
      vec4 broad = foilAt(s * 0.37 + 0.31, pw * 0.37);
      vec4 creased = foilAt(s * 1.3 + 0.17, pw * 1.3);
      float whole = smoothstep(0.03, 0.14, px); // from afar the wrinkles run on from leaf to leaf
      vec2 tilt = leaf.tilt + broad.xy * 0.045 + creased.xy * 0.040 * whole;
      vec3 m = normalize(face + side * tilt.x + vec3(0.0, 1.0, 0.0) * tilt.y);
      vec3 gold = shine(p, m, v, leaf.f0, leaf.rough, uLamp, WARM * uGlow.x) + shine(p, m, v, leaf.f0, leaf.rough + 0.05, uFlame, CANDLE * uGlow.y);
      vec3 k = reflect(ray, m);
      gold += leaf.f0 * surroundings(k, leaf.rough) * 2.1;
      gold += leaf.f0 * leaf.f0 * (wash(p, m, uLamp, WARM * uGlow.x) + wash(p, m, uFlame, CANDLE * uGlow.y)) * 0.03;
      colour = mix(colour, gold * leaf.dim * (1.0 - shade), leaf.cover);
    }
    // Creases, and the frame of polished lacquer with a thread of gold
    float crease = abs(fract(s.x + 0.5 * uScreen.x + 0.5) - 0.5);
    if (uScreen.x > 1.5 && border.x > 0.5) colour *= 1.0 - 0.72 * (1.0 - smoothstep(0.0, pw + 0.006, crease));
    float rim = min(border.x, border.y);
    if (rim < 0.028 + pw) {
      float in_ = clamp((0.028 - rim) / pw + 0.5, 0.0, 1.0);
      vec2 out_ = border.x < border.y ? vec2(sign(s.x), 0.0) : vec2(0.0, sign(s.y));
      vec3 b = normalize(face + (side * out_.x + vec3(0.0, 1.0, 0.0) * out_.y) * (rim - 0.014) * -50.0);
      vec3 wood = vec3(0.010, 0.004, 0.003) + shine(p, b, v, vec3(0.06), 0.22, uLamp, WARM * uGlow.x) + 0.06 * surroundings(reflect(ray, b), 0.15);
      float line = 1.0 - smoothstep(0.0035, 0.0035 + pw, abs(rim - 0.0255));
      wood += line * shine(p, face, v, LEAVES[0], 0.45, uLamp, WARM * uGlow.x) * 0.55;
      colour = mix(colour, wood, in_);
    }

    if (!rough_) {
      // Arrows of mother-of-pearl, each let into a groove
      float ink = 0.0, groove = 0.0;
      vec2 run = vec2(0.0);
      for (int k = 0; k < uArrows; k++) {
        if (uInk[k] <= 0.0) continue;
        vec2 a = uArrow[k].xy, whole = uArrow[k].zw - a;
        float size = length(whole), done = size * min(uInk[k], 1.0);
        vec2 way = whole / max(size, 1e-4);
        float wide = max(0.034, 1.15 * px), head = min(max(0.17, 7.5 * px), 0.45 * size);
        vec2 b = a + way * done;
        vec2 rel = q - b;
        float back = -dot(rel, way), off = abs(dot(rel, vec2(-way.y, way.x)));
        float d = segment(q, a, b - way * head * 0.8) - wide;
        d = min(d, max(off - back * 0.42, back - head));
        float here = clamp(0.5 - d / px, 0.0, 1.0);
        groove = max(groove, clamp(0.5 - (d - max(0.022, 1.3 * px)) / px, 0.0, 1.0));
        if (here > ink) { ink = here; run = way; }
      }
      if (uRing.z > 0.0) {
        float d = abs(length(q - uRing.xy) - max(0.0, uRing.w * px)) - max(0.028, 1.05 * px);
        groove = max(groove, uRing.z * clamp(0.5 - (d - max(0.02, 1.4 * px)) / px, 0.0, 1.0));
        ink = max(ink, uRing.z * clamp(0.5 - d / px, 0.0, 1.0));
      }
      if (groove > 0.0) {
        colour = mix(colour, vec3(0.006, 0.003, 0.003), groove * 0.88);
        float hue = dot(q, vec2(0.21, 0.13)) / max(1.0, 14.0 * px) + dot(r, vec3(3.0, 2.0, 0.0)) + run.x;
        vec3 pearl = 0.62 + 0.30 * cos(6.283 * (hue + vec3(0.0, 0.33, 0.62)));
        colour = mix(colour, (pearl * 0.55 + 0.42) * 1.05, ink);
      }

      // What is in the air is seen in the same way, on a sheet lifted towards the viewer
      if (uFly.z >= 0.0) {
        vec4 up = fold(from - vec3(0.0, 0.0, uFly.z), ray);
        if (up.x < 1e8) {
          vec2 c = up.yz / cell + uCentre.xy - uDrift.xy - uPivot;
          float co = cos(uDrift.z), si = sin(uDrift.z);
          c = vec2(co * c.x + si * c.y, co * c.y - si * c.x) + uPivot;
          Leaf fly = leafAt(c, up.x * uPixel * 1.05 / cell, true);
          if (fly.cover > 0.0) {
            vec3 at = from + ray * up.x;
            float beat = uDrift.w;
            vec2 wave = beat * vec2(sin(at.x * 7.0 + uTime * 3.1 + at.y * 3.0), cos(at.y * 8.0 - uTime * 2.6 + at.x * 2.0)) * 0.13;
            vec2 tilt = fly.tilt + wave + beat * vec2(0.0, 0.10);
            vec3 m = normalize(face + side * tilt.x + vec3(0.0, 1.0, 0.0) * tilt.y);
            vec3 gold = shine(at, m, v, fly.f0, fly.rough, uLamp, WARM * uGlow.x) + shine(at, m, v, fly.f0, fly.rough + 0.05, uFlame, CANDLE * uGlow.y);
            gold += fly.f0 * surroundings(reflect(ray, m), fly.rough) * 1.6;
            gold += fly.f0 * fly.f0 * wash(at, m, uLamp, WARM * uGlow.x) * 0.055;
            vec2 stop = half_ - 0.028 - abs(up.yz);
            colour = mix(colour, gold * fly.dim * (1.0 + 0.15 * beat), fly.cover * clamp(min(stop.x, stop.y) / pw + 0.5, 0.0, 1.0));
          }
        }
      }
    }
    return vec4(colour, body);
  }

  /** Quiet plaster behind, with the soft shade of the screen on it */
  vec3 wallAt(vec3 p) {
    vec4 rough = foilAt(p.xy * 0.13, 0.13 * 14.0 * uPixel);
    vec4 fine = foilAt(p.xy * 0.9, 0.9 * 14.0 * uPixel);
    vec3 n = normalize(vec3((rough.xy * 0.05 + fine.xy * 0.035), 1.0));
    vec3 tone = vec3(0.120, 0.098, 0.080) * (0.80 + 0.22 * rough.z);
    vec3 c = wash(p, n, uLamp, WARM * uGlow.x) * 0.34 + wash(p, n, uFlame, CANDLE * uGlow.y) * 0.8;
    c += vec3(0.0035, 0.0045, 0.0080);
    vec2 past = abs(p.xy - vec2(0.35, -0.25)) - vec2(uScreen.x * 0.5 * uScreen.z, uScreen.y);
    float d = length(max(past, 0.0)) + min(max(past.x, past.y), 0.0);
    return tone * c * mix(0.22, 1.0, smoothstep(-0.28, 0.55, d));
  }

  vec3 floorAt(vec3 p, vec3 ray, float t) {
    // Long boards that run along the wall
    float board = p.z / 0.52;
    float row = floor(board);
    float px = t * uPixel / 0.52 / max(-ray.y, 0.05);
    float joint = abs(fract(board) - 0.5);
    float butt = abs(fract(p.x / 3.3 + hash(row)) - 0.5);
    vec2 grain = vec2(p.x * 0.10 + hash(row + 9.0) * 5.0, p.z * 1.3);
    vec4 wood = textureGrad(uFoil, grain, vec2(t * uPixel * 0.1, 0.0), vec2(0.0, t * uPixel * 1.3 / max(-ray.y, 0.05)));
    vec3 tone = vec3(0.105, 0.048, 0.024) * (0.62 + 0.30 * hash(row + 2.0)) * (0.55 + 0.50 * wood.z);
    float gap = smoothstep(0.486 - px, 0.5, joint) + (1.0 - smoothstep(0.0, 0.0022 + t * uPixel * 0.3, butt)) * 0.7;
    vec3 n = normalize(vec3(wood.x * 0.006, 1.0, wood.y * 0.020));
    vec3 v = -ray;
    // Close to the foot of the screen it is dark
    vec4 foot = fold(vec3(p.x, 0.0, p.z + 20.0), vec3(0.0, 0.0, -1.0));
    float before = foot.x < 1e8 ? foot.x - 20.0 : 9.0; // how far in front of the screen
    float shade = foot.x < 1e8 ? smoothstep(-0.02, 0.5, before) * 0.85 + 0.15 : 1.0;
    float vase = length((p.xz - uVase.xy) / uVase.z);
    shade *= 1.0 - 0.85 * exp(-vase * vase * 0.75);
    vec3 c = tone * (wash(p, n, uLamp, WARM * uGlow.x) * 0.9 + wash(p, n, uFlame, CANDLE * uGlow.y) * 1.5 + vec3(0.010, 0.011, 0.016)) * shade;
    // The polish gives back the screen, dimly and a little smeared
    float fresnel = 0.05 + 0.95 * pow(1.0 - max(dot(n, v), 0.0), 5.0);
    vec3 seen = vec3(0.0);
    for (int k = 0; k < 3; k++) {
      float j = (float(k) - 1.0 + wood.w * 0.9 - 0.45) * 0.020;
      vec3 r = reflect(ray, normalize(n + vec3(0.0, 0.0, j)));
      vec4 s = screen(p, r, true);
      float reach = (uRoom.y - p.z) / min(r.z, -1e-3);
      vec3 w = r.z < -1e-3 ? wallAt(p + r * reach) : vec3(0.004);
      seen += mix(w, s.rgb, s.a) + glint(p, r, uFlame, CANDLE * 4.0 * uGlow.y, 0.07);
    }
    c += seen / 3.0 * min(fresnel * 1.7, 0.55);
    return c * (1.0 - 0.75 * clamp(gap, 0.0, 1.0));
  }

  void main() {
    vec3 ray = normalize(vRay);
    vec3 from = uEye;
    vec4 s = screen(from, ray, false);
    vec3 colour = s.rgb;
    if (s.a < 1.0) {
      float down = (uRoom.x - from.y) / ray.y, back = (uRoom.y - from.z) / ray.z;
      bool ground = ray.y < 0.0 && down < back;
      float t = ground ? down : back;
      vec3 p = from + ray * t;
      vec3 behind = ground ? floorAt(p, ray, t) : wallAt(p);
      // A plain skirting where they meet
      if (!ground) behind *= mix(0.30, 1.0, smoothstep(0.0, 0.006, p.y - uRoom.x - 0.16)) * (1.0 - 0.6 * (1.0 - smoothstep(0.0, 0.05, p.y - uRoom.x)));
      colour = mix(behind, colour, s.a);
    }
    colour *= 1.0 - uHush * 0.88 * smoothstep(0.34, 0.66, vHigh);
    gl_FragColor = vec4(max(colour, 0.0), 1.0);
  }
`;

/** Vase, branch and candle: painted by corner */
export const THING_VERTEX = /* glsl */ `
  attribute vec3 aPaint;
  attribute vec2 aStuff; // how shiny, and how much light comes through
  uniform vec2 uMirror; // 1 for the image in the floor, and the height of the floor
  varying vec3 vAt, vFace, vPaint;
  varying vec2 vStuff;
  void main() {
    vAt = (modelMatrix * vec4(position, 1.0)).xyz;
    vFace = mat3(modelMatrix) * normal;
    vPaint = aPaint;
    vStuff = aStuff;
    vec3 seen = vAt;
    if (uMirror.x > 0.5) seen.y = 2.0 * uMirror.y - seen.y;
    gl_Position = projectionMatrix * viewMatrix * vec4(seen, 1.0);
  }
`;
export const THING_FRAGMENT = /* glsl */ `
  varying vec3 vAt, vFace, vPaint;
  varying vec2 vStuff;
  uniform vec3 uEye;
  uniform vec2 uMirror;
  ${LIGHT}
  void main() {
    vec3 v = normalize(uEye - vAt), n = normalize(vFace);
    if (dot(n, v) < 0.0) n = -n;
    vec3 c = vPaint * (wash(vAt, n, uLamp, WARM * uGlow.x) + wash(vAt, n, uFlame, CANDLE * uGlow.y) * 1.3);
    c += vPaint * vStuff.y * (wash(vAt, -n, uLamp, WARM * uGlow.x) + wash(vAt, -n, uFlame, CANDLE * uGlow.y));
    c += vPaint * vec3(0.016, 0.018, 0.026) * (0.6 + 0.4 * n.y);
    float a = mix(0.7, 0.14, vStuff.x);
    c += vStuff.x * (shine(vAt, n, v, vec3(0.05), a, uLamp, WARM * uGlow.x) + shine(vAt, n, v, vec3(0.05), a, uFlame, CANDLE * uGlow.y));
    c += vStuff.x * 0.10 * pow(1.0 - max(dot(n, v), 0.0), 4.0) * vec3(0.10, 0.08, 0.07);
    float a_ = uMirror.x > 0.5 ? 0.30 * exp(-2.2 * (vAt.y - uMirror.y)) : 1.0;
    gl_FragColor = vec4(c, a_);
  }
`;

export const FLAME_VERTEX = /* glsl */ `
  varying vec2 vUv;
  uniform vec2 uSize;
  void main() {
    vUv = uv * 2.0 - 1.0;
    vec4 at = modelViewMatrix * vec4(0.0, 0.0, 0.0, 1.0);
    at.xy += position.xy * uSize;
    gl_Position = projectionMatrix * at;
  }
`;
export const FLAME_FRAGMENT = /* glsl */ `
  varying vec2 vUv;
  uniform float uTime;
  void main() {
    vec2 p = vUv * vec2(8.0, 8.0);
    p.x += 0.10 * sin(uTime * 2.3 + p.y) * smoothstep(-1.0, 2.0, p.y);
    // A drop: round below, drawn to a point above
    float y = clamp((p.y + 1.0) / 2.9, 0.0, 1.0);
    float wide = 0.50 * sqrt(y + 0.02) * pow(1.0 - y, 0.75) * 1.75;
    float d = abs(p.x) / max(wide, 1e-3);
    float in_ = smoothstep(1.0, 0.55, d) * step(-1.0, p.y) * step(p.y, 1.9);
    vec3 c = mix(vec3(1.0, 0.45, 0.10), vec3(1.0, 0.82, 0.50), smoothstep(1.0, 0.2, d)) * in_ * mix(0.35, 2.4, smoothstep(0.02, 0.4, y));
    c += vec3(0.05, 0.08, 0.20) * in_ * smoothstep(0.25, 0.0, y);
    float r = length(vUv);
    c += vec3(1.0, 0.45, 0.16) * 0.10 * pow(max(1.0 - r, 0.0), 3.0);
    gl_FragColor = vec4(c, 1.0);
  }
`;

/** Loose flecks of gold in the air. They turn as they sink, and flash when they face the light. */
export const FLECK_VERTEX = /* glsl */ `
  attribute vec3 aSeed;
  uniform float uTime, uRows, uWide;
  uniform vec3 uBox;
  varying float vGlow;
  void main() {
    float t = uTime * (0.012 + 0.020 * aSeed.x);
    vec3 p = vec3(aSeed.y, fract(aSeed.z - t), aSeed.x) - 0.5;
    p.x += 0.03 * sin(uTime * 0.3 + aSeed.z * 40.0);
    p = p * uBox + vec3(0.0, 0.0, 1.3);
    vec4 at = modelViewMatrix * vec4(p, 1.0);
    gl_Position = projectionMatrix * at;
    gl_PointSize = clamp(uRows * uWide * (0.5 + aSeed.x) / -at.z, 1.5, 9.0);
    float face = sin(uTime * (0.6 + 1.3 * aSeed.y) + aSeed.z * 50.0);
    vGlow = (0.10 + 0.90 * pow(max(face, 0.0), 10.0)) * smoothstep(0.0, 0.12, fract(aSeed.z - t)) * smoothstep(1.0, 0.88, fract(aSeed.z - t));
  }
`;
export const FLECK_FRAGMENT = /* glsl */ `
  varying float vGlow;
  uniform float uShow;
  void main() {
    vec2 p = gl_PointCoord - 0.5;
    float d = abs(p.x) * 0.9 + abs(p.y) * 1.25;
    gl_FragColor = vec4(vec3(1.0, 0.66, 0.26) * vGlow * uShow * smoothstep(0.5, 0.30, d), 1.0);
  }
`;
