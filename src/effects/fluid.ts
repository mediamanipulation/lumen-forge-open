import { MOTION_PARAMS } from "../engine/motion";
import { sanitize } from "../engine/material";
import type { Material } from "../engine/material";
import type { EffectDef, ParamValues } from "../engine/types";

const THICKNESS = 0.3; // the Thickness dial's default

/**
 * Fluid Lab: soft gradient blobs in a fluid you stir. The live simulation
 * (Renderer.fluid) keeps a flow map, the image uv the fluid at each point came from,
 * and the blobs are looked up there, so stirring carries them along. Until something
 * is stirred the map is the identity and the blobs sit still.
 */
export const fluid: EffectDef = {
  id: "fluid",
  name: "Fluid Lab",
  blurb: "Stir thick and thin fluids",
  stirs: true,
  params: [
    { kind: "range", key: "thickness", label: "Thickness", min: 0, max: 1, default: THICKNESS, still: true },
    { kind: "range", key: "response", label: "Stir response", min: -1, max: 1, default: 0, still: true },
    { kind: "range", key: "memory", label: "Memory", min: 0, max: 1, default: 0, still: true },
    { kind: "range", key: "yield", label: "Yield", min: 0, max: 1, default: 0, still: true },
    { kind: "range", key: "spring", label: "Springiness", min: 0, max: 1, default: 0, still: true },
    { kind: "range", key: "blobSize", label: "Blob size", min: 1, max: 10, default: 3 },
    { kind: "range", key: "softness", label: "Softness", min: 0, max: 1, default: 0.35 },
    { kind: "range", key: "contrast", label: "Contrast", min: 0.3, max: 3, default: 1.2 },
    { kind: "range", key: "brush", label: "Brush size", min: 0.01, max: 0.2, default: 0.05, nav: true, still: true },
    { kind: "text", key: "stir", label: "Stir", default: "", nav: true },
    ...MOTION_PARAMS,
  ],
  nav: {
    hint: "Drag to stir · scroll to change the brush",
    zoom: (p, f) => ({ brush: Math.max(0.01, Math.min(0.2, (p.brush as number) * f)) }),
  },
  textures: (_, gpu): Record<string, WebGLTexture> => (gpu.fluid ? { uFlow: gpu.fluid.flow } : {}),
  frag: `
// The flow map is a float texture: read it at full precision.
precision highp sampler2D;
uniform sampler2D uFlow; // the source uv of each cell

// Bilinear sample at uv. Float filtering is optional in WebGL2, so this reads the four
// nearest texels, clamped to the outermost texel centres like bilerp() in the simulation.
vec4 bilinear(sampler2D t, vec2 uv) {
  ivec2 n = textureSize(t, 0);
  vec2 s = clamp(uv * vec2(n) - 0.5, vec2(0.0), vec2(n - 1));
  vec2 i = floor(s), f = s - i;
  ivec2 a = ivec2(i), b = min(a + 1, n - 1);
  return mix(mix(texelFetch(t, a, 0), texelFetch(t, ivec2(b.x, a.y), 0), f.x),
             mix(texelFetch(t, ivec2(a.x, b.y), 0), texelFetch(t, b, 0), f.x), f.y);
}

void main() {
  vec2 src = bilinear(uFlow, fragUv()).xy;
  vec2 p = (src - 0.5) * vec2(uRes.x / uRes.y, 1.0);
  float h = fbm(p * u_blobSize + seedOff(), 5) * 1.4 + 0.5;
  float w = mix(0.02, 0.5, u_softness);
  float t = (smoothstep(0.5 - w, 0.5 + w, h) - 0.5) * u_contrast + 0.5;
  fragColor = vec4(grad(clamp(t, 0.0, 1.0)), 1.0);
}
`,
};

/** The material a Fluid Lab genome's five dials describe, sanitized as the simulator runs it. A
 *  missing or non-finite dial is 0, as in a genome saved before the four non-Newtonian dials (an
 *  old session or preset), which therefore loads Newtonian; a missing or non-finite Thickness is
 *  its default. */
export function materialOf(params: ParamValues): Material {
  const dial = (key: keyof Material, missing = 0) => {
    const v = params[key];
    return typeof v === "number" && Number.isFinite(v) ? v : missing;
  };
  return sanitize({
    thickness: dial("thickness", THICKNESS),
    response: dial("response"),
    memory: dial("memory"),
    yield: dial("yield"),
    spring: dial("spring"),
  });
}
