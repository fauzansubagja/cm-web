import Link from "next/link";

export default function WarsPage() {
  return (
    <>
      <div className="page-header">
        <h1>Clan Wars</h1>
        <p>Ringkasan perang semua akun.</p>
      </div>
      <div className="card p-6 text-center text-zinc-400">
        Fitur Clan Wars multi-akun akan segera hadir.
        <div className="mt-4">
          <Link href="/war" className="btn btn-ghost">
            Lihat War Saat Ini
          </Link>
        </div>
      </div>
    </>
  );
}
