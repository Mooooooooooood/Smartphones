import type { Metadata, Viewport } from "next";
import { Jersey_10, Jersey_15 } from "next/font/google";
import "./globals.css";
import "@/art/art.css";
import { LOOK_INIT_SCRIPT } from "@/lib/theme";
import { TabBar, Trouble } from "@/components/ui/bars";
import PwaRegister from "@/components/PwaRegister";
import Onboarding from "@/components/Onboarding";
import MusicPlayer from "@/components/MusicPlayer";

const small = Jersey_10({ subsets: ["latin"], weight: "400", variable: "--font-jersey-10" });
const reading = Jersey_15({ subsets: ["latin"], weight: "400", variable: "--font-jersey-15" });

const TITLE = "Pawnquest: learn chess as a pixel quest";
const ABOUT = "A pixel-art chess adventure for beginners: lessons on a real board, puzzles at your level and six computer rivals. Works offline.";

export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000"),
  applicationName: "Pawnquest",
  title: { default: TITLE, template: "%s · Pawnquest" },
  description: ABOUT,
  manifest: "/manifest.webmanifest",
  appleWebApp: { capable: true, statusBarStyle: "black-translucent", title: "Pawnquest" },
  icons: {
    icon: [
      { url: "/icon-192.png", sizes: "192x192", type: "image/png" },
      { url: "/icon-512.png", sizes: "512x512", type: "image/png" },
    ],
    apple: [{ url: "/apple-touch-icon.png", sizes: "180x180", type: "image/png" }],
  },
  openGraph: { title: TITLE, description: ABOUT, type: "website", siteName: "Pawnquest", images: [{ url: "/og-image.png", width: 1200, height: 630, alt: TITLE }] },
  twitter: { card: "summary_large_image", title: TITLE, description: ABOUT, images: ["/og-image.png"] },
};

export const viewport: Viewport = { themeColor: "#120e2a", width: "device-width", initialScale: 1, viewportFit: "cover" };

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" className={`${small.variable} ${reading.variable}`} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: LOOK_INIT_SCRIPT }} />
      </head>
      <body>
        <a href="#main" className="skip-link">Skip to content</a>
        <div id="app">
          <Trouble />
          <main id="main" tabIndex={-1}>{children}</main>
          <Onboarding />
        </div>
        <TabBar />
        <PwaRegister />
        <MusicPlayer />
      </body>
    </html>
  );
}
