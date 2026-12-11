import { redirect } from "next/navigation";
import { DEFAULT_TEAM_SLUG } from "@/lib/env";

export default function HomePage() {
  redirect(`/${DEFAULT_TEAM_SLUG}`);
}
