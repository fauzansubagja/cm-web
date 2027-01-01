import Link from "next/link";

export default function AccountsPage() {
  return (
    <>
      <div className="page-header">
        <h1>My Accounts</h1>
        <p>Kelola semua akun Clash of Clans dalam satu tempat.</p>
      </div>

      <div className="card" style={{ padding: 18, marginBottom: 24 }}>
        <p className="text-zinc-400 text-sm">
          Belum ada akun. Tambahkan akun pertama kamu untuk mulai tracking.
        </p>
        <button type="button" className="btn btn-primary mt-4">
          + Tambah Akun
        </button>
      </div>

      {/* Placeholder account cards */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        <AccountCard
          name="Main Account"
          tag="#ABC123"
          th={16}
          trophies={5200}
          league="Legend League"
        />
        <AccountCard
          name="Alt Account"
          tag="#DEF456"
          th={14}
          trophies={4100}
          league="Titan League I"
        />
      </div>
    </>
  );
}

function AccountCard({
  name,
  tag,
  th,
  trophies,
  league,
}: {
  name: string;
  tag: string;
  th: number;
  trophies: number;
  league: string;
}) {
  return (
    <Link href={`/accounts/${tag.replace("#", "")}`} className="card p-4 hover:border-amber-500/50 transition">
      <div className="flex items-center gap-3">
        <div className="w-12 h-12 rounded-lg bg-zinc-800 flex items-center justify-center text-lg font-bold">
          {th}
        </div>
        <div>
          <div className="font-semibold">{name}</div>
          <div className="text-xs text-zinc-400">{tag}</div>
        </div>
      </div>
      <div className="mt-3 flex justify-between text-sm">
        <span className="text-amber-400">{trophies.toLocaleString()} 🏆</span>
        <span className="text-zinc-400">{league}</span>
      </div>
    </Link>
  );
}
