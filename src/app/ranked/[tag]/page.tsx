import type { Metadata } from "next";
import { notFound } from "next/navigation";
import Link from "next/link";
import RankedWeekView from "@/containers/RankedWeekView";
import { cleanTag, isValidTag, safeDecode } from "@/lib/rankedTypes";

interface PageProps {
  params: Promise<{ tag: string }>;
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const tag = cleanTag(safeDecode((await params).tag));
  return {
    title: `Ranked #${tag}`,
    description: `Minggu ranked untuk pemain #${tag}: peringkat grup, serangan, pertahanan, dan performa.`,
    robots: { index: false },
  };
}

export default async function RankedPlayerPage({ params }: PageProps) {
  const tag = cleanTag(safeDecode((await params).tag));
  if (!isValidTag(tag)) notFound();

  return (
    <>
      <Link href="/ranked" className="rk-back">← Cari pemain lain</Link>
      <RankedWeekView tag={tag} />
    </>
  );
}
