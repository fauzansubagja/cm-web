import { OG_CONTENT_TYPE, OG_SIZE, renderOg } from "@/lib/ogImage";

export const alt = "Clan Roster — Clan Master";
export const size = OG_SIZE;
export const contentType = OG_CONTENT_TYPE;

export default function Image() {
  return renderOg("Clan Roster", "Daftar clan dan pemain CWL Clan Master.");
}
