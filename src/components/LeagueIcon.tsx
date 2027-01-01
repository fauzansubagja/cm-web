import Image from "next/image";
import { getRankedLeagueIcon, getCwlLeagueIcon } from "@/lib/leagueIcons";

type Props = {
  leagueId?: string | null;
  type?: "ranked" | "cwl";
  size?: number;
  className?: string;
};

export default function LeagueIcon({
  leagueId,
  type = "ranked",
  size = 28,
  className = "",
}: Props) {
  if (!leagueId) return null;

  const src =
    type === "cwl" ? getCwlLeagueIcon(leagueId) : getRankedLeagueIcon(leagueId);

  return (
    <Image
      src={src}
      alt={leagueId}
      width={size}
      height={size}
      className={`object-contain ${className}`}
      unoptimized
    />
  );
}
