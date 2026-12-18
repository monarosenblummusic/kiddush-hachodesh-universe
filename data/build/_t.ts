import sharp from "sharp";
for (const f of ["ldem_16_uint.tif", "Mercury_Messenger_USGS_DEM_Global_665m_v2.tif"]) {
  const s = sharp("data/build/.cache/relief/" + f, { limitInputPixels: false, unlimited: true });
  console.log(f, await s.metadata().then((m) => ({ w: m.width, h: m.height, depth: m.depth, ch: m.channels, space: m.space })));
  const r = await sharp("data/build/.cache/relief/" + f, { limitInputPixels: false, unlimited: true }).resize(2048, 1024, { fit: "fill", kernel: "linear" }).raw({ depth: "float" } as never).toBuffer({ resolveWithObject: true });
  console.log(r.info, r.data.length);
}
