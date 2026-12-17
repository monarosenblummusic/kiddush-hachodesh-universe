/** V1b: the body shader patches three's standard material where it means to (docs/V1B-DESIGN.md D5). */
import { describe, expect, it } from "vitest";
import { MeshStandardMaterial, ShaderLib } from "three";
import { BODY_REPLACES, withBody } from "./body.ts";
import { withLumaTint } from "../surfaces.ts";

function compiled(mat: MeshStandardMaterial): string {
  const shader = { uniforms: {}, vertexShader: ShaderLib.standard.vertexShader, fragmentShader: ShaderLib.standard.fragmentShader } as never;
  mat.onBeforeCompile(shader, {} as never);
  return (shader as { fragmentShader: string }).fragmentShader;
}

describe("the body shader", () => {
  it("replaces three's direct sunlight with khuE and the law, keeping the eclipse factor", () => {
    const f = compiled((() => {
      const m = new MeshStandardMaterial();
      withBody(m);
      return m;
    })());
    for (const line of BODY_REPLACES) expect(f).not.toContain(line);
    expect(f).toContain("khuSunVisible(");
    expect(f).toContain("reflectedLight.directDiffuse = khuE * khuSeen * khuF");
    expect(f).toContain("uniform vec2 khuLaw;");
  });
  it("works under Neptune's one-hue tint, and each patched material has its own program key", () => {
    const m = new MeshStandardMaterial();
    withBody(m);
    withLumaTint(m);
    const f = compiled(m);
    expect(f).toContain("khuTint");
    expect(f).toContain("khuLawOf(");
    expect(m.customProgramCacheKey()).toBe("khu-eclipse-body-luma");
  });
  it("starts with three's Lambert (L = 0, k = 1) and the glint kept", () => {
    const u = withBody(new MeshStandardMaterial());
    expect(u.khuLaw.value.toArray()).toEqual([0, 1]);
    expect(u.khuSpec.value).toBe(1);
  });
});
