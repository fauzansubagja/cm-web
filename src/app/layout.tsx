import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
import { Plus_Jakarta_Sans } from "next/font/google";
import "./globals.css";
import "./roster.css";
import "./theme.css";
import { getCache, setCache } from "@/lib/cache";
import { supabase } from "@/lib/supabase";
import Navbar from "@/utility/navbar";
import QueryProvider from "@/utility/QueryProvider";
import InstallPrompt from "@/components/InstallPrompt";

const jakarta = Plus_Jakarta_Sans({
  variable: "--font-jakarta",
  subsets: ["latin"],
  display: "swap",
});

// Font dari Supercell Fan Kit, dipakai untuk judul saja.
const clash = localFont({
  src: "./fonts/Clash_Bold.ttf",
  variable: "--font-clash",
  weight: "700",
  display: "swap",
});

export const viewport: Viewport = {
  themeColor: "#0a0a0f",
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export async function generateMetadata(): Promise<Metadata> {
  // Favicon jarang berubah: cache 10 menit supaya tidak ada query DB di tiap navigasi.
  let logo = getCache<string>("favicon-logo") ?? undefined;
  if (logo === undefined) {
    try {
      const { data } = await supabase
        .from("clans")
        .select("logo")
        .order("id", { ascending: true })
        .limit(1)
        .single();
      logo = data?.logo ?? undefined;
      if (logo) setCache("favicon-logo", logo, 600);
    } catch {
      logo = undefined;
    }
  }

  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL;
  let metadataBase: URL | undefined;
  if (siteUrl) {
    try {
      metadataBase = new URL(siteUrl);
    } catch {
      console.warn("NEXT_PUBLIC_SITE_URL bukan URL yang valid.");
    }
  }

  return {
    metadataBase,
    title: {
      default: "Clan Master — Command Center",
      template: "%s | Clan Master",
    },
    description:
      "Command center for Clan Master family. Track wars, CWL, raids, and ranked performance.",
    applicationName: "Clan Master",
    icons: logo ? { icon: logo } : undefined,
    manifest: "/manifest.json",
    openGraph: {
      type: "website",
      siteName: "Clan Master",
      title: "Clan Master — Command Center",
      description: "Track wars, CWL, raids, and ranked performance.",
      ...(metadataBase ? { url: metadataBase } : {}),
    },
    twitter: {
      card: "summary_large_image",
      title: "Clan Master — Command Center",
      description: "Track wars, CWL, raids, and ranked performance.",
    },
  };
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="id" className={`${jakarta.variable} ${clash.variable}`}>
      <body>
        <a href="#main" className="skip-link">
          Lewati ke konten utama
        </a>
        <QueryProvider>
          <Navbar />
          <main id="main" className="app">
            {children}
            <div className="text-center text-xs text-zinc-500 mt-12 pb-4">
              Data & assets by{" "}
              <a
                href="https://github.com/ClashKingInc"
                target="_blank"
                rel="noopener noreferrer"
                className="underline hover:text-zinc-300"
              >
                ClashKing
              </a>
            </div>
          </main>
          <InstallPrompt />
        </QueryProvider>
      </body>
    </html>
  );
}
