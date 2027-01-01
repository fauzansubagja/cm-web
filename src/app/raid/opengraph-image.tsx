import { OG_CONTENT_TYPE, OG_SIZE, renderOg } from "@/lib/ogImage";

export const alt = "Raid Weekend — Clan Master";
export const size = OG_SIZE;
export const contentType = OG_CONTENT_TYPE;

export default function Image() {
  return renderOg("Raid Weekend", "Kontribusi pemain dan progres Capital Raid.");
}
