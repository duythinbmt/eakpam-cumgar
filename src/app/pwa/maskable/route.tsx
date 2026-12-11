import { ImageResponse } from "next/og";
import { ElephantMark } from "@/lib/og/elephant-mark";

/** Maskable 512×512 icon for Android: full-bleed square, head inside the 80% safe zone. */
export function GET() {
  return new ImageResponse(<ElephantMark size={512} rounded={false} safe />, {
    width: 512,
    height: 512,
    headers: { "Cache-Control": "public, max-age=86400, immutable" },
  });
}
