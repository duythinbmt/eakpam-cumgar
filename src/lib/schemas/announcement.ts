import { z } from "zod";
import { requiredText, text } from "./common";

export const announcementSchema = z.object({
  title: requiredText(120),
  body: text(2000),
  isPinned: z.boolean(),
});

export type AnnouncementInput = z.input<typeof announcementSchema>;
