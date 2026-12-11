"use client";

import { ThemeProvider as NextThemesProvider } from "next-themes";

/**
 * Light is the default (readable outdoors). "Espresso" maps to the .dark class.
 * next-themes injects a tiny blocking script, so there is no flash on load.
 */
export function ThemeProvider({ children }: { children: React.ReactNode }) {
  return (
    <NextThemesProvider
      attribute="class"
      defaultTheme="light"
      enableSystem={false}
      themes={["light", "dark"]}
      disableTransitionOnChange
    >
      {children}
    </NextThemesProvider>
  );
}
