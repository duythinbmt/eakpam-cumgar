import "server-only";
import type { DuesRow, DuesSheet } from "@/lib/dues-sheet";
import { formatVnd } from "@/lib/money";
import { C } from "./colors";
import { NUM, OG_SIZE, OgFrame, type OgTeam } from "./parts";

/** Result colours (same as the hub: win green, loss red, neutral grey). */
const GREEN = "#16a34a";
const GREEN_SOFT = "#e9f7ee";
const RED = "#dc2626";
const RED_SOFT = "#fdecea";
const GREY = "#71717a";

export type DuesImageText = {
  label: string;
  matchTitle: string;
  matchDate: string;
  transfer: string;
  perPerson: string;
  note: string;
  noteValue: string;
  noBank: string;
  progress: string;
  remaining: string;
  allPaid: string;
  updated: string;
  guest: string;
  status: Record<DuesRow["status"], string>;
};

export type DuesBank = { name: string; accountNo: string; accountName: string | null; qr: string | null } | null;

const TWO_COLUMNS_FROM = 13;
/** Row height incl. the 12px gap: one column has room for bigger text. */
const rowHeight = (twoColumns: boolean) => (twoColumns ? 92 : 104);
/** Everything above and below the list (header, match, transfer box, progress, footer). */
const CHROME_H = 1130;

/** Rows split into columns (top-to-bottom, then the next column). */
function columns(rows: DuesRow[]) {
  if (rows.length < TWO_COLUMNS_FROM) return [rows];
  const half = Math.ceil(rows.length / 2);
  return [rows.slice(0, half), rows.slice(half)];
}

/** Image height grows with the list so nobody is cut off. */
export function duesImageHeight(rowCount: number) {
  const twoColumns = rowCount >= TWO_COLUMNS_FROM;
  const perColumn = twoColumns ? Math.ceil(rowCount / 2) : rowCount;
  return Math.max(OG_SIZE.height, CHROME_H + Math.max(1, perColumn) * rowHeight(twoColumns));
}

function StatusIcon({ status, size = 40 }: { status: DuesRow["status"]; size?: number }) {
  const fill = status === "paid" ? GREEN : status === "unpaid" ? RED : GREY;
  return (
    <svg width={size} height={size} viewBox="0 0 24 24">
      <circle cx="12" cy="12" r="12" fill={fill} />
      {status === "paid" && <path d="M6.5 12.5l3.5 3.5 7.5-8" fill="none" stroke="#fff" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />}
      {status === "unpaid" && (
        <>
          <rect x="10.6" y="5.5" width="2.8" height="8.5" rx="1.4" fill="#fff" />
          <circle cx="12" cy="17.5" r="1.7" fill="#fff" />
        </>
      )}
      {status === "exempt" && <rect x="6.5" y="10.6" width="11" height="2.8" rx="1.4" fill="#fff" />}
    </svg>
  );
}

function Row({ row, text, twoColumns }: { row: DuesRow; text: DuesImageText; twoColumns: boolean }) {
  const unpaid = row.status === "unpaid";
  const size = twoColumns ? { name: 32, status: 22, icon: 44 } : { name: 38, status: 24, amount: 50, icon: 50 };
  const amount = row.status === "exempt" ? null : formatVnd(row.amount);
  const color = row.status === "paid" ? GREEN : unpaid ? RED : GREY;
  return (
    <div
      style={{
        display: "flex",
        alignItems: "center",
        gap: 16,
        height: rowHeight(twoColumns) - 12,
        padding: "0 18px",
        borderRadius: 18,
        background: unpaid ? RED_SOFT : row.status === "paid" ? GREEN_SOFT : C.blossom,
        border: unpaid ? `3px solid ${RED}` : `2px solid ${row.status === "paid" ? "#bfe5cb" : C.skin}`,
      }}
    >
      <StatusIcon status={row.status} size={size.icon} />
      <div style={{ display: "flex", flexDirection: "column", flex: 1, minWidth: 0 }}>
        <div
          style={{
            display: "block",
            fontSize: size.name,
            fontWeight: unpaid ? 800 : 700,
            lineHeight: 1.15,
            color: unpaid ? C.espresso : C.roast,
            whiteSpace: "nowrap",
            overflow: "hidden",
            textOverflow: "ellipsis",
          }}
        >
          {`${row.number !== null ? `${row.number} · ` : ""}${row.isGuest ? `${row.name} (${text.guest})` : row.name}`}
        </div>
        <div style={{ display: "flex", alignItems: "baseline", gap: 12 }}>
          <div style={{ display: "flex", fontSize: size.status, fontWeight: 700, letterSpacing: 1, color, textTransform: "uppercase" }}>{text.status[row.status]}</div>
          {/* Two columns: the amount moves under the name so long names keep their room. */}
          {twoColumns && amount && <div style={{ display: "flex", fontFamily: NUM, fontSize: 30, lineHeight: 1, color: unpaid ? RED : C.roast }}>{amount}</div>}
        </div>
      </div>
      {!twoColumns && amount && <div style={{ display: "flex", fontFamily: NUM, fontSize: size.amount, color: unpaid ? RED : C.roast }}>{amount}</div>}
    </div>
  );
}

/** "Thu tiền" sheet for one match: transfer details + QR on top, then who has paid and who has not. */
export function DuesImage({ frame, text, sheet, bank }: { frame: { team: OgTeam; tagline: string; footer: string; site: string }; text: DuesImageText; sheet: DuesSheet; bank: DuesBank }) {
  const ratio = sheet.payers ? sheet.paidCount / sheet.payers : 1;
  const done = sheet.outstanding === 0;
  return (
    <OgFrame {...frame} label={text.label}>
      {/* Match */}
      <div style={{ display: "flex", flexDirection: "column" }}>
        <div style={{ display: "flex", fontSize: 28, fontWeight: 700, letterSpacing: 2, color: C.roast, textTransform: "uppercase" }}>{text.matchDate}</div>
        <div style={{ display: "flex", fontSize: 52, fontWeight: 800, lineHeight: 1.15 }}>{text.matchTitle}</div>
      </div>

      {/* Transfer details */}
      <div
        style={{
          display: "flex",
          alignItems: "center",
          gap: 32,
          marginTop: 24,
          padding: 24,
          borderRadius: 28,
          border: `4px solid ${C.espresso}`,
          background: "#ffffff",
        }}
      >
        {bank?.qr && (
          // eslint-disable-next-line @next/next/no-img-element -- next/og renders plain <img>
          <img src={bank.qr} width={290} height={290} alt="" style={{ objectFit: "contain" }} />
        )}
        {bank ? (
          <div style={{ display: "flex", flexDirection: "column", flex: 1, gap: 6 }}>
            <div style={{ display: "flex", fontSize: 24, fontWeight: 700, letterSpacing: 3, color: C.roast, textTransform: "uppercase" }}>{text.transfer}</div>
            <div style={{ display: "flex", fontSize: 34, fontWeight: 700 }}>{bank.name}</div>
            <div style={{ display: "flex", fontFamily: NUM, fontSize: 76, lineHeight: 1 }}>{bank.accountNo}</div>
            {bank.accountName && <div style={{ display: "flex", fontSize: 30, fontWeight: 800, textTransform: "uppercase" }}>{bank.accountName}</div>}
            <div style={{ display: "flex", gap: 32, marginTop: 10, paddingTop: 12, borderTop: `2px dashed ${C.crema}` }}>
              {sheet.perPerson !== null && (
                <div style={{ display: "flex", flexDirection: "column" }}>
                  <div style={{ display: "flex", fontSize: 22, fontWeight: 700, color: C.roast, textTransform: "uppercase", letterSpacing: 2 }}>{text.perPerson}</div>
                  <div style={{ display: "flex", fontFamily: NUM, fontSize: 62, lineHeight: 1, color: C.bazan }}>{formatVnd(sheet.perPerson)}</div>
                </div>
              )}
              <div style={{ display: "flex", flexDirection: "column" }}>
                <div style={{ display: "flex", fontSize: 22, fontWeight: 700, color: C.roast, textTransform: "uppercase", letterSpacing: 2 }}>{text.note}</div>
                <div style={{ display: "flex", fontSize: 38, fontWeight: 800, lineHeight: 1.4 }}>{text.noteValue}</div>
              </div>
            </div>
          </div>
        ) : (
          <div style={{ display: "flex", flex: 1, fontSize: 30, fontWeight: 700, color: C.roast }}>{text.noBank}</div>
        )}
      </div>

      {/* Progress */}
      <div style={{ display: "flex", flexDirection: "column", gap: 12, marginTop: 28 }}>
        <div style={{ display: "flex", alignItems: "flex-end", justifyContent: "space-between" }}>
          <div style={{ display: "flex", flexDirection: "column" }}>
            <div style={{ display: "flex", fontSize: 42, fontWeight: 800, color: done ? GREEN : C.espresso }}>{done ? text.allPaid : text.progress}</div>
            <div style={{ display: "flex", fontSize: 26, color: C.roast }}>{text.updated}</div>
          </div>
          {!done && (
            <div style={{ display: "flex", flexDirection: "column", alignItems: "flex-end" }}>
              <div style={{ display: "flex", fontSize: 22, fontWeight: 700, letterSpacing: 2, color: C.roast, textTransform: "uppercase" }}>{text.remaining}</div>
              <div style={{ display: "flex", fontFamily: NUM, fontSize: 68, lineHeight: 1, color: RED }}>{formatVnd(sheet.outstanding)}</div>
            </div>
          )}
        </div>
        <div style={{ display: "flex", height: 18, borderRadius: 999, background: C.skin, overflow: "hidden" }}>
          <div style={{ display: "flex", width: `${Math.round(ratio * 100)}%`, height: "100%", background: GREEN }} />
        </div>
      </div>

      {/* People */}
      <div style={{ display: "flex", gap: 16, marginTop: 24 }}>
        {columns(sheet.rows).map((col, i, all) => (
          <div key={i} style={{ display: "flex", flexDirection: "column", flex: 1, gap: 12, minWidth: 0 }}>
            {col.map((r, j) => (
              <Row key={`${r.name}-${j}`} row={r} text={text} twoColumns={all.length > 1} />
            ))}
          </div>
        ))}
      </div>
    </OgFrame>
  );
}
