"use client";

import {
  DndContext,
  type DragEndEvent,
  DragOverlay,
  type DragStartEvent,
  PointerSensor,
  TouchSensor,
  useDraggable,
  useDroppable,
  useSensor,
  useSensors,
} from "@dnd-kit/core";
import { ArmchairIcon, Hash, Save, Trash2, UserMinus, X } from "lucide-react";
import { useRouter } from "next/navigation";
import { useFormatter, useTranslations } from "next-intl";
import { useEffect, useMemo, useState, useTransition } from "react";
import { toast } from "sonner";
import { saveLineup } from "@/actions/admin/lineups";
import { Segmented } from "@/components/admin/segmented";
import { useErrorText } from "@/components/admin/use-error-text";
import { KitShirt } from "@/components/brand/kit-shirt";
import { startNavigationLoader } from "@/components/layout/navigation-loader";
import { Pitch, SpotFace, spotClass, spotStyle } from "@/components/tactics/pitch";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { NativeSelect } from "@/components/ui/native-select";
import { Switch } from "@/components/ui/switch";
import { defaultFormation, FIELD_TYPES, type FieldType, FORMATIONS, formationsFor } from "@/lib/formations";
import {
  type Board,
  changeFormation,
  type Loc,
  move,
  type Occupant,
  occupantId,
  placedIds,
  setNumber,
  toSlotRows,
} from "@/lib/lineup";
import type { EditorKit, EditorMatch, EditorPlayer } from "@/lib/lineup-data";
import type { KitColors } from "@/lib/lineup-view";
import { cn } from "@/lib/utils";

/** Mouse/pen drags start after 6px; touch is left to TouchSensor (long-press), so the page still scrolls. */
class MousePenSensor extends PointerSensor {
  static activators = [
    {
      eventName: "onPointerDown" as const,
      handler: ({ nativeEvent: e }: React.PointerEvent) => e.isPrimary && e.button === 0 && e.pointerType !== "touch",
    },
  ];
}

type DragData = { from: Loc; item?: Occupant };
type DropData = { to: Loc };

export type EditorInitial = {
  id: string | null;
  name: string;
  kitId: string;
  matchId: string;
  isTemplate: boolean;
  board: Board;
};

type RosterEntry = { key: string; occupant: Occupant; name: string; number: number | null; isGuest: boolean };

export function BoardEditor({
  teamSlug,
  initial,
  players,
  kits,
  matches,
  teamKit,
}: {
  teamSlug: string;
  initial: EditorInitial;
  players: EditorPlayer[];
  kits: EditorKit[];
  matches: EditorMatch[];
  teamKit: KitColors;
}) {
  const t = useTranslations("tactics");
  const tc = useTranslations("common");
  const errorText = useErrorText();
  const format = useFormatter();
  const router = useRouter();

  const [name, setName] = useState(initial.name);
  const [kitId, setKitId] = useState(initial.kitId);
  const [matchId, setMatchId] = useState(initial.matchId);
  const [isTemplate, setIsTemplate] = useState(initial.isTemplate);
  const [board, setBoardRaw] = useState(initial.board);
  const [dirty, setDirty] = useState(false);
  const [selected, setSelected] = useState<DragData | null>(null);
  const [dragging, setDragging] = useState<DragData | null>(null);
  const [numberSlot, setNumberSlot] = useState<string | null>(null);
  const [numberText, setNumberText] = useState("");
  const [source, setSource] = useState<"squad" | "match">(initial.matchId ? "match" : "squad");
  const [pending, startTransition] = useTransition();

  const touch = () => setDirty(true);
  const setBoard = (next: Board) => {
    setBoardRaw(next);
    touch();
  };

  useEffect(() => {
    if (!dirty) return;
    const warn = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty]);

  const sensors = useSensors(
    useSensor(MousePenSensor, { activationConstraint: { distance: 6 } }),
    useSensor(TouchSensor, { activationConstraint: { delay: 160, tolerance: 8 } }),
  );

  // ---------- Lookups ----------
  const playersById = useMemo(() => new Map(players.map((p) => [p.id, p])), [players]);
  const kit = kits.find((k) => k.id === kitId)?.colors ?? teamKit;
  const match = matches.find((m) => m.id === matchId) ?? null;
  const formation = FORMATIONS[board.formation];
  const slotLabel = (key: string) => t(`slots.${key}` as "slots.GK");

  const display = (o: Occupant) => {
    const p = o.playerId ? playersById.get(o.playerId) : undefined;
    return {
      name: p ? p.name : o.guestName?.trim() || null,
      number: p?.number ?? o.number,
      isGuest: !o.playerId && !!o.guestName,
    };
  };
  const labelOf = (o: Occupant) => {
    const d = display(o);
    return d.name ?? (d.number !== null ? `#${d.number}` : t("noName"));
  };

  const roster: RosterEntry[] = useMemo(() => {
    if (source === "match" && match) {
      return match.people.map((p) => {
        const player = p.playerId ? playersById.get(p.playerId) : undefined;
        const occupant: Occupant = { playerId: p.playerId, guestName: p.playerId ? null : p.guestName, number: player?.number ?? p.number };
        return {
          key: occupantId(occupant) ?? `n:${p.number}`,
          occupant,
          name: player?.name ?? p.guestName ?? "?",
          number: occupant.number,
          isGuest: !p.playerId,
        };
      });
    }
    return players
      .filter((p) => p.status !== "left")
      .map((p) => ({
        key: `p:${p.id}`,
        occupant: { playerId: p.id, guestName: null, number: p.number },
        name: p.name,
        number: p.number,
        isGuest: false,
      }));
  }, [source, match, players, playersById]);

  const placed = placedIds(board);
  const onField = Object.values(board.slots).filter(Boolean).length;

  // ---------- Moves ----------
  function apply(from: Loc, to: Loc, item?: Occupant) {
    setBoard(move(board, from, to, item));
    setSelected(null);
  }

  function isSelected(loc: Loc, item?: Occupant) {
    if (!selected) return false;
    if (selected.from.kind === "roster" && loc.kind === "roster") return occupantId(selected.item!) === occupantId(item!);
    if (selected.from.kind === "slot" && loc.kind === "slot") return selected.from.key === loc.key;
    if (selected.from.kind === "bench" && loc.kind === "bench") return selected.from.index === loc.index;
    return false;
  }

  function onRosterTap(entry: RosterEntry) {
    if (isSelected({ kind: "roster" }, entry.occupant)) setSelected(null);
    else setSelected({ from: { kind: "roster" }, item: entry.occupant });
  }

  function onSlotTap(key: string) {
    const loc: Loc = { kind: "slot", key };
    if (selected) {
      if (isSelected(loc)) setSelected(null);
      else apply(selected.from, loc, selected.item);
      return;
    }
    if (board.slots[key]) setSelected({ from: loc });
    else openNumber(key);
  }

  function onBenchTap(index: number) {
    const loc: Loc = { kind: "bench", index };
    if (selected && !isSelected(loc)) apply(selected.from, loc, selected.item);
    else setSelected(isSelected(loc) ? null : { from: loc });
  }

  function onDragStart(e: DragStartEvent) {
    setDragging((e.active.data.current as DragData) ?? null);
    setSelected(null);
  }

  function onDragEnd(e: DragEndEvent) {
    setDragging(null);
    const from = e.active.data.current as DragData | undefined;
    const to = e.over?.data.current as DropData | undefined;
    if (from && to) apply(from.from, to.to, from.item);
  }

  function openNumber(key: string) {
    const current = board.slots[key];
    setNumberText(current ? String(display(current).number ?? "") : "");
    setNumberSlot(key);
    setSelected(null);
  }

  const typedNumber = /^\d{1,3}$/.test(numberText.trim()) ? Number(numberText.trim()) : null;
  const typedMatch = typedNumber !== null ? players.find((p) => p.status === "active" && p.number === typedNumber) : undefined;

  function applyNumber(clear = false) {
    if (!numberSlot) return;
    if (!clear && typedNumber === null) return;
    setBoard(setNumber(board, numberSlot, clear ? null : typedNumber, players));
    setNumberSlot(null);
  }

  // ---------- Form ----------
  function setFieldType(ft: FieldType) {
    if (ft !== board.fieldType) setBoard(changeFormation(board, defaultFormation(ft)));
  }

  function save() {
    startTransition(async () => {
      const input = {
        id: initial.id,
        name,
        fieldType: board.fieldType,
        formation: board.formation,
        kitId,
        matchId: isTemplate ? "" : matchId,
        isTemplate,
        slots: toSlotRows(board),
      };
      try {
        const result = await saveLineup(teamSlug, input);
        if (!result.ok) {
          toast.error(errorText(result.fieldErrors?.name ?? result.error));
          return;
        }
        setDirty(false);
        toast.success(t("saved"));
        if (!initial.id) {
          startNavigationLoader();
          router.replace(`/admin/${teamSlug}/tactics/${result.data.id}`);
        } else router.refresh();
      } catch {
        toast.error(errorText("unknown"));
      }
    });
  }

  const draggingOccupant = dragging ? (dragging.item ?? (dragging.from.kind !== "roster" ? atLoc(board, dragging.from) : null)) : null;
  const selectedOccupant = selected ? (selected.item ?? atLoc(board, selected.from)) : null;

  return (
    <div className="space-y-5 pb-24">
      {/* Settings */}
      <section className="grid gap-4 rounded-2xl border-2 border-border bg-card p-4">
        <div className="space-y-1.5">
          <label htmlFor="lineup-name" className="text-sm font-semibold">
            {t("name")}
          </label>
          <Input
            id="lineup-name"
            value={name}
            maxLength={60}
            onChange={(e) => {
              setName(e.target.value);
              touch();
            }}
          />
        </div>
        <div className="flex flex-wrap gap-x-6 gap-y-4">
          <Segmented
            name="fieldType"
            label={t("fieldType")}
            value={board.fieldType}
            onChange={setFieldType}
            options={FIELD_TYPES.map((n) => ({ value: n, label: t("fieldN", { n }) }))}
          />
          <Segmented
            name="formation"
            label={t("formation")}
            value={board.formation}
            onChange={(f) => setBoard(changeFormation(board, f))}
            options={formationsFor(board.fieldType).map((f) => ({ value: f.id, label: f.id }))}
          />
        </div>
        <div className="grid gap-3 sm:grid-cols-2">
          <div className="space-y-1.5">
            <label htmlFor="lineup-kit" className="text-sm font-semibold">
              {t("kit")}
            </label>
            <div className="flex items-center gap-2">
              <KitShirt {...kit} className="w-9 shrink-0" />
              <NativeSelect
                id="lineup-kit"
                value={kitId}
                onChange={(e) => {
                  setKitId(e.target.value);
                  touch();
                }}
              >
                <option value="">{t("kitTeam")}</option>
                {kits.map((k) => (
                  <option key={k.id} value={k.id}>
                    {k.name}
                  </option>
                ))}
              </NativeSelect>
            </div>
          </div>
          <div className="space-y-1.5">
            <label htmlFor="lineup-match" className="text-sm font-semibold">
              {t("match")}
            </label>
            <NativeSelect
              id="lineup-match"
              value={isTemplate ? "" : matchId}
              disabled={isTemplate}
              onChange={(e) => {
                setMatchId(e.target.value);
                setSource(e.target.value ? "match" : "squad");
                touch();
              }}
            >
              <option value="">{t("noMatch")}</option>
              {matches.map((m) => (
                <option key={m.id} value={m.id}>
                  {format.dateTime(new Date(m.playedAt), { day: "2-digit", month: "2-digit", year: "numeric" })} · {m.label}
                </option>
              ))}
            </NativeSelect>
          </div>
        </div>
        <label className="flex items-center gap-3 text-sm font-semibold">
          <Switch
            checked={isTemplate}
            onCheckedChange={(v) => {
              setIsTemplate(v);
              if (v) setSource("squad");
              touch();
            }}
          />
          {t("isTemplate")}
        </label>
      </section>

      <DndContext sensors={sensors} onDragStart={onDragStart} onDragEnd={onDragEnd} onDragCancel={() => setDragging(null)}>
        {/* Selection bar (tap-to-place flow) */}
        <div aria-live="polite" className="min-h-12">
          {selected && selectedOccupant ? (
            <div className="flex flex-wrap items-center gap-2 rounded-2xl border-2 border-daquy bg-daquy/15 p-2 pl-3">
              <p className="min-w-0 flex-1 text-sm">
                <span className="font-semibold">{t("selected", { name: labelOf(selectedOccupant) })}</span>
                <span className="block text-ink-soft">{t("tapSlotHint")}</span>
              </p>
              {selected.from.kind === "slot" && (
                <Button size="sm" variant="outline" onClick={() => openNumber((selected.from as { key: string }).key)}>
                  <Hash aria-hidden="true" />
                  {t("typeNumber")}
                </Button>
              )}
              {selected.from.kind !== "bench" && (
                <Button size="sm" variant="outline" onClick={() => apply(selected.from, { kind: "bench", index: board.bench.length }, selected.item)}>
                  <ArmchairIcon aria-hidden="true" />
                  {t("toBench")}
                </Button>
              )}
              {(selected.from.kind !== "roster" || placed.has(occupantId(selected.item!) ?? "")) && (
                <Button size="sm" variant="outline" onClick={() => apply(selected.from, { kind: "roster" }, selected.item)}>
                  <UserMinus aria-hidden="true" />
                  {t("remove")}
                </Button>
              )}
              <Button size="icon-sm" variant="ghost" onClick={() => setSelected(null)} aria-label={t("cancelSelect")}>
                <X />
              </Button>
            </div>
          ) : (
            <p className="text-sm text-ink-soft">{t("dragHint")}</p>
          )}
        </div>

        {/* Pitch */}
        <Pitch label={t("pitch")}>
          <ul>
            {formation.slots.map((s) => (
              <SlotSpot
                key={s.key}
                slotKey={s.key}
                x={s.x}
                y={s.y}
                occupant={board.slots[s.key] ?? null}
                display={display}
                kit={kit}
                label={slotLabel(s.key)}
                dense={board.fieldType === 11}
                selected={isSelected({ kind: "slot", key: s.key })}
                inviting={!!selected && !board.slots[s.key]}
                onTap={() => onSlotTap(s.key)}
                ariaLabel={
                  board.slots[s.key]
                    ? t("slotWith", { slot: slotLabel(s.key), name: labelOf(board.slots[s.key]!) })
                    : t("emptySlot", { slot: slotLabel(s.key) })
                }
              />
            ))}
          </ul>
        </Pitch>

        {/* Bench */}
        <BenchZone onTap={() => selected && apply(selected.from, { kind: "bench", index: board.bench.length }, selected.item)} active={!!selected}>
          <div className="flex items-center justify-between">
            <h2 className="font-display text-lg font-extrabold">{t("bench")}</h2>
            <span className="font-numeric text-ink-soft">{t("placed", { placed: onField, total: formation.slots.length })}</span>
          </div>
          {board.bench.length === 0 ? (
            <p className="py-2 text-sm text-ink-soft">{t("benchEmpty")}</p>
          ) : (
            <ul className="flex flex-wrap gap-2">
              {board.bench.map((o, i) => (
                <Chip
                  key={`${occupantId(o) ?? "n"}-${i}`}
                  dragId={`db:${i}`}
                  data={{ from: { kind: "bench", index: i } }}
                  kit={kit}
                  number={display(o).number}
                  name={labelOf(o)}
                  guest={display(o).isGuest ? t("guest") : null}
                  selected={isSelected({ kind: "bench", index: i })}
                  onTap={(e) => {
                    e.stopPropagation();
                    onBenchTap(i);
                  }}
                />
              ))}
            </ul>
          )}
        </BenchZone>

        {/* Roster */}
        <RosterZone>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="font-display text-lg font-extrabold">{t("roster")}</h2>
            <Segmented
              name="source"
              label={t("rosterSource")}
              hideLegend
              value={source}
              onChange={(v) => (v === "match" && !match ? undefined : setSource(v))}
              options={[
                { value: "squad", label: t("sourceSquad") },
                { value: "match", label: t("sourceMatch") },
              ]}
            />
          </div>
          {!match && !isTemplate && <p className="text-sm text-ink-soft">{t("sourceMatchHint")}</p>}
          {roster.length === 0 ? (
            <p className="text-sm text-ink-soft">{t("rosterEmpty")}</p>
          ) : (
            <ul className="grid grid-cols-2 gap-2 sm:grid-cols-3">
              {roster.map((r) => {
                const isPlaced = placed.has(r.key);
                return (
                  <Chip
                    key={r.key}
                    dragId={`r:${r.key}`}
                    data={{ from: { kind: "roster" }, item: r.occupant }}
                    kit={kit}
                    number={r.number}
                    name={r.name}
                    guest={r.isGuest ? t("guest") : null}
                    placed={isPlaced}
                    selected={isSelected({ kind: "roster" }, r.occupant)}
                    onTap={() => onRosterTap(r)}
                    block
                  />
                );
              })}
            </ul>
          )}
          {roster.length > 0 && roster.every((r) => placed.has(r.key)) && <p className="text-sm text-ink-soft">{t("allPlaced")}</p>}
        </RosterZone>

        <DragOverlay dropAnimation={null}>
          {draggingOccupant ? (
            <div className="pointer-events-none scale-110">
              <SpotFace kit={kit} number={display(draggingOccupant).number} name={display(draggingOccupant).name} slotLabel="" dense={board.fieldType === 11} highlight />
            </div>
          ) : null}
        </DragOverlay>
      </DndContext>

      {/* Number entry */}
      <Dialog open={numberSlot !== null} onOpenChange={(open) => !open && setNumberSlot(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{numberSlot ? t("numberTitle", { slot: slotLabel(numberSlot) }) : ""}</DialogTitle>
            <DialogDescription>{t("numberHint")}</DialogDescription>
          </DialogHeader>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              applyNumber();
            }}
            className="space-y-3"
          >
            <label htmlFor="slot-number" className="sr-only">
              {t("numberLabel")}
            </label>
            <Input
              id="slot-number"
              autoFocus
              inputMode="numeric"
              pattern="[0-9]*"
              maxLength={3}
              value={numberText}
              onChange={(e) => setNumberText(e.target.value.replace(/\D/g, ""))}
              className="h-14 text-center font-numeric text-3xl font-bold"
            />
            <p className="flex min-h-10 items-center justify-center gap-2 text-sm font-semibold">
              {typedNumber !== null && (
                <>
                  <KitShirt {...kit} number={typedNumber} className="w-8" />
                  {typedMatch ? typedMatch.name : <span className="text-ink-soft">{t("noName")}</span>}
                </>
              )}
            </p>
            <DialogFooter>
              {numberSlot && board.slots[numberSlot] && (
                <Button type="button" variant="outline" onClick={() => applyNumber(true)}>
                  <Trash2 aria-hidden="true" />
                  {t("numberClear")}
                </Button>
              )}
              <Button type="submit" disabled={typedNumber === null}>
                {t("numberApply")}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Save bar */}
      <div data-action-bar className="fixed inset-x-0 bottom-0 z-30 border-t-2 border-border bg-background/95 backdrop-blur pb-safe">
        <div className="mx-auto flex max-w-3xl items-center gap-3 px-3 py-2">
          <p className="min-w-0 flex-1 truncate text-sm">
            <span className="font-numeric font-bold">{t("formationLabel", { n: board.fieldType, formation: board.formation })}</span>
            {" · "}
            {t("placed", { placed: onField, total: formation.slots.length })}
            {dirty && <span className="ml-2 label-caps text-bazan">{t("unsaved")}</span>}
          </p>
          <Button size="lg" onClick={save} disabled={pending || !name.trim()}>
            <Save aria-hidden="true" />
            {pending ? tc("saving") : t("save")}
          </Button>
        </div>
      </div>
    </div>
  );
}

function atLoc(board: Board, loc: Loc): Occupant | null {
  if (loc.kind === "slot") return board.slots[loc.key] ?? null;
  if (loc.kind === "bench") return board.bench[loc.index] ?? null;
  return null;
}

function SlotSpot({
  slotKey,
  x,
  y,
  occupant,
  display,
  kit,
  label,
  dense,
  selected,
  inviting,
  onTap,
  ariaLabel,
}: {
  slotKey: string;
  x: number;
  y: number;
  occupant: Occupant | null;
  display: (o: Occupant) => { name: string | null; number: number | null };
  kit: KitColors;
  label: string;
  dense: boolean;
  selected: boolean;
  inviting: boolean;
  onTap: () => void;
  ariaLabel: string;
}) {
  const { setNodeRef: setDropRef, isOver } = useDroppable({ id: `s:${slotKey}`, data: { to: { kind: "slot", key: slotKey } } satisfies DropData });
  const { setNodeRef: setDragRef, listeners, attributes, isDragging } = useDraggable({
    id: `ds:${slotKey}`,
    data: { from: { kind: "slot", key: slotKey } } satisfies DragData,
    disabled: !occupant,
  });
  const d = occupant ? display(occupant) : null;

  return (
    <li className={spotClass("responsive")} style={spotStyle(x, y)}>
      <button
        type="button"
        ref={(el) => {
          setDropRef(el);
          setDragRef(el);
        }}
        {...listeners}
        {...attributes}
        role="button"
        title={label}
        aria-label={ariaLabel}
        aria-pressed={selected}
        onClick={onTap}
        className={cn(
          "block touch-manipulation rounded-2xl p-1 [-webkit-touch-callout:none] outline-none transition-transform select-none focus-visible:ring-3 focus-visible:ring-daquy",
          isDragging && "opacity-30",
          isOver && "scale-110 bg-daquy/40",
          selected && "bg-daquy/50 ring-2 ring-daquy",
        )}
      >
        <SpotFace kit={kit} number={d?.number ?? null} name={d?.name ?? null} slotLabel={slotKey} empty={!occupant} dense={dense} highlight={inviting || selected} />
      </button>
    </li>
  );
}

function Chip({
  dragId,
  data,
  kit,
  number,
  name,
  guest,
  placed = false,
  selected,
  onTap,
  block = false,
}: {
  dragId: string;
  data: DragData;
  kit: KitColors;
  number: number | null;
  name: string;
  guest: string | null;
  placed?: boolean;
  selected: boolean;
  onTap: (e: React.MouseEvent) => void;
  block?: boolean;
}) {
  const { setNodeRef, listeners, attributes, isDragging } = useDraggable({ id: dragId, data });
  return (
    <li className={cn(block && "min-w-0")}>
      <button
        type="button"
        ref={setNodeRef}
        {...listeners}
        {...attributes}
        aria-pressed={selected}
        onClick={onTap}
        className={cn(
          "flex h-12 touch-manipulation items-center [-webkit-touch-callout:none] gap-2 rounded-xl border-2 pr-3 pl-1 text-left text-sm font-semibold select-none",
          block && "w-full",
          placed ? "border-dashed border-border bg-muted text-ink-soft" : "border-border bg-background",
          selected && "border-daquy bg-daquy/20 text-foreground",
          isDragging && "opacity-40",
        )}
      >
        <KitShirt {...kit} number={number ?? undefined} className="w-8 shrink-0" />
        <span className="min-w-0 flex-1 truncate">{name}</span>
        {guest && <span className="label-caps text-ink-soft">{guest}</span>}
      </button>
    </li>
  );
}

function BenchZone({ children, onTap, active }: { children: React.ReactNode; onTap: () => void; active: boolean }) {
  const { setNodeRef, isOver } = useDroppable({ id: "bench", data: { to: { kind: "bench", index: 999 } } satisfies DropData });
  return (
    <section
      ref={setNodeRef}
      onClick={onTap}
      className={cn(
        "space-y-2 rounded-2xl border-2 border-dashed border-border bg-card p-3 transition-colors",
        active && "cursor-pointer border-daquy",
        isOver && "border-solid border-daquy bg-daquy/15",
      )}
    >
      {children}
    </section>
  );
}

function RosterZone({ children }: { children: React.ReactNode }) {
  const { setNodeRef, isOver } = useDroppable({ id: "roster", data: { to: { kind: "roster" } } satisfies DropData });
  return (
    <section ref={setNodeRef} className={cn("space-y-3 rounded-2xl border-2 border-border bg-card p-3", isOver && "border-bazan bg-bazan/10")}>
      {children}
    </section>
  );
}
