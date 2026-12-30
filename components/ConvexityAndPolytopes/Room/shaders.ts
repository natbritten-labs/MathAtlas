/**
 * The palace, worked out ray by ray. A straight line of sight is a circle on the 3-sphere, each soap film a piece of a
 * great sphere, so films and struts are met exactly and in order from the eye outwards, and nothing has to be sorted.
 */
export const PALACE_FRAGMENT = /* glsl */ `
  precision highp float;
  varying vec2 vScreen;
  uniform float uTan, uShift, uPixel, uShow, uClock;
  uniform vec3 uEye;
  uniform mat3 uLook;       // right, up, ahead
  uniform vec3 uFace[6];    // directions of six faces of a cell; the other six are opposite
  uniform vec2 uReach;      // cosine and sine of the angle from the middle of a cell to its faces
  uniform vec2 uCorner;     // the same for its corners
  uniform float uSize;      // of a cell, next to a cell of the finished shape
  uniform float uMeet;      // cosine of the angle between the outward walls of two neighbouring faces
  uniform bool uLoose;      // still thirteen separate dodecahedra
  uniform mat4 uCell[13];   // those thirteen, from their own middle to the room
  uniform float uHere[13];
  uniform float uGap;       // 1 while the thirteen are apart, 0 when their faces have met
  uniform mat4 uTurn;       // the whole shape, turned in four dimensions
  uniform vec4 uStart;      // the cell the eye is in
  uniform vec4 uSeed;       // the cell that everything grew from
  uniform vec2 uGrown;      // how far from it, as an angle, the struts and the films have come
  uniform vec4 uRingA, uRingB; // the plane of the ring of ten lit cells
  uniform vec4 uLit;        // the chosen cell
  uniform vec3 uGlow;       // ring: how many cells far it is lit, how bright; the ring linked with it
  uniform float uChosen;
  uniform float uWave;      // angle of a ripple that runs out from the chosen cell

  const vec3 RUBY = vec3(1.0, 0.035, 0.12);
  const vec3 BLUE = vec3(0.03, 0.16, 1.0);
  const vec3 GOLD = vec3(1.0, 0.62, 0.22);

  vec3 colour = vec3(0.0);
  vec3 through = vec3(1.0);

  vec4 qmul(vec4 a, vec4 b) { return vec4(a.w * b.xyz + b.w * a.xyz + cross(a.xyz, b.xyz), a.w * b.w - dot(a.xyz, b.xyz)); }
  float panel(vec3 r, vec3 ahead, vec3 right, vec2 size, float panes, float blur) {
    float z = dot(r, ahead);
    if (z < 0.05) return 0.0;
    vec2 p = vec2(dot(r, right), dot(r, cross(ahead, right))) / z / size;
    vec2 soft = 0.06 + blur / size;
    vec2 e = smoothstep(1.0 + soft, 1.0 - soft, abs(p)) / (1.0 + 0.6 * soft);
    float bar = abs(fract((p.x * 0.5 + 0.5) * panes) - 0.5);
    return e.x * e.y * mix(smoothstep(0.5, 0.45, bar), 0.92, min(1.0, blur * 4.0));
  }
  /**
   * What stands round the room, seen only in reflections: tall windows, one warm and one cool, and a dim sky.
   * On a strut a few pixels wide each pixel sees a wide piece of it, 'blur' across, or the highlights would sparkle.
   */
  vec3 surroundings(vec3 r, float blur) {
    vec3 c = mix(vec3(0.008, 0.01, 0.025), vec3(0.03, 0.05, 0.14), smoothstep(-0.6, 1.0, r.y));
    c += vec3(6.5, 5.2, 3.8) * panel(r, normalize(vec3(-0.75, 0.5, 0.45)), normalize(vec3(0.45, 0.0, 0.75)), vec2(0.34, 0.6), 3.0, blur);
    c += vec3(3.0, 4.6, 8.0) * panel(r, normalize(vec3(0.85, 0.12, -0.3)), normalize(vec3(0.3, 0.0, 0.85)), vec2(0.16, 0.85), 2.0, blur);
    c += vec3(3.6, 3.7, 4.6) * panel(r, normalize(vec3(0.2, 0.3, -1.0)), normalize(vec3(1.0, 0.0, 0.2)), vec2(0.36, 0.24), 4.0, blur);
    return c;
  }
  /** Light reflected by a film of soapy water: both of its sides reflect, and the two waves add or cancel */
  vec3 soap(float slope, float nanometres) {
    float f = 0.02 + 0.98 * pow(1.0 - slope, 5.0);
    float inside = sqrt(1.0 - (1.0 - slope * slope) / 1.77);
    vec3 s = sin(6.2832 * 1.33 * nanometres * inside / vec3(640.0, 535.0, 450.0));
    vec3 k = 4.0 * f * s * s;
    return k / ((1.0 - f) * (1.0 - f) + k);
  }
  /** From a direction along the sphere to the direction it has in the room */
  vec3 flatten(vec4 at, vec4 v) { return normalize(v.xyz * (1.0 + at.w) - at.xyz * v.w); }

  /**
   * The line of sight goes through wall 'wall' of a cell at P, in direction D, both seen from the middle of the cell.
   * 'other' and 'third' are the walls nearest to P after it. 'finest' is the width of a pixel there.
   */
  void meet(mat4 toRoom, vec4 body, vec4 P, vec4 D, vec4 wall, vec4 other, vec4 third, float finest, float far, vec2 here, vec4 jewel, float amount) {
    if (here.x < 0.002) return;
    float x = dot(D, wall), y = dot(D, other);
    float sine2 = 1.0 - uMeet * uMeet;
    float across = sqrt(max(1e-8, (x * x + y * y - 2.0 * uMeet * x * y) / sine2));
    float edge = -dot(P, other) / sqrt(sine2);  // distance to the edge along the film
    vec4 corner = vec4(normalize(wall.xyz + other.xyz + third.xyz) * uCorner.y, uCorner.x) - P;
    float off = length(corner);
    // Real films meet in a channel of water that widens where channels join
    float thick = uSize * (0.0042 + 0.008 * exp(-off / (0.022 * uSize)));
    float r = max(thick, 0.62 * finest);
    float b = edge * abs(x) / across;
    vec4 at = toRoom * P;
    vec4 seen = toRoom * D;
    vec3 eye = flatten(at, seen);
    // Light from the two linked rings of coloured cells
    float near = dot(body, uRingA) * dot(body, uRingA) + dot(body, uRingB) * dot(body, uRingB);
    vec3 lamp = RUBY * exp(-11.0 * (1.0 - near)) * uGlow.y + BLUE * exp(-11.0 * near) * uGlow.z;
    float dim = far;

    float rod = edge < 2.6 * r ? smoothstep(r + 0.5 * finest, r - 0.5 * finest, b) : 0.0;
    if (rod * here.x > 0.002) {
      vec4 u = (other - uMeet * wall) / sqrt(sine2);
      vec4 dn = ((x - uMeet * y) * wall + (y - uMeet * x) * other) / sine2 / across; // the part of D at right angles to the edge
      vec4 w = -edge * u;
      w -= dn * dot(w, dn);
      float s = min(1.0, length(w) / r);
      vec3 n = flatten(at, toRoom * (w / r - dn * sqrt(1.0 - s * s)));
      float facing = clamp(-dot(n, eye), min(0.9, 0.7 * sqrt(finest / r)), 1.0); // no glittering outline
      float f = 0.05 + 0.95 * pow(1.0 - facing, 4.0);
      vec3 light = surroundings(reflect(eye, n), 1.6 * finest / r) * (0.16 + 0.5 * f);
      light += vec3(0.022, 0.028, 0.045) + lamp * (0.1 + 0.8 * f);
      light += jewel.rgb * amount * (0.12 + 0.9 * f);
      float solid = rod * here.x * mix(1.0, 0.75, smoothstep(1.0, 4.0, r / thick));
      colour += through * light * solid * dim;
      through *= 1.0 - solid;
    }
    if (here.y > 0.002) {
      vec3 n = flatten(at, toRoom * wall);
      float slope = clamp(abs(x), 0.0, 1.0);
      if (dot(n, eye) > 0.0) n = -n;
      // Thin at the top, thick below, and never quite still
      vec4 g = vec4(body.xyz / uSize, body.w) * 7.0;
      float swirl = sin(g.x + 1.7 * sin(g.y + 0.13 * uClock)) + sin(g.z + 1.9 * sin(g.w - 0.11 * uClock));
      float nm = 252.0 + 17.0 * swirl - 30.0 * at.y / uSize;
      vec3 k = soap(slope, clamp(nm, 150.0, 310.0)) * here.y;
      vec3 light = k * (surroundings(reflect(eye, n), 0.0) + lamp * 0.25);
      light /= 1.0 + 0.45 * max(light.r, max(light.g, light.b)); // no glare where a film is seen edge on
      float rim = exp(-edge / (0.03 * clamp(0.9 * (1.0 + at.w), 0.2, 1.0) * uSize));
      light += jewel.rgb * amount * here.y * (0.02 + 0.34 * rim) * (0.6 + 0.4 / (slope + 0.25));
      colour += through * light * dim;
      through *= 1.0 - k;
      through *= mix(vec3(1.0), jewel.rgb * 0.8 + 0.2, 0.3 * min(1.0, amount) * here.y);
    }
  }
  /** The two walls nearest to P, apart from the one the line goes through */
  void nearest(vec4 P, int skip, float skipSide, out vec4 other, out vec4 third) {
    float a = -9.0, b = -9.0;
    for (int j = 0; j < 6; j++) {
      float v = dot(uFace[j], P.xyz);
      for (int k = 0; k < 2; k++) {
        float side = k == 0 ? 1.0 : -1.0;
        if (j == skip && side == skipSide) continue;
        float f = side * v;
        if (f > a) { b = a; third = other; a = f; other = vec4(uFace[j] * side * uReach.x, -uReach.y); }
        else if (f > b) { b = f; third = vec4(uFace[j] * side * uReach.x, -uReach.y); }
      }
    }
  }
  /** Colour and strength of a lit cell */
  vec4 jewelOf(vec4 c, out float amount) {
    float a = dot(c, uRingA), b = dot(c, uRingB), near = a * a + b * b;
    float same = dot(c, uLit);
    amount = 0.0;
    vec4 jewel = vec4(0.0);
    if (near > 0.99) { jewel.rgb = RUBY; amount = uGlow.y * smoothstep(0.0, 1.0, uGlow.x - acos(clamp(same, -1.0, 1.0)) / 0.62832); }
    if (near < 0.01) { jewel.rgb = BLUE; amount = uGlow.z; }
    if (same > 0.99 && uChosen > 0.0) { jewel.rgb = mix(jewel.rgb, GOLD, uChosen); amount = max(amount, 1.6 * uChosen); }
    return jewel;
  }

  void closed(vec3 dir) {
    vec4 q0 = vec4(2.0 * uEye, 1.0 - dot(uEye, uEye)) * uTurn;
    vec4 q1 = vec4(2.0 * dir, -2.0 * dot(uEye, dir)) * uTurn;
    vec4 q2 = vec4(0.0, 0.0, 0.0, -1.0) * uTurn;
    vec4 c = uStart, back = vec4(-c.xyz, c.w);
    q0 = qmul(back, q0); q1 = qmul(back, q1); q2 = qmul(back, q2);
    float t = 0.0, amount;
    vec4 jewel = jewelOf(c, amount);
    for (int i = 0; i < 22; i++) {
      float best = 1e8, side = 1.0;
      int k = -1;
      vec3 h = vec3(q2.w, q1.w, q0.w) * uReach.y;
      for (int j = 0; j < 6; j++) {
        vec3 g = vec3(dot(uFace[j], q2.xyz), dot(uFace[j], q1.xyz), dot(uFace[j], q0.xyz)) * uReach.x;
        for (int s = 0; s < 2; s++) {
          float sg = s == 0 ? 1.0 : -1.0;
          vec3 f = sg * g - h;
          float under = f.y * f.y - 4.0 * f.x * f.z;
          if (under <= 0.0) continue;
          float root = sqrt(under);
          // The one root at which the line goes out through this wall
          float at = f.y > 0.0 ? -2.0 * f.z / (f.y + root) : (root - f.y) / (2.0 * f.x);
          if (at > t - 1e-5 && at < best) { best = at; k = j; side = sg; }
        }
      }
      if (k < 0 || best > 400.0) break;
      t = best;
      vec4 Q = q0 + t * (q1 + t * q2);
      float m = length(Q);
      vec4 P = Q / m, D = q1 + 2.0 * t * q2;
      D = (D - P * dot(P, D)) * 0.5;
      vec4 wall = vec4(uFace[k] * side * uReach.x, -uReach.y), other, third;
      nearest(P, k, side, other, third);
      vec4 body = qmul(c, P);
      vec4 turn = vec4(uFace[k] * side * 2.0 * uReach.x * uReach.y, 1.0 - 2.0 * uReach.y * uReach.y);
      vec4 next = qmul(c, turn);
      float from = acos(clamp(dot(body, uSeed), -1.0, 1.0));
      float old = max(dot(c, uSeed), dot(next, uSeed)) > 0.8 ? 1.0 : 0.0; // a wall of the first thirteen
      vec2 here = max(vec2(old), smoothstep(vec2(0.0), vec2(0.03, 0.12), uGrown - from));
      float more;
      vec4 after = jewelOf(next, more);
      vec4 j = more > amount ? after : jewel;
      float a = max(more, amount);
      float ripple = uWave > 0.0 ? exp(-pow((acos(clamp(dot(body, uLit), -1.0, 1.0)) - uWave) / 0.09, 2.0)) : 0.0;
      if (ripple > 0.01 && a < 0.7) { j.rgb = mix(j.rgb, GOLD, ripple); a = max(a, 0.7 * ripple); }
      mat4 toRoom = uTurn * mat4(c.w, c.z, -c.y, -c.x, -c.z, c.w, c.x, -c.y, c.y, -c.x, c.w, -c.z, c.x, c.y, c.z, c.w);
      float finest = uPixel * t * 2.0 / m;
      if (i == 0) a *= 0.3; // the cell the eye is in must not veil the rest
      a *= clamp(1.7 / m, 0.12, 1.0); // the light of a large cell is spread more thinly
      meet(toRoom, body, P, D, wall, other, third, finest, exp(-0.27 * float(i)), here * smoothstep(0.1, 0.5, t), j, a);
      if (max(through.r, max(through.g, through.b)) < 0.02) break;
      back = vec4(-turn.xyz, turn.w);
      q0 = qmul(back, q0); q1 = qmul(back, q1); q2 = qmul(back, q2);
      c = next; jewel = after; amount = more;
    }
  }

  void loose(vec3 dir) {
    vec4 Q0 = vec4(2.0 * uEye, 1.0 - dot(uEye, uEye)), Q1 = vec4(2.0 * dir, -2.0 * dot(uEye, dir)), Q2 = vec4(0.0, 0.0, 0.0, -1.0);
    vec2 span[13];
    ivec2 door[13];
    for (int i = 0; i < 13; i++) {
      span[i] = vec2(1e9);
      if (uHere[i] <= 0.0) continue;
      vec4 q0 = Q0 * uCell[i], q1 = Q1 * uCell[i], q2 = Q2 * uCell[i];
      vec3 h = vec3(q2.w, q1.w, q0.w) * uReach.y;
      float lo = 0.0, hi = 1e8;
      ivec2 by = ivec2(-1);
      bool hit = true;
      // First the walls that bulge out of the cell, then those that bulge into it, twice as one may move the start past another
      for (int n = 0; n < 36 && hit; n++) {
        int j = n % 12;
        vec3 v = uFace[j / 2] * (j % 2 == 0 ? 1.0 : -1.0);
        vec3 f = vec3(dot(v, q2.xyz), dot(v, q1.xyz), dot(v, q0.xyz)) * uReach.x - h;
        if ((f.x > 0.0) != (n < 12)) continue;
        float under = f.y * f.y - 4.0 * f.x * f.z;
        if (under <= 0.0) { hit = f.x <= 0.0; continue; }
        float s = f.y > 0.0 ? f.y + sqrt(under) : f.y - sqrt(under);
        float one = -2.0 * f.z / s, two = -s / (2.0 * f.x);
        float goIn = f.y > 0.0 ? two : one, goOut = f.y > 0.0 ? one : two;
        bool enters = f.x > 0.0 || goOut <= lo, leaves = f.x > 0.0 || goOut > lo;
        if (enters && goIn > lo) { lo = goIn; by.x = j; }
        if (leaves && goOut < hi) { hi = goOut; by.y = j; }
      }
      if (!hit) continue;
      if (lo < hi) { span[i] = vec2(lo, hi); door[i] = by; }
    }
    vec2 last = vec2(-1.0);
    for (int n = 0; n < 14; n++) {
      float best = 1e8;
      ivec2 pick = ivec2(-1);
      for (int i = 0; i < 13; i++) for (int e = 0; e < 2; e++) {
        float t = span[i][e], order = float(2 * i + e);
        if ((t > last.x || (t == last.x && order > last.y)) && t < best) { best = t; pick = ivec2(i, e); }
      }
      if (pick.x < 0) break;
      last = vec2(best, float(2 * pick.x + pick.y));
      int j = door[pick.x][pick.y];
      if (j < 0) continue;
      float side = j % 2 == 0 ? 1.0 : -1.0, t = best;
      mat4 toRoom = uCell[pick.x];
      vec4 Q = (Q0 + t * (Q1 + t * Q2)) * toRoom;
      float m = length(Q);
      vec4 P = Q / m, D = (Q1 + 2.0 * t * Q2) * toRoom;
      D = (D - P * dot(P, D)) * 0.5;
      vec4 wall = vec4(uFace[j / 2] * side * uReach.x, -uReach.y), other, third;
      nearest(P, j / 2, side, other, third);
      vec4 body = (toRoom * P) * uTurn;
      vec2 here = vec2(uHere[pick.x]);
      // Two films that have come together are drawn as one
      vec4 beyond = toRoom * wall;
      for (int i = 0; i < 13; i++) if (i != pick.x && uHere[i] > 0.0) {
        vec4 mid = uCell[i][3], own = toRoom[3];
        vec4 gap = mid - own;
        if (dot(normalize(gap), beyond) > 0.98) here.y *= mix(0.5, 1.0, uGap);
      }
      meet(toRoom, body, P, D, wall, other, third, uPixel * t * 2.0 / m, exp(-0.13 * float(n)), here, vec4(0.0), 0.0);
    }
  }

  void main() {
    vec3 dir = normalize(uLook * vec3(vScreen.x, vScreen.y + uShift, 1.0 / uTan));
    if (uLoose) loose(dir); else closed(dir);
    vec3 dark = vec3(0.004, 0.005, 0.014) * (0.5 + 0.5 * dir.y);
    gl_FragColor = vec4(max((colour + through * dark) * uShow, 0.0), 1.0);
  }
`;
