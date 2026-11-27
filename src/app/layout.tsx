import type { Metadata, Viewport } from "next";
import { Barlow, Barlow_Condensed, JetBrains_Mono } from "next/font/google";
import "./globals.css";

const barlow = Barlow({
  weight: ["400", "500", "600", "700", "800", "900"],
  display: "swap",
  variable: "--font-geist-sans",
  subsets: ["latin", "latin-ext"],
});

const heading = Barlow_Condensed({
  variable: "--font-heading",
  weight: ["600", "700", "800", "900"],
  subsets: ["latin", "latin-ext"],
  display: "swap",
});

const jetbrainsMono = JetBrains_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin", "latin-ext"],
});

export const viewport: Viewport = { width: "device-width", initialScale: 1, viewportFit: "cover", themeColor: "#050505" };

export const metadata: Metadata = {
  title: "UZAT | Son düdük senden.",
  description:
    "Dört futbol oyunu: İki Kulüp Bir İsim, Karışık Harfler, Kariyer Rotası ve Hangisi Daha Fazla. Tek başına veya arkadaşlarınla oyna.",
  keywords: ["UZAT", "futbol oyunları", "futbol bilgi yarışması", "arkadaşlarla oyun", "kariyer rotası"],
  openGraph: {
    title: "UZAT | Son düdük senden.",
    description: "Futbol bilgini dört oyunda sına. Arkadaşlarınla rekabet et.",
    type: "website",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="tr" className="dark">
      <body
        className={`${barlow.variable} ${heading.variable} ${jetbrainsMono.variable} font-sans antialiased film-grain min-h-screen`}
      >
        {children}
      </body>
    </html>
  );
}
