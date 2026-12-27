/** The lighting Alien Forge and Layer Forge's Material job share (docs/alien.md): GLSL for a surface
 *  given as a height, lit, with a room to reflect and the colors of a thin film. Colors in and out
 *  are sRGB; everything between is linear. */

/** How a fine picture stores a height: -0.2..1.4 in 0..1, so 8 bits can hold it too. */
export const HEIGHT_GLSL = `
float packHeight(float h) { return (clamp(h, -0.2, 1.4) + 0.2) / 1.6; }
float unpackHeight(float v) { return v * 1.6 - 0.2; }
`;

/** The scales a surface's slopes are taken at, and how much each counts: mipmap levels for an image
 *  512 px tall, so a surface looks the same at every size. The last is how broad "the height around
 *  here" is, for shading pits. */
export const SCALES = { fine: 0.4, middle: 1.8, broad: 3.4, around: 4.6 } as const;

export const SURFACE_GLSL = `
vec3 toLinear(vec3 c) { return pow(max(c, 0.0), vec3(2.2)); }
vec3 toSrgb(vec3 c) { return pow(max(c, 0.0), vec3(1.0 / 2.2)); }

// A made-up room: a bright sky, a hard horizon, two long lamps and a warm floor.
vec3 room(vec3 r, float rough) {
  float w = 0.02 + 0.6 * rough;
  vec3 c = mix(vec3(0.05, 0.045, 0.05), vec3(0.42, 0.5, 0.62), smoothstep(-w, w, r.y));
  c += vec3(1.0, 0.93, 0.8) * 1.7 * (1.0 - smoothstep(0.16 - w * 0.3, 0.16 + w * 0.5, abs(r.x * 0.8 + r.y * 0.35 - 0.32))) * smoothstep(-0.1, 0.5, r.y + 0.35);
  c += vec3(0.65, 0.8, 1.0) * 1.1 * (1.0 - smoothstep(0.1 - w * 0.3, 0.1 + w * 0.5, abs(r.x + 0.62))) * smoothstep(-0.6, 0.3, r.y + 0.2);
  c += vec3(0.42, 0.25, 0.2) * 0.5 * (1.0 - smoothstep(-0.8, 0.0, r.y));
  return c * mix(1.0, 0.72, rough);
}

// What a film d nanometers thick reflects at this angle: soap bubbles, oil on water.
vec3 thinFilm(float d, float ct) {
  float st2 = (1.0 - ct * ct) / (1.45 * 1.45);
  vec3 f = 0.5 - 0.5 * cos(4.0 * 3.14159265 * 1.45 * d * sqrt(1.0 - st2) / vec3(640.0, 540.0, 450.0));
  return f * f;
}

// The slopes of three scales as one, held back where they're steepest so fractals don't turn to noise.
vec2 easeSlope(vec2 s, float depth) {
  s *= depth * depth * 2.6 * 0.34;
  return s / (1.0 + 0.16 * length(s));
}

// Toward the light from v (the picture spans -1..1 in height): a lamp near the surface, not a sun.
vec3 lampAt(vec2 v, float azimuth, float height) {
  float el = radians(clamp(height, 5.0, 90.0)), az = radians(azimuth);
  return normalize(vec3(vec2(cos(az), sin(az)) * 0.72 / tan(el) - v * 0.55, 0.72));
}
vec3 eyeAt(vec2 v) { return normalize(vec3(-v * 0.22, 1.0)); }

struct Surface {
  vec3 color;     // linear
  vec3 normal, eye, lamp;
  vec3 mirrored;  // what it reflects, linear
  float pits;     // 0.16 deep in a pit .. 1.25 on a ridge
  float filmAt;   // where in the film's thickness this is, 0..1.5
  float gloss, mirror, metal, film, soft;
};

vec3 lightSurface(Surface s) {
  s.color *= 1.0 - 0.65 * s.film * s.film; // a film's colors need dark under them
  float nl = dot(s.normal, s.lamp), nv = max(dot(s.normal, s.eye), 0.02);
  float wrap = s.soft * 0.55, dif = max((nl + wrap) / (1.0 + wrap), 0.0);
  float fresnel = pow(1.0 - nv, 5.0), g2 = s.gloss * s.gloss;
  // A highlight on a ridge thinner than a pixel breaks into dots: where the surface turns that fast
  // from one pixel to the next, it's wider and as much dimmer.
  vec3 dx = dFdx(s.normal), dy = dFdy(s.normal);
  float shine = mix(6.0, 260.0, g2), wide = shine / (1.0 + shine * min(0.35 * (dot(dx, dx) + dot(dy, dy)), 0.5));
  float spec = pow(max(dot(s.normal, normalize(s.lamp + s.eye)), 0.0), wide) * mix(0.12, 3.2, g2) * wide / shine;
  vec3 tint = mix(vec3(1.0), s.color * 1.35, s.metal);
  vec3 c = s.color * (1.0 - s.metal * 0.85) * (dif * 1.5 + 0.16) * s.pits;
  c += s.color * s.soft * vec3(0.5, 0.12, 0.08) * (1.0 - abs(nl)) * 0.8;
  vec3 m = s.mirrored * mix(1.0, s.pits, 0.75);
  c += m * tint * s.mirror * 1.5 * mix(0.16 + 0.84 * fresnel, 1.0, s.metal);
  c += thinFilm(180.0 + 820.0 * clamp(s.filmAt, 0.0, 1.5), nv) * s.film * (0.34 + 1.15 * dot(m, vec3(0.33)) + 0.5 * dif) * s.pits;
  return c + spec * mix(vec3(1.0, 0.97, 0.9), tint, s.metal * 0.6) * step(0.0, nl);
}

// Bright light rolls off instead of clipping.
vec3 develop(vec3 c) {
  c = 1.0 - exp(-c * 1.2);
  return toSrgb(mix(c, c * c * (3.0 - 2.0 * c), 0.55));
}
`;
