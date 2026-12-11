import "server-only";
import { TZDate } from "@date-fns/tz";
import { format } from "date-fns";
import { TEAM_TIME_ZONE } from "@/lib/dates";

/** Today's date (yyyy-MM-dd) in the team's time zone. Request-time only. */
export function todayInTeamZone() {
  return format(TZDate.tz(TEAM_TIME_ZONE), "yyyy-MM-dd");
}
