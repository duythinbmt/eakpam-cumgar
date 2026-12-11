import Image from "next/image";
import { cn } from "@/lib/utils";

/**
 * Team logo, or a generated shield monogram in the team colours when no logo
 * has been uploaded yet.
 */
export function TeamCrest({
  name,
  logoUrl,
  primary = "#B5452A",
  secondary = "#F4ECDF",
  className,
}: {
  name: string;
  logoUrl?: string | null;
  primary?: string | null;
  secondary?: string | null;
  className?: string;
}) {
  if (logoUrl) {
    return (
      // Shown at 48–96px; next/image serves a small resized copy instead of the upload.
      <Image src={logoUrl} alt="" width={96} height={96} sizes="96px" className={cn("size-12 object-contain", className)} />
    );
  }
  const initials = name
    .replace(/^FC\s+/i, "")
    .split(/\s+/)
    .map((w) => w[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

  return (
    <svg viewBox="0 0 48 56" className={cn("h-12 w-auto", className)} aria-hidden="true">
      <path d="M24 2 L45 9 V28 C45 42 35 50 24 54 C13 50 3 42 3 28 V9 Z" fill={primary ?? "#B5452A"} stroke="#24160f" strokeWidth="2.5" strokeLinejoin="round" />
      <path d="M3 22 H45" stroke={secondary ?? "#F4ECDF"} strokeWidth="3" />
      <path d="M8 22 l4 -4 l4 4 l4 -4 l4 4 l4 -4 l4 4 l4 -4 l4 4" fill="none" stroke="#F2B630" strokeWidth="1.8" />
      <text x="24" y="43" textAnchor="middle" fontSize="16" fontWeight="800" fill={secondary ?? "#F4ECDF"} fontFamily="var(--font-numeric)">
        {initials}
      </text>
    </svg>
  );
}
