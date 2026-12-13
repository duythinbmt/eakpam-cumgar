import { type PlayerInput, playerSchema } from "@/lib/schemas/player";

/**
 * Parse rows copied from Google Sheets / Excel (tab separated), columns:
 * Tên | Tên thi đấu | Số áo | Năm sinh | Vị trí (GK/DF/MF/FW) | Chân thuận | Ngày gia nhập | Xuất xứ
 * Pure function: unit-tested, used for the preview and re-checked on save.
 */

export type ImportRow = {
  line: number;
  input: PlayerInput;
  errors: string[]; // keys under "errors" / "import"
};

const strip = (s: string) =>
  s
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/đ/g, "d")
    .replace(/Đ/g, "D")
    .toLowerCase()
    .trim();

const POSITION_ALIASES: Record<string, PlayerInput["position"]> = {
  gk: "GK", "thu mon": "GK", goalkeeper: "GK", tm: "GK",
  df: "DF", "hau ve": "DF", defender: "DF", hv: "DF",
  mf: "MF", "tien ve": "MF", midfielder: "MF", tv: "MF",
  fw: "FW", "tien dao": "FW", forward: "FW", striker: "FW", td: "FW",
};

const FOOT_ALIASES: Record<string, PlayerInput["foot"]> = {
  phai: "right", "chan phai": "right", right: "right", p: "right", r: "right",
  trai: "left", "chan trai": "left", left: "left", t: "left", l: "left",
  "hai chan": "both", "ca hai": "both", both: "both", "2 chan": "both",
};

export function parsePosition(raw: string): PlayerInput["position"] | undefined {
  const key = strip(raw);
  if (key === "") return "";
  return POSITION_ALIASES[key];
}

export function parseFoot(raw: string): PlayerInput["foot"] | undefined {
  const key = strip(raw);
  if (key === "") return "";
  return FOOT_ALIASES[key];
}

/** Accepts dd/MM/yyyy, d/M/yyyy, yyyy-MM-dd. Empty -> fallback. */
export function parseDate(raw: string, fallback: string): string | undefined {
  const v = raw.trim();
  if (v === "") return fallback;
  const iso = /^(\d{4})-(\d{1,2})-(\d{1,2})$/.exec(v);
  const vn = /^(\d{1,2})[/.-](\d{1,2})[/.-](\d{4})$/.exec(v);
  const parts = iso ? [iso[1], iso[2], iso[3]] : vn ? [vn[3], vn[2], vn[1]] : null;
  if (!parts) return undefined;
  const [y, m, d] = parts as [string, string, string];
  const date = new Date(Date.UTC(Number(y), Number(m) - 1, Number(d)));
  if (date.getUTCFullYear() !== Number(y) || date.getUTCMonth() !== Number(m) - 1 || date.getUTCDate() !== Number(d)) {
    return undefined;
  }
  return `${y}-${m.padStart(2, "0")}-${d.padStart(2, "0")}`;
}

function looksLikeHeader(cells: string[]) {
  const first = strip(cells[0] ?? "");
  return /^(ten|ho ten|ho va ten|name|full name)$/.test(first);
}

export function parsePlayerRows(
  text: string,
  options: { today: string; takenNumbers?: Set<number> },
): ImportRow[] {
  const lines = text.replace(/\r\n?/g, "\n").split("\n");
  const rows: ImportRow[] = [];
  const seenNumbers = new Map<number, number>();

  lines.forEach((raw, index) => {
    if (raw.trim() === "") return;
    const cells = raw.split("\t").map((c) => c.trim());
    if (rows.length === 0 && looksLikeHeader(cells)) return;

    const [fullName = "", displayName = "", jersey = "", birthYear = "", pos = "", foot = "", joined = "", origin = ""] = cells;
    const errors: string[] = [];

    const position = parsePosition(pos);
    if (position === undefined) errors.push("badPosition");
    const preferredFoot = parseFoot(foot);
    if (preferredFoot === undefined) errors.push("badFoot");
    const joinedOn = parseDate(joined, options.today);
    if (joinedOn === undefined) errors.push("invalidDate");

    const input: PlayerInput = {
      fullName,
      displayName,
      jerseyNumber: jersey,
      birthYear,
      origin,
      position: position ?? "",
      foot: preferredFoot ?? "",
      status: "active",
      joinedOn: joinedOn ?? options.today,
    };

    const parsed = playerSchema.safeParse(input);
    if (!parsed.success) {
      for (const issue of parsed.error.issues) {
        const key = issue.message;
        if (!errors.includes(key)) errors.push(key);
      }
    } else if (parsed.data.jerseyNumber !== null) {
      const n = parsed.data.jerseyNumber;
      if (options.takenNumbers?.has(n)) errors.push("jerseyTaken");
      if (seenNumbers.has(n)) errors.push("jerseyDuplicateInPaste");
      seenNumbers.set(n, index + 1);
    }

    rows.push({ line: index + 1, input, errors });
  });

  return rows;
}
