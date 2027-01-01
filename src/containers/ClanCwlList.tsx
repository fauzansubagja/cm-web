"use client";

import { useQueryClient } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { FaTrash } from "react-icons/fa";
import { TownHallGroups, TownHallStrip } from "@/components/roster";
import { useCwlMemberSearch } from "@/hook/cwl";
import { useCwlMembers, useDeleteCwlMember } from "@/hook/useSupabase";
import { normalizeTag } from "@/lib/type";

interface ClanCwlListProps {
  id?: number;
  tag?: string;
  name?: string;
  page: "admin" | "member";
}

export default function ClanCwlList({ tag, name, page }: ClanCwlListProps) {
  const queryClient = useQueryClient();
  const { data: cwlMembers = [], isLoading } = useCwlMembers(tag);
  const deleteMutation = useDeleteCwlMember(tag);

  // Tetap dengarkan custom event "cwl-updated" jika ada komponen lain yang menambah member
  useEffect(() => {
    const handleCwlUpdated = (e: Event) => {
      const customEvent = e as CustomEvent<{ clanTag?: string }>;
      if (
        !customEvent.detail?.clanTag ||
        !tag ||
        normalizeTag(customEvent.detail.clanTag) === normalizeTag(tag)
      ) {
        queryClient.invalidateQueries({ queryKey: ["cwl-members", tag] });
      }
    };

    window.addEventListener("cwl-updated", handleCwlUpdated);
    return () => window.removeEventListener("cwl-updated", handleCwlUpdated);
  }, [tag, queryClient]);

  const { searchTerm, setSearchTerm, filteredMembers } =
    useCwlMemberSearch(cwlMembers);

  const [level, setLevel] = useState<number | null>(null);
  // Kalau TH yang dipilih sudah tidak ada (ganti clan / pemain dihapus), tampilkan semua.
  const activeLevel = cwlMembers.some((m) => (m.townHallLevel ?? 0) === level) ? level : null;
  const visible = filteredMembers.filter(
    (m) => activeLevel === null || (m.townHallLevel ?? 0) === activeLevel,
  );

  return (
    <div>
      <div className="rs-title">
        <h2>{name ? `Peserta CWL ${name}` : "Peserta CWL"}</h2>
        <span>{visible.length} dari {cwlMembers.length} pemain</span>
      </div>

      <TownHallStrip members={cwlMembers} active={activeLevel} onChange={setLevel} />

      <div className="filters">
        <input
          className="search-input"
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          placeholder="Cari nama atau tag..."
          aria-label="Cari peserta CWL"
        />
        {searchTerm && (
          <button type="button" className="filter-btn" onClick={() => setSearchTerm("")}>
            Reset
          </button>
        )}
      </div>

      {isLoading ? (
        <p className="empty-state">Memuat peserta CWL...</p>
      ) : visible.length > 0 ? (
        <TownHallGroups
          members={visible}
          render={(member) => (
            <li key={member.tag}>
              <div className="rs-tile">
                <span className="rs-who">
                  <span className="rs-name">{member.name || "Tanpa Nama"}</span>
                  <span className="rs-sub">{member.tag}</span>
                </span>
                {page === "admin" && (
                  <button
                    type="button"
                    className="btn btn-danger rs-delete"
                    onClick={() => deleteMutation.mutate(member.tag)}
                    disabled={deleteMutation.isPending && deleteMutation.variables === member.tag}
                    title="Hapus dari CWL"
                    aria-label={`Hapus ${member.name} dari CWL`}
                  >
                    <FaTrash size={13} />
                  </button>
                )}
              </div>
            </li>
          )}
        />
      ) : (
        <p className="empty-state">
          {searchTerm
            ? `Tidak ada member CWL yang cocok dengan "${searchTerm}".`
            : "Belum ada member CWL."}
        </p>
      )}
    </div>
  );
}
