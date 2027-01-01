"use client";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import ClanCwlList from "@/containers/ClanCwlList";
import dynamic from "next/dynamic";

const CwlMemberPopup = dynamic(() => import("@/containers/CwlMemberPopup"), {
  ssr: false,
  loading: () => <div className="empty-state" role="status">Memuat form pemain...</div>,
});
import { useCwlMembers } from "@/hook/useSupabase";

export default function CwlRosterPanel({ clanTag, clanName, isAdmin }: { clanTag: string; clanName: string; isAdmin: boolean }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const { data, isSuccess } = useCwlMembers(clanTag);
  const count = data?.length;
  const previous = useRef<number | null>(null);
  useEffect(() => {
    if (!isSuccess || count === undefined) return;
    if (previous.current !== null && previous.current !== count) router.refresh();
    previous.current = count;
  }, [isSuccess, count, router]);
  return <>
    {isAdmin && (
      <div className="rs-admin">
        <button type="button" className="btn btn-primary" onClick={() => setOpen(true)}>+ Tambah pemain</button>
      </div>
    )}
    <ClanCwlList tag={clanTag} name={clanName} page={isAdmin ? "admin" : "member"} />
    {open && isAdmin && (
      <CwlMemberPopup
        clanTag={clanTag}
        open
        onClose={() => setOpen(false)}
        onSuccess={() => router.refresh()}
      />
    )}
  </>;
}
