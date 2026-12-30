/** What the room is lit by, and what every surface needs to know */
const COMMON = /* glsl */ `
  precision highp float;
  uniform vec3 uEye;
  uniform mat3 uLook;      // right, up and ahead of the camera
  uniform float uTan, uPixel, uClock, uShow;
  uniform float uThread;   // where the thread of light meets the number line
  uniform float uDrop;     // how high its lower end is, before it has reached the floor
  uniform float uLit;      // 0 to 1: how bright it is

  const vec3 GLOW = vec3(1.0, 0.87, 0.68);

  // A lamp behind silk, bright in the middle and soft at the rim. q is 1 at its edge.
  float silk(vec2 q, float blur) {
    float l = length(q), e = 0.10 + 0.55 * blur;
    return smoothstep(1.0 + e, 1.0 - e, l) * (0.45 + 0.75 * exp(-2.2 * l * l)) / (1.0 + 1.5 * blur);
  }
  // A dark studio: one round lamp above and in front, a tall cool one to the left, a low warm one behind.
  // blur 0 is what a polished surface shows, 1 a satin one.
  vec3 room(vec3 d, float blur) {
    vec3 c = mix(vec3(0.003, 0.004, 0.007), vec3(0.015, 0.018, 0.027), smoothstep(-0.2, 0.9, d.y));
    float key = dot(d, normalize(vec3(-0.45, 0.47, 0.76)));
    if (key > 0.0) {
      vec3 v = d / key;
      vec2 q = vec2(dot(v, vec3(0.860, 0.0, 0.509)), dot(v, vec3(-0.239, -0.883, 0.404)));
      c += vec3(1.0, 0.95, 0.88) * 5.2 * silk(q / vec2(0.40, 0.33), blur);
    }
    if (d.x < -0.02) c += vec3(0.36, 0.56, 1.0) * 1.3 * silk((d.yz / -d.x - vec2(0.55, 0.10)) / vec2(0.75, 0.13), blur);
    if (d.z < -0.02) c += vec3(1.0, 0.66, 0.44) * 1.1 * silk((d.xy / -d.z - vec2(1.0, 0.50)) / vec2(1.5, 0.13), blur);
    return c;
  }

  // Sparks run down the thread. They are even in the logarithm of the height, like everything here.
  float sparks(float y) {
    float s = fract(log(max(y, 1e-6)) * 0.42 + uClock * 0.34);
    return 0.72 + 2.2 * (exp(-(1.0 - s) * 16.0) + exp(-s * 30.0));
  }
  // The black behind everything, and the light that hangs low in it
  vec3 dark(vec3 d) {
    float up = max(d.y, 0.0);
    vec3 c = vec3(0.0018, 0.0024, 0.0042);
    c += vec3(0.004, 0.008, 0.015) * exp(-up * 6.0) + vec3(0.010, 0.007, 0.006) * exp(-up * 26.0);
    return c;
  }
  // The wet floor: small rings spread for ever from the foot of the thread, and look the same at every scale
  vec3 floorNormal(vec3 p, float wide) {
    vec2 r = p.xz - vec2(uThread, 0.0);
    float l = length(r) + 1e-5;
    float k = 11.0;
    float seen = exp(-pow(k * wide / l, 2.0));
    float a = 0.009 * uLit * seen * exp(-l * 0.35) * cos(k * log(l) - uClock * 2.2);
    return normalize(vec3(-r.x / l * a, 1.0, -r.y / l * a));
  }
  float mirror(float c) { return 0.07 + 0.80 * pow(1.0 - clamp(c, 0.0, 0.9999), 3.2); }
  vec3 floorGlow(vec3 p) {
    float l = length(p.xz - vec2(uThread, 0.0));
    return GLOW * uLit * (0.010 / (0.12 + l) * exp(-l * 0.9)) * step(uDrop, 0.001);
  }
  // The thread as a fine line, as wide as a pixel or two, from a along the ray. Returns its light and its distance.
  vec2 thread(vec3 o, vec3 d, float thick) {
    vec2 to = vec2(uThread - o.x, -o.z);
    float dd = max(dot(d.xz, d.xz), 1e-8);
    float t = dot(to, d.xz) / dd;
    float y = o.y + d.y * t;
    float off = abs(to.x * d.z - to.y * d.x) / sqrt(dd);
    float w = max(thick, 0.0011 * t);
    float line = exp(-off * off / (w * w));
    float halo = 0.010 * w / (off + w);
    float on = step(0.0, t) * smoothstep(uDrop - 0.002, uDrop + 0.002, y) * step(0.0, y);
    return vec2(on * uLit * (3.4 * line * sparks(y) + halo), t);
  }
`;

const BALL = /* glsl */ `
  ${COMMON}
  uniform float uRoll;     // seconds into the rolling in, or a large number when that is over
  uniform float uRoot;     // turns a Q into a real denominator
  uniform float uVeil;     // whether pearls in the way of the fall turn to glass

  // A pearl that the thread goes through near the middle would hide all that is under it, so as it grows
  // it clears to glass. x is from the thread, and both are in units of the room.
  float solidity(float x, float d) {
    return 1.0 - uVeil * smoothstep(0.24, 0.15, abs(x) / d) * smoothstep(0.95, 1.75, d);
  }
  // How far along its way in the ball of denominator q is, from 0 to 1, and how far it still has to roll.
  // Small ones come only from close by.
  float arrived(float q) { return q < 1.5 ? 1.0 : clamp((uRoll - 10.8 + 13.0 / q) / 1.7, 0.0, 1.0); }
  // A pearl that has only just set off is not there yet, nor is it in any reflection
  float present(float q) { return smoothstep(0.0, 0.45, arrived(q)); }
  float rolling(float q) { return min(2.2, 9.0 / (q * q)) * pow(1.0 - arrived(q), 3.0); }
`;

export const PEARL_VERTEX = /* glsl */ `
  ${BALL}
  attribute vec4 aBall;    // x, diameter, z and the ratio of the mate
  attribute vec3 aKind;    // its kind, its mate's kind, and the side the mate is on
  uniform float uFlip;     // −1 to draw what the floor shows
  uniform float uAspect;
  varying vec4 vBall;
  varying vec3 vKind;
  varying float vPixels;
  varying float vHere;
  void main() {
    vHere = present(uRoot / sqrt(aBall.y));
    float r = 0.5 * aBall.y;
    vec3 c = vec3(aBall.x, r * uFlip, aBall.z);
    vec3 to = c - uEye;
    float l = length(to);
    vec4 at;
    if (l < r * 1.4) at = vec4(position.x, position.y, 0.0, 1.0);
    else {
      vec3 ahead = to / l;
      vec3 right = normalize(cross(ahead, vec3(0.0, 1.0, 0.0)));
      vec3 up = cross(right, ahead);
      float size = r * l / sqrt(l * l - r * r) + 1.5 * uPixel * l;
      // Ripples move the picture in the floor
      vec2 more = uFlip < 0.0 ? vec2(1.04, 1.12) : vec2(1.0);
      if (uFlip < 0.0) size += 0.012 * l;
      vec3 v = (c + (right * position.x * more.x + up * position.y * more.y) * size - uEye) * uLook;
      at = vec4(v.x / (uTan * uAspect), v.y / uTan, 0.0, v.z);
    }
    gl_Position = at;
    vBall = aBall;
    vKind = aKind;
    vPixels = 2.0 * r / (l * uPixel);
  }
`;

export const PEARL_FRAGMENT = /* glsl */ `
  ${BALL}
  uniform float uFlip;
  uniform vec2 uScreen;
  varying vec4 vBall;
  varying vec3 vKind;
  varying float vPixels;
  varying float vHere;

  // All lengths below are in diameters of this ball, which stands at the origin, unless they say otherwise
  float hash(vec3 p) { p = fract(p * 0.3183099 + 0.1); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
  float noise(vec3 x) {
    vec3 i = floor(x), f = fract(x);
    f = f * f * (3.0 - 2.0 * f);
    return mix(mix(mix(hash(i), hash(i + vec3(1, 0, 0)), f.x), mix(hash(i + vec3(0, 1, 0)), hash(i + vec3(1, 1, 0)), f.x), f.y),
      mix(mix(hash(i + vec3(0, 0, 1)), hash(i + vec3(1, 0, 1)), f.x), mix(hash(i + vec3(0, 1, 1)), hash(i + vec3(1, 1, 1)), f.x), f.y), f.z);
  }

  // Kinds: 2 is even/odd, 3 odd/odd and 1 odd/even. Two that touch are never the same.
  vec3 nacre(float kind) {
    return kind > 2.5 ? vec3(0.012, 0.024, 0.028) : kind > 1.5 ? vec3(0.77, 0.675, 0.63) : vec3(0.72, 0.465, 0.215);
  }
  // The faint second colour that pearl shows, from thin layers, as you look along it
  vec3 orient(float kind, float c, float shift) {
    float w = 0.5 + 0.5 * cos(6.2832 * (1.15 * c + shift) + 0.6);
    return kind > 2.5 ? mix(vec3(0.04, 0.34, 0.27), vec3(0.46, 0.12, 0.36), w) : kind > 1.5 ? mix(vec3(1.0, 0.70, 0.76), vec3(0.80, 0.96, 1.0), w)
      : mix(vec3(1.0, 0.72, 0.66), vec3(0.98, 0.98, 0.74), w);
  }

  // The balls this one touches are known in closed form, and there is one for every whole k
  vec4 neighbour(float ratio, float side, float q, float here) {
    float d = 1.0 / (ratio * ratio);
    float z = uRoll < 14.0 ? (rolling(q * abs(ratio)) - here) / vBall.y : 0.0;
    return vec4(side / ratio, 0.5 * d, z, 0.5 * d);
  }

  // How much of the lamps' and the room's light reaches a point, and the colour its neighbours lend it
  const vec3 LAMP = vec3(-0.45, 0.47, 0.76);
  vec3 light(vec3 n, float open, float shade) {
    float a = 0.5 + 0.5 * dot(n, LAMP), b = max(0.35 + 0.65 * dot(n, vec3(-0.80, 0.45, 0.40)), 0.0), c = max(0.2 + 0.8 * dot(n, vec3(0.55, 0.3, -0.78)), 0.0);
    float under = smoothstep(-0.55, 0.45, n.y); // hardly any light comes up from a black floor
    return open * (vec3(1.0, 0.95, 0.88) * (1.75 * a * a * a * a * shade + 0.010 * under) + under * (vec3(0.36, 0.55, 1.0) * 0.20 * b * b + vec3(1.0, 0.74, 0.56) * 0.16 * c * c));
  }

  // The light of the thread on a point of a ball, from outside it or from within. World lengths.
  vec3 fromThread(vec3 p, vec3 n, vec3 c, float r, vec3 body, float dark) {
    vec2 to = vec2(uThread, 0.0) - p.xz;
    float a = length(to) + 1e-4;
    vec2 off = vec2(uThread, 0.0) - c.xz;
    float half2 = r * r - dot(off, off);
    float face = dot(n.xz, to) / a;
    float all = 1.5708;
    vec3 sum = vec3(0.0);
    float k = a + 0.02 * r;
    float low = atan((uDrop - p.y) / k);
    if (half2 > 0.0) {
      // It passes through this one, and is seen as a glow under the skin
      float s = sqrt(half2);
      float hi = atan((c.y + s - p.y) / k), lo = max(atan((c.y - s - p.y) / k), low);
      float inside = max(hi - lo, 0.0) / (0.025 + a);
      sum += inside * exp(-a / (0.03 + 0.07 * min(r, 1.0))) * 0.022 * mix(vec3(1.0, 0.66, 0.36), body, 0.5) * mix(1.0, 0.5, dark);
      sum += GLOW * body * max(all - max(hi, low), 0.0) / (k + 0.06) * 0.032 * smoothstep(-0.2, 0.7, n.y + face * 0.4) * min(1.0, r);
    } else sum += GLOW * body * max(all - low, 0.0) * max(0.12 + 0.88 * face, 0.0) * 0.12 / (0.05 + a) * exp(-0.55 * a);
    return uLit * sum;
  }

  float shadowed(vec3 p, vec3 n, vec4 s) {
    vec3 to = s.xyz - p;
    float b = dot(to, LAMP), c = dot(to, to) - b * b;
    // A soft lamp: the shadow goes from full to none across a wide band
    return b > 0.0 ? mix(1.0, smoothstep(-0.35, 0.65, (sqrt(max(c, 0.0)) - s.w) / (0.35 * b + 0.05 * s.w)), 0.88) : 1.0;
  }

  // Satin blurs what it reflects, more the farther away it is. A ball fills part of the blur, and counts for
  // more the nearer it is. The three that count most are kept. Nothing here jumps, so no edge shows.
  struct Seen { float fill; float far; float count; vec4 ball; float kind; };
  const Seen NONE = Seen(0.0, 1e6, 0.0, vec4(0.0), 0.0);
  void soften(vec3 to, vec3 d, vec4 s, float kind, float part, inout Seen a, inout Seen b, inout Seen c) {
    float along = dot(to, d);
    if (along <= 0.0) return;
    float away = sqrt(max(dot(to, to) - along * along, 0.0));
    // As wide as the blur is at the distance of its edge
    float clear = max(length(to) - s.w, 0.0);
    float e = 0.02 * s.w + 0.42 * sqrt(clear * (clear + 2.0 * s.w));
    // Blurred by as much, its outline has no crease
    float h = s.w * s.w - away * away, w = 0.8 * e * s.w;
    float near = along - sqrt(0.5 * (h + sqrt(h * h + w * w)));
    float f = part * smoothstep(e, -e, away - s.w) * smoothstep(0.0, 0.25 * s.w, along);
    if (f < 0.002) return;
    near = max(near, clear);
    float much = 1.0 / (near + 0.03);
    much *= much;
    Seen it = Seen(f, near, f * much * much, s, kind);
    if (it.count > a.count) { c = b; b = a; a = it; }
    else if (it.count > b.count) { c = b; b = it; }
    else if (it.count > c.count) c = it;
  }
  float filled(Seen a, Seen b, Seen c) { return 1.0 - (1.0 - a.fill) * (1.0 - b.fill) * (1.0 - c.fill); }

  // The smaller ones it touches go on for ever towards its foot. Where the ray crosses the number line,
  // the closest of them is found by solving x = side/ratio for a whole k.
  void crowd(vec3 o, vec3 d, float rho, float side, float q, float mate, float third, float done, inout Seen a, inout Seen b, inout Seen c) {
    float t = abs(d.z) > 1e-4 ? -o.z / d.z : -1.0;
    float x = o.x + d.x * t;
    if (t <= 0.0 || abs(x) > 0.24 || abs(x) < 0.012) return;
    float at = side / x - rho, k = floor(at + 0.5);
    if (abs(k) <= done) return; // that one has been counted
    float part = smoothstep(0.5, 0.3, abs(at - k)) * smoothstep(0.012, 0.024, abs(x)) * smoothstep(0.24, 0.18, abs(x)) * present(q * abs(rho + k));
    vec4 s = neighbour(rho + k, side, q, vBall.z);
    soften(s.xyz - o, d, s, mod(k + 400.0, 2.0) < 0.5 ? mate : third, part, a, b, c);
  }

  // A neighbour as this ball shows it: lit by the lamps and the thread, with this ball and the floor beside it
  vec3 glimpse(vec3 o, vec3 d, Seen it, vec3 foot, float size) {
    vec4 hit = it.ball;
    float kind = it.kind;
    vec3 p = o + d * it.far;
    vec3 n = normalize(p - hit.xyz + 1e-6);
    float c = clamp(-dot(n, d), 0.0, 0.9999);
    vec3 to = vec3(0.0, 0.5, 0.0) - p;
    float l = length(to) + 1e-4;
    float open = (1.0 - 0.8 * max(dot(n, to) / l, 0.0) * min(0.25 / (l * l), 1.0)) * (0.2 + 0.8 * smoothstep(-0.9, 0.4, n.y));
    vec3 body = nacre(kind), up = reflect(d, n);
    float dark1 = kind > 2.5 ? 1.0 : 0.0;
    vec3 col = body * light(n, open, shadowed(p, n, vec4(0.0, 0.5, 0.0, 0.5)));
    col += fromThread(p * size + foot, n, hit.xyz * size + foot, hit.w * size, body, dark1);
    col += room(up, 0.25) * (0.05 + 0.4 * pow(1.0 - c, 4.0)) * open;
    col += orient(kind, c, 0.0) * mix(0.16, 0.4, dark1) * open * room(up, 0.85);
    return mix(room(d, 0.0) + dark(d), 0.8 * col, solidity(uThread - foot.x - hit.x * size, 2.0 * hit.w * size));
  }

  vec3 among(vec3 back, vec3 o, vec3 d, Seen a, Seen b, Seen c, vec3 foot, float size) {
    if (a.count <= 0.0) return back;
    vec3 sum = a.count * glimpse(o, d, a, foot, size);
    if (b.count > 0.004 * a.count) sum += b.count * glimpse(o, d, b, foot, size); else b.count = 0.0;
    if (c.count > 0.004 * a.count) sum += c.count * glimpse(o, d, c, foot, size); else c.count = 0.0;
    return mix(back, sum / (a.count + b.count + c.count), filled(a, b, c));
  }
  // How much of the light at a distance gets past a ball
  float past(Seen it, float size, float l) { return 1.0 - it.fill * smoothstep(0.8, 1.25, l / (it.far * size + 1e-4)); }

  void main() {
    vec2 at = (gl_FragCoord.xy / uScreen * 2.0 - 1.0) * vec2(uScreen.x / uScreen.y, 1.0);
    vec3 look = normalize(uLook * vec3(at * uTan, 1.0));
    float size = vBall.y;
    vec3 eye = uEye;
    vec3 ray = look;
    float strong = 1.0, before = 0.0;
    vec3 add = vec3(0.0);
    if (uFlip < 0.0) {
      if (look.y > -1e-4) discard;
      before = eye.y / -look.y;
      vec3 p = eye + look * before;
      vec3 n = floorNormal(p, before * uPixel / max(-look.y, 0.05));
      strong = mirror(-dot(n, look));
      add = floorGlow(p);
      ray = reflect(look, n);
      ray.y = max(ray.y, 1e-4);
      eye = p;
    }
    // The ball: in its own units, and measured from the closest point so that small ones stay round
    vec3 o = (eye - vec3(vBall.x, 0.5 * size, vBall.z)) / size;
    float mid = -dot(o, ray);
    vec3 near = o + ray * mid;
    float gap = 0.5 - length(near);
    float px = (mid * size + before) * uPixel / size;
    float cover = clamp(gap / px + 0.5, 0.0, 1.0) * smoothstep(0.25, 1.6, vPixels) * vHere;
    if (cover <= 0.0 || mid < 0.0) discard;
    float t = mid - sqrt(max(0.25 - dot(near, near), 0.0));
    if (t < 0.0 && dot(o, o) < 0.25) discard;
    vec3 n = normalize(near - ray * (mid - t));
    vec3 p = 0.5 * n + vec3(0.0, 0.5, 0.0);
    vec3 world = p * size + vec3(vBall.x, 0.0, vBall.z);
    float c = clamp(-dot(n, ray), 0.0, 0.9999); // so that 1 − c can be raised to a power

    float kind = vKind.x, mate = vKind.y, side = vKind.z, rho = vBall.w;
    float third = 6.0 - kind - mate; // of the three kinds 1, 2 and 3
    float q = uRoot / sqrt(size);
    vec3 body = nacre(kind);
    float darkness = kind > 2.5 ? 1.0 : 0.0;

    // Growth lines and clouds in the nacre, finer the closer you are
    float grain = 0.0, cloud = 0.0;
    if (vPixels > 40.0) {
      vec3 s = p * 1.7 + kind * 7.0 + vec3(q * 0.37, 0.0, 0.0);
      cloud = noise(s * vec3(2.0, 5.0, 2.0)) - 0.5;
      float bands = noise(vec3(0.0, p.y * 26.0 + 2.2 * cloud, kind)) - 0.5;
      grain = 0.55 * bands + 0.6 * (noise(s * 9.0) - 0.5);
      // The fine terraces of real nacre, like a fingerprint. Two sizes fade into each other, so there is always one to see.
      float level = log2(max(size, 0.5)) + 1.0, part = fract(level), scale = 2.2 * exp2(min(floor(level), 11.0));
      float ridge = mix(sin(46.0 * noise(p * scale + kind)), sin(46.0 * noise(p * scale * 2.0 + kind)), part);
      grain += 0.3 * ridge * smoothstep(120.0, 420.0, vPixels);
      body *= 1.0 + 0.12 * cloud + 0.06 * grain;
    }

    // What stands around: how open the view is, what is in the lamp's way, and what is reflected
    vec3 d = reflect(ray, n);
    float open = 0.10 + 0.90 * smoothstep(-0.85, 0.5, n.y);
    open *= 1.0 - 0.75 * exp(-p.y * 9.0) * smoothstep(0.2, -1.0, n.y);
    float shade = 1.0;
    float solid = solidity(uThread - vBall.x, size), clear = 1.0 - solid;
    vec3 lent = vec3(0.0);
    Seen a = NONE, b = NONE, e = NONE;
    bool fine = vPixels > 5.0;
    for (int k = -4; k <= 4; k++) {
      float ratio = rho + float(k);
      if (abs(ratio) < 0.004) continue;
      vec4 s = neighbour(ratio, side, q, vBall.z);
      vec3 to = s.xyz - p;
      float l2 = dot(to, to), l = sqrt(l2);
      float its = mod(float(k) + 8.0, 2.0) < 0.5 ? mate : third;
      float hide = max(dot(n, to) / l + 0.25, 0.0) / 1.25 * s.w * s.w / l2;
      float there = solidity(uThread - vBall.x - s.x * size, 2.0 * s.w * size);
      open *= 1.0 - 0.72 * there * min(hide, 1.0);
      lent += there * min(hide, 1.0) * nacre(its) * 0.07;
      shade *= mix(1.0, shadowed(p, n, s), there);
      if (!fine) continue;
      soften(to, d, s, its, present(q * abs(ratio)), a, b, e);
    }

    if (fine) crowd(p, d, rho, side, q, mate, third, 4.0, a, b, e);
    float seenBy = filled(a, b, e);

    // What the polish shows: the lamps or the wet floor, and in front of them the neighbours
    vec3 foot = vec3(vBall.x, 0.0, vBall.z);
    vec3 back;
    float direct = smoothstep(-0.02, 0.10, d.y);
    if (d.y < -0.004 && seenBy < 0.99) {
      vec3 ro = p - d * (p.y / d.y), rd = vec3(d.x, -d.y, d.z);
      Seen a2 = NONE, b2 = NONE, e2 = NONE;
      if (fine) {
        for (int k = -3; k <= 3; k++) {
          float ratio = rho + float(k);
          if (abs(ratio) < 0.004) continue;
          vec4 s = neighbour(ratio, side, q, vBall.z);
          soften(s.xyz - ro, rd, s, mod(float(k) + 8.0, 2.0) < 0.5 ? mate : third, present(q * abs(ratio)), a2, b2, e2);
        }
        crowd(ro, rd, rho, side, q, mate, third, 3.0, a2, b2, e2);
      }
      soften(vec3(0.0, 0.5, 0.0) - ro, rd, vec4(0.0, 0.5, 0.0, 0.5), kind, 1.0, a2, b2, e2);
      back = room(rd, 0.6) * 0.25;
      back = among(back, ro, rd, a2, b2, e2, foot, size);
      back = back * mirror(-d.y) + floorGlow(ro * size + foot);
    } else back = room(d, 0.0);
    vec3 seen = among(back, p, d, a, b, e, foot, size);
    vec2 line = thread(world, d, 0.004 * size);
    float bright = line.x * past(a, size, line.y) * past(b, size, line.y) * past(e, size, line.y);

    float shift = 0.10 * cloud + 0.03 * grain;
    vec3 hue = orient(kind, c, shift);
    float edge = pow(1.0 - c, 4.0);
    vec3 lit = light(n, open, shade) + lent * open;
    // Light goes a little way in before it comes back, so shadows on pearl are warm and soft
    vec3 col = body * lit * mix(vec3(1.0), hue, 0.65);
    // The lustre: a broad sheen from below the skin, a softer lamp in it, and the polish on top
    float satin = open * mix(0.30, 1.0, shade);
    vec3 broad = room(d, 1.0) * 0.6 + room(d, 0.5) * 0.4;
    col += broad * hue * mix(0.20, 0.40, darkness) * satin * (1.0 + 0.25 * grain);
    // Nacre shows its colours where you look along it, even in the shade
    float graze = pow(1.0 - c, 2.0);
    col += hue * hue * hue * graze * (0.050 + 0.13 * open) * mix(vec3(0.75, 0.62, 0.55), vec3(0.50, 0.70, 0.95), 0.5 + 0.5 * n.x) * mix(1.0, 0.75, darkness);
    // In the shade underneath there is little else to see than what is mirrored there
    float beneath = smoothstep(0.1, -0.7, n.y);
    float polish = mix(0.055, 0.10, darkness) + (0.50 - 0.08 * darkness) * edge + 0.16 * beneath;
    // A crisp rim, as thin on a giant as on a small one
    float brink = gap * size;
    float thin = exp(-brink / (0.006 + 1.5 * px * size));
    col += hue * (0.35 * thin + 0.05 * exp(-brink / 0.05)) * smoothstep(8.0, 40.0, vPixels) * mix(vec3(1.0, 0.80, 0.62), vec3(0.62, 0.80, 1.0), 0.5 + 0.5 * n.x);
    vec3 coat = seen * mix(1.0, 0.55, seenBy * c) * polish * mix(0.35 + 0.65 * satin, 1.0, seenBy);
    coat += GLOW * bright * direct * solid * (0.10 + 0.5 * edge) * exp(-1.2 * max(line.y, 0.0));
    col += coat;
    col += fromThread(world, n, vec3(vBall.x, 0.5 * size, vBall.z), 0.5 * size, body, darkness) * (1.0 + 0.10 * grain);

    // The thread itself, seen through the pearl it is in, with a little of its light spread by the nacre
    vec2 front = thread(eye, ray, 0.0);
    float off = uThread - vBall.x;
    float inner = 0.0;
    vec3 ripple = vec3(0.0);
    if (front.y > t * size) inner = 0.28 * front.x * solid; // a trace of it even where another pearl is in front
    if (off * off < 0.25 * size * size && vBall.z == 0.0) {
      float half2 = sqrt(0.25 * size * size - off * off);
      float y = eye.y + ray.y * front.y;
      float on = step(t * size, front.y) * smoothstep(half2, half2 * 0.97, abs(y - 0.5 * size)) * solid;
      float soft = smoothstep(half2, half2 * 0.45, abs(y - 0.5 * size));
      vec2 to = vec2(uThread - eye.x, -eye.z);
      float aside = abs(to.x * ray.z - to.y * ray.x) / length(ray.xz);
      float deep = (front.y - t * size) / min(size, 1.0);
      inner += on * (front.x * 0.40 * exp(-0.5 * min(deep, 1.6))
        + soft * uLit * 0.16 * exp(-aside / (0.012 + 0.012 * min(size, 1.5))) * exp(-0.8 * min(deep, 2.0)));

      // As it passes, light runs over the pearl from where it goes in, like a ripple over water
      float grown = clamp(log(size / 0.13) / 2.3, 0.0, 1.0);
      vec3 enter = vec3(off / size, 0.5 + half2 / size, 0.0);
      float arc = 2.0 * asin(min(length(p - enter), 1.0));
      float behind = 3.5 * grown - arc; // how long ago the front went by
      float w2 = max(0.010, 1.2 * px / max(c, 0.25));
      float crest = exp(-behind * behind / (w2 * w2));
      float trail = behind > 0.0 ? exp(-behind * 4.2) * pow(0.5 + 0.5 * cos(behind * 25.0), 3.0) : 0.0;
      ripple = uLit * step(uDrop, 0.001) * mix(GLOW, hue, 0.45) * (0.95 * crest + 0.42 * trail) * smoothstep(0.0, 0.06, grown) * smoothstep(1.0, 0.65, grown) * mix(0.5, 1.0, c);
    }

    // The thread where it hangs in front of this ball
    col += ripple;
    float ahead = front.y < t * size ? front.x : 0.0;

    // Once clear it is a ball of dark glass: a bright rim, the lamps, and what lies behind it
    float leave = 1.0 - smoothstep(3.0, 9.0, size);
    float rim = 0.9 * thin + 0.10 * exp(-brink / 0.045);
    vec3 glass = (room(d, 0.0) * (0.045 + 0.5 * edge) + (vec3(0.62, 0.72, 0.90) * 0.6 + GLOW * 0.5 * uLit) * rim * (0.55 + 0.45 * abs(n.y)) + 0.9 * ripple) * leave;
    float dim = (0.26 + 0.55 * pow(1.0 - c, 4.0)) * leave;
    col = mix(glass, col, solid) + GLOW * (inner + ahead);
    float alpha = cover * mix(dim, 1.0, solid);

    col = max(col, 0.0) * strong * uShow + (uFlip < 0.0 ? add * solid * uShow : vec3(0.0));
    // The smallest are dust, and catch the light one after another
    float small = smoothstep(5.0, 1.0, vPixels);
    if (small > 0.0) {
      float turn = fract(sin(dot(vec2(vKind.x + vBall.w * 61.7, vKind.z), vec2(12.9898, 78.233))) * 43758.5);
      col *= 1.0 + small * (0.6 + 9.0 * pow(0.5 + 0.5 * sin(uClock * (1.3 + 2.0 * turn) + turn * 40.0), 14.0));
    }
    gl_FragColor = vec4(min(col, vec3(12.0)) * cover, alpha);
  }
`;

/** The floor and the dark, drawn first */
export const HALL_FRAGMENT = /* glsl */ `
  ${COMMON}
  varying vec2 vScreen;
  void main() {
    vec3 look = normalize(uLook * vec3(vScreen * uTan, 1.0));
    vec3 col;
    if (look.y < 0.0) {
      float t = uEye.y / -look.y;
      vec3 p = uEye + look * t;
      vec3 n = floorNormal(p, t * uPixel / max(-look.y, 0.05));
      float f = mirror(-dot(n, look));
      vec3 r = reflect(look, n);
      r.y = max(r.y, 1e-4);
      col = f * dark(r) + floorGlow(p);
      col += f * GLOW * thread(p, r, 0.0).x;
      // The number line, a hair of light where everything stands
      float w = t * uPixel;
      col += vec3(0.30, 0.36, 0.46) * 0.10 * exp(-p.z * p.z * look.y * look.y / (w * w)) * exp(-abs(p.x - uThread) * 0.3);
    } else col = dark(look);
    vec2 l = thread(uEye, look, 0.0);
    col += GLOW * l.x;
    gl_FragColor = vec4(min(col, vec3(12.0)) * uShow, 1.0);
  }
`;

/** Dust in the air, fixed in place, so that it streams outwards as you fall. Two ends to each streak. */
export const DUST_VERTEX = /* glsl */ `
  uniform vec3 uEye;
  uniform mat3 uLook;
  uniform float uTan, uAspect, uDepth, uSpeed;
  attribute vec4 aMote;    // a direction from the foot of the thread, and where in the cycle it is
  attribute float aEnd;
  varying float vLight;
  void main() {
    // Even in the logarithm of the distance: the same dust at every depth
    float u = fract(aMote.w + uDepth / 6.0);
    float r = exp(6.0 * u - 4.4 - aEnd * (0.012 + 0.055 * uSpeed));
    vec3 v = (aMote.xyz * r - uEye) * uLook;
    vLight = smoothstep(0.0, 0.35, u) * smoothstep(1.0, 0.75, u) * 0.55 * smoothstep(0.7, 1.8, uSpeed) * (1.0 - 0.9 * aEnd);
    gl_Position = v.z < 0.05 ? vec4(2.0, 2.0, 2.0, 1.0) : vec4(v.x / (uTan * uAspect), v.y / uTan, 0.0, v.z);
  }
`;
export const DUST_FRAGMENT = /* glsl */ `
  uniform float uShow, uLit;
  varying float vLight;
  void main() { gl_FragColor = vec4(vec3(1.0, 0.88, 0.70) * vLight * uShow * uLit, 0.0); }
`;
