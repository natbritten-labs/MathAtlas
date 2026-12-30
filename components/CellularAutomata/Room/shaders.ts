/**
 * The history is kept in a stack of sheets, one for each generation. Inside the shaders a place is (column, time, row),
 * with time growing downwards towards the present, so that generation g fills the times from g to g + 1.
 */
const HISTORY = /* glsl */ `
  precision highp sampler2DArray;
  uniform sampler2DArray uHistory; // generations lived, crowding
  uniform float uNow;     // time at the floor
  uniform float uKept;    // how many generations are kept
  uniform float uFirst;   // the first generation of this pattern
  uniform float uThick;   // height of one generation
  uniform float uLeave;   // from 0 to 1 while the history drifts away
  uniform vec3 uKey;      // towards the lamp
  uniform vec3 uBack;     // towards a second lamp behind
  uniform vec3 uPane;     // towards a tall window opposite the visitor
  float window(vec3 d, vec3 at, vec2 size, float soft) {
    float k = dot(d, at);
    vec3 u = normalize(cross(vec3(0.0, 1.0, 0.0), at));
    vec2 q = abs(vec2(dot(d, u), dot(d, cross(at, u))) / max(k, 0.05));
    return step(0.05, k) * (1.0 - smoothstep(size.x - soft, size.x + soft, q.x)) * (1.0 - smoothstep(size.y - soft, size.y + soft, q.y));
  }
  /** The dark room around the board, with its lamps */
  vec3 room(vec3 d, float soft) {
    return vec3(1.0, 0.94, 0.84) * 2.6 * window(d, uKey, vec2(0.3, 0.5), soft)
      + vec3(0.8, 0.88, 1.0) * 0.8 * (window(d, uPane, vec2(0.13, 0.32), soft) + window(d, normalize(uPane + 0.42 * cross(vec3(0.0, 1.0, 0.0), uPane)), vec2(0.13, 0.32), soft))
      + vec3(0.45, 0.5, 1.0) * smoothstep(0.93, 0.99, dot(d, uBack))
      + vec3(0.006, 0.008, 0.014) * (0.5 + 0.5 * d.y);
  }
  float chance(vec3 p) { return fract(sin(dot(p, vec3(12.9898, 78.233, 37.719))) * 43758.5453); }
  /** What is known about one cell, or nothing for places outside the history */
  vec2 look(ivec3 c) {
    if (float(c.y) < uFirst || float(c.y) >= uNow || uNow - float(c.y) - 1.0 >= uKept || min(c.x, c.z) < 0 || max(c.x, c.z) >= SIDE) return vec2(0.0);
    return texelFetch(uHistory, ivec3(c.x, c.z, c.y % LAYERS), 0).rg;
  }
  bool alive(ivec3 c) { return look(c).r > 0.0; }
  /** Young cells take the colour of their time, from the present to long ago. Cells that live on turn to ruby. */
  vec3 jewel(float age, float past) {
    vec3 c = mix(vec3(0.05, 0.86, 0.74), vec3(0.01, 0.33, 0.95), smoothstep(0.0, 60.0, past));
    c = mix(c, vec3(0.12, 0.07, 0.92), smoothstep(50.0, 170.0, past));
    float k = log2(max(1.0, age * 255.0)) / 6.0;
    c = mix(c, vec3(0.55, 0.12, 0.98), smoothstep(0.35, 0.7, k));
    return mix(c, vec3(1.0, 0.06, 0.3), smoothstep(0.65, 1.0, k));
  }
`;

export const CELL_VERTEX = /* glsl */ `
  ${HISTORY}
  attribute vec3 aCell;   // column, generation, row
  uniform vec3 uEye;      // the camera, in the space of the board
  uniform float uMirror;  // −1 for the reflection in the board
  varying vec3 vPlace;    // column, time, row
  varying vec3 vWorld;
  flat varying ivec3 vCell;
  flat varying ivec3 vOut; // the way the face looks
  uniform float uFar;     // how far away the middle of the picture is
  void main() {
    ivec3 cell = ivec3(aCell + 0.5);
    float top = min(uNow - aCell.y, uKept) * uThick;
    float bottom = max(0.0, uNow - aCell.y - 1.0) * uThick;
    gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
    if (top <= bottom || aCell.y < uFirst) return;

    // Only three faces of a box can be seen at once: draw those
    float lift = uLeave * uLeave * 34.0;
    vec3 low = vec3(aCell.x - float(SIDE / 2), bottom + lift, aCell.z - float(SIDE / 2));
    vec3 high = vec3(low.x + 1.0, top + lift, low.z + 1.0);
    vec3 eye = vec3(uEye.x, uEye.y * uMirror, uEye.z);
    vec3 side = step((low + high) * 0.5, eye);
    int axis = int(position.z + 0.5);
    vec3 at = axis == 0 ? vec3(side.x, position.y, position.x) : axis == 1 ? vec3(position.x, side.y, position.y) : vec3(position.x, position.y, side.z);
    vOut = ivec3(0);
    vOut[axis] = side[axis] > 0.5 ? 1 : -1;
    ivec3 beyond = cell + ivec3(vOut.x, -vOut.y, vOut.z);
    bool lid = axis == 1 && side.y > 0.5 && uNow - aCell.y >= uKept - 0.001;
    if (uLeave == 0.0 && !lid && alive(beyond)) return;

    vec3 p = mix(low, high, at);
    vPlace = vec3(p.x + float(SIDE / 2), uNow - (p.y - lift) / uThick, p.z + float(SIDE / 2));
    vec3 middle = (low + high) * 0.5;
    // Cells shrink away one by one when the history leaves, and when the camera comes too close
    float gone = smoothstep(0.0, 0.45, uLeave * 1.45 - chance(aCell));
    gone = max(gone, 1.0 - smoothstep(min(5.0, uFar * 0.12), min(10.0, uFar * 0.25), distance(middle, eye)));
    p = mix(p, middle, gone);
    vWorld = p;
    vCell = cell;
    gl_Position = projectionMatrix * viewMatrix * vec4(p.x, p.y * uMirror, p.z, 1.0);
  }
`;

export const CELL_FRAGMENT = /* glsl */ `
  ${HISTORY}
  uniform vec3 uEye;
  uniform float uMirror;
  uniform float uPixel;   // size of a pixel one unit away
  uniform float uLight;
  uniform float uRows;    // height of the picture in pixels
  uniform float uFar;     // how far away the middle of the picture is
  uniform vec2 uWords;    // where the dark behind the words begins and is complete, up the picture
  varying vec3 vPlace;
  varying vec3 vWorld;
  flat varying ivec3 vCell;
  flat varying ivec3 vOut;

  /** A line of light along a distance of 0, never thinner than a pixel, and fainter instead */
  float line(float d, float width, float pixel) {
    float w = max(width, pixel * 0.75);
    return (1.0 - smoothstep(w - pixel * 0.6, w + pixel * 0.6, d)) * min(1.0, width / w + 0.25);
  }
  void main() {
    vec3 eye = vec3(uEye.x, uEye.y * uMirror, uEye.z);
    vec3 ray = vWorld - eye;
    float far = length(ray);
    ray /= far;
    float pixel = far * uPixel;
    vec2 here = look(vCell);
    vec3 n = vec3(vOut);
    vec3 inside = vPlace - vec3(vCell); // 0 to 1 across the cell
    float past = uNow - vPlace.y;       // generations ago
    vec3 own = jewel(here.r, past);
    float now = exp(-max(0.0, past - 0.5) / 5.0);

    // The two ways along this face, how wide they are, and what lies past each edge
    int up = vOut.x != 0 ? 1 : vOut.y != 0 ? 0 : 1;
    int across = vOut.x != 0 ? 2 : vOut.y != 0 ? 2 : 0;
    vec3 wide = vec3(1.0, uThick, 1.0);
    ivec3 out3 = ivec3(vOut.x, -vOut.y, vOut.z);
    float edge = 0.0;
    float groove = 0.0;
    float corner = 0.0; // the shade where two walls meet
    // Close to, a cell is a piece of cast glass. Far away it is a fleck of colour with a bright edge.
    float close = 1.0 - smoothstep(60.0, 200.0, far);
    // Each piece lies a little differently, so that only some of them catch the lamp
    vec3 piece = vec3(vCell.x, here.r > 0.03 ? 0 : vCell.y, vCell.z);
    vec3 bent = n + (vec3(chance(piece), chance(piece.zxy), chance(piece.yzx)) - 0.5) * 0.1;
    for (int i = 0; i < 4; i++) {
      int axis = i < 2 ? up : across;
      bool high = (i & 1) == 1;
      ivec3 step3 = ivec3(0);
      step3[axis] = high ? 1 : -1;
      float d = (high ? 1.0 - inside[axis] : inside[axis]) * wide[axis];
      bool free = !alive(vCell + step3);
      vec3 aside = vec3(step3) * vec3(1.0, -1.0, 1.0);
      // Edges are rounded, and pieces side by side meet in a fine groove. The past of one cell is a single piece.
      float b = free ? max(0.0, 1.0 - d / 0.13) : 0.0;
      bent += aside * b * b * 1.1 * (1.0 - smoothstep(0.08, 0.2, pixel));
      if (!free && axis != 1) groove = max(groove, line(d, 0.014, pixel));
      float struck = 0.25 + 1.1 * pow(max(0.0, dot(normalize(n + aside), uKey)), 2.0);
      if (free) edge = max(edge, line(d, 0.05, pixel) * (axis == 1 || vOut.y != 0 ? 1.0 : 0.3) * mix(1.0, struck, 0.35 + 0.65 * close));
      else if (alive(vCell + step3 + out3)) corner = max(corner, 1.0 - smoothstep(0.0, 0.8, d));
    }
    // Every generation is a thin pane of its own
    float panes = 0.0;
    if (vOut.y == 0) {
      float d = min(inside.y, 1.0 - inside.y) * uThick;
      panes = line(d, 0.022, pixel) * (1.0 - smoothstep(0.12, 0.4, pixel / uThick));
    }

    float crowd = look(vCell + out3 * 2).g;
    float open = 1.0 - 0.85 * smoothstep(0.02, 0.45, max(crowd, here.g * 0.7));
    // The shape of the whole, without its steps: away from where the cells are crowded
    vec3 form = vec3(
      look(vCell - ivec3(4, 0, 0)).g - look(vCell + ivec3(4, 0, 0)).g,
      0.6 * (look(vCell + ivec3(0, 8, 0)).g - look(vCell - ivec3(0, 8, 0)).g) + 0.02,
      look(vCell - ivec3(0, 0, 4)).g - look(vCell + ivec3(0, 0, 4)).g);
    form = normalize(form + 0.12 * n + 1e-4);
    // Soft shadows: how crowded it is on the way to the lamp
    float shade = 0.0;
    for (int i = 1; i < 6; i++) {
      vec3 q = vPlace + vec3(uKey.x, -uKey.y / uThick, uKey.z) * float(i * i + 3) * 1.1;
      shade += look(ivec3(floor(q))).g;
    }
    float key = max(0.0, 0.25 + 0.75 * dot(form, uKey)) * exp(-shade * 3.2);
    float back = pow(max(0.0, dot(form, uBack)), 2.0);

    // Look on through the glass, from cell to cell
    bent = normalize(bent);
    vec3 through = normalize(mix(ray, refract(ray, bent, 0.68), close));
    vec3 dir = vec3(through.x, -through.y / uThick, through.z);
    vec3 way = sign(dir);
    vec3 per = 1.0 / max(abs(dir), 1e-5);
    ivec3 cell = vCell;
    vec3 next = mix((vPlace - vec3(cell)) * per, (1.0 - (vPlace - vec3(cell))) * per, step(0.0, dir));
    float t = 0.0;
    float clear = 0.8;
    vec3 deep = vec3(0.0);
    vec2 was = here;
    float path = 0.0;     // how much glass the light has come through
    float ground = 0.0;   // light from the board seen through it
    vec3 from = vPlace;
    int bounces = 0;
    for (int i = 0; i < 14; i++) {
      vec3 first = step(next.xyz, min(next.yzx, next.zxy));
      int axis = first.x > 0.5 ? 0 : first.y > 0.5 ? 1 : 2;
      float to = next[axis];
      if (was.r > 0.0) {
        float thick = max(0.0, to - t);
        deep += jewel(was.r, past) * clear * thick * 0.035;
        clear *= exp(-thick * 0.42);
        path += thick;
      }
      t = to;
      vec3 hit = from + dir * t;
      ivec3 over = cell;
      over[axis] += int(way[axis]);
      // Inside glass, light that meets a wall at a slant is thrown back
      if (close > 0.4 && was.r > 0.0 && bounces < 3 && float(over.y) < uNow && abs(through[axis]) < 0.72 && !alive(over)) {
        bounces++;
        way[axis] = -way[axis];
        dir[axis] = -dir[axis];
        through[axis] = -through[axis];
        from = hit - dir * t;
        next[axis] = t + per[axis];
        clear *= 0.92;
        continue;
      }
      cell = over;
      next[axis] += per[axis];
      if (float(cell.y) >= uNow) {
        // The lamp, gathered by the piece, falls brightest on the side away from it
        vec2 e = fract(hit.xz) - 0.5;
        float focus = clamp(0.5 - dot(e, normalize(uKey.xz)) * 1.1, 0.0, 1.0);
        ground = 0.05 + 0.95 * focus * focus * focus;
        break;
      }
      vec2 is = look(cell);
      if ((is.r > 0.0) != (was.r > 0.0)) {
        vec3 q = fract(hit);
        vec2 e = axis == 0 ? q.yz : axis == 1 ? q.xz : q.yx;
        e = min(e, 1.0 - e);
        if (axis != 1) e.x *= uThick;
        float px = (far + t) * uPixel;
        float l = line(min(e.x, e.y), 0.04, px);
        deep += jewel(max(is.r, was.r), past) * clear * l * mix(0.42, 0.16, close) * (1.0 - 0.6 * is.g);
        clear *= 0.86;
      }
      was = is;
      if (clear < 0.04) break;
    }

    vec3 r = reflect(ray, n);
    float rim = pow(1.0 - min(1.0, abs(dot(n, ray))), 4.0);
    float lamp = smoothstep(0.75, 0.98, dot(r, uKey)) + smoothstep(0.8, 0.99, dot(r, uBack));
    float old = smoothstep(12.0, 60.0, here.r * 255.0);
    vec3 light = vec3(0.07) + key * vec3(2.2, 2.1, 1.9) + back * vec3(0.7, 0.5, 1.3);
    vec3 c = own * (0.05 + 0.1 * max(0.0, n.y)) * light * open;
    c += deep * light * (0.5 + 0.5 * open);
    c += (vec3(0.5, 0.65, 1.0) * lamp * 0.1 + own * rim * 0.2) * open;
    c *= 1.0 - 0.6 * corner;
    vec3 bright = mix(own, vec3(0.75, 0.95, 1.0), 0.02 + 0.09 * key + 0.3 * now);
    c += bright * edge * light * mix(0.25, 1.0, open) * mix(0.9, 0.5, smoothstep(0.08, 0.25, pixel));
    c += own * panes * light * 0.25 * open;
    // Cells that have lived long shine by themselves, like a window
    c += own * old * (0.16 + 0.4 * edge + 0.2 * panes);
    c += mix(own, vec3(0.5, 1.0, 0.9), 0.5) * now * (0.1 + 1.0 * edge);

    if (close > 0.0) {
      // Colour deepens with the glass: pale where it is thin, dark where it is thick
      float lit = exp(-shade * 2.4);
      vec3 stain = exp(-(1.06 - own) * (0.7 + path * 2.0));
      vec3 beyond = room(through, 0.05) * (0.3 + 0.7 * lit) + ground * vec3(1.35, 1.27, 1.15) * lit;
      vec3 g = beyond * stain;
      // Light gathers on the side away from the lamp, and low down
      vec3 m = inside - 0.5;
      float gather = clamp(0.4 - dot(m.xz, uKey.xz) * 0.8 + (vOut.y == 0 ? 0.4 * m.y : 0.0), 0.0, 1.2);
      g += own * mix(own, vec3(1.0), 0.03) * (0.02 + 0.55 * gather * gather * gather) * (0.2 + 0.9 * lit * max(0.15, 0.4 + 0.6 * dot(form, uKey))) * mix(0.5, 1.0, open);
      g += own * own * now * 0.035 + own * old * (0.03 + 0.17 * pow(abs(m[across]) * 2.0, 2.5));
      g += deep * light * 0.5;
      g *= (1.0 - 0.5 * corner) * (1.0 - 0.6 * groove);
      // Keep the colour in the brightest parts
      g = max(vec3(0.0), mix(vec3(dot(g, vec3(0.3, 0.5, 0.2))), g, 1.45)) * 0.85;
      float glancing = 0.05 + 0.95 * pow(1.0 - clamp(-dot(bent, ray), 0.0, 1.0), 5.0);
      g += room(reflect(ray, bent), 0.03) * min(1.0, glancing * 1.6 + 0.05) * (0.2 + 0.8 * lit) * mix(0.4, 1.0, open) * (uMirror < 0.0 ? 0.25 : 1.0);
      // The thin line of light along an edge that faces the lamp
      g += mix(own, vec3(1.0, 0.97, 0.9), 0.45) * edge * lit * 0.28 * open;
      c = mix(c, g, close);
    }

    // What is further off is darker, and so is the rim of the board
    c *= mix(1.0, 0.3, smoothstep(0.75, 1.45, far / uFar));
    c *= 1.0 - smoothstep(56.0, 78.0, length(vWorld.xz));
    c *= 1.0 - smoothstep(uKept * 0.72, uKept, past) * step(20.0, uKept);
    // Quiet behind the words
    c *= 1.0 - smoothstep(uWords.x, uWords.y, gl_FragCoord.y / uRows);
    if (uMirror < 0.0) c *= 0.5 * exp(-vWorld.y / 26.0);
    gl_FragColor = vec4(c * uLight * (1.0 - uLeave), 1.0);
  }
`;

export const BOARD_VERTEX = /* glsl */ `
  varying vec3 vWorld;
  void main() {
    vWorld = vec3(position.x, 0.0, -position.y);
    gl_Position = projectionMatrix * viewMatrix * vec4(vWorld, 1.0);
  }
`;

/** Polished black stone, inlaid with fine metal lines. The colour goes over the reflection that is already there. */
export const BOARD_FRAGMENT = /* glsl */ `
  ${HISTORY}
  uniform vec3 uEye;
  uniform float uLight;
  uniform float uTeach;  // how warm the gold is where cells are about to be born
  uniform vec3 uDrop;    // where something was last dropped, and how many seconds ago
  uniform float uReach;  // how far out the pattern goes, and from where
  uniform vec2 uCentre;
  varying vec3 vWorld;
  float glow(vec2 p) {
    float g = 0.0;
    for (int i = 0; i < 12; i++) {
      float a = float(i) * 2.39996;
      vec2 q = p + vec2(cos(a), sin(a)) * sqrt(float(i) + 0.5) * 1.9;
      g += texture(uHistory, vec3(q / float(SIDE), float(int(uNow - 0.001) % LAYERS))).g;
    }
    return g / 12.0;
  }
  float grain(vec2 p) {
    vec2 i = floor(p), f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    return mix(mix(chance(vec3(i, 1.0)), chance(vec3(i + vec2(1, 0), 1.0)), f.x), mix(chance(vec3(i + vec2(0, 1), 1.0)), chance(vec3(i + 1.0, 1.0)), f.x), f.y);
  }
  float cloud(vec2 p) { return grain(p) * 0.5 + grain(p * 2.1 + 7.0) * 0.27 + grain(p * 4.3 + 3.0) * 0.15 + grain(p * 9.1) * 0.08; }
  void main() {
    vec3 ray = normalize(vWorld - uEye);
    float far = distance(vWorld, uEye);
    float close = 1.0 - smoothstep(60.0, 200.0, far);
    vec2 p = vWorld.xz + float(SIDE / 2);
    ivec2 at = ivec2(floor(p));
    vec2 f = fract(p);
    vec2 px = max(fwidth(p), 1e-4);
    float out1 = length(vWorld.xz);
    // The lamp makes a pool of light, and the rest of the room is dark
    float pool = exp(-pow(distance(vWorld.xz, uCentre - uKey.xz * uReach * 0.25) / (uReach * 1.2 + 3.0), 2.0));
    float g = glow(p) * (1.0 - uLeave);

    // Go from the board towards the lamp, and see what glass is in the way
    float shadow = 0.0;
    vec3 tint = vec3(0.0);
    if (close * pool > 0.01 && uLeave < 1.0) {
      vec2 lean = uKey.xz / uKey.y;
      for (int i = 0; i < 7; i++) {
        float up = uThick * 0.3 * pow(1.75, float(i));
        if (up > min(uNow - uFirst, uKept) * uThick) break;
        vec2 q = p + lean * up;
        float soft = 0.1 + 0.22 * up;
        int gen = int(uNow - 0.001 - up / uThick);
        ivec2 a = ivec2(floor(q - 0.5));
        if (look(ivec3(a.x, gen, a.y)).g == 0.0) continue;
        for (int j = 0; j < 4; j++) {
          ivec2 k = a + ivec2(j & 1, j >> 1);
          vec2 is = look(ivec3(k.x, gen, k.y));
          if (is.r == 0.0) continue;
          vec2 e = 0.5 - abs(q - vec2(k) - 0.5);
          float cover = smoothstep(-soft, soft, e.x) * smoothstep(-soft, soft, e.y) / (1.0 + 0.12 * up);
          shadow += cover * 0.5;
          tint += jewel(is.r, float(i)) * cover;
        }
      }
      tint /= max(0.5, shadow * 2.0);
      shadow = (1.0 - exp(-shadow * 1.6)) * (1.0 - uLeave);
    }

    // The stone: nearly black, with clouds and a few pale veins that only show in the light
    float marble = cloud(vWorld.xz * 0.32);
    float vein = 1.0 - smoothstep(0.0, 0.012, abs(cloud(vWorld.xz * 0.11 + marble * 0.7) - 0.5));
    vec3 stone = vec3(0.0032, 0.0036, 0.0052) * (0.3 + 1.4 * marble) + vec3(0.02, 0.019, 0.018) * vein * smoothstep(0.45, 0.8, marble);
    vec3 fall = vec3(1.0, 0.95, 0.87) * pool * close * 1.5;
    // Light that has come through glass keeps its colour, brightest in the middle of the shadow
    vec3 thrown = mix(vec3(1.0), tint * tint * 1.4, min(1.0, shadow * 1.25)) * mix(1.0, 0.55, shadow);
    vec3 c = stone * fall * thrown + tint * tint * shadow * shadow * pool * close * 0.34;
    c += vec3(0.02, 0.5, 0.46) * g * mix(0.16, 0.025, close);

    // Metal lines let into the stone. Each way they run, they catch the lamp in a different place.
    vec2 d = min(f, 1.0 - f);
    vec2 l = (1.0 - smoothstep(px * 0.5, px * 1.3, max(vec2(0.0), d - 0.011))) * min(vec2(1.0), 0.022 / px + 0.05) * (1.0 - smoothstep(0.08, 0.32, px));
    vec3 h = normalize(uKey - ray);
    vec2 along = vec2(h.z, h.x);
    vec2 glint = 0.06 + 0.85 * pow(vec2(1.0) - along * along, vec2(9.0));
    float worn = 0.15 + 1.5 * grain(vWorld.xz * 0.45) * (0.5 + grain(vWorld.xz * 3.0));
    float inlay = max(l.x * glint.x, l.y * glint.y) * worn;
    c = mix(c, c * 0.35, max(l.x, l.y) * close * 0.7);
    c += vec3(0.85, 0.72, 0.52) * inlay * pool * pool * close * 0.26 * mix(vec3(1.0), tint, shadow);
    c += vec3(0.2, 0.42, 0.75) * max(l.x, l.y) * pool * (0.04 + g * 0.9) * (1.0 - close);

    // The window, blurred by the polish, lying across the stone
    vec3 r = reflect(ray, normalize(vec3((marble - 0.5) * 0.05, 1.0, (vein - 0.3) * 0.012)));
    c += room(r, 0.05) * (0.002 + 0.035 * pow(1.0 - max(0.0, -ray.y), 3.0)) * close * (0.2 + 0.8 * pool) * (1.0 - 0.7 * shadow);

    if (uTeach > 0.0) {
      int gen = int(uNow - 0.001);
      ivec3 here = ivec3(at.x, gen, at.y);
      if (!alive(here)) {
        int n = 0;
        for (int i = 0; i < 9; i++) if (i != 4 && alive(here + ivec3(i % 3 - 1, 0, i / 3 - 1))) n++;
        if (n == 3) {
          float inset = max(abs(f.x - 0.5), abs(f.y - 0.5));
          float w = max(px.x, px.y);
          float flake = cloud(p * 7.0);
          float leaf = (1.0 - smoothstep(0.43 - w, 0.43 + w, inset + (flake - 0.5) * 0.05)) * (0.72 + 0.28 * smoothstep(0.36, 0.42, flake));
          float crease = 0.6 + 0.9 * pow(cloud(p * vec2(3.0, 11.0)), 1.5);
          float hem = smoothstep(0.36 - w, 0.4, inset);
          vec3 gold = vec3(1.0, 0.56, 0.16) * crease * (0.32 + 0.4 * hem) + vec3(1.0, 0.8, 0.45) * pow(max(0.0, crease - 0.75), 2.0) * 1.2;
          c = mix(c, gold * (0.35 + 0.75 * uTeach), leaf * min(1.0, uTeach * 3.0));
        }
      }
    }
    float ring = distance(vWorld.xz, uDrop.xy) - 3.0 - 9.0 * sqrt(uDrop.z);
    c += vec3(0.5, 0.95, 0.9) * exp(-ring * ring / (0.05 + px.x * px.x)) * exp(-uDrop.z * 1.8);
    float mirror = mix(0.25, 0.4, close);
    mirror += (1.0 - mirror) * pow(1.0 - max(0.0, -ray.y), 3.0);
    gl_FragColor = vec4(c * uLight, 1.0 - mirror);
  }
`;
