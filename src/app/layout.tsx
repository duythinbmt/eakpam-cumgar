import { Analytics } from "@vercel/analytics/next";
import type { Metadata, Viewport } from "next";
import { Barlow_Condensed, Be_Vietnam_Pro, Bricolage_Grotesque } from "next/font/google";
import { NextIntlClientProvider } from "next-intl";
import { Suspense } from "react";
import { HtmlLang } from "@/components/layout/html-lang";
import { NavigationLoader } from "@/components/layout/navigation-loader";
import { ThemeProvider } from "@/components/layout/theme-provider";
import { DribblingView } from "@/components/states/dribbling";
import { Toaster } from "@/components/ui/sonner";
import { SITE_URL } from "@/lib/env";
import "./globals.css";

// All three fonts ship a "vietnamese" subset (verified in next/font types).
// Only the weights in use are loaded. Body and headline fonts are preloaded;
// the numeric font is not (it swaps in), so it does not compete with the
// first paint on slow mobile networks.
const bricolage = Bricolage_Grotesque({
  variable: "--font-bricolage",
  subsets: ["latin", "vietnamese"],
  weight: ["700", "800"],
});
const beVietnam = Be_Vietnam_Pro({
  variable: "--font-be-vietnam",
  subsets: ["latin", "vietnamese"],
  weight: ["400", "500", "600", "700"],
});
const barlowCondensed = Barlow_Condensed({
  variable: "--font-barlow-condensed",
  subsets: ["latin", "vietnamese"],
  weight: ["600", "700", "800"],
  preload: false,
});

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: { default: "FC Ea Kpam", template: "%s · FC Ea Kpam" },
  description: "Đội bóng phong trào Ea Kpam · Cư M'gar",
};

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#f4ecdf" },
    { media: "(prefers-color-scheme: dark)", color: "#1a100b" },
  ],
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    // lang/class are updated on the client (locale cookie, theme), hence the warning suppression.
    <html
      lang="vi"
      className={`${bricolage.variable} ${beVietnam.variable} ${barlowCondensed.variable} h-full antialiased`}
      suppressHydrationWarning
    >
      {/* Browser extensions (e.g. Grammarly) add attributes to <body>; ignore that mismatch. */}
      <body className="flex min-h-full flex-col" suppressHydrationWarning>
        <ThemeProvider>
          {/* The locale comes from a cookie (request-time), so it streams in behind Suspense. */}
          <Suspense fallback={<DribblingView label="Đang dẫn bóng tới" subLabel="Dribbling over" className="min-h-dvh" />}>
            <NextIntlClientProvider>
              <HtmlLang />
              {children}
              <Toaster position="top-center" />
              {/* Reads the search params, so it needs its own (empty) boundary. */}
              <Suspense fallback={null}>
                <NavigationLoader />
              </Suspense>
            </NextIntlClientProvider>
          </Suspense>
        </ThemeProvider>
        {/* Vercel Web Analytics (no cookies). Its script only exists on Vercel deployments. */}
        {process.env.VERCEL && <Analytics />}
      </body>
    </html>
  );
}
