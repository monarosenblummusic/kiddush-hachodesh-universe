/**
 * `khu_output` (ARCHITECTURE 5.4): every material ends with the same chunk. For three's built-in materials it is
 * three's own ending, the tone curve then the sRGB conversion, which three compiles in only when drawing straight to
 * the canvas: the curve on the low tier, nothing on mid and high, where one tone-mapping pass follows. Named here for
 * the ShaderMaterials V2 moves onto the exposure (docs/V1B-DESIGN.md D1).
 */
export const KHU_OUTPUT = "#include <tonemapping_fragment>\n#include <colorspace_fragment>";
