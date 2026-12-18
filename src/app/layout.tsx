import type { Metadata, Viewport } from "next";
import { Hind_Siliguri, Noto_Serif_Bengali } from "next/font/google";
import { getSiteUrl } from "@/lib/site";
import "./globals.css";

const hindSiliguri = Hind_Siliguri({
  subsets: ["bengali", "latin"],
  weight: ["300", "400", "500", "600", "700"],
  variable: "--font-hind",
  display: "swap",
});

const notoSerifBengali = Noto_Serif_Bengali({
  subsets: ["bengali", "latin"],
  weight: ["400", "500", "600", "700", "800", "900"],
  variable: "--font-serif-bn",
  display: "swap",
});

export const metadata: Metadata = {
  metadataBase: new URL(getSiteUrl()),
  title: {
    default: "খবরপত্র | সত্যের সন্ধানে, প্রতি মুহূর্তে",
    template: "%s | খবরপত্র",
  },
  description:
    "খবরপত্র — বাংলাদেশ ও বিশ্বের সর্বশেষ সংবাদ, রাজনীতি, অর্থনীতি, খেলা, বিনোদন, প্রযুক্তি ও মতামত এক জায়গায়।",
  applicationName: "খবরপত্র",
  openGraph: {
    type: "website",
    locale: "bn_BD",
    siteName: "খবরপত্র",
  },
  twitter: {
    card: "summary_large_image",
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#b80000",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="bn">
      <body
        className={`${hindSiliguri.variable} ${notoSerifBengali.variable} antialiased`}
      >
        {children}
      </body>
    </html>
  );
}
