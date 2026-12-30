/** One field line, drawn as a thin strip of even width on the screen. Its places are worked out from the stored past of the charge. */
export const THREAD_VERTEX = /* glsl */ `
  precision highp sampler2D;
  attribute vec4 aLine;      // the direction it starts out in, in the charge's own frame, and a random number
  uniform sampler2D uPast;   // a column for each moment: place, γv, acceleration, and the three carried axes. The spare
                             // numbers say how waves that left then are shown: how flat, how bright, which way
                             // is warm, and how much is left of them
  uniform float uHead, uColumns, uStride, uStep; // newest column in use, how many, and how they are spaced
  uniform float uAge;        // how long ago the newest column in use was
  uniform vec3 uCharge;      // where the charge is now
  uniform float uReach, uOut, uPixel, uQuiet, uFar, uFront, uBack, uMoment;
  uniform float uSince;      // how long ago the charge last began to move
  uniform vec2 uScreen;
  uniform float uKind;       // 0: level rings that carry the waves, 1: even spokes for a charge at rest, 2: rings close to the plane of the circle
  varying float vAcross, vHalf;
  varying vec3 vLight;

  vec4 past(float column, int row) { return texelFetch(uPast, ivec2(int(column), row), 0); }

  void main() {
    float k = max(position.x - 1.0, 0.0);
    float column = mod(uHead - k * uStride + 4.0 * uColumns, uColumns);
    float age = uAge + k * uStride * uStep;
    vec4 u = past(column, 1);
    float shown = u.w;
    u.w = sqrt(1.0 + dot(u.xyz, u.xyz));
    vec4 from = past(column, 0), speeding = past(column, 2);
    vec4 e1 = past(column, 3), e2 = past(column, 4), e3 = past(column, 5);
    vec4 mood = past(column, 6); // how still the charge was, how much of the unmoved line to show, and how weak a wave to leave out
    vec3 v = u.xyz / u.w, a = speeding.xyz, warm = vec3(e1.w, e2.w, e3.w);
    float planar = from.w;
    // Aberration: from the charge's frame to ours
    vec3 n = normalize(u.xyz + aLine.x * e1.xyz + aLine.y * e2.xyz + aLine.z * e3.xyz);
    vec3 place = from.xyz + age * n;
    if (position.x < 0.5) { place = uCharge; age = 0.0; }
    // How the direction was changing as this part left. That is also the wave: R·E = −n′/γ²(1 − n·v)³
    float g2 = u.w * u.w, behind = 1.0 - dot(n, v);
    vec3 turning = g2 * (behind * a - dot(n, a) * (n - v));
    vec3 wave = -turning / (g2 * behind * behind * behind);
    vec3 along = n - v - age * turning;

    vec4 seen = viewMatrix * vec4(place, 1.0);
    vec3 way = mat3(viewMatrix) * along;
    float far = length(seen.xyz);
    vec3 side = normalize(cross(way, seen.xyz) + vec3(1e-6, 0.0, 0.0));

    // Which way the wave pushes: along the shaking or against it, or for a charge going round, with it or against it
    float push = dot(wave, warm) + planar * dot(wave, vec3(n.z, 0.0, -n.x));
    float size = length(wave);
    // Brightness goes with the energy, the square of the wave, held in at the top
    float lit = size * size / (size * size + mix(0.64, 2.6, planar));
    lit *= smoothstep(0.3 * mood.z, mood.z + 0.01, lit);
    float hue = push / (size + 1e-4) * smoothstep(0.02, 0.3, size);

    // Out of focus close to the eye: wider, and fainter by as much
    float blur = 26.0 * smoothstep(0.32 * uFar, 0.0, far);
    // Towards the eye, 1, or away from it, −1
    float ahead = dot(place - uCharge, normalize(cameraPosition - uCharge)) / (abs(age) + 0.3);
    float width = (uKind == 1.0 ? mix(0.30, 0.85, smoothstep(-0.4, 0.9, ahead)) : mix(0.62, 0.95, lit)) + blur;
    vHalf = width;
    vAcross = position.y * (width + 1.0);
    seen.xyz += side * vAcross * uPixel * far;

    // Glints, each on the light that left at one moment, so they ride outwards with it
    float moment = mod(uMoment - k, 4096.0);
    float glint = 1.0 + 3.5 * step(0.975, fract(sin(dot(vec2(moment, aLine.w * 91.7), vec2(12.9898, 78.233))) * 43758.5453)) * lit;

    vec3 rest = vec3(0.10, 0.20, 0.72);
    vec3 crest = mix(vec3(0.62, 0.01, 0.34), vec3(1.0, 0.30, 0.045), lit);
    vec3 trough = mix(vec3(0.02, 0.10, 0.95), vec3(0.04, 0.55, 1.0), lit);
    vec3 glow = mix(trough, crest, smoothstep(-0.6, 0.6, hue));
    float ends = smoothstep(1.0, 0.62, age / uReach) * smoothstep(uOut, uOut - 1.5, age);
    // The lines crowd together near the charge, so each is fainter there
    float crowd = smoothstep(0.0, 2.4, age);
    // A line that swings round faster than its points can follow would show corners
    float even = smoothstep(0.26, 0.10, length(turning) * uStride * uStep);
    float haze = exp(-far * far / (uFar * uFar));
    // Look past what lies in front of the charge and into the hollow of the waves behind it
    float open = mix(mix(uBack, 1.0, smoothstep(-0.75, -0.1, ahead)), uFront, smoothstep(0.0, 0.45, ahead));
    vec3 light = rest * uQuiet * mood.y * crowd * (1.0 - lit) + glow * lit * (0.12 + 0.88 * lit) * speeding.w * glint * mix(0.25, 1.0, crowd);
    if (uKind == 0.0) light *= open * (1.0 - planar);
    if (uKind == 2.0) {
      // A sheet of light: cyan along the middle, and violet towards its hems
      float hem = smoothstep(0.02, 0.30, abs(aLine.y));
      vec3 sheet = mix(vec3(0.03, 0.55, 1.0), vec3(0.34, 0.16, 1.0), hem);
      // The slow swing back carries little, so only the forward push is drawn
      light = sheet * lit * mix(0.26, 0.42, hem) * speeding.w * glint * planar * mix(0.25, 1.0, crowd) * smoothstep(-0.25, -0.9, hue);
    }
    if (uKind == 1.0) {
      // Lit by the charge, and lost in the dark well before the edge of the picture
      float gone = length(seen.xy) / max(0.1, -seen.z) / (0.23 * min(1.0, 1.3 * uScreen.x / uScreen.y)) + 0.3 * age / uFar;
      float near = smoothstep(-0.7, 0.9, ahead);
      light = mix(vec3(0.20, 0.05, 0.85), vec3(0.20, 0.62, 1.0), near) * mix(0.30, 0.85, near * near) * exp(-gone * gone) * smoothstep(0.0, 1.0, age);
      light += vec3(1.0, 0.50, 0.16) * 0.42 * exp(-age * 2.2) * smoothstep(0.05, 0.5, age);
      // Once it has moved, clear away the old lines that would hang in front of the wave
      light *= 1.0 - smoothstep(-0.2, 0.2, ahead) * smoothstep(-2.2, -1.4, age - uSince) * smoothstep(0.4, 1.8, uSince);
      light *= mood.x * mood.x * smoothstep(0.12, 0.01, size);
    }
    vLight = light * ends * haze * even * shown * mix(0.5, 1.5, aLine.w) * (0.9 / (0.9 + blur));
    gl_Position = projectionMatrix * seen;
  }
`;

export const THREAD_FRAGMENT = /* glsl */ `
  varying float vAcross, vHalf;
  varying vec3 vLight;
  uniform vec2 uScreen;
  void main() {
    // Dark behind the title and the words
    vec2 at = gl_FragCoord.xy / uScreen;
    float words = smoothstep(0.66, 0.80, at.y) * smoothstep(0.62, 0.30, abs(at.x - 0.5) * min(1.0, uScreen.x / uScreen.y / 1.2));
    float edge = smoothstep(vHalf + 0.9, max(0.0, vHalf - 0.9), abs(vAcross));
    gl_FragColor = vec4(vLight * edge * (1.0 - 0.9 * words), 1.0);
  }
`;

/** The charge itself: a hard bright point in a little halo */
export const CHARGE_VERTEX = /* glsl */ `
  uniform vec3 uCharge;
  uniform float uSize;
  varying vec2 vAt;
  void main() {
    vAt = position.xy;
    gl_Position = projectionMatrix * (viewMatrix * vec4(uCharge, 1.0) + vec4(position.xy * uSize, 0.0, 0.0));
  }
`;
export const CHARGE_FRAGMENT = /* glsl */ `
  varying vec2 vAt;
  void main() {
    // A bead of clear gold with a white heart, a bright rim, and four fine rays
    float r = length(vAt), x = r / 0.13;
    float w = fwidth(x);
    float inside = smoothstep(1.0 + w, 1.0 - w, x);
    float rim = inside * pow(clamp(x, 0.0, 1.0), 5.0);
    vec3 c = inside * vec3(1.0, 0.42, 0.10) * 0.55 + rim * vec3(1.0, 0.72, 0.36) * 1.3 + vec3(1.0, 0.96, 0.90) * 3.2 * exp(-x * x * 5.0);
    c += vec3(0.7, 0.9, 1.0) * 1.2 * exp(-dot(vAt - vec2(-0.05, 0.055), vAt - vec2(-0.05, 0.055)) * 2600.0);
    vec2 ray = exp(-abs(vAt.yx) * 90.0) * exp(-abs(vAt) * 6.5);
    c += vec3(1.0, 0.80, 0.55) * 0.7 * (ray.x + ray.y) * (1.0 - inside);
    c += vec3(1.0, 0.55, 0.22) * 0.22 * exp(-r * 6.0);
    gl_FragColor = vec4(c * smoothstep(1.0, 0.6, r), 1.0);
  }
`;
