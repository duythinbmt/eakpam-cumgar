import "server-only";
import { getEditorContext } from "@/lib/lineup-data";
import { teamKit } from "@/lib/team-kit";
import { getTeamBySlug } from "@/lib/teams";
import { BoardEditor, type EditorInitial } from "./board-editor";

/** Server part shared by the "new" and "edit" pages. */
export async function EditorPage({ teamSlug, teamId, initial }: { teamSlug: string; teamId: string; initial: EditorInitial }) {
  const [context, team] = await Promise.all([getEditorContext(teamId), getTeamBySlug(teamSlug)]);
  return (
    <BoardEditor
      teamSlug={teamSlug}
      initial={initial}
      players={context.players}
      kits={context.kits}
      matches={context.matches}
      teamKit={teamKit(team?.primaryColor ?? null, team?.secondaryColor ?? null)}
    />
  );
}
