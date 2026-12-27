import type { EffectDef } from "../engine/types";

/**
 * An image brought into Lumen (docs/layers.md), drawn filling the frame. Not a forge: it's in
 * EFFECTS so pictures and layers can hold it, but never in EFFECT_LIST. The file is loaded by
 * the renderer from the image store, cropped to the draw's aspect.
 */
export const image: EffectDef = {
  id: "image",
  name: "Image",
  blurb: "An image brought into Lumen",
  params: [
    { kind: "text", key: "image", label: "Image", default: "", keep: true },
    { kind: "text", key: "name", label: "Name", default: "", keep: true },
    { kind: "range", key: "w", label: "Width", min: 1, max: 65536, default: 1, keep: true },
    { kind: "range", key: "h", label: "Height", min: 1, max: 65536, default: 1, keep: true },
  ],
  uniforms: (g, gpu) => ({ uState: gpu.imageState(String(g.params.image)) }),
  textures: (g, gpu, res): Record<string, WebGLTexture> => {
    const tex = gpu.image(String(g.params.image), res, [g.params.w as number, g.params.h as number]);
    return tex ? { uImage: tex } : {};
  },
  variant: (_, t) => ("uImage" in t ? "IMAGE" : ""),
  frag: `
uniform float uState; // 0 loading, 1 ready, 2 missing
#ifdef IMAGE
uniform sampler2D uImage; // cropped to this draw's aspect, top row first
#endif

void main() {
#ifdef IMAGE
  vec2 uv = fragUv();
  fragColor = texture(uImage, vec2(uv.x, 1.0 - uv.y));
#else
  // Nothing until it's loaded; a dim checkerboard if it can't be found.
  if (uState < 1.5) { fragColor = vec4(0.0); return; }
  vec2 c = floor(aspectUv() * 16.0);
  fragColor = vec4(vec3(0.16 + 0.06 * mod(c.x + c.y, 2.0)), 1.0);
#endif
}
`,
};
