import { OG_CONTENT_TYPE, OG_SIZE, renderOg } from "@/lib/ogImage";

export const alt = "Clan Master — Command Center";
export const size = OG_SIZE;
export const contentType = OG_CONTENT_TYPE;

export default function Image() {
  return renderOg("War Is Life.", "Track wars, CWL, raids, and ranked performance.");
}
