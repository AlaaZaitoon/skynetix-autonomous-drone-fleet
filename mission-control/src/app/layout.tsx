import type { Metadata, Viewport } from "next";
import { DM_Sans, IBM_Plex_Mono } from "next/font/google";
import { AppMotionProvider } from "@/components/providers/AppMotionProvider";
import "./globals.css";

const dmSans = DM_Sans({
  variable: "--font-sans",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
});

const ibmPlexMono = IBM_Plex_Mono({
  variable: "--font-mono",
  subsets: ["latin"],
  weight: ["400", "500", "600"],
});

export const metadata: Metadata = {
  title: "SkyNetix — Drone Fleet Algorithm Studio",
  description:
    "Interactive algorithm visualizer and empirical benchmark explorer for SkyNetix.",
};

export const viewport: Viewport = {
  themeColor: "#F6F5F0",
  colorScheme: "light",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${dmSans.variable} ${ibmPlexMono.variable} h-full antialiased`}
    >
      <body className="min-h-full bg-[#F6F5F0] text-[#1C2024] font-sans selection:bg-[#3A7D6B]/20 selection:text-[#1C2024] flex flex-col">
        <a
          href="#main-content"
          className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-lg focus:border focus:border-[#B7D7CD] focus:bg-white focus:px-3 focus:py-2 focus:text-xs focus:font-semibold focus:text-[#1F5143] focus:shadow-md"
        >
          Skip to main content
        </a>
        <AppMotionProvider>{children}</AppMotionProvider>
      </body>
    </html>
  );
}
