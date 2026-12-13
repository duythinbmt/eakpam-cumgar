import { describe, expect, it } from "vitest";
import { computeSplit, emptySheet, goalCheck, reducer, sheetFromMatch, toPayload } from "./state";

const base = () => emptySheet({ fieldType: 7, kitId: "", roundingStep: 1000 }, "2026-12-11T19:00");

describe("match sheet reducer", () => {
  it("toggles attendance on and off in a normal match", () => {
    let s = reducer(base(), { type: "toggle", key: "p1", playerId: "p1" });
    expect(s.order).toEqual(["p1"]);
    s = reducer(s, { type: "toggle", key: "p1", playerId: "p1" });
    expect(s.order).toEqual([]);
  });

  it("cycles off -> A -> B -> off in an internal match", () => {
    let s = reducer(base(), { type: "set", patch: { type: "internal" } });
    s = reducer(s, { type: "toggle", key: "p1", playerId: "p1" });
    expect(s.rows.p1?.side).toBe("A");
    s = reducer(s, { type: "toggle", key: "p1", playerId: "p1" });
    expect(s.rows.p1?.side).toBe("B");
    s = reducer(s, { type: "toggle", key: "p1", playerId: "p1" });
    expect(s.rows.p1).toBeUndefined();
  });

  it("fills attendance from a line-up without duplicates and attaches it", () => {
    let s = reducer(base(), { type: "toggle", key: "p1", playerId: "p1" });
    s = reducer(s, { type: "addGuest", name: "Tú", key: "guest:old" });
    s = reducer(s, {
      type: "fromLineup",
      lineupId: "00000000-0000-4000-8000-000000000001",
      fieldType: 5,
      kitId: null,
      people: [
        { key: "p1", playerId: "p1", guestName: null },
        { key: "p2", playerId: "p2", guestName: null },
        { key: "guest:a", playerId: null, guestName: " tú " },
        { key: "guest:b", playerId: null, guestName: "Khoa" },
      ],
    });
    expect(s.order).toEqual(["p1", "guest:old", "p2", "guest:b"]);
    expect(s.rows["guest:b"]?.guestName).toBe("Khoa");
    expect(s.fieldType).toBe(5);
    expect(s.kitId).toBe("");
    expect(toPayload(s).lineupId).toBe("00000000-0000-4000-8000-000000000001");
  });

  it("puts line-up players on side A in an internal match", () => {
    let s = reducer(base(), { type: "set", patch: { type: "internal" } });
    s = reducer(s, { type: "fromLineup", lineupId: null, fieldType: 7, kitId: "k", people: [{ key: "p9", playerId: "p9", guestName: null }] });
    expect(s.rows.p9?.side).toBe("A");
    expect(s.kitId).toBe("k");
    expect(toPayload(s).lineupId).toBeNull();
  });

  it("removing the MVP clears the MVP", () => {
    let s = reducer(base(), { type: "toggle", key: "p1", playerId: "p1" });
    s = reducer(s, { type: "set", patch: { mvpKey: "p1" } });
    s = reducer(s, { type: "clear" });
    expect(s.mvpKey).toBeNull();
  });

  it("cost breakdown keeps the total in sync", () => {
    let s = reducer(base(), { type: "breakdown", field: "pitch", amount: 800_000 });
    s = reducer(s, { type: "breakdown", field: "water", amount: 60_000 });
    expect(s.totalCost).toBe(860_000);
  });

  it("checks goals against the score, counting own goals", () => {
    let s = reducer(base(), { type: "toggle", key: "p1", playerId: "p1" });
    s = reducer(s, { type: "row", key: "p1", patch: { goals: 2 } });
    s = reducer(s, { type: "set", patch: { goalsFor: 3, opponentOwnGoals: 1 } });
    expect(goalCheck(s).ok).toBe(true);
    s = reducer(s, { type: "set", patch: { goalsFor: 4 } });
    expect(goalCheck(s)).toMatchObject({ ok: false, entered: 3, expected: 4 });
  });

  it("builds a payload with guests and per-person overrides", () => {
    let s = reducer(base(), { type: "toggle", key: "p1", playerId: "p1" });
    s = reducer(s, { type: "addGuest", name: "Tâm", key: "guest:x" });
    s = reducer(s, { type: "row", key: "guest:x", patch: { override: 0 } });
    s = reducer(s, { type: "set", patch: { totalCost: 300_000 } });
    expect(computeSplit(s).amounts).toEqual({ p1: 300_000, "guest:x": 0 });
    const payload = toPayload(s);
    expect(payload.participants).toEqual([
      expect.objectContaining({ key: "p1", playerId: "p1", override: null, side: null }),
      expect.objectContaining({ key: "guest:x", playerId: null, guestName: "Tâm", override: 0 }),
    ]);
  });

  it("rebuilds a saved match for editing (keeps ids, overrides and MVP)", () => {
    const s = sheetFromMatch({
      id: "m1",
      playedAtLocal: "2026-12-01T19:00",
      type: "friendly",
      opponent_name: "FC Buôn Đôn",
      side_a_name: null,
      side_b_name: null,
      venue: null,
      field_type: 7,
      kit_id: null,
      season_id: null,
      goals_for: 3,
      goals_against: 1,
      opponent_own_goals: 0,
      total_cost: 900_000,
      cost_breakdown: {},
      rounding_step: 1000,
      note: null,
      mvp_participant_id: "mp2",
      match_participants: [
        { id: "mp1", player_id: "p1", guest_name: null, side: null, goals: 2, amount_due: 450_000, amount_overridden: false, is_paid: true },
        { id: "mp2", player_id: null, guest_name: "Tâm", side: null, goals: 1, amount_due: 0, amount_overridden: true, is_paid: false },
      ],
    });
    expect(s.order).toEqual(["p1", "guest:mp2"]);
    expect(s.rows.p1).toMatchObject({ id: "mp1", override: null, isPaid: true });
    expect(s.rows["guest:mp2"]).toMatchObject({ id: "mp2", override: 0, guestName: "Tâm" });
    expect(s.mvpKey).toBe("guest:mp2");
    expect(s.breakdown).toBeNull();
  });

  it("keeps a partial share when editing and splits by it", () => {
    let s = reducer(base(), { type: "selectAll", playerIds: ["a", "b", "c"] });
    s = reducer(s, { type: "set", patch: { totalCost: 500_000 } });
    s = reducer(s, { type: "row", key: "c", patch: { sharePct: 50 } });
    // 2 full + 1 half = 2,5 shares -> 200.000 / 100.000
    expect(computeSplit(s).amounts).toEqual({ a: 200_000, b: 200_000, c: 100_000 });
    expect(toPayload(s).participants.find((p) => p.key === "c")?.sharePct).toBe(50);

    // A fixed amount replaces the share in the payload.
    const fixed = reducer(s, { type: "row", key: "c", patch: { override: 0 } });
    expect(toPayload(fixed).participants.find((p) => p.key === "c")?.sharePct).toBeNull();

    const edited = sheetFromMatch({
      id: "m1",
      playedAtLocal: "2026-12-11T19:00",
      type: "friendly",
      opponent_name: null,
      side_a_name: null,
      side_b_name: null,
      venue: null,
      field_type: 7,
      kit_id: null,
      season_id: null,
      goals_for: 0,
      goals_against: 0,
      opponent_own_goals: 0,
      total_cost: 500_000,
      cost_breakdown: {},
      rounding_step: 1000,
      note: null,
      mvp_participant_id: null,
      match_participants: [
        { id: "mp1", player_id: "a", guest_name: null, side: null, goals: 0, amount_due: 200_000, amount_overridden: false, is_paid: false },
        { id: "mp2", player_id: "b", guest_name: null, side: null, goals: 0, amount_due: 100_000, amount_overridden: false, share_pct: 50, is_paid: false },
      ],
    });
    expect(edited.rows.b).toMatchObject({ override: null, sharePct: 50 });
  });
});
