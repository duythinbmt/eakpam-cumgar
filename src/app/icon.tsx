import { ImageResponse } from "next/og";
import { ElephantMark } from "@/lib/og/elephant-mark";

/** App icons with the elephant mark: favicon, and the 192/512 icons the manifest uses. */
export function generateImageMetadata() {
  return [32, 192, 512].map((n) => ({ id: String(n), size: { width: n, height: n }, contentType: "image/png" }));
}

export default async function Icon({ id }: { id: Promise<string> }) {
  const size = Number(await id) || 512;
  return new ImageResponse(<ElephantMark size={size} />, { width: size, height: size });
}
