"use client";

import { CheckCheck, ListRestart, Map as MapIcon, Plus, RotateCcw, Save, Split, Star, TriangleAlert, UserPlus, Users, X } from "lucide-react";
import { useRouter } from "next/navigation";
import { useFormatter, useTranslations } from "next-intl";
import { useCallback, useMemo, useReducer, useState, useSyncExternalStore, useTransition } from "react";
import { toast } from "sonner";
import { saveMatchSheet } from "@/actions/admin/matches";
import { Segmented } from "@/components/admin/segmented";
import { useErrorText } from "@/components/admin/use-error-text";
import { BeanCounter } from "@/components/brand/bean-counter";
import { DaQuyBurst } from "@/components/brand/daquy-burst";
import { ElephantMascot } from "@/components/brand/elephant-mascot";
import { FootprintStepper } from "@/components/brand/footprint-stepper";
import { startNavigationLoader } from "@/components/layout/navigation-loader";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { NativeSelect } from "@/components/ui/native-select";
import { Switch } from "@/components/ui/switch";
import { SHARE_OPTIONS } from "@/lib/billing";
import type { SheetContext, SheetLineup } from "@/lib/match-sheet-data";
import { formatVnd } from "@/lib/money";
import { MATCH_TYPES } from "@/lib/schemas/match";
import { cn } from "@/lib/utils";
import { Block, MoneyInput, ScoreStepper } from "./controls";
import { type Breakdown, computeSplit, type DraftEnvelope, goalCheck, presentRows, reducer, type SheetState, toPayload } from "./state";
import { useDraftAutosave } from "./use-draft";

const BREAKDOWN_FIELDS: (keyof Breakdown)[] = ["pitch", "water", "referee", "other"];

function subscribeStorage(callback: () => void) {
  window.addEventListener("storage", callback);
  return () => window.removeEventListener("storage", callback);
}

export function MatchSheet({
  teamSlug,
  teamId,
  teamName,
  context,
  initial,
}: {
  teamSlug: string;
  teamId: string;
  teamName: string;
  context: SheetContext;
  initial: SheetState;
}) {
  const t = useTranslations("matchSheet");
  const tStep = useTranslations("stepper");
  const errorText = useErrorText();
  const format = useFormatter();
  const router = useRouter();

  const [state, rawDispatch] = useReducer(reducer, initial);
  const [touched, setTouched] = useState(false);
  const dispatch: typeof rawDispatch = useCallback((action) => {
    setTouched(true);
    rawDispatch(action);
  }, []);

  const [pending, startTransition] = useTransition();
  const [savedId, setSavedId] = useState<string | null>(null);
  const [burst, setBurst] = useState(0);
  const [sortBy, setSortBy] = useState<"number" | "frequency">("number");
  const [guestName, setGuestName] = useState("");
  const [editingAmount, setEditingAmount] = useState<string | null>(null);
  const [lineupOpen, setLineupOpen] = useState(false);

  // ---------- Draft (localStorage) ----------
  const draftKey = state.id ? `match-draft:${teamId}:${state.id}` : `match-draft:${teamId}`;
  const draftRaw = useSyncExternalStore(
    subscribeStorage,
    () => window.localStorage.getItem(draftKey),
    () => null,
  );
  const [draftHandled, setDraftHandled] = useState(false);
  const draft = useMemo<DraftEnvelope | null>(() => {
    if (!draftRaw) return null;
    try {
      return JSON.parse(draftRaw) as DraftEnvelope;
    } catch {
      return null;
    }
  }, [draftRaw]);
  const showResume = !touched && !draftHandled && !savedId && draft !== null;
  useDraftAutosave(draftKey, state, touched && !savedId);

  // ---------- Derived values ----------
  const internal = state.type === "internal";
  const rows = presentRows(state);
  const split = computeSplit(state);
  const goals = goalCheck(state);
  const playersById = useMemo(() => new Map(context.players.map((p) => [p.id, p])), [context.players]);
  const nameOf = (key: string) => {
    const row = state.rows[key];
    if (!row) return "";
    if (row.playerId) {
      const p = playersById.get(row.playerId);
      return p ? `${p.number !== null ? `#${p.number} ` : ""}${p.name}` : "?";
    }
    return `${row.guestName} (${t("guest")})`;
  };

  const roster = useMemo(() => {
    const list = context.players.filter((p) => p.status !== "left" || state.rows[p.id]);
    return [...list].sort((a, b) =>
      sortBy === "frequency"
        ? b.frequency - a.frequency || (a.number ?? 999) - (b.number ?? 999)
        : (a.number ?? 999) - (b.number ?? 999) || a.name.localeCompare(b.name),
    );
  }, [context.players, sortBy, state.rows]);
  const guests = rows.filter((r) => !r.playerId);

  const autoSeason = context.seasons.find((s) => {
    const day = state.playedAt.slice(0, 10);
    return day >= s.startsOn && (!s.endsOn || day <= s.endsOn);
  });

  const infoDone = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(state.playedAt) && (internal || state.opponentName.trim() !== "");
  const done = [infoDone, rows.length > 0, rows.length > 0 && goals.ok, rows.length > 0 && state.totalCost > 0, savedId !== null];
  const current = Math.max(0, done.findIndex((d) => !d));
  const doneIdx = done.flatMap((d, i) => (d ? [i] : []));

  const usLabel = internal ? state.sideAName || t("sideA") : teamName;
  const themLabel = internal ? state.sideBName || t("sideB") : state.opponentName || t("opponent");

  // ---------- Actions ----------
  function setType(type: SheetState["type"]) {
    const toInternal = type === "internal";
    const nextRows = Object.fromEntries(
      Object.entries(state.rows).map(([k, r]) => [k, { ...r, side: toInternal ? (r.side ?? "A") : null }]),
    );
    dispatch({ type: "set", patch: { type, rows: nextRows } });
  }

  function addGuest() {
    const name = guestName.trim();
    if (!name) return;
    dispatch({ type: "addGuest", name, key: `guest:${crypto.randomUUID()}` });
    setGuestName("");
  }

  // Lineups free to attach here (not on another match), plus templates (prefill only).
  const lineupChoices = context.lineups
    .filter((l) => l.isTemplate || !l.matchId || l.matchId === state.id)
    .sort((a, b) => Number(a.isTemplate) - Number(b.isTemplate));
  const attachedLineup = state.lineupId ? context.lineups.find((l) => l.id === state.lineupId) : undefined;

  function importLineup(l: SheetLineup) {
    const people = l.people.map((p) => ({ ...p, key: p.playerId ?? `guest:${crypto.randomUUID()}` }));
    dispatch({ type: "fromLineup", lineupId: l.isTemplate ? (state.lineupId ?? null) : l.id, fieldType: l.fieldType, kitId: l.kitId, people });
    toast.success(t("lineupImported", { count: people.length }));
    setLineupOpen(false);
  }

  function save() {
    if (rows.length === 0) {
      toast.error(errorText("noParticipants"));
      document.getElementById("block-attendance")?.scrollIntoView({ behavior: "smooth" });
      return;
    }
    startTransition(async () => {
      try {
        const result = await saveMatchSheet(teamSlug, toPayload(state));
        if (!result.ok) {
          toast.error(errorText(result.error));
          return;
        }
        window.localStorage.removeItem(draftKey);
        setSavedId(result.data.id);
        setBurst((n) => n + 1);
        setTimeout(() => {
          startNavigationLoader();
          router.push(`/${teamSlug}/matches/${result.data.id}`);
        }, 1600);
      } catch {
        // Network error: the draft stays in localStorage.
        toast.error(t(typeof navigator !== "undefined" && !navigator.onLine ? "offline" : "saveFailed"), { duration: 8000 });
      }
    });
  }

  const summary = t("summary", {
    people: rows.length,
    score: `${state.goalsFor}–${state.goalsAgainst}`,
    per: formatVnd(split.perPerson),
  });

  return (
    <div className="space-y-4 pb-28">
      {showResume && draft && (
        <div role="alert" className="flex flex-wrap items-center gap-3 rounded-2xl border-2 border-daquy bg-daquy/15 p-4">
          <ListRestart className="size-5 shrink-0" aria-hidden="true" />
          <p className="min-w-0 flex-1 font-semibold">
            {t("resumeDraft", { time: format.dateTime(new Date(draft.savedAt), { timeStyle: "short", dateStyle: "short" }) })}
          </p>
          <div className="flex gap-2">
            <Button
              size="sm"
              onClick={() => {
                rawDispatch({ type: "load", state: { ...draft.state, id: initial.id } });
                setDraftHandled(true);
                setTouched(true);
              }}
            >
              {t("resume")}
            </Button>
            <Button
              size="sm"
              variant="outline"
              onClick={() => {
                window.localStorage.removeItem(draftKey);
                setDraftHandled(true);
              }}
            >
              {t("discard")}
            </Button>
          </div>
        </div>
      )}

      <div className="sticky top-16 z-20 -mx-3 bg-background/95 px-3 py-2 backdrop-blur">
        <FootprintStepper
          steps={[tStep("info"), tStep("attendance"), tStep("goals"), tStep("money"), tStep("save")]}
          current={current}
          done={doneIdx}
          label={tStep("label")}
          progressLabel={tStep("progress", { current: current + 1, total: 5 })}
        />
      </div>

      {/* 1. Match info */}
      <Block id="block-info" index={1} title={t("infoTitle")} done={done[0]}>
        <div className="grid gap-4">
          <Segmented
            name="type"
            label={t("type")}
            value={state.type}
            onChange={setType}
            options={MATCH_TYPES.map((v) => ({ value: v, label: t(`types.${v}`) }))}
          />
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="space-y-1.5">
              <label htmlFor="played-at" className="text-sm font-semibold">
                {t("playedAt")}
              </label>
              <Input
                id="played-at"
                type="datetime-local"
                value={state.playedAt}
                onChange={(e) => dispatch({ type: "set", patch: { playedAt: e.target.value } })}
              />
            </div>
            {internal ? (
              <div className="grid grid-cols-2 gap-2">
                <div className="space-y-1.5">
                  <label htmlFor="side-a" className="text-sm font-semibold">
                    {t("sideAName")}
                  </label>
                  <Input id="side-a" placeholder={t("sideA")} value={state.sideAName} onChange={(e) => dispatch({ type: "set", patch: { sideAName: e.target.value } })} />
                </div>
                <div className="space-y-1.5">
                  <label htmlFor="side-b" className="text-sm font-semibold">
                    {t("sideBName")}
                  </label>
                  <Input id="side-b" placeholder={t("sideB")} value={state.sideBName} onChange={(e) => dispatch({ type: "set", patch: { sideBName: e.target.value } })} />
                </div>
              </div>
            ) : (
              <div className="space-y-1.5">
                <label htmlFor="opponent" className="text-sm font-semibold">
                  {t("opponent")}
                </label>
                <Input
                  id="opponent"
                  list="opponent-list"
                  autoComplete="off"
                  value={state.opponentName}
                  placeholder={context.opponents[0] ?? t("opponentPlaceholder")}
                  onChange={(e) => dispatch({ type: "set", patch: { opponentName: e.target.value } })}
                />
                <datalist id="opponent-list">
                  {context.opponents.map((o) => (
                    <option key={o} value={o} />
                  ))}
                </datalist>
                {context.opponents.length > 0 && !state.opponentName && (
                  <div className="flex flex-wrap gap-1.5 pt-1">
                    {context.opponents.slice(0, 4).map((o) => (
                      <button
                        key={o}
                        type="button"
                        onClick={() => dispatch({ type: "set", patch: { opponentName: o } })}
                        className="h-9 rounded-full border-2 border-border bg-background px-3 text-sm font-medium"
                      >
                        {o}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>

          <div className="flex items-start justify-around gap-2 rounded-2xl bg-muted py-4">
            <ScoreStepper label={usLabel} value={state.goalsFor} onChange={(v) => dispatch({ type: "set", patch: { goalsFor: v } })} className="min-w-0 flex-1" />
            <span className="pt-8 font-numeric text-4xl font-bold text-ink-soft" aria-hidden="true">
              –
            </span>
            <ScoreStepper label={themLabel} value={state.goalsAgainst} onChange={(v) => dispatch({ type: "set", patch: { goalsAgainst: v } })} className="min-w-0 flex-1" />
          </div>

          <Segmented
            name="fieldType"
            label={t("fieldType")}
            value={state.fieldType}
            onChange={(v) => dispatch({ type: "set", patch: { fieldType: v } })}
            options={([5, 7, 11] as const).map((v) => ({ value: v, label: t("fieldN", { n: v }) }))}
          />

          <div className="grid gap-3 sm:grid-cols-2">
            <div className="space-y-1.5">
              <label htmlFor="season" className="text-sm font-semibold">
                {t("season")}
              </label>
              <NativeSelect id="season" value={state.seasonId} onChange={(e) => dispatch({ type: "set", patch: { seasonId: e.target.value } })}>
                <option value="">{autoSeason ? t("seasonAuto", { name: autoSeason.name }) : t("seasonNone")}</option>
                {context.seasons.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name}
                  </option>
                ))}
              </NativeSelect>
            </div>
            {context.kits.length > 0 && (
              <div className="space-y-1.5">
                <label htmlFor="kit" className="text-sm font-semibold">
                  {t("kit")}
                </label>
                <NativeSelect id="kit" value={state.kitId} onChange={(e) => dispatch({ type: "set", patch: { kitId: e.target.value } })}>
                  <option value="">—</option>
                  {context.kits.map((k) => (
                    <option key={k.id} value={k.id}>
                      {k.name}
                    </option>
                  ))}
                </NativeSelect>
              </div>
            )}
            <div className="space-y-1.5 sm:col-span-2">
              <label htmlFor="venue" className="text-sm font-semibold">
                {t("venue")}
              </label>
              <Input id="venue" value={state.venue} onChange={(e) => dispatch({ type: "set", patch: { venue: e.target.value } })} />
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Button type="button" variant="outline" onClick={() => setLineupOpen(true)}>
              <MapIcon aria-hidden="true" />
              {t("fromLineup")}
            </Button>
            {state.lineupId && (
              <span className="inline-flex items-center gap-1 rounded-full bg-ray/15 py-1 pr-1 pl-3 text-sm font-semibold">
                {t("lineupAttached", { name: attachedLineup?.name ?? "…" })}
                <Button
                  type="button"
                  size="icon-xs"
                  variant="ghost"
                  aria-label={t("detachLineup")}
                  onClick={() => dispatch({ type: "set", patch: { lineupId: null } })}
                >
                  <X />
                </Button>
              </span>
            )}
          </div>
          <Dialog open={lineupOpen} onOpenChange={setLineupOpen}>
            <DialogContent className="sm:max-w-md">
              <DialogHeader>
                <DialogTitle>{t("fromLineupTitle")}</DialogTitle>
                <DialogDescription>{t("fromLineupHint")}</DialogDescription>
              </DialogHeader>
              {lineupChoices.length === 0 ? (
                <p className="rounded-xl bg-muted p-3 text-sm text-ink-soft">{t("noLineups")}</p>
              ) : (
                <ul className="grid max-h-[50dvh] gap-2 overflow-y-auto">
                  {lineupChoices.map((l) => (
                    <li key={l.id}>
                      <button
                        type="button"
                        onClick={() => importLineup(l)}
                        className={cn(
                          "flex w-full items-center gap-3 rounded-xl border-2 p-3 text-left",
                          l.id === state.lineupId ? "border-ray bg-ray/10" : "border-border bg-background hover:border-espresso",
                        )}
                      >
                        <span className="min-w-0 flex-1">
                          <span className="block truncate font-semibold">
                            {l.isTemplate && <Star className="mr-1 inline size-3.5 fill-daquy text-daquy" aria-hidden="true" />}
                            {l.name}
                          </span>
                          <span className="block text-sm text-ink-soft">
                            {t("fieldN", { n: l.fieldType })} · {l.formation} · {t("summaryPeople", { count: l.people.length })}
                          </span>
                        </span>
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </DialogContent>
          </Dialog>
        </div>
      </Block>

      {/* 2. Attendance */}
      <Block
        id="block-attendance"
        index={2}
        title={t("attendanceTitle")}
        done={done[1]}
        aside={<span className="font-numeric text-2xl font-bold">{rows.length}</span>}
      >
        <div className="space-y-3">
          <div className="flex flex-wrap items-center gap-2">
            <Segmented
              name="sort"
              label={t("sortBy")}
              hideLegend
              value={sortBy}
              onChange={setSortBy}
              options={[
                { value: "number", label: t("sortNumber") },
                { value: "frequency", label: t("sortFrequency") },
              ]}
            />
            <div className="ml-auto flex gap-2">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => dispatch({ type: "selectAll", playerIds: roster.filter((p) => p.status === "active").map((p) => p.id) })}
              >
                <CheckCheck aria-hidden="true" />
                {t("selectAll")}
              </Button>
              <Button type="button" variant="outline" size="sm" onClick={() => dispatch({ type: "clear" })} disabled={rows.length === 0}>
                <X aria-hidden="true" />
                {t("clear")}
              </Button>
            </div>
          </div>
          {internal && <p className="text-sm text-ink-soft">{t("internalHint")}</p>}

          {roster.length === 0 ? (
            <p className="rounded-xl bg-muted p-3 text-sm text-ink-soft">{t("noPlayers")}</p>
          ) : (
            <ul className="grid grid-cols-2 gap-2 sm:grid-cols-3">
              {roster.map((p) => {
                const row = state.rows[p.id];
                return (
                  <li key={p.id}>
                    <button
                      type="button"
                      aria-pressed={!!row}
                      onClick={() => dispatch({ type: "toggle", key: p.id, playerId: p.id })}
                      className={cn(
                        "flex h-12 w-full items-center gap-2 rounded-xl border-2 px-3 text-left text-sm font-semibold transition-colors",
                        !row && "border-border bg-background text-ink-soft",
                        row && !internal && "border-espresso bg-espresso text-cream dark:border-cream dark:bg-cream dark:text-espresso",
                        row?.side === "A" && internal && "border-bazan bg-bazan text-bazan-foreground",
                        row?.side === "B" && internal && "border-ray bg-ray text-ray-foreground",
                      )}
                    >
                      <span className="w-7 shrink-0 font-numeric text-base">{p.number ?? "–"}</span>
                      <span className="min-w-0 flex-1 truncate">{p.name}</span>
                      {internal && row && <span className="font-numeric text-base">{row.side}</span>}
                    </button>
                  </li>
                );
              })}
            </ul>
          )}

          {guests.length > 0 && (
            <ul className="flex flex-wrap gap-2">
              {guests.map((g) => (
                <li key={g.key} className="flex items-center">
                  <button
                    type="button"
                    onClick={() => internal && dispatch({ type: "row", key: g.key, patch: { side: g.side === "A" ? "B" : "A" } })}
                    className={cn(
                      "flex h-11 items-center gap-2 rounded-l-full border-2 border-r-0 pl-4 pr-2 text-sm font-semibold",
                      internal && g.side === "B" ? "border-ray bg-ray text-ray-foreground" : internal ? "border-bazan bg-bazan text-bazan-foreground" : "border-daquy bg-daquy/20",
                    )}
                  >
                    {g.guestName}
                    {internal && <span className="font-numeric">{g.side}</span>}
                  </button>
                  <button
                    type="button"
                    onClick={() => dispatch({ type: "removeRow", key: g.key })}
                    aria-label={t("removeGuest", { name: g.guestName })}
                    className={cn(
                      "flex h-11 w-10 items-center justify-center rounded-r-full border-2 border-l-0",
                      internal && g.side === "B" ? "border-ray bg-ray text-ray-foreground" : internal ? "border-bazan bg-bazan text-bazan-foreground" : "border-daquy bg-daquy/20",
                    )}
                  >
                    <X className="size-4" aria-hidden="true" />
                  </button>
                </li>
              ))}
            </ul>
          )}

          <form
            className="flex gap-2"
            onSubmit={(e) => {
              e.preventDefault();
              addGuest();
            }}
          >
            <Input
              aria-label={t("guestName")}
              placeholder={t("guestPlaceholder")}
              value={guestName}
              enterKeyHint="done"
              maxLength={40}
              onChange={(e) => setGuestName(e.target.value)}
            />
            <Button type="submit" variant="outline" disabled={!guestName.trim()}>
              <UserPlus aria-hidden="true" />
              {t("addGuest")}
            </Button>
          </form>
        </div>
      </Block>

      {/* 3. Goals */}
      <Block id="block-goals" index={3} title={t("goalsTitle")} done={done[2]}>
        {rows.length === 0 ? (
          <p className="text-sm text-ink-soft">{t("goalsEmpty")}</p>
        ) : (
          <div className="space-y-4">
            {(internal ? (["A", "B"] as const) : ([null] as const)).map((side) => {
              const sideRows = rows.filter((r) => side === null || r.side === side);
              return (
                <div key={side ?? "all"} className="space-y-2">
                  {side && <h3 className="label-caps text-ink-soft">{side === "A" ? usLabel : themLabel}</h3>}
                  <ul className="divide-y divide-dashed divide-border">
                    {sideRows.map((r) => (
                      <li key={r.key} className="py-2">
                        <p className="mb-1 truncate font-semibold">{nameOf(r.key)}</p>
                        <BeanCounter name={nameOf(r.key)} value={r.goals} onChange={(v) => dispatch({ type: "row", key: r.key, patch: { goals: v } })} />
                      </li>
                    ))}
                  </ul>
                </div>
              );
            })}
            {!internal && (
              <div className="rounded-xl bg-muted p-3">
                <p className="mb-1 font-semibold">{t("ownGoals")}</p>
                <BeanCounter name={t("ownGoals")} value={state.opponentOwnGoals} onChange={(v) => dispatch({ type: "set", patch: { opponentOwnGoals: v } })} />
              </div>
            )}
            {!goals.ok && (
              <p role="status" className="flex items-start gap-2 rounded-xl border-2 border-daquy bg-daquy/15 p-3 text-sm font-medium">
                <TriangleAlert className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
                {internal
                  ? t("goalMismatchInternal", { a: goals.entered, expectedA: goals.expected, b: goals.enteredB, expectedB: goals.expectedB })
                  : t("goalMismatch", { entered: goals.entered, expected: goals.expected })}
              </p>
            )}
            <div className="space-y-1.5">
              <label htmlFor="mvp" className="text-sm font-semibold">
                {t("mvp")}
              </label>
              <NativeSelect id="mvp" value={state.mvpKey ?? ""} onChange={(e) => dispatch({ type: "set", patch: { mvpKey: e.target.value || null } })}>
                <option value="">{t("mvpNone")}</option>
                {rows.map((r) => (
                  <option key={r.key} value={r.key}>
                    {nameOf(r.key)}
                  </option>
                ))}
              </NativeSelect>
            </div>
          </div>
        )}
      </Block>

      {/* 4. Money */}
      <Block id="block-money" index={4} title={t("moneyTitle")} done={done[3]}>
        <div className="space-y-4">
          {state.breakdown ? (
            <div className="grid grid-cols-2 gap-3">
              {BREAKDOWN_FIELDS.map((f) => (
                <div key={f} className="space-y-1.5">
                  <label htmlFor={`cost-${f}`} className="text-sm font-semibold">
                    {t(`costs.${f}`)}
                  </label>
                  <MoneyInput id={`cost-${f}`} label={t(`costs.${f}`)} value={state.breakdown?.[f] ?? 0} onChange={(v) => dispatch({ type: "breakdown", field: f, amount: v })} />
                </div>
              ))}
            </div>
          ) : (
            <div className="space-y-1.5">
              <label htmlFor="total-cost" className="text-sm font-semibold">
                {t("totalCost")}
              </label>
              <MoneyInput id="total-cost" label={t("totalCost")} value={state.totalCost || null} onChange={(v) => dispatch({ type: "set", patch: { totalCost: v } })} />
              <div className="flex flex-wrap gap-2 pt-1">
                {[50_000, 100_000, 500_000].map((amount) => (
                  <Button key={amount} type="button" variant="outline" size="sm" onClick={() => dispatch({ type: "set", patch: { totalCost: state.totalCost + amount } })}>
                    <Plus aria-hidden="true" />
                    {amount / 1000}k
                  </Button>
                ))}
              </div>
            </div>
          )}
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-muted p-3">
            <span className="font-semibold">
              {t("total")}: <span className="font-numeric text-xl">{formatVnd(state.totalCost)}</span>
            </span>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() =>
                dispatch({
                  type: "set",
                  patch: { breakdown: state.breakdown ? null : { pitch: state.totalCost, water: 0, referee: 0, other: 0 } },
                })
              }
            >
              <Split aria-hidden="true" />
              {state.breakdown ? t("mergeCosts") : t("splitCosts")}
            </Button>
          </div>

          {context.bankAccounts.length > 0 && (
            <div className="space-y-1.5">
              <label htmlFor="bank-account" className="text-sm font-semibold">
                {t("bankAccount")}
              </label>
              <NativeSelect
                id="bank-account"
                value={state.bankAccountId ?? ""}
                onChange={(e) => dispatch({ type: "set", patch: { bankAccountId: e.target.value } })}
              >
                {!context.bankAccounts.some((a) => a.id === state.bankAccountId) && <option value="">{t("bankAccountDefault")}</option>}
                {context.bankAccounts.map((a) => (
                  <option key={a.id} value={a.id}>
                    {a.isDefault ? `${a.label} (${t("bankAccountIsDefault")})` : a.label}
                  </option>
                ))}
              </NativeSelect>
              <p className="text-sm text-ink-soft">{t("bankAccountHint")}</p>
            </div>
          )}

          <Segmented
            name="rounding"
            label={t("rounding")}
            value={state.roundingStep}
            onChange={(v) => dispatch({ type: "set", patch: { roundingStep: v } })}
            options={([1, 1000, 5000, 10000] as const).map((v) => ({ value: v, label: v === 1 ? t("roundingNone") : `${v / 1000}k` }))}
          />

          <div className="rounded-xl border-2 border-espresso p-3 dark:border-crema/50">
            <p className="font-numeric text-2xl font-bold">{t("perPerson", { amount: formatVnd(split.perPerson) })}</p>
            <p className={cn("text-sm font-medium", split.surplus < 0 ? "text-destructive" : "text-ink-soft")}>
              {split.warning === "overridesExceedTotal"
                ? t("warnOverrides")
                : split.surplus > 0
                  ? t("surplus", { amount: formatVnd(split.surplus) })
                  : split.surplus < 0
                    ? t("shortfall", { amount: formatVnd(-split.surplus) })
                    : t("balanced")}
            </p>
          </div>

          {rows.length > 0 && (
            <>
              <div className="flex items-center justify-between gap-2">
                <p className="text-sm font-semibold">
                  {t("paidCount", { paid: rows.filter((r) => r.isPaid).length, total: rows.length })}
                </p>
                <Button type="button" variant="outline" size="sm" onClick={() => dispatch({ type: "allPaid", paid: !rows.every((r) => r.isPaid) })}>
                  <Users aria-hidden="true" />
                  {rows.every((r) => r.isPaid) ? t("allUnpaid") : t("allPaid")}
                </Button>
              </div>
              <ul className="divide-y divide-dashed divide-border">
                {rows.map((r) => {
                  const amount = split.amounts[r.key] ?? 0;
                  return (
                    <li key={r.key} className="space-y-2 py-3">
                      <div className="flex items-center gap-2">
                        <span className="min-w-0 flex-1 truncate font-semibold">{nameOf(r.key)}</span>
                        <label className="flex items-center gap-2 text-sm font-semibold">
                          <span className={r.isPaid ? "text-ray" : "text-ink-soft"}>{r.isPaid ? t("paid") : t("unpaid")}</span>
                          <Switch
                            checked={r.isPaid}
                            onCheckedChange={(v) => dispatch({ type: "row", key: r.key, patch: { isPaid: v } })}
                            aria-label={t("paidFor", { name: nameOf(r.key) })}
                          />
                        </label>
                      </div>
                      {editingAmount === r.key ? (
                        <MoneyInput
                          id={`amount-${r.key}`}
                          label={t("amountFor", { name: nameOf(r.key) })}
                          value={amount}
                          autoFocus
                          onChange={(v) => dispatch({ type: "row", key: r.key, patch: { override: v, sharePct: null } })}
                          onDone={() => setEditingAmount(null)}
                        />
                      ) : (
                        <div className="flex flex-wrap items-center gap-2">
                          <button
                            type="button"
                            onClick={() => setEditingAmount(r.key)}
                            aria-label={t("editAmount", { name: nameOf(r.key) })}
                            className={cn(
                              "h-11 min-w-28 rounded-xl border-2 px-3 text-left font-numeric text-lg font-bold",
                              r.override !== null || r.sharePct ? "border-daquy bg-daquy/15" : "border-input bg-background",
                            )}
                          >
                            {formatVnd(amount)}
                          </button>
                          <Button
                            type="button"
                            variant={r.override === 0 ? "default" : "outline"}
                            size="sm"
                            aria-pressed={r.override === 0}
                            onClick={() => dispatch({ type: "row", key: r.key, patch: { override: 0, sharePct: null } })}
                          >
                            {t("free")}
                          </Button>
                          {/* Partial share: pays this percent of a full share (the split is recomputed). Tap again for a full share. */}
                          {SHARE_OPTIONS.map((pct) => {
                            const active = r.override === null && r.sharePct === pct;
                            return (
                              <Button
                                key={pct}
                                type="button"
                                variant={active ? "default" : "outline"}
                                size="sm"
                                aria-pressed={active}
                                aria-label={t("shareFor", { name: nameOf(r.key), pct })}
                                onClick={() => dispatch({ type: "row", key: r.key, patch: { override: null, sharePct: active ? null : pct } })}
                              >
                                {pct}%
                              </Button>
                            );
                          })}
                          {(r.override !== null || !!r.sharePct) && (
                            <Button
                              type="button"
                              variant="ghost"
                              size="icon-sm"
                              onClick={() => dispatch({ type: "row", key: r.key, patch: { override: null, sharePct: null } })}
                              aria-label={t("resetAmount", { name: nameOf(r.key) })}
                            >
                              <RotateCcw />
                            </Button>
                          )}
                        </div>
                      )}
                    </li>
                  );
                })}
              </ul>
            </>
          )}
        </div>
      </Block>

      {/* 5. Save */}
      <Block id="block-save" index={5} title={t("saveTitle")} done={done[4]}>
        <div className="space-y-3">
          <div className="space-y-1.5">
            <label htmlFor="note" className="text-sm font-semibold">
              {t("note")}
            </label>
            <textarea
              id="note"
              rows={2}
              maxLength={500}
              value={state.note}
              onChange={(e) => dispatch({ type: "set", patch: { note: e.target.value } })}
              className="w-full rounded-xl border-2 border-input bg-card p-3 text-base outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50"
            />
          </div>
          <p className="text-sm text-ink-soft">{t("saveHint")}</p>
        </div>
      </Block>

      {/* Sticky bottom bar */}
      <div data-action-bar className="pb-safe fixed inset-x-0 bottom-0 z-30 border-t-2 border-espresso bg-card/95 backdrop-blur dark:border-crema/40">
        <div className="mx-auto flex max-w-3xl items-center gap-3 px-3 py-3">
          <p className="min-w-0 flex-1 font-numeric text-lg font-bold leading-tight" aria-live="polite">
            {summary}
          </p>
          <Button size="lg" onClick={save} disabled={pending || savedId !== null} className="shrink-0">
            <Save aria-hidden="true" />
            {pending ? t("saving") : t("save")}
          </Button>
        </div>
      </div>

      {/* Celebration after saving */}
      {savedId && (
        <div role="status" className="fixed inset-0 z-50 flex flex-col items-center justify-center gap-4 bg-background/95 p-6 text-center">
          <div className="relative">
            <ElephantMascot pose="celebrating" className="w-56" />
            <DaQuyBurst trigger={burst} playOnMount />
          </div>
          <p className="font-display text-3xl font-extrabold">{t("saved")}</p>
          <p className="text-ink-soft">{t("redirecting")}</p>
        </div>
      )}
    </div>
  );
}
