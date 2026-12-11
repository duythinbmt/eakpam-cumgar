"use client";

import imageCompression from "browser-image-compression";
import { createClient } from "@/lib/supabase/client";

export const MAX_UPLOAD_MB = 10;

/**
 * Compress an image in the browser (WebP keeps transparency, longest side
 * 1200px) and upload it to the team-assets bucket. Storage RLS only lets team
 * admins write under their own `{team_id}/` folder.
 */
export async function compressAndUpload(file: File, folder: string): Promise<string> {
  if (!file.type.startsWith("image/")) throw new Error("notImage");
  if (file.size > MAX_UPLOAD_MB * 1024 * 1024) throw new Error("fileTooLarge");

  const compressed = await imageCompression(file, {
    maxWidthOrHeight: 1200,
    maxSizeMB: 0.6,
    fileType: "image/webp",
    initialQuality: 0.85,
    useWebWorker: true,
  });

  const path = `${folder}/${crypto.randomUUID()}.webp`;
  const { error } = await createClient()
    .storage.from("team-assets")
    .upload(path, compressed, { contentType: "image/webp", cacheControl: "31536000", upsert: false });
  if (error) throw new Error("uploadFailed");
  return path;
}
