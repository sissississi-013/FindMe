import type { Metadata, Viewport } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import { headers } from "next/headers";
import "./globals.css";

const geistSans = Geist({ variable: "--font-geist-sans", subsets: ["latin"] });
const geistMono = Geist_Mono({ variable: "--font-geist-mono", subsets: ["latin"] });

export async function generateMetadata(): Promise<Metadata> {
  const requestHeaders = await headers();
  const host =
    requestHeaders.get("x-forwarded-host") ??
    requestHeaders.get("host") ??
    "localhost:3000";
  const protocol =
    requestHeaders.get("x-forwarded-proto") ??
    (host.startsWith("localhost") ? "http" : "https");
  const socialImage = `${protocol}://${host}/findme-social-v2.png`;

  return {
    title: "FindMe — Your Festival Compass",
    description:
      "Find your crew, choose the next set, and keep the festival moving — even when the signal doesn't.",
    applicationName: "FindMe",
    manifest: "/manifest.webmanifest",
    openGraph: {
      title: "FindMe — Your Festival Compass",
      description: "Your festival, in motion.",
      images: [{ url: socialImage, width: 1200, height: 630, alt: "FindMe festival companion" }],
      type: "website",
    },
    twitter: {
      card: "summary_large_image",
      title: "FindMe — Your Festival Compass",
      description: "Your festival, in motion.",
      images: [socialImage],
    },
  };
}

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#173c2a",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body className={`${geistSans.variable} ${geistMono.variable}`}>{children}</body>
    </html>
  );
}
