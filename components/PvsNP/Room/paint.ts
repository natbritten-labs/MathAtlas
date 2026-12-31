/** The moths themselves, painted by formula. Each picture shows the right half; the left is its mirror image. */
export const BAKE_VERTEX = /* glsl */ `
  varying vec2 vUv;
  void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }
`;

export const BAKE_FRAGMENT = /* glsl */ `
  precision highp float;
  uniform sampler2D uReach;
  uniform int uKind, uPart, uLie; // part 0 forewing, 1 hindwing, 2 body
  uniform vec3 uFrame; // width, height, how much of the height is below the middle
  uniform vec2 uRoot;
  varying vec2 vUv;
  const float PI = 3.14159265;

  float hash(vec2 p) { vec3 q = fract(vec3(p.xyx) * 0.1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
  float noise(vec2 p) {
    vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
    return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y);
  }
  float fbm(vec2 p) { float s = 0.0, a = 0.5; for (int i = 0; i < 5; i++) { s += a * noise(p); p = mat2(1.6, 1.2, -1.2, 1.6) * p; a *= 0.5; } return s; }
  float band(float x, float a, float b, float soft) { return smoothstep(a - soft, a + soft, x) * (1.0 - smoothstep(b - soft, b + soft, x)); }
  float reach(float angle) {
    float x = (angle / PI + 0.5) * 512.0 - 0.5, i = floor(x);
    int row = uKind * 2 + uPart;
    float a = texelFetch(uReach, ivec2(clamp(int(i), 0, 511), row), 0).r, b = texelFetch(uReach, ivec2(clamp(int(i) + 1, 0, 511), row), 0).r;
    return mix(a, b, x - i);
  }
  float line(float d, float w) { float aa = fwidth(d) + 1e-5; return 1.0 - smoothstep(w - aa, w + aa, abs(d)); }

  // An eyespot: dark rim, pale ring, coloured heart
  void eyespot(inout vec3 c, vec2 p, vec2 at, float size, vec3 rim, vec3 ring, vec3 heart, float squash) {
    vec2 d = p - at; d.y *= squash;
    float r = length(d) / size + 0.05 * (noise(p * 160.0) - 0.5);
    c = mix(c, rim, 1.0 - smoothstep(0.94, 1.04, r));
    c = mix(c, ring, 1.0 - smoothstep(0.72, 0.8, length(d + vec2(0.0, size * 0.08)) / size));
    c = mix(c, rim * 0.6, 1.0 - smoothstep(0.52, 0.58, r));
    c = mix(c, heart, 1.0 - smoothstep(0.4, 0.5, r));
    c = mix(c, vec3(0.95), 1.0 - smoothstep(0.08, 0.14, length(d - size * vec2(-0.12, 0.16)) / size));
  }

  void main() {
    vec2 p = vec2(vUv.x * uFrame.x, vUv.y * uFrame.y - uFrame.z);
    vec3 c = vec3(0.0);
    float alpha = 0.0, height = 0.0, shine = 0.0, gloss = 0.25;

    if (uPart < 2) {
      bool fore = uPart == 0;
      vec2 q = p - uRoot;
      float r = length(q), angle = clamp(atan(q.y, max(q.x, 1e-4)), -PI / 2.0 + 0.004, PI / 2.0 - 0.004);
      float R = reach(angle), slope = (reach(angle + 0.02) - reach(angle - 0.02)) / 0.04;
      float edge = (R - r) * R / sqrt(R * R + slope * slope + 1e-6); // how far in from the margin
      float u = r / max(R, 1e-3);
      // Across the wing: 0 at the leading edge, 1 at the trailing edge
      vec2 span = fore ? vec2(0.95, -0.72) : vec2(0.42, -1.5);
      float s = clamp((span.x - angle) / (span.x - span.y), 0.0, 1.0);
      float grain = fbm(p * 60.0), broad = fbm(p * 14.0 + float(uKind) * 7.0);
      float outer = smoothstep(0.05, 0.16, s) * (1.0 - smoothstep(0.86, 1.0, s)); // the outer margin, where the fringe is

      // Veins: a long cell from the root, and branches from its end to the margin
      float count = fore ? 9.0 : 7.0;
      float bend = s + 0.05 * sin(u * 3.0) * (fore ? 1.0 : -1.0);
      float fan = bend * count, near = (fract(fan) - 0.5) / count * (span.x - span.y) * r;
      float cellEnd = 0.5 - 0.35 * pow(abs(bend - 0.42), 1.4);
      float inCell = step(0.18, bend) * step(bend, 0.68);
      float vein = line(near, 0.0011 * (1.25 - 0.6 * u)) * mix(1.0, smoothstep(cellEnd - 0.01, cellEnd + 0.01, u), inCell);
      vein = max(vein, line((bend - 0.18) * r * 1.6, 0.0013) * step(u, cellEnd));
      vein = max(vein, line((bend - 0.68) * r * 1.6, 0.0013) * step(u, cellEnd));
      vein = max(vein, inCell * line((u - cellEnd) * R, 0.0010));
      vein *= smoothstep(0.02, 0.1, u);

      vec3 veinTint = vec3(0.6);
      float fringe = 0.0; vec3 fringeColour = vec3(0.8);

      if (uKind == 0) { // Luna moth
        c = mix(vec3(0.17, 0.52, 0.22), vec3(0.36, 0.72, 0.35), smoothstep(0.1, 0.8, u + 0.4 * (broad - 0.5)));
        c = mix(c, vec3(0.56, 0.80, 0.52), smoothstep(0.26, 0.0, u) * 0.7);
        c = mix(c, vec3(0.72, 0.68, 0.30), line(edge - 0.016 - 0.003 * sin(s * 40.0), 0.0016) * outer * 0.8);
        c = mix(c, vec3(0.62, 0.40, 0.42), smoothstep(0.007, 0.003, edge) * outer * 0.75);
        if (fore) {
          float front = 1.0 - smoothstep(0.011, 0.015, edge);
          c = mix(c, vec3(0.20, 0.025, 0.085), front * (1.0 - smoothstep(0.42, 0.56, s)));
          c = mix(c, vec3(0.75, 0.72, 0.70), line(edge - 0.016, 0.0016) * (1.0 - smoothstep(0.42, 0.56, s)) * 0.7);
          eyespot(c, p, vec2(0.195, 0.118), 0.0215, vec3(0.13, 0.02, 0.05), vec3(0.92, 0.66, 0.20), vec3(0.42, 0.50, 0.24), 1.25);
          c = mix(c, vec3(0.20, 0.025, 0.085), line(distance(p, vec2(0.19, 0.16)) - 0.022, 0.002) * step(p.y, 0.165) * step(0.18, p.x));
        } else {
          eyespot(c, p, vec2(0.150, -0.100), 0.024, vec3(0.10, 0.02, 0.05), vec3(0.94, 0.68, 0.20), vec3(0.40, 0.10, 0.13), 1.0);
          c = mix(c, vec3(0.70, 0.42, 0.45), smoothstep(-0.2, -0.33, p.y) * 0.5);
        }
        veinTint = vec3(0.60, 0.74, 0.34); fringe = 0.4; fringeColour = vec3(0.66, 0.82, 0.55); gloss = 0.3;
      } else if (uKind == 1) { // Madagascan sunset moth
        vec3 ink = vec3(0.004, 0.006, 0.010);
        vec3 green = mix(vec3(0.01, 0.42, 0.13), vec3(0.02, 0.45, 0.42), smoothstep(0.25, 0.85, broad + 0.25 * u));
        float w = dot(q, normalize(vec2(0.97, -0.35))) * 62.0 + 4.0 * (noise(p * 24.0) - 0.5) + 1.8 * (noise(p * 70.0) - 0.5);
        float lines = smoothstep(-0.25, 0.25, sin(w * 1.7) + 0.55 * sin(w * 0.73 + 1.0) + 0.1);
        if (fore) {
          float belt = band(u + 0.05 * (noise(p * 40.0) - 0.5), 0.60, 0.80, 0.012);
          c = mix(ink, green, max(lines * (1.0 - smoothstep(0.50, 0.60, u)), belt * smoothstep(0.02, 0.10, abs(fract(fan) - 0.5))));
          c = mix(c, vec3(0.45, 0.70, 0.08), belt * 0.45);
          c = mix(c, vec3(0.02, 0.20, 0.50), band(edge, 0.010, 0.022, 0.002) * lines * 0.9);
        } else {
          c = mix(ink, green, lines * (1.0 - smoothstep(0.30, 0.40, u)));
          float warm = band(u + 0.12 * (broad - 0.5), 0.34, 0.93, 0.03) * smoothstep(0.30, 0.44, s + 0.2 * (broad - 0.5));
          vec3 fire = mix(vec3(0.95, 0.60, 0.05), vec3(0.88, 0.10, 0.02), smoothstep(0.45, 0.72, s + 0.25 * (noise(p * 18.0) - 0.5)));
          fire = mix(fire, vec3(0.55, 0.03, 0.24), smoothstep(0.78, 0.98, s));
          c = mix(c, fire, warm);
          float blot = smoothstep(0.60, 0.66, noise(p * vec2(52.0, 44.0) + 4.0)) * band(u, 0.42, 0.88, 0.04);
          c = mix(c, ink, blot);
          c = mix(c, vec3(0.01, 0.34, 0.42), (1.0 - warm) * band(u, 0.42, 0.86, 0.03) * lines);
          c = mix(c, ink, 1.0 - smoothstep(0.003, 0.007, edge));
        }
        veinTint = ink; fringe = 1.0; fringeColour = vec3(0.85, 0.88, 0.82); shine = 1.0; gloss = 0.8;
      } else if (uKind == 2) { // Elephant hawk-moth
        vec3 olive = mix(vec3(0.40, 0.31, 0.055), vec3(0.62, 0.50, 0.12), grain);
        vec3 rose = mix(vec3(0.72, 0.045, 0.20), vec3(0.90, 0.16, 0.34), grain);
        if (fore) {
          float slant = p.y + 0.30 * p.x;
          c = olive;
          c = mix(c, rose, 1.0 - smoothstep(0.020, 0.032, edge + 0.012 * (broad - 0.5)));
          c = mix(c, rose, band(slant + 0.012 * (broad - 0.5), 0.093, 0.114, 0.004) * smoothstep(0.03, 0.1, p.x));
          c = mix(c, vec3(0.85, 0.55, 0.50), line(slant - 0.090, 0.0014) * 0.8);
          c = mix(c, rose * 0.85, smoothstep(0.62, 0.86, u + 0.10 * (broad - 0.5)) * smoothstep(0.35, 0.60, s) * 0.95);
          c = mix(c, vec3(0.92), 1.0 - smoothstep(0.0025, 0.004, distance(p, vec2(0.165, 0.128))));
        } else {
          c = mix(vec3(0.012, 0.006, 0.010), rose, smoothstep(0.50, 0.58, u + 0.10 * (broad - 0.5)));
          c = mix(c, vec3(0.95, 0.36, 0.48), smoothstep(0.80, 0.95, u) * 0.5);
        }
        veinTint = c * 0.6; fringe = fore ? 0.4 : 1.0; fringeColour = vec3(0.92, 0.80, 0.78); gloss = 0.35;
      } else if (uKind == 3) { // Garden tiger
        if (fore) {
          vec2 g = vec2(u * 3.7, s * 3.3) + 0.45 * vec2(noise(p * 20.0), noise(p * 20.0 + 9.0));
          float f1 = 9.0, f2 = 9.0;
          for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) {
            vec2 k = floor(g) + vec2(x, y);
            float d = distance(g, k + 0.5 + 0.62 * (vec2(hash(k + 3.0), hash(k + 17.0)) - 0.5));
            if (d < f1) { f2 = f1; f1 = d; } else f2 = min(f2, d);
          }
          float gap = f2 - f1;
          c = mix(vec3(0.88, 0.74, 0.50), vec3(0.95, 0.86, 0.66), grain);
          vec3 choc = mix(vec3(0.060, 0.018, 0.008), vec3(0.16, 0.052, 0.018), grain);
          c = mix(c, choc, smoothstep(0.17, 0.21, gap + 0.05 * (grain - 0.5)));
          c = mix(c, vec3(0.80, 0.50, 0.24), band(gap, 0.13, 0.17, 0.02) * 0.6);
        } else {
          c = mix(vec3(0.80, 0.045, 0.010), vec3(0.95, 0.13, 0.022), grain);
          c = mix(c, vec3(0.95, 0.28, 0.05), smoothstep(0.80, 1.0, u) * 0.6);
          vec2 spots[6]; spots[0] = vec2(0.222, -0.035); spots[1] = vec2(0.248, -0.103); spots[2] = vec2(0.198, -0.178); spots[3] = vec2(0.122, -0.205); spots[4] = vec2(0.150, -0.088); spots[5] = vec2(0.075, -0.125);
          for (int i = 0; i < 6; i++) {
            float size = i < 4 ? 0.022 : 0.018, d = length((p - spots[i]) * vec2(1.0, 0.85)) + 0.007 * (noise(p * 60.0 + float(i)) - 0.5);
            c = mix(c, vec3(0.95, 0.50, 0.08), 1.0 - smoothstep(size, size + 0.006, d));
            c = mix(c, vec3(0.004, 0.006, 0.016), 1.0 - smoothstep(size - 0.004, size - 0.001, d));
            c = mix(c, vec3(0.02, 0.10, 0.42), 1.0 - smoothstep(size - 0.014, size - 0.007, d));
          }
        }
        veinTint = c * 0.72; fringe = 0.6; fringeColour = fore ? vec3(0.55, 0.32, 0.16) : vec3(0.95, 0.40, 0.10); gloss = 0.3;
      } else if (uKind == 4) { // Death's-head hawk-moth
        if (fore) {
          float w = u + 0.05 * sin(s * 19.0) + 0.09 * (noise(p * 26.0) - 0.5);
          c = mix(vec3(0.012, 0.014, 0.030), vec3(0.055, 0.046, 0.060), grain);
          c = mix(c, vec3(0.62, 0.30, 0.055), smoothstep(0.52, 0.72, fbm(p * vec2(34.0, 30.0) + 3.0)) * band(u, 0.12, 0.95, 0.06) * 0.85);
          c = mix(c, vec3(0.78, 0.60, 0.33), (line(w - 0.33, 0.012) + line(w - 0.62, 0.010) + line(w - 0.70, 0.007)) * 0.75);
          c = mix(c, vec3(0.86, 0.45, 0.07), band(edge, 0.004, 0.017, 0.004) * smoothstep(0.45, 0.60, s) * smoothstep(0.12, 0.3, abs(fract(fan) - 0.5)) * 0.9);
          c = mix(c, vec3(0.96, 0.88, 0.68), 1.0 - smoothstep(0.0042, 0.0062, distance(p, vec2(0.172, 0.125))));
        } else {
          c = mix(vec3(0.88, 0.40, 0.018), vec3(0.98, 0.60, 0.07), grain);
          float w = u + 0.022 * sin(s * 24.0);
          c = mix(c, vec3(0.014, 0.010, 0.014), max(band(w, 0.50, 0.565, 0.012), band(w, 0.72, 0.835, 0.014)));
          c = mix(c, vec3(0.014, 0.010, 0.014), smoothstep(0.83, 0.86, w) * (1.0 - smoothstep(0.10, 0.17, abs(fract(fan) - 0.5))));
        }
        veinTint = fore ? vec3(0.30, 0.17, 0.06) : vec3(0.25, 0.10, 0.02); fringe = 0.6; fringeColour = fore ? vec3(0.30, 0.18, 0.08) : vec3(0.95, 0.62, 0.15); gloss = 0.3;
      } else { // Clifden nonpareil
        float scallop = 0.018 * abs(sin(fan * PI));
        if (fore) {
          float w = u + 0.030 * abs(fract(fan * 1.5) - 0.5) + 0.07 * (noise(p * 22.0) - 0.5);
          c = mix(vec3(0.22, 0.26, 0.32), vec3(0.56, 0.60, 0.65), grain);
          c = mix(c, vec3(0.15, 0.17, 0.21), smoothstep(0.50, 0.66, broad) * 0.75);
          float zig = line(w - 0.24, 0.008) + line(w - 0.28, 0.005) + line(w - 0.50, 0.007) + line(w - 0.70, 0.009) + line(w - 0.745, 0.005) + line(w - 0.88, 0.006);
          c = mix(c, vec3(0.020, 0.022, 0.034), min(zig, 1.0) * 0.9);
          c = mix(c, vec3(0.88, 0.89, 0.90), (line(w - 0.725, 0.008) + line(w - 0.52, 0.007)) * 0.7);
          c = mix(c, vec3(0.07, 0.07, 0.09), line(length((p - vec2(0.19, 0.115)) * vec2(1.0, 0.8)) - 0.013, 0.0022));
        } else {
          c = vec3(0.008, 0.008, 0.016);
          float belt = band(u + 0.03 * sin(s * 7.0) + 0.02 * (noise(p * 30.0) - 0.5), 0.52, 0.72, 0.012);
          c = mix(c, mix(vec3(0.055, 0.10, 0.80), vec3(0.20, 0.30, 1.0), grain), belt);
        }
        c = mix(c, vec3(0.85, 0.87, 0.92), (1.0 - smoothstep(0.004, 0.006, edge - scallop * 0.35)) * outer * (fore ? 0.55 : 1.0));
        veinTint = c * 0.6; fringe = 1.0; fringeColour = vec3(0.86, 0.88, 0.93); gloss = 0.35; shine = fore ? 0.0 : 0.35;
      }
      c = mix(c, veinTint, vein * 0.75);

      // Scales, in overlapping rows across the wing
      vec2 lay = vec2(angle * 0.30, r) * 170.0; lay.x += 0.5 * mod(floor(lay.y), 2.0) + 0.25 * noise(p * 40.0);
      vec2 tileId = floor(lay) + 211.0, f = fract(lay);
      float scale = hash(tileId + float(uKind) * 31.0), arch = f.y - 0.35 * (1.0 - pow(abs(f.x * 2.0 - 1.0), 2.0));
      c *= 0.80 + 0.34 * scale;
      c *= 0.88 + 0.16 * smoothstep(-0.35, 0.5, arch);
      // Long hairs near the root
      float hair = noise(vec2(angle * 90.0, r * 26.0)) * smoothstep(0.34, 0.05, u);
      c *= 1.0 + 0.7 * (hair - 0.25 * smoothstep(0.34, 0.05, u));

      // The margin, with a fringe of hairs
      float strand = noise(vec2(angle * R * 620.0, 3.0));
      float cut = mix(0.0, 0.0085 * (0.35 + 0.65 * strand), fringe * outer);
      float aa = fwidth(edge) + 1e-5;
      alpha = smoothstep(0.0, aa * 1.5, edge - cut) * step(r, 0.6) * step(0.02, R);
      float hairs = (1.0 - smoothstep(0.0075, 0.0095, edge)) * outer * fringe;
      c = mix(c, fringeColour * (0.65 + 0.5 * strand), hairs);
      height = vein * 0.0022 + 0.0006 * scale + 0.0006 * arch * (1.0 - hairs) + 0.0025 * sin(fan * 2.0 * PI) * smoothstep(0.1, 0.5, u) * (r * 3.0);
      shine *= 1.0 - hairs;
      gloss *= 0.5 + scale;
    } else {
      // The body: head, chest and belly of fur
      vec3 back = vec3(0.85, 0.86, 0.74), belly = vec3(0.80, 0.82, 0.70), mark = belly, feeler = vec3(0.55, 0.42, 0.18);
      float comb = 1.0; float stripe = 0.0;
      if (uKind == 1) { back = vec3(0.02, 0.20, 0.09); belly = vec3(0.30, 0.16, 0.02); mark = vec3(0.01); feeler = vec3(0.05); comb = 0.0; stripe = 0.6; }
      if (uKind == 2) { back = vec3(0.55, 0.40, 0.09); belly = vec3(0.60, 0.44, 0.10); mark = vec3(0.80, 0.07, 0.24); feeler = vec3(0.85, 0.62, 0.55); comb = 0.12; }
      if (uKind == 3) { back = vec3(0.14, 0.045, 0.018); belly = vec3(0.88, 0.10, 0.015); mark = vec3(0.01, 0.01, 0.03); feeler = vec3(0.80, 0.66, 0.48); comb = 0.35; stripe = 0.8; }
      if (uKind == 4) { back = vec3(0.045, 0.036, 0.045); belly = vec3(0.92, 0.50, 0.03); mark = vec3(0.012, 0.012, 0.02); feeler = vec3(0.16, 0.10, 0.06); comb = 0.10; stripe = 1.0; }
      if (uKind == 5) { back = vec3(0.50, 0.53, 0.58); belly = vec3(0.34, 0.37, 0.43); mark = vec3(0.12, 0.13, 0.17); feeler = vec3(0.40, 0.38, 0.36); comb = 0.0; stripe = 0.5; }
      float plump = uKind == 2 || uKind == 4 ? 1.0 : 0.0;
      float tail = plump > 0.5 ? -0.205 : -0.165;
      // Half width of the body at each height
      float chest = 0.050 * sqrt(max(0.0, 1.0 - pow((p.y - 0.078) / 0.070, 2.0)));
      float t = clamp((0.055 - p.y) / (0.055 - tail), 0.0, 1.0);
      float abdomen = step(tail, p.y) * step(p.y, 0.055) * mix(0.036, 0.040, plump) * pow(max(0.0, 1.0 - pow(t, 2.6)), 0.62) * (1.0 - 0.05 * abs(sin(t * 24.0)));
      float head = 0.024 * sqrt(max(0.0, 1.0 - pow((p.y - 0.155) / 0.024, 2.0)));
      float w = max(max(chest, abdomen), head);
      vec2 flow = vec2(p.x * 1.0 + 0.10 * p.y, p.y + 1.1 * p.x);
      float fur = noise(vec2(flow.x * 520.0, flow.y * 95.0)) * 0.6 + noise(vec2(flow.x * 900.0, flow.y * 150.0) + 5.0) * 0.4;
      float clump = fbm(vec2(flow.x * 150.0, flow.y * 45.0));
      float isBelly = smoothstep(0.03, 0.0, p.y + 0.012 * (fur - 0.5));
      c = mix(back, belly, isBelly);
      float rings = smoothstep(0.1, 0.5, sin(t * 44.0));
      c = mix(c, mark, isBelly * rings * stripe);
      if (uKind == 2) {
        c = mix(c, mark, (1.0 - isBelly) * band(p.x, 0.021, 0.032, 0.003) + isBelly * (1.0 - smoothstep(0.004, 0.008, p.x)));
        c = mix(c, mark, isBelly * smoothstep(0.022, 0.030, p.x));
      }
      if (uKind == 3) c = mix(c, vec3(0.75, 0.05, 0.01), band(p.y, 0.128, 0.142, 0.003));
      if (uKind == 4) {
        c = mix(c, vec3(0.16, 0.20, 0.34), isBelly * (1.0 - smoothstep(0.007, 0.012, p.x)));
        // The skull
        vec2 k = p - vec2(0.0, 0.090);
        float dome = length(k * vec2(1.0, 0.95)) - 0.031;
        float jaw = max(abs(k.x) - 0.018 + 0.18 * max(0.0, -k.y - 0.03), abs(k.y + 0.036) - 0.016);
        float bone = 1.0 - smoothstep(-0.002, 0.003, min(dome, jaw) + 0.004 * (fur - 0.5));
        float holes = 1.0 - smoothstep(-0.002, 0.002, length((k - vec2(0.0125, -0.002)) * vec2(1.0, 0.85)) - 0.0088);
        holes = max(holes, 1.0 - smoothstep(-0.001, 0.002, max(abs(k.x) - 0.0035, abs(k.y + 0.0195) - 0.005)));
        holes = max(holes, line(k.x - 0.0055, 0.0009) * band(k.y, -0.049, -0.034, 0.001));
        holes = max(holes, line(k.x - 0.0125, 0.0009) * band(k.y, -0.049, -0.034, 0.001));
        c = mix(c, vec3(0.90, 0.66, 0.30), bone);
        c = mix(c, vec3(0.03, 0.02, 0.02), bone * holes);
      }
      if (uKind == 1) shine = 0.6;
      c *= 0.45 + 0.75 * fur + 0.35 * clump;
      float x = p.x / max(w, 1e-4);
      c *= 1.0 - 0.45 * smoothstep(0.55, 1.05, x);
      float reachOut = w * (0.86 + 0.26 * fur) + 0.009 * fur * fur;
      alpha = (1.0 - smoothstep(reachOut - 0.0014, reachOut + 0.0006, p.x)) * step(0.002, w);
      height = 0.010 * fur + 0.007 * clump;
      gloss = 0.18;
      // A round dark eye
      float eye = length(p - vec2(0.0165, 0.160)) / 0.0095;
      if (eye < 1.0) { c = vec3(0.010, 0.008, 0.012) + 0.55 * (1.0 - smoothstep(0.0, 0.3, length(p - vec2(0.0145, 0.1635)) / 0.0095)); gloss = 1.0; alpha = 1.0; height = 0.012 * (1.0 - eye * eye); }

      // Feathered feelers
      vec2 a = vec2(0.010, 0.170), b = uKind == 2 || uKind == 4 ? vec2(0.045, 0.225) : vec2(0.030, 0.232), e = vec2(0.115, 0.236);
      if (comb < 0.05) e = vec2(0.135, 0.245);
      float best = 1.0, along = 0.0, sideways = 0.0;
      for (int i = 0; i < 40; i++) {
        float t0 = float(i) / 40.0, t1 = float(i + 1) / 40.0;
        vec2 p0 = mix(mix(a, b, t0), mix(b, e, t0), t0), p1 = mix(mix(a, b, t1), mix(b, e, t1), t1);
        vec2 d = p1 - p0; float h = clamp(dot(p - p0, d) / dot(d, d), 0.0, 1.0);
        float l = distance(p, p0 + h * d);
        if (l < best) { best = l; along = mix(t0, t1, h); sideways = sign(d.x * (p.y - p0.y) - d.y * (p.x - p0.x)); }
      }
      float shaft = mix(0.0017, 0.0007, along) * (comb < 0.2 && comb > 0.05 ? 1.7 : 1.0);
      float plume = 0.027 * comb * pow(sin(PI * clamp(along * 0.96 + 0.03, 0.0, 1.0)), 0.7);
      float teeth = 1.0 - smoothstep(0.16, 0.32, abs(fract(along * 46.0 - best * 210.0 * comb) - 0.5));
      float feel = max(1.0 - smoothstep(shaft, shaft + 0.0008, best), teeth * (1.0 - smoothstep(plume - 0.002, plume, best)) * step(0.0001, plume) * 0.95);
      feel *= step(0.02, along) * step(along, 0.995);
      if (alpha < 0.5) { c = mix(feeler * (0.8 + 0.5 * smoothstep(plume, 0.0, best)), c, alpha); height = 0.004 * feel; gloss = 0.3; }
      alpha = max(alpha, feel);
    }

    if (uLie == 1) {
      // The lie of the surface, from how its height changes across the picture
      vec2 px = uFrame.xy * vec2(dFdx(vUv.x), dFdy(vUv.y));
      vec2 n = clamp(-vec2(dFdx(height), dFdy(height)) / px * 0.9, -0.95, 0.95);
      gl_FragColor = vec4(n * 0.5 + 0.5, clamp(shine, 0.0, 1.0), clamp(gloss, 0.0, 1.0));
    } else gl_FragColor = vec4(sqrt(clamp(c, 0.0, 1.0)) * alpha, alpha);
  }
`;
