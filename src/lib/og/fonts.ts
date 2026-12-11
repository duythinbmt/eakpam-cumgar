import "server-only";
import { readFile } from "node:fs/promises";
import { join } from "node:path";

/**
 * Be Vietnam Pro (full Vietnamese glyphs) and Barlow Condensed for numbers,
 * read once per server instance (OFL fonts, src/assets/fonts).
 */
const dir = join(process.cwd(), "src/assets/fonts");
const [regular, bold, extraBold, numeric] = await Promise.all(
  ["BeVietnamPro-Regular.ttf", "BeVietnamPro-Bold.ttf", "BeVietnamPro-ExtraBold.ttf", "BarlowCondensed-ExtraBold.ttf"].map((f) =>
    readFile(join(dir, f)),
  ),
);

export const OG_FONTS = [
  { name: "Be Vietnam Pro", data: regular, weight: 400 as const, style: "normal" as const },
  { name: "Be Vietnam Pro", data: bold, weight: 700 as const, style: "normal" as const },
  { name: "Be Vietnam Pro", data: extraBold, weight: 800 as const, style: "normal" as const },
  { name: "Barlow Condensed", data: numeric, weight: 800 as const, style: "normal" as const },
];
