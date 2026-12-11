import { ImageResponse } from "next/og";
import { ElephantMark } from "@/lib/og/elephant-mark";

export const size = { width: 180, height: 180 };
export const contentType = "image/png";

/** iOS home-screen icon: square (iOS rounds the corners itself), head kept inside the safe area. */
export default function AppleIcon() {
  return new ImageResponse(<ElephantMark size={180} rounded={false} safe />, size);
}
