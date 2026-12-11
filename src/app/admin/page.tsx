import { redirect } from "next/navigation";
import { DEFAULT_TEAM_SLUG } from "@/lib/env";

// Phase 9 will list every team the admin manages. For now there is one team.
export default function AdminIndexPage() {
  redirect(`/admin/${DEFAULT_TEAM_SLUG}`);
}
