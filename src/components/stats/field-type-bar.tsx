import { useTranslations } from "next-intl";

/**
 * Pitch-size split (5 / 7 / 11) as one segmented bar. The sizes are ordered,
 * so they use one hue light -> dark (validated with the dataviz palette
 * checker in light and Espresso), each block labelled directly.
 */
const SHADES = {
  light: { "5": "#E39C80", "7": "#B5452A", "11": "#6E2413" },
  dark: { "5": "#7E3A26", "7": "#C4563A", "11": "#F0A487" },
} as const;
const INK = { "5": "#24160F", "7": "#FFFDF7", "11": "#FFFDF7" } as const;
const INK_DARK = { "5": "#F4ECDF", "7": "#FFFDF7", "11": "#24160F" } as const;

export function FieldTypeBar({ counts }: { counts: { "5": number; "7": number; "11": number } }) {
  const t = useTranslations("profile");
  const sizes = (["5", "7", "11"] as const).filter((k) => counts[k] > 0);
  const total = sizes.reduce((s, k) => s + counts[k], 0);

  return (
    <figure className="space-y-2">
      <figcaption className="font-display text-lg font-extrabold">{t("fieldTypes")}</figcaption>
      {total === 0 ? (
        <p className="text-sm text-ink-soft">{t("noData")}</p>
      ) : (
        <>
          <div className="flex h-11 w-full gap-0.5 overflow-hidden rounded-lg" role="img" aria-label={sizes.map((k) => t("fieldShare", { n: k, count: counts[k] })).join(", ")}>
            {sizes.map((k) => {
              const pct = Math.round((100 * counts[k]) / total);
              return (
                <div
                  key={k}
                  title={t("fieldShare", { n: k, count: counts[k] })}
                  className="flex min-w-9 items-center justify-center font-numeric text-sm font-bold first:rounded-l-lg last:rounded-r-lg [background:var(--seg-light)] [color:var(--ink-light)] dark:[background:var(--seg-dark)] dark:[color:var(--ink-dark)]"
                  style={
                    {
                      flexGrow: counts[k],
                      "--seg-light": SHADES.light[k],
                      "--seg-dark": SHADES.dark[k],
                      "--ink-light": INK[k],
                      "--ink-dark": INK_DARK[k],
                    } as React.CSSProperties
                  }
                >
                  {pct >= 12 ? `${pct}%` : ""}
                </div>
              );
            })}
          </div>
          <ul className="flex flex-wrap gap-x-4 gap-y-1 text-sm">
            {sizes.map((k) => (
              <li key={k} className="flex items-center gap-1.5">
                <span
                  className="size-3 rounded-sm [background:var(--seg-light)] dark:[background:var(--seg-dark)]"
                  style={{ "--seg-light": SHADES.light[k], "--seg-dark": SHADES.dark[k] } as React.CSSProperties}
                  aria-hidden="true"
                />
                {t("fieldShare", { n: k, count: counts[k] })}
              </li>
            ))}
          </ul>
        </>
      )}
    </figure>
  );
}
