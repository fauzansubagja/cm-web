import Image from "next/image";
import Link from "next/link";

export default function Hero() {
  return (
    <div className="hero relative overflow-hidden rounded-2xl">
      {/* Dark Days splash background */}
      <div className="absolute inset-0 -z-10">
        <Image
          src="/splash/DarkDays_Splash_Ingame_v2.jpg"
          alt=""
          fill
          className="object-cover object-center opacity-30"
          priority
          sizes="100vw"
        />
        <div className="absolute inset-0 bg-gradient-to-r from-black/80 via-black/60 to-transparent" />
      </div>

      <div className="hero-content relative z-10 p-6 md:p-10">
        <h1 className="font-clash text-4xl md:text-5xl leading-tight">
          War Is Life.
          <br />
          <span className="text-amber-400">No Mercy!</span>
        </h1>
        <p className="mt-3 text-zinc-300 max-w-md">
          Command center for Clan Master family. Track wars, CWL, raids, and
          ranked performance.
        </p>
        <div className="hero-actions mt-6 flex flex-wrap gap-3">
          <Link href="/clans" className="btn btn-primary">
            View Rosters
          </Link>
          <Link href="/war" className="btn btn-ghost">
            Current War
          </Link>
        </div>
      </div>

      {/* Hero mascots - Dark Days style */}
      <div className="hero-mascot-wrap absolute right-0 bottom-0 hidden md:block pointer-events-none">
        <Image
          src="/heroes/maskot.png"
          alt=""
          width={280}
          height={280}
          className="hero-mascot opacity-90"
          priority
        />
      </div>
    </div>
  );
}
